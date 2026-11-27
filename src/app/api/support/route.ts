import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return { requests: all("SELECT id, subject, body, status, created_at AS createdAt, updated_at AS updatedAt FROM support_requests WHERE user_id = ? ORDER BY id DESC", me.id) }; });
export const POST = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ subject?: string; body?: string }>(req); const subject = String(b.subject ?? "").trim().slice(0, 120); const body = String(b.body ?? "").trim().slice(0, 5000); if (!subject || !body) throw new HttpError(400, "Subject and body are required."); const t = now(); return { id: run("INSERT INTO support_requests (user_id, subject, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?)", me.id, subject, body, t, t).id }; });
