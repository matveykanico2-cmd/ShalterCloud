import { route, intParam, jsonBody } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const b = await jsonBody<{ emoji: string }>(req); run("INSERT INTO live_reactions (live_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(live_id, user_id) DO UPDATE SET emoji = excluded.emoji, created_at = excluded.created_at", intParam((await params).id), me.id, String(b.emoji ?? "❤️").slice(0, 8), now()); return { reacted: true }; });
