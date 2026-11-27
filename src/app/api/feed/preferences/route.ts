import { route, jsonBody, HttpError, intParam } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const POST = route(async (req) => {
  const me = await requireUser();
  const body = await jsonBody<{ postId: number; action: string }>(req);
  const postId = intParam(String(body.postId), "postId");
  const action = String(body.action ?? "");
  if (!get("SELECT 1 FROM posts WHERE id = ? AND archived_at IS NULL", postId)) throw new HttpError(404, "Post not found.");
  if (action === "hide") {
    run("INSERT OR IGNORE INTO hidden_posts (user_id, post_id, created_at) VALUES (?, ?, ?)", me.id, postId, now());
    return { ok: true, preference: "hidden" };
  }
  if (action !== "interested" && action !== "not_interested") throw new HttpError(400, "Invalid feed preference.");
  run("INSERT INTO feed_preferences (user_id, post_id, preference, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, post_id) DO UPDATE SET preference = excluded.preference, created_at = excluded.created_at", me.id, postId, action, now());
  return { ok: true, preference: action };
});

export const DELETE = route(async (req) => {
  const me = await requireUser();
  const postId = intParam(new URL(req.url).searchParams.get("postId"), "postId");
  run("DELETE FROM hidden_posts WHERE user_id = ? AND post_id = ?", me.id, postId);
  run("DELETE FROM feed_preferences WHERE user_id = ? AND post_id = ?", me.id, postId);
});
