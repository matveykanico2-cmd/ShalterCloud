import { route, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const GET = route(async () => {
  const me = await requireUser();
  return {
    verified: !!me.verified,
    request: get<{ id: number; reason: string; status: "pending" | "approved" | "rejected"; created_at: number }>(
      "SELECT id, reason, status, created_at FROM verification_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      me.id,
    ) ?? null,
  };
});

export const POST = route(async (req) => {
  const me = await requireUser();
  if (me.verified) throw new HttpError(400, "This account is already verified.");
  const reason = String((await jsonBody<{ reason: string }>(req)).reason ?? "").trim().slice(0, 1000);
  const existing = get<{ status: string }>("SELECT status FROM verification_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1", me.id);
  if (existing?.status === "pending") throw new HttpError(409, "A verification request is already pending.");
  const result = run("INSERT INTO verification_requests (user_id, reason, status, created_at) VALUES (?, ?, 'pending', ?)", me.id, reason, now());
  return { ok: true, requestId: result.id, status: "pending" };
});
