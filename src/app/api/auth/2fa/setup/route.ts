import { route } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { generateTotpSecret } from "@/lib/security/totp";

export const GET = route(async () => {
  const me = await requireUser();
  const row = get<{ two_factor_enabled: number; two_factor_secret: string | null }>("SELECT two_factor_enabled, two_factor_secret FROM users WHERE id = ?", me.id)!;
  return { enabled: !!row.two_factor_enabled, secret: row.two_factor_enabled ? null : row.two_factor_secret };
});

export const POST = route(async () => {
  const me = await requireUser();
  const secret = generateTotpSecret();
  run("UPDATE users SET two_factor_secret = ?, two_factor_enabled = 0 WHERE id = ?", secret, me.id);
  return { secret, otpauth: `otpauth://totp/Shalter%20Cloud:${encodeURIComponent(me.username)}?secret=${secret}&issuer=Shalter%20Cloud` };
});
