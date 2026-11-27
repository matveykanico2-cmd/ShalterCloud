import { route, intParam } from "@/lib/server/http";
import { run } from "@/lib/server/db";

export const POST = route(async (_req, { params }: { params: Promise<{ id: string }> }) => {
  run("UPDATE feed_ads SET clicks = clicks + 1 WHERE id = ? AND active = 1", intParam((await params).id));
  return { recorded: true };
});
