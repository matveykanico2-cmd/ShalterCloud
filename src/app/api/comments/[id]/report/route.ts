import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  const commentId = intParam((await params).id);
  if (!get("SELECT 1 FROM comments WHERE id = ?", commentId)) throw new HttpError(404, "Comment not found.");
  const body = await jsonBody<{ reason: string; details?: string }>(req);
  const reason = String(body.reason ?? "").trim().slice(0, 100);
  if (!reason) throw new HttpError(400, "Choose a report reason.");
  run("INSERT OR IGNORE INTO reports (reporter_id, target_type, target_id, reason, details, created_at) VALUES (?, 'comment', ?, ?, ?, ?)", me.id, commentId, reason, String(body.details ?? "").slice(0, 1000), now());
});
