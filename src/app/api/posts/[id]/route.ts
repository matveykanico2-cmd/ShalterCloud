import { route, intParam, jsonBody, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { deleteUpload } from "@/lib/server/media";
import { queryComments, queryPosts } from "@/lib/server/queries";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const post = queryPosts(me.id, "p.id = ?", [id], "")[0];
  if (!post) throw new HttpError(404, "Sorry, this page isn't available.");
  return { post, comments: queryComments(me.id, id) };
});

export const PATCH = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  const body = await jsonBody<{
    caption?: string;
    location?: string;
    altText?: string;
    archived?: boolean;
    commentsDisabled?: boolean;
    commentsRestricted?: boolean;
    likesHidden?: boolean;
  }>(req);
  const fields: string[] = [];
  const values: (string | number | null)[] = [];
  if (body.caption !== undefined) { fields.push("caption = ?"); values.push(String(body.caption).slice(0, 2200)); }
  if (body.location !== undefined) { fields.push("location = ?"); values.push(String(body.location).slice(0, 100)); }
  if (body.altText !== undefined) { fields.push("alt_text = ?"); values.push(String(body.altText).trim().slice(0, 1000)); }
  if (body.archived !== undefined) { fields.push("archived_at = ?"); values.push(body.archived ? now() : null); }
  if (body.commentsDisabled !== undefined) { fields.push("comments_disabled = ?"); values.push(body.commentsDisabled ? 1 : 0); }
  if (body.commentsRestricted !== undefined) { fields.push("comments_restricted = ?"); values.push(body.commentsRestricted ? 1 : 0); }
  if (body.likesHidden !== undefined) { fields.push("likes_hidden = ?"); values.push(body.likesHidden ? 1 : 0); }
  if (!fields.length) throw new HttpError(400, "Nothing to update.");
  const { changes } = run(`UPDATE posts SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`, ...values, id, me.id);
  if (!changes) throw new HttpError(404, "Post not found.");
  return { post: queryPosts(me.id, "p.id = ?", [id], "", { includeArchived: !!body.archived })[0] };
});

export const DELETE = route(async (_req, { params }: Ctx) => {
  const me = await requireUser();
  const id = intParam((await params).id);
  if (!get("SELECT 1 FROM posts WHERE id = ? AND user_id = ?", id, me.id)) throw new HttpError(404, "Post not found.");
  const media = all<{ url: string }>("SELECT url FROM post_media WHERE post_id = ?", id);
  run("DELETE FROM posts WHERE id = ?", id);
  for (const m of media) await deleteUpload(m.url);
});
