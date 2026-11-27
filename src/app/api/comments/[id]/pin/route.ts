import { route, intParam, HttpError } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const comment = get<{ post_id: number }>("SELECT post_id FROM comments WHERE id = ?", id);
  if (!comment || !get("SELECT 1 FROM posts WHERE id = ? AND user_id = ?", comment.post_id, me.id)) throw new HttpError(404, "Comment not found.");
  run("UPDATE comments SET pinned = 0 WHERE post_id = ?", comment.post_id);
  run("UPDATE comments SET pinned = 1 WHERE id = ?", id);
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const comment = get<{ post_id: number }>("SELECT post_id FROM comments WHERE id = ?", id);
  if (!comment || !get("SELECT 1 FROM posts WHERE id = ? AND user_id = ?", comment.post_id, me.id)) throw new HttpError(404, "Comment not found.");
  run("UPDATE comments SET pinned = 0 WHERE id = ?", id);
});
