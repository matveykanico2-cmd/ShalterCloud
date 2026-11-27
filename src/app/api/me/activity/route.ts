import { route } from "@/lib/server/http";
import { all } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return { activity: all("SELECT id, kind, target_type AS targetType, target_id AS targetId, metadata_json AS metadata, created_at AS createdAt FROM activity_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 200", me.id) }; });
