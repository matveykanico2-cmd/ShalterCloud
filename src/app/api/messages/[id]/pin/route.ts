import { route, intParam } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const POST = route(async (_req, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(); const id = intParam((await params).id);
  if (!get("SELECT 1 FROM messages m JOIN conversation_members cm ON cm.conversation_id = m.conversation_id WHERE m.id = ? AND cm.user_id = ?", id, me.id)) return { pinned: false };
  run("UPDATE messages SET pinned = 1 WHERE id = ?", id); return { pinned: true };
});
export const DELETE = route(async (_req, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser(); const id = intParam((await params).id);
  if (!get("SELECT 1 FROM messages m JOIN conversation_members cm ON cm.conversation_id = m.conversation_id WHERE m.id = ? AND cm.user_id = ?", id, me.id)) return { pinned: false };
  run("UPDATE messages SET pinned = 0 WHERE id = ?", id); return { pinned: false };
});
