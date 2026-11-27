import { route, jsonBody } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const GET = route(async () => { const me = await requireUser(); return get("SELECT categories_json AS categories, quiet_until AS quietUntil FROM notification_settings WHERE user_id = ?", me.id) ?? { categories: "{}", quietUntil: null }; });
export const PATCH = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ categories?: Record<string, boolean>; quietUntil?: number | null }>(req); const categories = b.categories ? JSON.stringify(b.categories) : "{}"; run("INSERT INTO notification_settings (user_id, categories_json, quiet_until) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET categories_json = excluded.categories_json, quiet_until = excluded.quiet_until", me.id, categories, b.quietUntil ?? null); return { updated: true }; });
