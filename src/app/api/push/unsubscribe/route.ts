import { route, jsonBody } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { removePushSubscription } from "@/lib/server/push";

export const POST = route(async (req) => {
  const me = await requireUser();
  const endpoint = String((await jsonBody<{ endpoint?: string }>(req)).endpoint ?? "").trim();
  removePushSubscription(me.id, endpoint || undefined);
  return { ok: true };
});
