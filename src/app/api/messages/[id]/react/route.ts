import { route, intParam, jsonBody } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const emoji = String((await jsonBody<{ emoji: string }>(req)).emoji ?? "❤️").slice(0, 8);
  const row = get<{ metadata_json: string }>("SELECT metadata_json FROM messages m JOIN conversation_members cm ON cm.conversation_id = m.conversation_id WHERE m.id = ? AND cm.user_id = ?", id, me.id);
  if (!row) return { reacted: false };
  const metadata = JSON.parse(row.metadata_json || "{}");
  metadata.reactions = { ...(metadata.reactions ?? {}), [me.id]: emoji };
  run("UPDATE messages SET metadata_json = ? WHERE id = ?", JSON.stringify(metadata), id);
  return { reacted: true, emoji };
});
