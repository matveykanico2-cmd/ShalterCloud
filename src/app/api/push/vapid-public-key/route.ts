import { route } from "@/lib/server/http";
import { pushPublicKey } from "@/lib/server/push";

export const GET = route(async () => ({ publicKey: pushPublicKey() }));
