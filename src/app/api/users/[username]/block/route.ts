import { route, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ username: string }> };
function idFor(username: string) { return get<{ id: number }>("SELECT id FROM users WHERE username = ?", username)?.id; }

export const GET = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = idFor(decodeURIComponent((await params).username));
  return { blocked: !!id && !!get("SELECT 1 FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?", me.id, id) };
});

export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = idFor(decodeURIComponent((await params).username));
  if (!id || id === me.id) throw new HttpError(400, "This account cannot be blocked.");
  run("INSERT OR IGNORE INTO blocked_users (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)", me.id, id, now());
  run("DELETE FROM follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)", me.id, id, id, me.id);
  run("DELETE FROM follow_requests WHERE (requester_id = ? AND target_id = ?) OR (requester_id = ? AND target_id = ?)", me.id, id, id, me.id);
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = idFor(decodeURIComponent((await params).username));
  if (id) run("DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?", me.id, id);
});
