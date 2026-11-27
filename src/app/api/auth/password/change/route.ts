import { route, jsonBody, HttpError } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { hashPassword, requireUser, revokeOtherSessions, validatePassword, verifyPassword } from "@/lib/server/auth";

export const POST = route(async (req) => {
  const me = await requireUser();
  const body = await jsonBody<{ currentPassword: string; newPassword: string }>(req);
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");
  if (!validatePassword(currentPassword) || !validatePassword(newPassword)) {
    throw new HttpError(400, "Passwords must be between 8 and 128 characters long.");
  }
  if (currentPassword === newPassword) throw new HttpError(400, "Choose a different new password.");
  const row = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", me.id);
  if (!row || !(await verifyPassword(currentPassword, row.password_hash))) throw new HttpError(401, "Your current password is incorrect.");
  run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(newPassword), me.id);
  await revokeOtherSessions(me.id);
});
