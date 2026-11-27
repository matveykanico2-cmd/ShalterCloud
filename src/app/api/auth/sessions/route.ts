import { route, jsonBody, HttpError } from "@/lib/server/http";
import { requireUser, listSessions, revokeOtherSessions, revokeSession } from "@/lib/server/auth";

export const GET = route(async () => {
  const me = await requireUser();
  return {
    sessions: (await listSessions(me.id)).map((session) => ({
      id: session.session_key,
      createdAt: session.created_at,
      lastSeenAt: session.last_seen_at,
      userAgent: session.user_agent,
      ipAddress: session.ip_address,
      isCurrent: !!session.is_current,
    })),
  };
});

export const DELETE = route(async (req) => {
  const me = await requireUser();
  const body = await jsonBody<{ id?: string; all?: boolean }>(req);
  if (body.all) {
    await revokeOtherSessions(me.id);
    return;
  }
  const id = String(body.id ?? "").trim();
  if (!id) throw new HttpError(400, "Choose a session to revoke.");
  await revokeSession(me.id, id);
});
