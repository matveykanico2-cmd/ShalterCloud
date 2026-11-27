import { route, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ username: string }> };
function targetId(username: string) { return get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", username)?.id; }

export const GET = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = targetId(decodeURIComponent((await params).username));
  if (!id) throw new HttpError(404, "Account not found.");
  return { favorite: !!get("SELECT 1 FROM favorite_users WHERE user_id = ? AND favorite_id = ?", me.id, id) };
});
export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = targetId(decodeURIComponent((await params).username));
  if (!id || id === me.id) throw new HttpError(400, "This account cannot be favorited.");
  run("INSERT OR IGNORE INTO favorite_users (user_id, favorite_id, created_at) VALUES (?, ?, ?)", me.id, id, now());
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = targetId(decodeURIComponent((await params).username));
  if (id) run("DELETE FROM favorite_users WHERE user_id = ? AND favorite_id = ?", me.id, id);
});
