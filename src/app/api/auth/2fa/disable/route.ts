import { route, jsonBody, HttpError } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { verifyTotp } from "@/lib/security/totp";

export const POST = route(async (req) => {
  const me = await requireUser();
  const code = String((await jsonBody<{ code: string }>(req)).code ?? "");
  const row = get<{ two_factor_secret: string | null }>("SELECT two_factor_secret FROM users WHERE id = ?", me.id)!;
  if (!row.two_factor_secret || !verifyTotp(row.two_factor_secret, code)) throw new HttpError(400, "That authenticator code is not valid.");
  run("UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL, backup_codes = '[]' WHERE id = ?", me.id);
});
