import { HttpError } from "./http";
import { isConfiguredAdminPhone, requireUser, type UserRow } from "./auth";

export function configuredAdminIds() {
  return new Set((process.env.SHALTER_ADMIN_USER_IDS ?? "").split(",").map((value) => Number(value.trim())).filter((value) => Number.isInteger(value) && value > 0));
}

export function isAdmin(userId: number, role?: UserRow["role"], phone?: string | null) {
  return configuredAdminIds().has(userId) || isConfiguredAdminPhone(phone) || role === "moderator" || role === "admin" || role === "superadmin";
}

export async function requireAdmin(): Promise<UserRow> {
  const user = await requireUser();
  if (!isAdmin(user.id, user.role, user.phone)) throw new HttpError(403, "Administrator access is required.");
  return user;
}
