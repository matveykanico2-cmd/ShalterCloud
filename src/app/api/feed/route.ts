import { route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { all, run, now } from "@/lib/server/db";
import { queryPosts } from "@/lib/server/queries";

const PAGE = 8;

function activeAds() {
  const t = now();
  const ads = all<{ id: number; title: string; body: string; imageUrl: string | null; targetUrl: string; impressions: number }>("SELECT id, title, body, image_url AS imageUrl, target_url AS targetUrl, impressions FROM feed_ads WHERE active = 1 AND (starts_at IS NULL OR starts_at <= ?) AND (ends_at IS NULL OR ends_at > ?) ORDER BY id DESC LIMIT 2", t, t);
  for (const ad of ads) run("UPDATE feed_ads SET impressions = impressions + 1 WHERE id = ?", ad.id);
  return ads;
}

// Deterministic 32-bit hash of (id, seed): same seed -> same shuffle, so offset paging is stable.
function rank(id: number, seed: number) {
  let h = Math.imul(id ^ seed, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  return (h ^ (h >>> 13)) >>> 0;
}

// Supports a chronological subscription feed with an opaque cursor and a recommendation feed.
export const GET = route(async (req) => {
  const me = await requireUser();
  const q = new URL(req.url).searchParams;
  const mode = q.get("mode") === "following" ? "following" : q.get("mode") === "favorites" ? "favorites" : "for-you";
  const sort = q.get("sort") === "latest" || mode === "following" || mode === "favorites" ? "latest" : "recommended";

  if (sort === "latest") {
    const cursor = q.get("cursor");
    let cursorTime: number | null = null;
    let cursorId: number | null = null;
    if (cursor) {
      const [time, id] = cursor.split(":").map(Number);
      if (!Number.isFinite(time) || !Number.isInteger(id)) return { posts: [], nextCursor: null, hasMore: false };
      cursorTime = time;
      cursorId = id;
    }
    const params: (number | string)[] = [];
    const where = mode === "following"
      ? `(p.user_id = ? OR EXISTS (SELECT 1 FROM follows sf WHERE sf.follower_id = ? AND sf.following_id = p.user_id))`
      : mode === "favorites"
        ? `EXISTS (SELECT 1 FROM favorite_users fu WHERE fu.user_id = ? AND fu.favorite_id = p.user_id)`
      : "1 = 1";
    const personalized = " AND NOT EXISTS (SELECT 1 FROM hidden_posts hp WHERE hp.user_id = ? AND hp.post_id = p.id) AND NOT EXISTS (SELECT 1 FROM feed_preferences fp WHERE fp.user_id = ? AND fp.post_id = p.id AND fp.preference = 'not_interested') AND NOT EXISTS (SELECT 1 FROM muted_users mu WHERE mu.user_id = ? AND mu.muted_user_id = p.user_id) AND NOT EXISTS (SELECT 1 FROM blocked_users bu WHERE (bu.blocker_id = ? AND bu.blocked_id = p.user_id) OR (bu.blocker_id = p.user_id AND bu.blocked_id = ?))";
    if (mode === "following") params.push(me.id, me.id);
    if (mode === "favorites") params.push(me.id);
    params.push(me.id, me.id, me.id, me.id, me.id);
    const cursorWhere = cursorTime === null ? "" : " AND (p.created_at < ? OR (p.created_at = ? AND p.id < ?))";
    if (cursorTime !== null && cursorId !== null) params.push(cursorTime, cursorTime, cursorId);
    const posts = queryPosts(me.id, `${where}${personalized}${cursorWhere}`, params, "ORDER BY p.created_at DESC, p.id DESC LIMIT 9");
    const page = posts.slice(0, PAGE);
    const nextCursor = posts.length > PAGE ? `${page[page.length - 1].createdAt}:${page[page.length - 1].id}` : null;
    return { posts: page, nextCursor, hasMore: !!nextCursor, ads: activeAds() };
  }

  const seed = Math.trunc(Number(q.get("seed"))) || 1;
  const offset = Math.max(0, Math.trunc(Number(q.get("offset"))) || 0);

  // shortcut: shuffles every post id in memory; fine for thousands of posts, move to a stored random key beyond that.
  const order = all<{ id: number; video: number }>(
    `SELECT p.id, EXISTS (SELECT 1 FROM post_media WHERE post_id = p.id AND kind = 'video') AS video FROM posts p`,
  )
    .sort((a, b) => b.video - a.video || rank(a.id, seed) - rank(b.id, seed))
    .map((r) => r.id);
  const pageIds = order.slice(offset, offset + PAGE);
  if (pageIds.length === 0) return { posts: [], hasMore: false };

  const byId = new Map(
    queryPosts(me.id, `p.id IN (${pageIds.map(() => "?").join(",")}) AND NOT EXISTS (SELECT 1 FROM hidden_posts hp WHERE hp.user_id = ? AND hp.post_id = p.id) AND NOT EXISTS (SELECT 1 FROM feed_preferences fp WHERE fp.user_id = ? AND fp.post_id = p.id AND fp.preference = 'not_interested') AND NOT EXISTS (SELECT 1 FROM muted_users mu WHERE mu.user_id = ? AND mu.muted_user_id = p.user_id) AND NOT EXISTS (SELECT 1 FROM blocked_users bu WHERE (bu.blocker_id = ? AND bu.blocked_id = p.user_id) OR (bu.blocker_id = p.user_id AND bu.blocked_id = ?))`, [...pageIds, me.id, me.id, me.id, me.id, me.id], "").map((p) => [p.id, p]),
  );
  const posts = pageIds.map((id) => byId.get(id)!).filter(Boolean);
  return { posts, hasMore: offset + PAGE < order.length, ads: activeAds() };
});
