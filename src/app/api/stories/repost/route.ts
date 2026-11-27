import { route, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
const DAY = 24 * 60 * 60 * 1000;
export const POST = route(async (req) => { const me = await requireUser(); const { postId } = await jsonBody<{ postId: number }>(req); const post = get<{ url: string; kind: "image" | "video" }>("SELECT url, kind FROM post_media WHERE post_id = ? ORDER BY position LIMIT 1", Number(postId)); if (!post) throw new HttpError(404, "Post media not found."); const t = now(); const result = run("INSERT INTO stories (user_id, url, kind, text, metadata_json, audience, created_at, expires_at) VALUES (?, ?, ?, '', ?, 'followers', ?, ?)", me.id, post.url, post.kind, JSON.stringify({ repostPostId: Number(postId) }), t, t + DAY); return { id: result.id }; });
