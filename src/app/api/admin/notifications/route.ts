import { route, jsonBody, HttpError } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/admin";
export const POST = route(async (req) => { const admin = await requireAdmin(); const b = await jsonBody<{ userId?: number; text?: string }>(req); const text = String(b.text ?? "").trim().slice(0, 500); if (!text) throw new HttpError(400, "Notification text is required."); run("INSERT INTO notifications (user_id, actor_id, type, text, read, created_at) SELECT COALESCE(?, id), ?, 'system', ?, 0, ? FROM users WHERE id = COALESCE(?, id) LIMIT 1", b.userId ?? null, admin.id, text, now(), b.userId ?? null); return { sent: true }; });
