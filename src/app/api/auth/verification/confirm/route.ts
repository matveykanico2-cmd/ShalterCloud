import { route, jsonBody, HttpError } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { hashVerificationToken, verificationTokenRow } from "@/lib/server/verification";

export const POST = route(async (req) => {
  const token = String((await jsonBody<{ token: string }>(req)).token ?? "").trim();
  const row = verificationTokenRow(token);
  if (!row || row.used_at || row.expires_at < now()) throw new HttpError(400, "This verification token is invalid or expired.");
  if (row.channel !== "email" && row.channel !== "phone") throw new HttpError(400, "This verification token is invalid.");
  run(`UPDATE users SET ${row.channel}_verified = 1 WHERE id = ?`, row.user_id);
  run("UPDATE verification_tokens SET used_at = ? WHERE token_hash = ?", now(), hashVerificationToken(token));
  return { ok: true, channel: row.channel };
});
