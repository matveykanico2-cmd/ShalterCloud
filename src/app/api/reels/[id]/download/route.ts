import { route, intParam, HttpError } from "@/lib/server/http";
import { get } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { await requireUser(); const id = intParam((await params).id); const row = get<{ url: string; allow_download: number }>("SELECT pm.url, rm.allow_download FROM post_media pm JOIN reel_meta rm ON rm.post_id = pm.post_id WHERE pm.post_id = ? AND pm.kind = 'video' ORDER BY pm.position LIMIT 1", id); if (!row || !row.allow_download) throw new HttpError(403, "Downloading is disabled for this reel."); return Response.redirect(new URL(row.url, "http://localhost")); });
