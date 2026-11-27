import { route, jsonBody } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return { posts: all("SELECT post_id AS postId, created_at AS createdAt FROM reposts WHERE user_id = ? ORDER BY created_at DESC", me.id) }; });
export const POST = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ postId: number }>(req); run("INSERT OR IGNORE INTO reposts (user_id, post_id, created_at) SELECT ?, id, ? FROM posts WHERE id = ?", me.id, now(), Number(b.postId)); return { reposted: true }; });
export const DELETE = route(async (req) => { const me = await requireUser(); const id = Number(new URL(req.url).searchParams.get("postId")); run("DELETE FROM reposts WHERE user_id = ? AND post_id = ?", me.id, id); return { reposted: false }; });
