import { route } from "@/lib/server/http";
import { get } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

// Badge counts for the navigation.
export const GET = route(async () => {
  const me = await requireUser();
  const settings = get<{ categories_json: string; quiet_until: number | null }>("SELECT categories_json, quiet_until FROM notification_settings WHERE user_id = ?", me.id);
  const notifications = settings?.quiet_until && settings.quiet_until > Date.now() ? 0 : get<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0", me.id)!.n;
  const messages = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM conversation_members cm
     WHERE cm.user_id = ? AND EXISTS (
       SELECT 1 FROM messages m WHERE m.conversation_id = cm.conversation_id AND m.id > cm.last_read_id AND m.sender_id != ? AND (m.scheduled_at IS NULL OR m.scheduled_at <= ?)`,
    me.id,
    me.id,
    Date.now(),
  )!.n;
  return { notifications, messages };
});
