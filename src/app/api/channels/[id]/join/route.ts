import { route, intParam } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); run("INSERT OR IGNORE INTO channel_members (channel_id, user_id, joined_at) VALUES (?, ?, ?)", intParam((await params).id), me.id, now()); return { subscribed: true }; });
export const DELETE = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); run("DELETE FROM channel_members WHERE channel_id = ? AND user_id = ? AND role != 'owner'", intParam((await params).id), me.id); return { subscribed: false }; });
