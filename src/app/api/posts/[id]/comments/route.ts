import { route, intParam, jsonBody, HttpError, requestClientKey } from "@/lib/server/http";
import { all, db, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { notify, queryComments } from "@/lib/server/queries";
import { consumeRateLimit } from "@/lib/server/rate-limit";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const sort = new URL(req.url).searchParams.get("sort") === "top" ? "top" : "newest";
  return { comments: queryComments(me.id, intParam((await params).id), sort) };
});

export const POST = route(async (req, { params }: Ctx) => {
  const me = await requireUser();
  const rate = consumeRateLimit(db(), "comment", requestClientKey(req), 30, 60_000, now());
  if (!rate.allowed) throw new HttpError(429, "Too many comments. Try again shortly.");
  const id = intParam((await params).id);
  const body = await jsonBody<{ text: string; parentId?: number }>(req);
  const text = String(body.text ?? "").trim().slice(0, 2200);
  if (!text) throw new HttpError(400, "Write a comment first.");
  const post = get<{ user_id: number; comments_disabled: number; comments_restricted: number }>("SELECT user_id, comments_disabled, comments_restricted FROM posts WHERE id = ? AND archived_at IS NULL", id);
  if (!post) throw new HttpError(404, "Post not found.");
  if (post.comments_disabled) throw new HttpError(403, "Comments are turned off for this post.");
  const ownerPrivacy = get<{ allow_comments: string }>("SELECT allow_comments FROM privacy_settings WHERE user_id = ?", post.user_id);
  if (ownerPrivacy?.allow_comments === "nobody" && post.user_id !== me.id) throw new HttpError(403, "This account doesn't accept comments.");
  if (ownerPrivacy?.allow_comments === "followers" && post.user_id !== me.id && !get("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?", me.id, post.user_id)) throw new HttpError(403, "Only followers can comment on this account.");
  if (post.comments_restricted && post.user_id !== me.id && !get("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?", me.id, post.user_id)) throw new HttpError(403, "Only followers can comment on this post.");
  const parentId = body.parentId ? Number(body.parentId) : null;
  if (parentId !== null && (!Number.isInteger(parentId) || !get("SELECT 1 FROM comments WHERE id = ? AND post_id = ? AND parent_id IS NULL AND hidden = 0", parentId, id))) throw new HttpError(400, "That comment cannot receive a reply.");
  const normalized = text.toLowerCase();
  const spamWords = ["buy followers", "free crypto", "click my link"];
  const configured = all<{ phrase: string }>("SELECT phrase FROM word_filters WHERE active = 1");
  if (spamWords.some((word) => normalized.includes(word)) || configured.some((word) => normalized.includes(word.phrase.toLowerCase())) || get("SELECT 1 FROM comments WHERE post_id = ? AND user_id = ? AND text = ? AND created_at > ?", id, me.id, text, now() - 60_000)) throw new HttpError(400, "This comment looks like spam.");

  const restricted = !!get("SELECT 1 FROM restricted_users WHERE user_id = ? AND restricted_id = ?", post.user_id, me.id);
  const { id: commentId } = run(
    "INSERT INTO comments (post_id, user_id, parent_id, text, hidden, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    id,
    me.id,
    parentId,
    text,
    restricted ? 1 : 0,
    now(),
  );
  notify(post.user_id, me.id, "comment", id, text);
  for (const mention of text.matchAll(/@([a-z0-9._]{1,30})/gi)) {
    const mentioned = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", mention[1].toLowerCase());
    if (mentioned) {
      const mentionPrivacy = get<{ allow_mentions: string }>("SELECT allow_mentions FROM privacy_settings WHERE user_id = ?", mentioned.id);
      const canMention = !mentionPrivacy || mentionPrivacy.allow_mentions === "everyone" || (mentionPrivacy.allow_mentions === "followers" && !!get("SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?", mentioned.id, me.id));
      if (canMention) notify(mentioned.id, me.id, "mention", id, text);
    }
  }
  return { comment: queryComments(me.id, id).find((c) => c.id === commentId) };
});
