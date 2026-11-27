import "server-only";
import crypto from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { all, db, get, run, now } from "./db";
import { HttpError } from "./http";
import { consumeRateLimit } from "./rate-limit";
import { hashBackupCode } from "../security/totp";

export const SESSION_COOKIE = "sg_session";
export const TWO_FACTOR_CHALLENGE_COOKIE = "sg_2fa_challenge";
export const REFRESH_COOKIE = "sg_refresh";
// Persistent browser sessions last 90 days and are rotated whenever the client refreshes.
const REFRESH_MAX_AGE = 60 * 60 * 24 * 90;
const SESSION_MAX_AGE = 60 * 60 * 24 * 90; // 90 days

export type UserRow = {
  id: number;
  username: string;
  email: string;
  phone: string | null;
  email_verified: number;
  phone_verified: number;
  name: string;
  bio: string;
  website: string;
  avatar: string | null;
  verified: number;
  role: "user" | "moderator" | "admin" | "superadmin";
  is_private: number;
  created_at: number;
};

export function normalizePhone(value: string | null | undefined) {
  return String(value ?? "").replace(/\D/g, "");
}

export function configuredAdminPhones() {
  const configured = process.env.SHALTER_ADMIN_PHONES ?? "+79781827502";
  return new Set(configured.split(",").map(normalizePhone).filter(Boolean));
}

export function isConfiguredAdminPhone(phone: string | null | undefined) {
  const normalized = normalizePhone(phone);
  return normalized.length > 0 && configuredAdminPhones().has(normalized);
}

export async function hashPassword(password: string) {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(password: string, stored: string) {
  if (stored.startsWith("$argon2id$")) return argon2.verify(stored, password);
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === candidate.length && crypto.timingSafeEqual(candidate, expected);
}

export function needsPasswordUpgrade(stored: string) {
  return !stored.startsWith("$argon2id$");
}

export async function upgradePasswordHash(userId: number, password: string) {
  run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(password), userId);
}

export async function startSession(userId: number, metadata: { userAgent?: string; ipAddress?: string } = {}) {
  const token = crypto.randomBytes(32).toString("hex");
  const sessionKey = crypto.createHash("sha256").update(token).digest("hex");
  const timestamp = now();
  run(
    "INSERT INTO sessions (token, session_key, user_id, created_at, last_seen_at, user_agent, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)",
    token,
    sessionKey,
    userId,
    timestamp,
    timestamp,
    String(metadata.userAgent ?? "").slice(0, 500),
    String(metadata.ipAddress ?? "").slice(0, 100),
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function recordLoginNotification(userId: number, metadata: { userAgent?: string; ipAddress?: string } = {}) {
  const device = String(metadata.userAgent ?? "Unknown device").slice(0, 160);
  const address = String(metadata.ipAddress ?? "Unknown network").slice(0, 80);
  run("INSERT INTO notifications (user_id, actor_id, type, text, created_at) VALUES (?, ?, 'login', ?, ?)", userId, userId, `New login from ${device} (${address}).`, now());
}

export async function startTwoFactorChallenge(userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashBackupCode(token);
  const timestamp = now();
  run("DELETE FROM two_factor_challenges WHERE expires_at < ?", timestamp);
  run("INSERT INTO two_factor_challenges (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", tokenHash, userId, timestamp + 5 * 60_000, timestamp);
  (await cookies()).set(TWO_FACTOR_CHALLENGE_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 300 });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token = ?", token);
  store.delete(SESSION_COOKIE);
  const refresh = store.get(REFRESH_COOKIE)?.value;
  if (refresh) run("UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?", now(), hashBackupCode(refresh));
  store.delete(REFRESH_COOKIE);
}

function jwtSecret() {
  if (process.env.AUTH_JWT_SECRET) return process.env.AUTH_JWT_SECRET;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_JWT_SECRET must be configured in production.");
  return "shalter-cloud-development-jwt-secret";
}

function newRefreshToken(userId: number, familyId = crypto.randomBytes(16).toString("hex")) {
  const token = crypto.randomBytes(32).toString("hex");
  const timestamp = now();
  run("INSERT INTO refresh_tokens (token_hash, family_id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)", hashBackupCode(token), familyId, userId, timestamp, timestamp + REFRESH_MAX_AGE * 1000);
  return token;
}

export async function issueAuthTokens(userId: number) {
  const accessToken = jwt.sign({ sub: String(userId), type: "access" }, jwtSecret(), { expiresIn: "15m" });
  const refreshToken = newRefreshToken(userId);
  (await cookies()).set(REFRESH_COOKIE, refreshToken, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: REFRESH_MAX_AGE });
  return { accessToken };
}

export async function rotateAuthTokens() {
  const store = await cookies();
  const token = store.get(REFRESH_COOKIE)?.value;
  if (!token) throw new HttpError(401, "Refresh token is missing.");
  const row = get<{ user_id: number; family_id: string; expires_at: number; revoked_at: number | null }>("SELECT user_id, family_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = ?", hashBackupCode(token));
  if (!row || row.revoked_at || row.expires_at < now()) throw new HttpError(401, "Refresh token is invalid or expired.");
  run("UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?", now(), hashBackupCode(token));
  const replacement = newRefreshToken(row.user_id, row.family_id);
  store.set(REFRESH_COOKIE, replacement, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: REFRESH_MAX_AGE });
  return { accessToken: jwt.sign({ sub: String(row.user_id), type: "access" }, jwtSecret(), { expiresIn: "15m" }) };
}

export async function currentUser(): Promise<UserRow | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const timestamp = now();
  run("DELETE FROM sessions WHERE created_at < ?", timestamp - SESSION_MAX_AGE * 1000);
  run("UPDATE sessions SET last_seen_at = ? WHERE token = ?", timestamp, token);
  const user = get<UserRow>(
    `SELECT u.id, u.username, u.email, u.phone, u.email_verified, u.phone_verified, u.name, u.bio, u.website, u.avatar, u.verified, u.role, u.is_private, u.created_at
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND u.deactivated_at IS NULL`,
    token,
  );
  if (!user) return null;
  if (user.role === "user" && isConfiguredAdminPhone(user.phone)) {
    run("UPDATE users SET role = 'admin' WHERE id = ? AND role = 'user'", user.id);
    user.role = "admin";
  }
  return user;
}

export async function listSessions(userId: number) {
  const store = await cookies();
  const currentToken = store.get(SESSION_COOKIE)?.value ?? "";
  return all<{
    session_key: string;
    created_at: number;
    last_seen_at: number;
    user_agent: string;
    ip_address: string;
    is_current: number;
  }>(
    `SELECT session_key, created_at, last_seen_at, user_agent, ip_address,
       CASE WHEN token = ? THEN 1 ELSE 0 END AS is_current
     FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC`,
    currentToken,
    userId,
  );
}

export async function revokeSession(userId: number, sessionKey: string) {
  const store = await cookies();
  const currentToken = store.get(SESSION_COOKIE)?.value ?? "";
  const current = get<{ token: string }>("SELECT token FROM sessions WHERE user_id = ? AND session_key = ?", userId, sessionKey);
  if (!current) throw new HttpError(404, "Session not found.");
  run("DELETE FROM sessions WHERE user_id = ? AND session_key = ?", userId, sessionKey);
  if (current.token === currentToken) store.delete(SESSION_COOKIE);
}

export async function revokeOtherSessions(userId: number) {
  const store = await cookies();
  const currentToken = store.get(SESSION_COOKIE)?.value ?? "";
  run("DELETE FROM sessions WHERE user_id = ? AND token != ?", userId, currentToken);
}

export async function requireUser(): Promise<UserRow> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "You need to log in.");
  return user;
}

export const USERNAME_RE = /^[a-z0-9._]{1,30}$/;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function validatePassword(value: string) {
  return value.length >= 8 && value.length <= 128;
}


export function enforceAuthRateLimit(scope: "login" | "signup", key: string) {
  const result = consumeAuthLimit(scope, key);
  if (!result.allowed) throw new HttpError(429, `Too many ${scope} attempts. Try again in ${result.retryAfterSeconds} seconds.`);
}

function consumeAuthLimit(scope: "login" | "signup", key: string) {
  return consumeRateLimit(db(), `auth:${scope}`, key, scope === "login" ? 10 : 5, scope === "login" ? 15 * 60_000 : 60 * 60_000);
}
