import { route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { queryPosts } from "@/lib/server/queries";

export const GET = route(async () => {
  const me = await requireUser();
  return {
    posts: queryPosts(me.id, "p.user_id = ? AND p.archived_at IS NOT NULL", [me.id], "ORDER BY p.archived_at DESC", { includeArchived: true }),
  };
});
