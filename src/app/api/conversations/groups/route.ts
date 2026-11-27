import { route, jsonBody, HttpError } from "@/lib/server/http";
import { run, now, tx } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { userIdByUsername } from "@/lib/server/users";

export const POST = route(async (req) => {
  const me = await requireUser();
  const body = await jsonBody<{ usernames: string[]; title?: string }>(req);
  const ids = [...new Set((body.usernames ?? []).map((name) => userIdByUsername(String(name))))].filter((id) => id !== me.id);
  if (!ids.length) throw new HttpError(400, "Choose at least one other participant.");
  const title = String(body.title ?? "").trim().slice(0, 80) || "New group";
  const id = tx(() => { const result = run("INSERT INTO conversations (title, is_group, created_at, updated_at) VALUES (?, 1, ?, ?)", title, now(), now()); run("INSERT INTO conversation_members (conversation_id, user_id, role) VALUES (?, ?, 'admin')", result.id, me.id); for (const userId of ids) run("INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)", result.id, userId); return result.id; });
  return { id };
});
