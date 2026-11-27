import { route, HttpError } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { queryPosts } from "@/lib/server/queries";
import { userIdByUsername } from "@/lib/server/users";
import { get } from "@/lib/server/db";

// ?tab=posts (everything) | reels | saved | reposts (only for yourself)
export const GET = route(async (req, { params }: { params: Promise<{ username: string }> }) => {
  const me = await requireUser();
  const id = userIdByUsername((await params).username);
  const tab = new URL(req.url).searchParams.get("tab") ?? "posts";
  const owner = get<{ is_private: number }>("SELECT is_private FROM users WHERE id = ?", id)!;
  const canView = id === me.id || !owner.is_private || !!get("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?", me.id, id);
  if (!canView) return { posts: [], private: true };

  if (tab === "saved") {
    if (id !== me.id) throw new HttpError(403, "Only you can see what you've saved.");
    return {
      posts: queryPosts(
        me.id,
        "p.id IN (SELECT post_id FROM saves WHERE user_id = ?)",
        [me.id],
        "ORDER BY (SELECT created_at FROM saves WHERE user_id = :viewer AND post_id = p.id) DESC",
      ),
    };
  }
  if (tab === "reposts") {
    if (id !== me.id) throw new HttpError(403, "Only you can see your reposts.");
    return { posts: queryPosts(me.id, "p.id IN (SELECT post_id FROM reposts WHERE user_id = ?)", [me.id], "ORDER BY (SELECT created_at FROM reposts WHERE user_id = :viewer AND post_id = p.id) DESC") };
  }
  const where = tab === "reels"
    ? "p.user_id = ? AND p.type = 'reel'"
    : tab === "tagged"
      ? "p.id IN (SELECT post_id FROM post_tags WHERE user_id = ? AND status = 'approved')"
      : "p.user_id = ?";
  return { posts: queryPosts(me.id, where, [id], "ORDER BY EXISTS (SELECT 1 FROM pinned_posts pp WHERE pp.post_id = p.id) DESC, p.id DESC") };
});
