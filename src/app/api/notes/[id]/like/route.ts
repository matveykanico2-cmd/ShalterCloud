import { route, intParam } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); run("INSERT OR IGNORE INTO note_likes (note_id, user_id, created_at) VALUES (?, ?, ?)", intParam((await params).id), me.id, now()); return { liked: true }; });
export const DELETE = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); run("DELETE FROM note_likes WHERE note_id = ? AND user_id = ?", intParam((await params).id), me.id); return { liked: false }; });
