import { route, jsonBody, HttpError, requestClientKey } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { EMAIL_RE, enforceAuthRateLimit, hashPassword, issueAuthTokens, normalizeEmail, startSession, USERNAME_RE, validatePassword } from "@/lib/server/auth";

export const POST = route(async (req) => {
  const body = await jsonBody<{ email: string; phone?: string; name: string; username: string; password: string }>(req);
  const email = normalizeEmail(String(body.email ?? ""));
  const phone = String(body.phone ?? "").trim();
  const name = String(body.name ?? "").trim();
  const username = String(body.username ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (phone && !/^\+?[1-9]\d{7,14}$/.test(phone)) throw new HttpError(400, "Enter a valid phone number in international format.");
  if (!USERNAME_RE.test(username))
    throw new HttpError(400, "Usernames can only use letters, numbers, underscores and periods.");
  if (!validatePassword(password)) throw new HttpError(400, "Create a password from 8 to 128 characters long.");
  enforceAuthRateLimit("signup", requestClientKey(req));
  if (get("SELECT 1 FROM users WHERE username = ?", username))
    throw new HttpError(409, "This username isn't available. Please try another.");
  if (get("SELECT 1 FROM users WHERE email = ?", email))
    throw new HttpError(409, "Another account is using the same email.");
  if (phone && get("SELECT 1 FROM users WHERE phone = ?", phone)) throw new HttpError(409, "Another account is using the same phone number.");

  const { id } = run(
    "INSERT INTO users (username, email, phone, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    username,
    email,
    phone || null,
    name,
    await hashPassword(password),
    now(),
  );
  await startSession(id, { userAgent: req.headers.get("user-agent") ?? "", ipAddress: requestClientKey(req) });
  return { ok: true, ...(await issueAuthTokens(id)) };
});
