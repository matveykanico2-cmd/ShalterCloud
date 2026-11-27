import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/admin";

export const GET = route(async () => {
  await requireAdmin();
  return {
    requests: all<{ id: number; user_id: number; username: string; name: string; email: string; reason: string; status: string; created_at: number }>(
      `SELECT r.id, r.user_id, u.username, u.name, u.email, r.reason, r.status, r.created_at
       FROM verification_requests r JOIN users u ON u.id = r.user_id
       WHERE r.status = 'pending' ORDER BY r.created_at ASC`,
    ),
  };
});

export const PATCH = route(async (req) => {
  const admin = await requireAdmin();
  const body = await jsonBody<{ requestId: number; action: string }>(req);
  const requestId = Number(body.requestId);
  const action = String(body.action ?? "");
  if (!Number.isInteger(requestId) || requestId <= 0 || (action !== "approve" && action !== "reject")) throw new HttpError(400, "Invalid verification decision.");
  const request = get<{ user_id: number; status: string }>("SELECT user_id, status FROM verification_requests WHERE id = ?", requestId);
  if (!request) throw new HttpError(404, "Verification request not found.");
  if (request.status !== "pending") throw new HttpError(409, "This request has already been reviewed.");
  const status = action === "approve" ? "approved" : "rejected";
  run("UPDATE verification_requests SET status = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?", status, now(), admin.id, requestId);
  if (action === "approve") run("UPDATE users SET verified = 1 WHERE id = ?", request.user_id);
  return { ok: true, status };
});
