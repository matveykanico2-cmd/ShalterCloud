import { route, intParam } from "@/lib/server/http";
import { all } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async (_req, { params }: { params: Promise<{ id: string }> }) => { await requireUser(); return { members: all("SELECT cm.user_id AS userId, cm.role, cm.notifications, u.username, u.name, u.avatar FROM channel_members cm JOIN users u ON u.id = cm.user_id WHERE cm.channel_id = ?", intParam((await params).id)) }; });
