import { route, intParam, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  if (!get("SELECT 1 FROM posts WHERE id = ? AND user_id = ? AND archived_at IS NULL", id, me.id)) throw new HttpError(404, "Post not found.");
  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM pinned_posts WHERE user_id = ?", me.id)!.n;
  if (count >= 3 && !get("SELECT 1 FROM pinned_posts WHERE user_id = ? AND post_id = ?", me.id, id)) throw new HttpError(400, "You can pin up to 3 posts.");
  run("INSERT OR IGNORE INTO pinned_posts (user_id, post_id, position, created_at) VALUES (?, ?, ?, ?)", me.id, id, count, now());
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  if (!run("DELETE FROM pinned_posts WHERE user_id = ? AND post_id = ?", me.id, id).changes) throw new HttpError(404, "Pinned post not found.");
});
