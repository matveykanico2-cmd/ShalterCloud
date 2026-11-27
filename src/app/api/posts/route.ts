import { route, HttpError } from "@/lib/server/http";
import { get, run, now, tx } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { saveUpload, type SavedMedia } from "@/lib/server/media";
import { queryPosts } from "@/lib/server/queries";

// Create a post. Multipart form: files (1–10), caption, location.
// A single video becomes a reel, like on Instagram.
export const POST = route(async (req) => {
  const me = await requireUser();
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) throw new HttpError(400, "Choose at least one photo or video.");
  if (files.length > 10) throw new HttpError(400, "You can share up to 10 photos and videos.");

  const saved: SavedMedia[] = [];
  for (const f of files) saved.push(await saveUpload(f));

  const caption = String(form.get("caption") ?? "").slice(0, 2200);
  const location = String(form.get("location") ?? "").slice(0, 100);
  const altText = String(form.get("altText") ?? "").trim().slice(0, 1000);
  const sensitive = form.get("sensitiveContent") === "1" ? 1 : 0;
  const tags = String(form.get("tags") ?? "")
    .split(/[\s,]+/)
    .map((raw) => { const [username, x, y] = raw.replace(/^@/, "").toLowerCase().split(":"); return { username, x: Number(x), y: Number(y) }; })
    .filter((tag, index, all) => tag.username && all.findIndex((candidate) => candidate.username === tag.username) === index)
    .slice(0, 20);
  const collaborators = [...new Set(String(form.get("collaborators") ?? "").split(/[\s,]+/).map((name) => name.replace(/^@/, "").toLowerCase()).filter(Boolean))].slice(0, 10);
  const musicFile = form.get("music");
  const music = musicFile instanceof File && musicFile.size > 0 ? await saveUpload(musicFile) : null;
  if (music && music.kind !== "audio") throw new HttpError(400, "Music must be an audio file.");
  const type = saved.length === 1 && saved[0].kind === "video" ? "reel" : "post";

  const postId = tx(() => {
    const { id } = run(
      "INSERT INTO posts (user_id, type, caption, location, alt_text, sensitive_content, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      me.id,
      type,
      caption,
      location,
      altText,
      sensitive,
      now(),
    );
    saved.forEach((m, i) =>
      run("INSERT INTO post_media (post_id, url, kind, position) VALUES (?, ?, ?, ?)", id, m.url, m.kind, i),
    );
    for (const tag of tags) {
      const tagged = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", tag.username);
      const x = Number.isFinite(tag.x) ? Math.max(0, Math.min(1, tag.x)) : 0.5;
      const y = Number.isFinite(tag.y) ? Math.max(0, Math.min(1, tag.y)) : 0.5;
      if (tagged && tagged.id !== me.id) {
        const settings = get<{ manual_tag_approval: number }>("SELECT manual_tag_approval FROM privacy_settings WHERE user_id = ?", tagged.id);
        run("INSERT OR IGNORE INTO post_tags (post_id, user_id, tagged_by, x, y, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", id, tagged.id, me.id, x, y, settings?.manual_tag_approval ? "pending" : "approved", now());
      }
    }
    for (const username of collaborators) {
      const collaborator = get<{ id: number }>("SELECT id FROM users WHERE username = ? AND deactivated_at IS NULL", username);
      if (collaborator && collaborator.id !== me.id) run("INSERT OR IGNORE INTO post_collaborators (post_id, user_id, invited_by, created_at) VALUES (?, ?, ?, ?)", id, collaborator.id, me.id, now());
    }
    if (music) run("INSERT INTO post_music (post_id, url, title, artist, created_at) VALUES (?, ?, ?, ?, ?)", id, music.url, String(form.get("musicTitle") ?? "").slice(0, 100), String(form.get("musicArtist") ?? "").slice(0, 100), now());
    if (type === "reel") run("INSERT INTO reel_meta (post_id, speed, overlay_text, subtitles, effects, template, allow_audio, allow_download) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", id, Math.max(0.25, Math.min(4, Number(form.get("speed") ?? 1) || 1)), String(form.get("reelText") ?? "").slice(0, 500), String(form.get("subtitles") ?? "").slice(0, 2000), String(form.get("effects") ?? "").slice(0, 200), String(form.get("template") ?? "").slice(0, 100), form.get("allowAudio") === "0" ? 0 : 1, form.get("allowDownload") === "1" ? 1 : 0);
    return id;
  });

  return { post: queryPosts(me.id, "p.id = ?", [postId], "")[0] };
});
