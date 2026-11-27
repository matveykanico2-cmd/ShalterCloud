import { route, HttpError } from "@/lib/server/http";
import { all, get, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { deleteUpload, saveUpload } from "@/lib/server/media";

export const GET = route(async () => {
  const me = await requireUser();
  const drafts = all<{ id: number; caption: string; location: string; altText: string; tags: string; collaborators: string; media: string; updatedAt: number }>("SELECT id, caption, location, alt_text AS altText, tags, collaborators, media_json AS media, updated_at AS updatedAt FROM post_drafts WHERE user_id = ? ORDER BY updated_at DESC", me.id);
  return { drafts: drafts.map((draft) => ({ ...draft, media: JSON.parse(draft.media) })) };
});
export const POST = route(async (req) => {
  const me = await requireUser();
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 10);
  const media = [];
  for (const file of files) media.push(await saveUpload(file));
  const caption = String(form.get("caption") ?? "").slice(0, 2200);
  const location = String(form.get("location") ?? "").slice(0, 100);
  const altText = String(form.get("altText") ?? "").slice(0, 1000);
  const tags = String(form.get("tags") ?? "").slice(0, 500);
  const collaborators = String(form.get("collaborators") ?? "").slice(0, 500);
  if (!media.length && !caption && !location && !tags) throw new HttpError(400, "Draft is empty.");
  const result = run("INSERT INTO post_drafts (user_id, caption, location, alt_text, tags, collaborators, media_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", me.id, caption, location, altText, tags, collaborators, JSON.stringify(media), now(), now());
  return { id: result.id };
});
export const DELETE = route(async (req) => {
  const me = await requireUser();
  const id = Number(new URL(req.url).searchParams.get("id"));
  const draft = get<{ media_json: string }>("SELECT media_json FROM post_drafts WHERE id = ? AND user_id = ?", id, me.id);
  if (!draft) throw new HttpError(404, "Draft not found.");
  run("DELETE FROM post_drafts WHERE id = ? AND user_id = ?", id, me.id);
  for (const media of JSON.parse(draft.media_json) as { url: string }[]) await deleteUpload(media.url);
  return { deleted: true };
});
