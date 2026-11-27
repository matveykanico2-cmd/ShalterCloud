import { route } from "@/lib/server/http";
import { all } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/admin";
export const GET = route(async () => { await requireAdmin(); return { users: all("SELECT COUNT(*) AS total, SUM(deactivated_at IS NULL) AS active FROM users")[0], content: all("SELECT COUNT(*) AS posts FROM posts WHERE archived_at IS NULL" )[0], reports: all("SELECT status, COUNT(*) AS count FROM reports GROUP BY status"), actions: all("SELECT action, COUNT(*) AS count FROM moderation_actions GROUP BY action"), audit: all("SELECT action, target_type AS targetType, target_id AS targetId, created_at AS createdAt FROM admin_audit ORDER BY id DESC LIMIT 100") }; });
