import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return { scheduled: all("SELECT id, post_id AS postId, payload_json AS payload, scheduled_at AS scheduledAt, status, created_at AS createdAt FROM scheduled_posts WHERE user_id = ? ORDER BY scheduled_at", me.id) }; });
export const POST = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ payload?: Record<string, unknown>; scheduledAt?: number }>(req); if (!b.scheduledAt || b.scheduledAt <= now()) throw new HttpError(400, "scheduledAt must be in the future."); return { id: run("INSERT INTO scheduled_posts (user_id, payload_json, scheduled_at, created_at) VALUES (?, ?, ?, ?)", me.id, JSON.stringify(b.payload ?? {}), b.scheduledAt, now()).id }; });
export const DELETE = route(async (req) => { const me = await requireUser(); const id = Number(new URL(req.url).searchParams.get("id")); run("DELETE FROM scheduled_posts WHERE id = ? AND user_id = ?", id, me.id); return { deleted: true }; });
