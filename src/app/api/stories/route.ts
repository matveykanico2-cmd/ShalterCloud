import { route, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { saveUpload } from "@/lib/server/media";
import { userLite } from "@/lib/server/queries";
import type { StoryGroup } from "@/lib/types";

const DAY = 24 * 60 * 60 * 1000;

// Active stories from you and the people you follow, grouped by user.
// ?include=<username> also adds that user's stories (e.g. when opened from their profile).
export const GET = route(async (req) => {
  const me = await requireUser();
  const include = new URL(req.url).searchParams.get("include") ?? "";
  const rows = all<{
    id: number;
    url: string;
    kind: "image" | "video";
    created_at: number;
    seen: number;
    uid: number;
    username: string;
    name: string;
    avatar: string | null;
    verified: number;
    text: string;
    metadata_json: string;
    audience: string;
    liked: number;
    like_count: number;
  }>(
    `SELECT s.id, s.url, s.kind, s.text, s.metadata_json, s.audience, s.created_at,
       EXISTS (SELECT 1 FROM story_views WHERE story_id = s.id AND user_id = ?) AS seen,
       EXISTS (SELECT 1 FROM story_likes WHERE story_id = s.id AND user_id = ?) AS liked,
       (SELECT COUNT(*) FROM story_likes WHERE story_id = s.id) AS like_count,
       u.id AS uid, u.username, u.name, u.avatar, u.verified
     FROM stories s JOIN users u ON u.id = s.user_id
     WHERE s.expires_at > ? AND (s.user_id = ? OR u.username = ?
       OR (s.audience = 'followers' AND s.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?))
       OR (s.audience = 'close_friends' AND s.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?) AND EXISTS (SELECT 1 FROM close_friends cf WHERE cf.user_id = s.user_id AND cf.friend_id = ?)))
       AND NOT EXISTS (SELECT 1 FROM json_each(s.hidden_users_json) hidden WHERE hidden.value = ?)
     ORDER BY s.id`,
    me.id,
    me.id,
    now(),
    me.id,
    include,
    me.id,
    me.id,
    me.username,
  );

  const groups = new Map<number, StoryGroup>();
  for (const r of rows) {
    if (!groups.has(r.uid)) groups.set(r.uid, { user: userLite(r), stories: [], allSeen: true });
    const g = groups.get(r.uid)!;
    g.stories.push({ id: r.id, url: r.url, kind: r.kind, text: r.text, metadata: JSON.parse(r.metadata_json || "{}"), audience: r.audience, createdAt: r.created_at, seen: !!r.seen, liked: !!r.liked, likeCount: r.like_count });
    if (!r.seen) g.allSeen = false;
  }
  // Yours first, then unseen, then seen; most recent first within each.
  const list = [...groups.values()].sort((a, b) => {
    if (a.user.id === me.id) return -1;
    if (b.user.id === me.id) return 1;
    if (a.allSeen !== b.allSeen) return a.allSeen ? 1 : -1;
    return b.stories.at(-1)!.createdAt - a.stories.at(-1)!.createdAt;
  });
  return { groups: list };
});

export const POST = route(async (req) => {
  const me = await requireUser();
  const form = await req.formData();
  const file = form.get("file");
  const text = String(form.get("text") ?? "").slice(0, 1000);
  if (!(file instanceof File) || file.size === 0) {
    if (!text.trim()) throw new HttpError(400, "Choose a photo, video, or enter story text.");
  }
  const media = file instanceof File && file.size > 0 ? await saveUpload(file) : { url: "", kind: "image" as const };
  const metadata = { music: String(form.get("music") ?? "").slice(0, 500), gif: String(form.get("gif") ?? "").slice(0, 500), sticker: String(form.get("sticker") ?? "").slice(0, 500), link: String(form.get("link") ?? "").slice(0, 500), location: String(form.get("location") ?? "").slice(0, 200), mention: String(form.get("mention") ?? "").slice(0, 100), poll: String(form.get("poll") ?? "").slice(0, 500), question: String(form.get("question") ?? "").slice(0, 500), slider: String(form.get("slider") ?? "").slice(0, 50), countdown: String(form.get("countdown") ?? "").slice(0, 100), drawing: String(form.get("drawing") ?? "").slice(0, 2000) };
  const privacy = get<{ story_audience: string }>("SELECT story_audience FROM privacy_settings WHERE user_id = ?", me.id);
  const requestedAudience = form.get("audience");
  const audience = requestedAudience === "close_friends" || (!requestedAudience && privacy?.story_audience === "close_friends") ? "close_friends" : "followers";
  const hiddenUsers = String(form.get("hiddenUsers") ?? "").split(/[\s,]+/).map((v) => v.replace(/^@/, "").toLowerCase()).filter(Boolean).slice(0, 100);
  const t = now();
  const result = run(
    "INSERT INTO stories (user_id, url, kind, text, metadata_json, audience, hidden_users_json, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    me.id,
    media.url,
    media.kind,
    text,
    JSON.stringify(metadata),
    audience,
    JSON.stringify(hiddenUsers),
    t,
    t + DAY,
  );
  return { id: result.id };
});
