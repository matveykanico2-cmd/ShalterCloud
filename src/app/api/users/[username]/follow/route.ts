import { route, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { notify, unnotify } from "@/lib/server/queries";
import { userIdByUsername } from "@/lib/server/users";

type Ctx = { params: Promise<{ username: string }> };

export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const target = userIdByUsername((await params).username);
  if (target === me.id) throw new HttpError(400, "You can't follow yourself.");
  if (get("SELECT 1 FROM blocked_users WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)", me.id, target, target, me.id)) throw new HttpError(403, "You cannot follow this account.");
  const targetUser = get<{ is_private: number }>("SELECT is_private FROM users WHERE id = ?", target)!;
  if (targetUser.is_private && !get("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?", me.id, target)) {
    const timestamp = now();
    run(
      `INSERT INTO follow_requests (requester_id, target_id, status, created_at, updated_at) VALUES (?, ?, 'pending', ?, ?)
       ON CONFLICT(requester_id, target_id) DO UPDATE SET status = 'pending', updated_at = excluded.updated_at`,
      me.id,
      target,
      timestamp,
      timestamp,
    );
    notify(target, me.id, "follow");
    return { requested: true };
  }
  const { changes } = run(
    "INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)",
    me.id,
    target,
    now(),
  );
  if (changes) notify(target, me.id, "follow");
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const target = userIdByUsername((await params).username);
  run("DELETE FROM follows WHERE follower_id = ? AND following_id = ?", me.id, target);
  run("DELETE FROM follow_requests WHERE requester_id = ? AND target_id = ?", me.id, target);
  unnotify(target, me.id, "follow");
});
