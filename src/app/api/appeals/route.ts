import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return { appeals: all("SELECT id, moderation_action_id AS actionId, text, status, created_at AS createdAt FROM appeals WHERE user_id = ? ORDER BY id DESC", me.id) }; });
export const POST = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ moderationActionId?: number; text?: string }>(req); const text = String(b.text ?? "").trim().slice(0, 3000); if (!text) throw new HttpError(400, "Appeal text is required."); return { id: run("INSERT INTO appeals (user_id, moderation_action_id, text, created_at) VALUES (?, ?, ?, ?)", me.id, b.moderationActionId ?? null, text, now()).id }; });
