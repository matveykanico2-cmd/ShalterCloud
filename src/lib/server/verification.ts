import "server-only";
import crypto from "node:crypto";
import { get, run, now } from "./db";
import { HttpError } from "./http";

export type VerificationChannel = "email" | "phone";
const TOKEN_TTL_MS = 30 * 60_000;

export function hashVerificationToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function createVerificationToken(userId: number, channel: VerificationChannel, destination: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const timestamp = now();
  run("DELETE FROM verification_tokens WHERE user_id = ? AND channel = ?", userId, channel);
  run(
    "INSERT INTO verification_tokens (token_hash, user_id, channel, destination, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)",
    hashVerificationToken(token),
    userId,
    channel,
    destination,
    timestamp,
    timestamp + TOKEN_TTL_MS,
  );
  return { token, expiresAt: timestamp + TOKEN_TTL_MS };
}

export async function deliverVerification(req: Request, details: { userId: number; channel: VerificationChannel; destination: string; token: string; expiresAt: number }) {
  const webhook = details.channel === "email" ? process.env.EMAIL_VERIFICATION_WEBHOOK_URL : process.env.PHONE_VERIFICATION_WEBHOOK_URL;
  const confirmUrl = new URL(`/api/auth/verification/confirm?token=${encodeURIComponent(details.token)}`, req.url).toString();
  if (webhook) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...details, confirmUrl }),
      cache: "no-store",
    });
    if (!response.ok) throw new HttpError(502, "The verification provider could not accept the message.");
    return { delivered: true as const };
  }
  if (process.env.NODE_ENV !== "production" && process.env.AUTH_EXPOSE_DEV_TOKENS === "1") {
    return { delivered: false as const, devToken: details.token, confirmUrl };
  }
  throw new HttpError(503, `${details.channel === "email" ? "Email" : "SMS"} verification is not configured.`);
}

export function verificationTokenRow(token: string) {
  return get<{ user_id: number; channel: VerificationChannel; expires_at: number; used_at: number | null }>(
    "SELECT user_id, channel, expires_at, used_at FROM verification_tokens WHERE token_hash = ?",
    hashVerificationToken(token),
  );
}
