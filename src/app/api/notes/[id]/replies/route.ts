import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { await requireUser(); return { replies: all("SELECT r.id, r.text, r.created_at AS createdAt, u.username, u.name, u.avatar FROM note_replies r JOIN users u ON u.id = r.user_id WHERE r.note_id = ? ORDER BY r.created_at", intParam((await params).id)) }; });
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const text = String((await jsonBody<{ text: string }>(req)).text ?? "").trim().slice(0, 500); if (!text) throw new HttpError(400, "Reply is empty."); const result = run("INSERT INTO note_replies (note_id, user_id, text, created_at) VALUES (?, ?, ?, ?)", intParam((await params).id), me.id, text, now()); return { id: result.id }; });
