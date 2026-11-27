import { route, jsonBody, HttpError, requestClientKey } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { enforceAuthRateLimit, issueAuthTokens, needsPasswordUpgrade, recordLoginNotification, startSession, startTwoFactorChallenge, upgradePasswordHash, validatePassword, verifyPassword } from "@/lib/server/auth";

export const POST = route(async (req) => {
  const body = await jsonBody<{ login: string; password: string }>(req);
  const login = String(body.login ?? "").trim();
  const password = String(body.password ?? "");
  if (!login || !validatePassword(password)) throw new HttpError(400, "Enter your username or email and a valid password.");
  enforceAuthRateLimit("login", requestClientKey(req));
  enforceAuthRateLimit("login", login.toLowerCase());
  const user = get<{ id: number; password_hash: string; two_factor_enabled: number; deactivated_at: number | null }>(
    "SELECT id, password_hash, two_factor_enabled, deactivated_at FROM users WHERE username = ? OR email = ? OR phone = ?",
    login,
    login,
    login,
  );
  if (!user)
    throw new HttpError(401, "The username you entered doesn't belong to an account. Please check your username and try again.");
  if (!(await verifyPassword(password, user.password_hash)))
    throw new HttpError(401, "Sorry, your password was incorrect. Please double-check your password.");
  if (needsPasswordUpgrade(user.password_hash)) await upgradePasswordHash(user.id, password);
  if (user.deactivated_at) {
    run("UPDATE users SET deactivated_at = NULL WHERE id = ?", user.id);
  }
  if (user.two_factor_enabled) {
    await startTwoFactorChallenge(user.id);
    return { requiresTwoFactor: true };
  }
  const metadata = { userAgent: req.headers.get("user-agent") ?? "", ipAddress: requestClientKey(req) };
  await startSession(user.id, metadata);
  recordLoginNotification(user.id, metadata);
  return { ok: true, ...(await issueAuthTokens(user.id)) };
});
