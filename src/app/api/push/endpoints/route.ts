import { route } from "@/lib/server/http";
import { requireUser } from "@/lib/server/auth";
import { listPushEndpoints } from "@/lib/server/push";

export const GET = route(async () => {
  const me = await requireUser();
  return { endpoints: listPushEndpoints(me.id) };
});
