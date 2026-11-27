import { route, HttpError } from "@/lib/server/http";
import { get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ username: string }> };

export const GET = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const username = decodeURIComponent((await params).username);
  const target = get<{ id: number }>("SELECT id FROM users WHERE username = ?", username);
  return { muted: !!target && !!get("SELECT 1 FROM muted_users WHERE user_id = ? AND muted_user_id = ?", me.id, target.id) };
});

export const POST = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const username = decodeURIComponent((await params).username);
  const target = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", username);
  if (!target || target.id === me.id) throw new HttpError(400, "This account cannot be muted.");
  run("INSERT OR IGNORE INTO muted_users (user_id, muted_user_id, created_at) VALUES (?, ?, ?)", me.id, target.id, now());
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const username = decodeURIComponent((await params).username);
  const target = get<{ id: number }>("SELECT id FROM users WHERE username = ?", username);
  if (target) run("DELETE FROM muted_users WHERE user_id = ? AND muted_user_id = ?", me.id, target.id);
});
