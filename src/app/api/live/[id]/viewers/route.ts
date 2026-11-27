import { route, intParam } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const id = intParam((await params).id); if (!get("SELECT 1 FROM live_streams WHERE id = ?", id)) return { joined: false }; run("INSERT INTO live_viewers (live_id, user_id, joined_at, left_at) VALUES (?, ?, ?, NULL) ON CONFLICT(live_id, user_id) DO UPDATE SET joined_at = excluded.joined_at, left_at = NULL", id, me.id, now()); return { joined: true }; });
export const DELETE = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); run("UPDATE live_viewers SET left_at = ? WHERE live_id = ? AND user_id = ?", now(), intParam((await params).id), me.id); return { left: true }; });
