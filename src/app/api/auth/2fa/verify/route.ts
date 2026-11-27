import { route, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { issueAuthTokens, recordLoginNotification, startSession, TWO_FACTOR_CHALLENGE_COOKIE } from "@/lib/server/auth";
import { requestClientKey } from "@/lib/server/http";
import { hashBackupCode, verifyTotp } from "@/lib/security/totp";
import { cookies } from "next/headers";

export const POST = route(async (req) => {
  const code = String((await jsonBody<{ code: string }>(req)).code ?? "").trim();
  const token = (await cookies()).get(TWO_FACTOR_CHALLENGE_COOKIE)?.value;
  if (!token || !code) throw new HttpError(401, "Two-factor verification is required.");
  const tokenHash = hashBackupCode(token);
  const challenge = get<{ user_id: number; expires_at: number }>("SELECT user_id, expires_at FROM two_factor_challenges WHERE token_hash = ?", tokenHash);
  if (!challenge || challenge.expires_at < now()) throw new HttpError(401, "This two-factor challenge has expired.");
  const user = get<{ two_factor_secret: string | null; backup_codes: string }>("SELECT two_factor_secret, backup_codes FROM users WHERE id = ?", challenge.user_id);
  const validTotp = !!user?.two_factor_secret && verifyTotp(user.two_factor_secret, code);
  let validBackup = false;
  if (!validTotp && user) {
    const codes = JSON.parse(user.backup_codes) as string[];
    const hash = hashBackupCode(code);
    validBackup = codes.includes(hash);
    if (validBackup) run("UPDATE users SET backup_codes = ? WHERE id = ?", JSON.stringify(codes.filter((item) => item !== hash)), challenge.user_id);
  }
  if (!validTotp && !validBackup) throw new HttpError(401, "That two-factor code is not valid.");
  run("DELETE FROM two_factor_challenges WHERE token_hash = ?", tokenHash);
  (await cookies()).delete(TWO_FACTOR_CHALLENGE_COOKIE);
  const metadata = { userAgent: req.headers.get("user-agent") ?? "", ipAddress: requestClientKey(req) };
  await startSession(challenge.user_id, metadata);
  recordLoginNotification(challenge.user_id, metadata);
  return { ok: true, ...(await issueAuthTokens(challenge.user_id)) };
});
