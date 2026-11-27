import "server-only";
import crypto from "node:crypto";
import { get, run, now } from "./db";
import { HttpError } from "./http";

const RESET_TTL_MS = 30 * 60_000;

export function hashResetToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function createResetToken(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const timestamp = now();
  run("DELETE FROM password_reset_tokens WHERE user_id = ? OR expires_at < ?", userId, timestamp);
  run(
    "INSERT INTO password_reset_tokens (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    hashResetToken(token),
    userId,
    timestamp,
    timestamp + RESET_TTL_MS,
  );
  return { token, expiresAt: timestamp + RESET_TTL_MS };
}

export function resetUrl(req: Request, token: string) {
  return new URL(`/accounts/password/reset?token=${encodeURIComponent(token)}`, req.url).toString();
}

export async function deliverPasswordReset(req: Request, details: { email: string; username: string; token: string; expiresAt: number }) {
  const webhook = process.env.PASSWORD_RESET_WEBHOOK_URL;
  const payload = { ...details, resetUrl: resetUrl(req, details.token) };
  if (webhook) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    if (!response.ok) throw new HttpError(502, "The password recovery provider could not accept the message.");
    return { delivered: true as const };
  }
  if (process.env.NODE_ENV !== "production" && process.env.AUTH_EXPOSE_DEV_TOKENS === "1") {
    return { delivered: false as const, devToken: details.token, resetUrl: payload.resetUrl };
  }
  throw new HttpError(503, "Password recovery is not configured. Set PASSWORD_RESET_WEBHOOK_URL.");
}

export function resetTokenRow(token: string) {
  return get<{ user_id: number; expires_at: number; used_at: number | null }>(
    "SELECT user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?",
    hashResetToken(token),
  );
}
