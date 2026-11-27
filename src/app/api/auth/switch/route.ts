import { route, jsonBody, HttpError, requestClientKey } from "@/lib/server/http";
import { get } from "@/lib/server/db";
import {
  enforceAuthRateLimit,
  issueAuthTokens,
  needsPasswordUpgrade,
  requireUser,
  recordLoginNotification,
  startSession,
  startTwoFactorChallenge,
  upgradePasswordHash,
  validatePassword,
  verifyPassword,
} from "@/lib/server/auth";

/** Switches the active browser session to another account after re-authentication. */
export const POST = route(async (req) => {
  await requireUser();
  const body = await jsonBody<{ login: string; password: string }>(req);
  const login = String(body.login ?? "").trim();
  const password = String(body.password ?? "");
  if (!login || !validatePassword(password)) throw new HttpError(400, "Enter the account username, email, or phone and a valid password.");

  enforceAuthRateLimit("login", requestClientKey(req));
  enforceAuthRateLimit("login", `switch:${login.toLowerCase()}`);
  const user = get<{ id: number; password_hash: string; two_factor_enabled: number }>(
    "SELECT id, password_hash, two_factor_enabled FROM users WHERE (username = ? OR email = ? OR phone = ?) AND deactivated_at IS NULL",
    login,
    login,
    login,
  );
  if (!user || !(await verifyPassword(password, user.password_hash))) throw new HttpError(401, "The account credentials are incorrect.");
  if (needsPasswordUpgrade(user.password_hash)) await upgradePasswordHash(user.id, password);
  if (user.two_factor_enabled) {
    await startTwoFactorChallenge(user.id);
    return { requiresTwoFactor: true };
  }
  const metadata = { userAgent: req.headers.get("user-agent") ?? "", ipAddress: requestClientKey(req) };
  await startSession(user.id, metadata);
  recordLoginNotification(user.id, metadata);
  return { ok: true, ...(await issueAuthTokens(user.id)) };
});
