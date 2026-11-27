import { route, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ username: string }> };
export const GET = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = get<{ id: number }>("SELECT id FROM users WHERE username = ?", decodeURIComponent((await params).username))?.id;
  return { restricted: !!id && !!get("SELECT 1 FROM restricted_users WHERE user_id = ? AND restricted_id = ?", me.id, id) };
});
export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", decodeURIComponent((await params).username))?.id;
  if (!id || id === me.id) throw new HttpError(400, "This account cannot be restricted.");
  run("INSERT OR IGNORE INTO restricted_users (user_id, restricted_id, created_at) VALUES (?, ?, ?)", me.id, id, now());
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = get<{ id: number }>("SELECT id FROM users WHERE username = ?", decodeURIComponent((await params).username))?.id;
  if (id) run("DELETE FROM restricted_users WHERE user_id = ? AND restricted_id = ?", me.id, id);
});
