import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { userIdByUsername } from "@/lib/server/users";
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const id = intParam((await params).id); if (!get("SELECT 1 FROM live_streams WHERE id = ? AND user_id = ?", id, me.id)) throw new HttpError(403, "Only the host can invite guests."); const userId = userIdByUsername(String((await jsonBody<{ username: string }>(req)).username ?? "")); run("INSERT OR IGNORE INTO live_guests (live_id, user_id, created_at) VALUES (?, ?, ?)", id, userId, now()); return { invited: true }; });
export const PATCH = route(async (req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const id = intParam((await params).id); const b = await jsonBody<{ status: string }>(req); run("UPDATE live_guests SET status = ? WHERE live_id = ? AND user_id = ?", b.status === "accepted" ? "accepted" : "declined", id, me.id); return { updated: true }; });
