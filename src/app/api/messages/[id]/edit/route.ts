import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const PATCH = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const text = String((await jsonBody<{ text: string }>(req)).text ?? "").trim().slice(0, 5000);
  if (!text) throw new HttpError(400, "Message cannot be empty.");
  const result = run("UPDATE messages SET text = ?, edited_at = ? WHERE id = ? AND sender_id = ? AND kind = 'text'", text, now(), id, me.id);
  if (!result.changes) throw new HttpError(404, "Message not found.");
  return { edited: true };
});
