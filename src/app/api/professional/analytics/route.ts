import { route, jsonBody } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return { summary: all("SELECT kind, COUNT(*) AS count FROM analytics_events WHERE owner_id = ? GROUP BY kind ORDER BY count DESC", me.id), posts: all("SELECT p.id, p.caption, COUNT(a.id) AS events FROM posts p LEFT JOIN analytics_events a ON a.post_id = p.id WHERE p.user_id = ? GROUP BY p.id ORDER BY events DESC LIMIT 100", me.id) }; });
export const POST = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ kind?: string; postId?: number }>(req); const kind = String(b.kind ?? "view").slice(0, 40); run("INSERT INTO analytics_events (owner_id, actor_id, post_id, kind, created_at) VALUES (?, ?, ?, ?, ?)", me.id, me.id, b.postId ?? null, kind, now()); return { recorded: true }; });
