import { route, HttpError, jsonBody } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { savePushSubscription, validateSubscription } from "@/lib/server/push";

export const POST = route(async (req) => {
  const me = await requireUser();
  try { savePushSubscription(me.id, validateSubscription((await jsonBody<{ subscription?: unknown }>(req)).subscription)); }
  catch (error) { throw new HttpError(400, error instanceof Error ? error.message : "Invalid push subscription."); }
  return { ok: true };
});
