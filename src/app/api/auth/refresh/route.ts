import { route } from "@/lib/server/http";
import { rotateAuthTokens } from "@/lib/server/auth";

export const POST = route(async () => rotateAuthTokens());
