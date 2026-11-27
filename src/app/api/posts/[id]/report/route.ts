import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const postId = intParam((await params).id);
  if (!get("SELECT 1 FROM posts WHERE id = ? AND archived_at IS NULL", postId)) throw new HttpError(404, "Post not found.");
  const body = await jsonBody<{ reason: string; details?: string }>(req);
  const reason = String(body.reason ?? "").trim().slice(0, 100);
  if (!reason) throw new HttpError(400, "Choose a report reason.");
  run("INSERT OR IGNORE INTO reports (reporter_id, target_type, target_id, reason, details, created_at) VALUES (?, 'post', ?, ?, ?, ?)", me.id, postId, reason, String(body.details ?? "").slice(0, 1000), now());
});
