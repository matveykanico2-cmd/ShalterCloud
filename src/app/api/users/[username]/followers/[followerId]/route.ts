import { route, intParam, HttpError } from "@/lib/server/http";
import { run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { userIdByUsername } from "@/lib/server/users";

export const DELETE = route(async (_req, { params }: { params: Promise<{ username: string; followerId: string }> }) => {
  const me = await requireUser();
  const profileId = userIdByUsername((await params).username);
  if (profileId !== me.id) throw new HttpError(403, "You can only remove followers from your own account.");
  const followerId = intParam((await params).followerId, "followerId");
  run("DELETE FROM follows WHERE follower_id = ? AND following_id = ?", followerId, me.id);
});
