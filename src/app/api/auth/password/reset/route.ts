import { route, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { hashPassword, validatePassword } from "@/lib/server/auth";
import { hashResetToken } from "@/lib/server/password-recovery";
import { cookies } from "next/headers";

export const POST = route(async (req) => {
  const body = await jsonBody<{ token: string; password: string }>(req);
  const token = String(body.token ?? "").trim();
  const password = String(body.password ?? "");
  if (!token || !validatePassword(password)) throw new HttpError(400, "Use a valid recovery link and a password of 8–128 characters.");
  const row = get<{ user_id: number; expires_at: number; used_at: number | null }>(
    "SELECT user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?",
    hashResetToken(token),
  );
  if (!row || row.used_at || row.expires_at < now()) throw new HttpError(400, "This password recovery link is invalid or expired.");

  const passwordHash = await hashPassword(password);
  const timestamp = now();
  run("UPDATE users SET password_hash = ?, deactivated_at = NULL WHERE id = ?", passwordHash, row.user_id);
  run("UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?", timestamp, hashResetToken(token));
  run("DELETE FROM sessions WHERE user_id = ?", row.user_id);
  run("UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL", timestamp, row.user_id);
  const store = await cookies();
  store.delete("sg_session");
  store.delete("sg_refresh");
  return { ok: true };
});
