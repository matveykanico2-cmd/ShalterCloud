import { route, jsonBody, requestClientKey, HttpError } from "@/lib/server/http";
import { db, get, run, now } from "@/lib/server/db";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { createResetToken, deliverPasswordReset, hashResetToken } from "@/lib/server/password-recovery";

export const POST = route(async (req) => {
  const email = String((await jsonBody<{ email: string }>(req)).email ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  const clientKey = requestClientKey(req);
  const limit = consumeRateLimit(db(), "password-reset", `${clientKey}:${email}`, 5, 15 * 60_000, now());
  if (!limit.allowed) throw new HttpError(429, `Too many recovery attempts. Try again in ${limit.retryAfterSeconds} seconds.`);

  const user = get<{ id: number; username: string; email: string }>(
    "SELECT id, username, email FROM users WHERE email = ? AND deactivated_at IS NULL",
    email,
  );
  if (!user) return { ok: true };

  const reset = createResetToken(user.id);
  try {
    const delivery = await deliverPasswordReset(req, { email: user.email, username: user.username, token: reset.token, expiresAt: reset.expiresAt });
    return { ok: true, ...(delivery.devToken ? { devToken: delivery.devToken, resetUrl: delivery.resetUrl } : {}) };
  } catch (error) {
    run("DELETE FROM password_reset_tokens WHERE token_hash = ?", hashResetToken(reset.token));
    throw error;
  }
});
