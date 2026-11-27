import { route, jsonBody } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { all, run, now } from "@/lib/server/db";
import { queryPosts, queryUsers } from "@/lib/server/queries";

export const GET = route(async (req) => {
  const me = await requireUser();
  const params = new URL(req.url).searchParams;
  const raw = (params.get("q") ?? "").trim();
  const q = raw.replace(/^[@#]/, "");
  const kind = params.get("type") ?? "all";
  if (!q) return { users: [], posts: [], reels: [], hashtags: [], locations: [], music: [], history: all("SELECT query, kind, created_at AS createdAt FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", me.id) };
  const like = `%${q.replace(/[%_\\]/g, (c) => "\\" + c)}%`;
  run("INSERT INTO search_history (user_id, query, kind, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, query, kind) DO UPDATE SET created_at = excluded.created_at", me.id, q.toLowerCase(), kind, now());
  const posts = kind === "users" ? [] : queryPosts(me.id, "(p.caption LIKE ? ESCAPE '\\' OR p.location LIKE ? ESCAPE '\\' OR p.id IN (SELECT pt.post_id FROM post_tags pt JOIN users tu ON tu.id = pt.user_id WHERE pt.status = 'approved' AND tu.username LIKE ? ESCAPE '\\'))", [like, like, like], "ORDER BY p.created_at DESC LIMIT 30");
  const hashtagCounts = new Map<string, number>();
  for (const row of all<{ caption: string }>("SELECT caption FROM posts WHERE caption LIKE ?", `%#${q}%`)) {
    for (const tag of row.caption.match(/#[\p{L}\p{N}_]+/gu) ?? []) { const key = tag.slice(1).toLowerCase(); if (key.includes(q.toLowerCase())) hashtagCounts.set(key, (hashtagCounts.get(key) ?? 0) + 1); }
  }
  const hashtags = [...hashtagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([tag, count]) => ({ tag, count }));
  const locations = all<{ location: string; count: number }>("SELECT location, COUNT(*) AS count FROM posts WHERE location LIKE ? GROUP BY location ORDER BY count DESC LIMIT 20", like);
  const music = all("SELECT DISTINCT title, artist, url FROM post_music WHERE title LIKE ? OR artist LIKE ? LIMIT 20", like, like);
  return {
    users: kind === "posts" || kind === "reels" || kind === "music" ? [] : queryUsers(
      me.id,
      `FROM users u WHERE u.username LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\'
       ORDER BY (u.username LIKE ? ESCAPE '\\') DESC,
         (SELECT COUNT(*) FROM follows WHERE following_id = u.id) DESC LIMIT 30`,
      [like, like, `${like.slice(1)}`],
    ),
    posts: kind === "reels" ? [] : posts.filter((post) => post.type === "post"),
    reels: kind === "posts" ? [] : posts.filter((post) => post.type === "reel"),
    hashtags,
    locations,
    music,
    history: all("SELECT query, kind, created_at AS createdAt FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", me.id),
  };
});

export const DELETE = route(async () => { const me = await requireUser(); run("DELETE FROM search_history WHERE user_id = ?", me.id); return { cleared: true }; });
export const POST = route(async (req) => { const me = await requireUser(); const body = await jsonBody<{ resetRecommendations?: boolean }>(req); if (body.resetRecommendations) run("INSERT INTO explore_preferences (user_id, reset_at) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET reset_at = excluded.reset_at", me.id, now()); return { reset: !!body.resetRecommendations }; });
