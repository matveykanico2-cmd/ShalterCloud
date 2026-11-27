import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

type Ctx = { params: Promise<{ id: string }> };
export const GET = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  return { collaborators: all("SELECT pc.user_id AS userId, u.username, u.name, u.avatar, pc.status FROM post_collaborators pc JOIN users u ON u.id = pc.user_id WHERE pc.post_id = ? AND (pc.status = 'accepted' OR pc.user_id = ? OR EXISTS (SELECT 1 FROM posts p WHERE p.id = pc.post_id AND p.user_id = ?)) ORDER BY pc.created_at", id, me.id, me.id) };
});
export const POST = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  if (!get("SELECT 1 FROM posts WHERE id = ? AND user_id = ?", id, me.id)) throw new HttpError(403, "Only the post owner can invite collaborators.");
  const username = String((await jsonBody<{ username: string }>(req)).username ?? "").trim().toLowerCase();
  const user = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", username);
  if (!user || user.id === me.id) throw new HttpError(400, "Choose another active account.");
  run("INSERT OR REPLACE INTO post_collaborators (post_id, user_id, invited_by, status, created_at) VALUES (?, ?, ?, 'pending', ?)", id, user.id, me.id, now());
  return { status: "pending" };
});
export const PATCH = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const action = (await jsonBody<{ action: string }>(req)).action;
  if (action !== "accepted" && action !== "declined") throw new HttpError(400, "Invalid collaborator decision.");
  const result = run("UPDATE post_collaborators SET status = ? WHERE post_id = ? AND user_id = ? AND status = 'pending'", action, id, me.id);
  if (!result.changes) throw new HttpError(404, "Collaboration invitation not found.");
  return { status: action };
});
