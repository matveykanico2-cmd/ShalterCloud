import { route, intParam, jsonBody } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (req, { params }: { params: Promise<{ id: string; postId: string }> }) => { const me = await requireUser(); const b = await jsonBody<{ emoji: string }>(req); run("INSERT INTO channel_reactions (post_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(post_id, user_id) DO UPDATE SET emoji = excluded.emoji, created_at = excluded.created_at", intParam((await params).postId), me.id, String(b.emoji ?? "❤️").slice(0, 8), now()); return { reacted: true }; });
export const DELETE = route(async (_req, { params }: { params: Promise<{ id: string; postId: string }> }) => { const me = await requireUser(); run("DELETE FROM channel_reactions WHERE post_id = ? AND user_id = ?", intParam((await params).postId), me.id); return { reacted: false }; });
