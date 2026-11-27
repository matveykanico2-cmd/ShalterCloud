import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireAdmin } from "@/lib/server/admin";

export const GET = route(async () => {
  await requireAdmin();
  return { ads: all("SELECT id, title, body, image_url AS imageUrl, target_url AS targetUrl, active, starts_at AS startsAt, ends_at AS endsAt, impressions, clicks, created_at AS createdAt FROM feed_ads ORDER BY created_at DESC") };
});
export const POST = route(async (req) => {
  await requireAdmin();
  const body = await jsonBody<{ title?: string; body?: string; imageUrl?: string; targetUrl?: string; startsAt?: number | null; endsAt?: number | null }>(req);
  const title = String(body.title ?? "").trim().slice(0, 120);
  const targetUrl = String(body.targetUrl ?? "").trim().slice(0, 500);
  if (!title || !/^https?:\/\//i.test(targetUrl)) throw new HttpError(400, "Title and an http(s) target URL are required.");
  const result = run("INSERT INTO feed_ads (title, body, image_url, target_url, starts_at, ends_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", title, String(body.body ?? "").slice(0, 500), body.imageUrl ? String(body.imageUrl).slice(0, 1000) : null, targetUrl, body.startsAt ?? null, body.endsAt ?? null, now());
  return { id: result.id };
});
export const PATCH = route(async (req) => {
  await requireAdmin();
  const body = await jsonBody<{ id?: number; active?: boolean }>(req);
  if (!body.id || body.active === undefined) throw new HttpError(400, "Ad id and active state are required.");
  run("UPDATE feed_ads SET active = ? WHERE id = ?", body.active ? 1 : 0, body.id);
  return { active: body.active };
});
