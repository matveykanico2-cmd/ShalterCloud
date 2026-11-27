import { route } from "@/lib/server/http";
import { all, get, now } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/admin";
export const GET = route(async () => { await requireAdmin(); return { at: now(), database: { users: get("SELECT COUNT(*) AS count FROM users"), posts: get("SELECT COUNT(*) AS count FROM posts"), messages: get("SELECT COUNT(*) AS count FROM messages") }, reports: all("SELECT status, COUNT(*) AS count FROM reports GROUP BY status"), live: all("SELECT status, COUNT(*) AS count FROM live_streams GROUP BY status"), recentErrors: [] }; });
