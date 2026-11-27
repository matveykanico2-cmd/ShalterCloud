import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { all, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { loadMessages, messageIds, otherLastRead, otherMember, sendRichMessage } from "@/lib/server/dm";
import { saveUpload } from "@/lib/server/media";
import { broadcastToUsers } from "@/lib/server/realtime.mjs";

type Ctx = { params: Promise<{ id: string }> };

// Messages in a conversation; ?after=<message id> returns only newer ones (used for live polling).
// `ids` lists every message still present so open threads can drop ones that were unsent.
export const GET = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const other = otherMember(id, me.id);
  const after = Number(new URL(req.url).searchParams.get("after")) || 0;
  const messages = loadMessages(id, after);
  if (messages.length)
    run(
      "UPDATE conversation_members SET last_read_id = MAX(last_read_id, ?) WHERE conversation_id = ? AND user_id = ?",
      Math.max(...messages.map((m) => m.id)),
      id,
      me.id,
    );
  return { other, messages, ids: messageIds(id), otherLastReadId: otherLastRead(id, me.id) };
});

export const POST = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  otherMember(id, me.id);
  const contentType = req.headers.get("content-type") ?? "";
  let body: { text?: string; kind?: string; replyToId?: number; expiresIn?: number; scheduledAt?: number; metadata?: Record<string, unknown>; postId?: number } = {};
  let attachment: { url: string; kind: "image" | "video" | "audio" } | null = null;
  let uploadedGif = false;
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData(); const file = form.get("file");
    uploadedGif = file instanceof File && file.type === "image/gif";
    if (file instanceof File && file.size) attachment = await saveUpload(file);
    body = { text: String(form.get("text") ?? ""), kind: String(form.get("kind") ?? "text"), replyToId: Number(form.get("replyToId")) || undefined };
  } else body = await jsonBody<typeof body>(req) as typeof body;
  const text = String(body.text ?? "").trim().slice(0, 5000);
  if (!text && !attachment) throw new HttpError(400, "Write a message first.");
  if (body.scheduledAt !== undefined && (!Number.isFinite(Number(body.scheduledAt)) || Number(body.scheduledAt) <= Date.now() || Number(body.scheduledAt) > Date.now() + 30 * 86400000)) throw new HttpError(400, "Scheduled time must be within the next 30 days.");
  const messageId = sendRichMessage(id, me.id, { text, kind: attachment?.kind === "audio" ? "voice" : uploadedGif ? "gif" : attachment ? "text" : (body.kind as never), postId: body.postId ?? null, replyToId: body.replyToId ?? null, metadata: { ...(body.metadata ?? {}), attachment }, expiresAt: body.expiresIn ? Date.now() + Math.min(body.expiresIn, 86400) * 1000 : null, scheduledAt: body.scheduledAt ?? null });
  const message = loadMessages(id, messageId - 1).find((m) => m.id === messageId);
  const recipients = all<{ user_id: number }>("SELECT user_id FROM conversation_members WHERE conversation_id = ?", id).map((row) => row.user_id);
  broadcastToUsers(recipients, { type: "chat:message", conversationId: id, message }, me.id);
  return { message };
});
