import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const GET = route(async () => {
  const me = await requireUser();
  return { users: all<{ id: number; username: string; name: string; avatar: string | null }>("SELECT u.id, u.username, u.name, u.avatar FROM close_friends c JOIN users u ON u.id = c.friend_id WHERE c.user_id = ? ORDER BY c.created_at DESC", me.id) };
});

export const POST = route(async (req) => {
  const me = await requireUser();
  const username = String((await jsonBody<{ username: string }>(req)).username ?? "").trim().toLowerCase();
  const target = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", username);
  if (!target || target.id === me.id) throw new HttpError(400, "Choose another active account.");
  run("INSERT OR IGNORE INTO close_friends (user_id, friend_id, created_at) VALUES (?, ?, ?)", me.id, target.id, now());
});

export const DELETE = route(async (req) => {
  const me = await requireUser();
  const username = String((await jsonBody<{ username: string }>(req)).username ?? "").trim().toLowerCase();
  const target = get<{ id: number }>("SELECT id FROM users WHERE username = ?", username);
  if (target) run("DELETE FROM close_friends WHERE user_id = ? AND friend_id = ?", me.id, target.id);
});
