import { route, jsonBody, HttpError, requestClientKey } from "@/lib/server/http";
import { db, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { createVerificationToken, deliverVerification, hashVerificationToken, type VerificationChannel } from "@/lib/server/verification";

export const POST = route(async (req) => {
  const user = await requireUser();
  const channel = String((await jsonBody<{ channel: string }>(req)).channel ?? "") as VerificationChannel;
  if (channel !== "email" && channel !== "phone") throw new HttpError(400, "Choose email or phone verification.");
  const destination = get<{ value: string | null }>(`SELECT ${channel} AS value FROM users WHERE id = ?`, user.id)?.value;
  if (!destination) throw new HttpError(400, `Add a ${channel} before requesting verification.`);
  const alreadyVerified = get<{ verified: number }>(`SELECT ${channel}_verified AS verified FROM users WHERE id = ?`, user.id)?.verified;
  if (alreadyVerified) return { ok: true, alreadyVerified: true };
  const limit = consumeRateLimit(db(), "verification", `${requestClientKey(req)}:${user.id}:${channel}`, 5, 15 * 60_000, now());
  if (!limit.allowed) throw new HttpError(429, `Too many verification attempts. Try again in ${limit.retryAfterSeconds} seconds.`);
  const created = createVerificationToken(user.id, channel, destination);
  try {
    const delivery = await deliverVerification(req, { userId: user.id, channel, destination, token: created.token, expiresAt: created.expiresAt });
    return { ok: true, ...(delivery.devToken ? { devToken: delivery.devToken, confirmUrl: delivery.confirmUrl } : {}) };
  } catch (error) {
    run("DELETE FROM verification_tokens WHERE token_hash = ?", hashVerificationToken(created.token));
    throw error;
  }
});
