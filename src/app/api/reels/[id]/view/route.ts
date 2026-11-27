import { route, intParam } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { await requireUser(); const id = intParam((await params).id); if (!get("SELECT 1 FROM posts WHERE id = ? AND type = 'reel'", id)) return { views: 0 }; run("UPDATE reel_meta SET views = views + 1 WHERE post_id = ?", id); return { views: get<{ views: number }>("SELECT views FROM reel_meta WHERE post_id = ?", id)?.views ?? 0 }; });
