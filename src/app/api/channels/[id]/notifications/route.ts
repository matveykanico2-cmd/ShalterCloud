import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const PATCH = route(async (req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const id = intParam((await params).id); if (!get("SELECT 1 FROM channel_members WHERE channel_id = ? AND user_id = ?", id, me.id)) throw new HttpError(403, "Subscribe first."); const b = await jsonBody<{ enabled: boolean }>(req); run("UPDATE channel_members SET notifications = ? WHERE channel_id = ? AND user_id = ?", b.enabled ? 1 : 0, id, me.id); return { enabled: !!b.enabled }; });
