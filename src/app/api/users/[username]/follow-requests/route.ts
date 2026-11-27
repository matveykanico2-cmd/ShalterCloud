import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { userIdByUsername } from "@/lib/server/users";
import { notify } from "@/lib/server/queries";

export const GET = route(async (_req, { params }: { params: Promise<{ username: string }> }) => {
  const me = await requireUser();
  const target = userIdByUsername((await params).username);
  if (target !== me.id) throw new HttpError(403, "Only the account owner can view follow requests.");
  return {
    requests: all<{ id: number; username: string; name: string; avatar: string | null; verified: number; created_at: number }>(
      `SELECT u.id, u.username, u.name, u.avatar, u.verified, r.created_at
       FROM follow_requests r JOIN users u ON u.id = r.requester_id
       WHERE r.target_id = ? AND r.status = 'pending' ORDER BY r.created_at DESC`,
      target,
    ),
  };
});

export const PATCH = route(async (req, { params }: { params: Promise<{ username: string }> }) => {
  const me = await requireUser();
  const target = userIdByUsername((await params).username);
  if (target !== me.id) throw new HttpError(403, "Only the account owner can manage follow requests.");
  const body = await jsonBody<{ requesterId: number; action: "accept" | "reject" }>(req);
  const requesterId = Number(body.requesterId);
  if (!Number.isInteger(requesterId) || (body.action !== "accept" && body.action !== "reject")) throw new HttpError(400, "Invalid follow request decision.");
  if (!get("SELECT 1 FROM follow_requests WHERE requester_id = ? AND target_id = ? AND status = 'pending'", requesterId, target)) {
    throw new HttpError(404, "Follow request not found.");
  }
  const timestamp = now();
  if (body.action === "accept") {
    run("UPDATE follow_requests SET status = 'accepted', updated_at = ? WHERE requester_id = ? AND target_id = ?", timestamp, requesterId, target);
    run("INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)", requesterId, target, timestamp);
    notify(requesterId, target, "follow");
  } else {
    run("UPDATE follow_requests SET status = 'rejected', updated_at = ? WHERE requester_id = ? AND target_id = ?", timestamp, requesterId, target);
  }
});
