import { route, intParam } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { notify } from "@/lib/server/queries";
type Ctx = { params: Promise<{ id: string }> };
export const POST = route(async (_req, { params }: Ctx) => { const me = await requireUser(); const id = intParam((await params).id); const owner = get<{ user_id: number }>("SELECT user_id FROM stories WHERE id = ?", id); if (!owner) return { liked: false }; run("INSERT OR IGNORE INTO story_likes (story_id, user_id, created_at) VALUES (?, ?, ?)", id, me.id, now()); notify(owner.user_id, me.id, "story_like", null, "liked your story"); return { liked: true }; });
export const DELETE = route(async (_req, { params }: Ctx) => { const me = await requireUser(); run("DELETE FROM story_likes WHERE story_id = ? AND user_id = ?", intParam((await params).id), me.id); return { liked: false }; });
