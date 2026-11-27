import "server-only";
import webpush from "web-push";
import { all, get, run, now } from "./db";

type PushSubscription = { endpoint: string; keys?: { p256dh?: string; auth?: string }; platform?: string };

function configured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
}

export function pushPublicKey() {
  return process.env.VAPID_PUBLIC_KEY ?? "";
}

export function validateSubscription(value: unknown): PushSubscription {
  const subscription = value as Partial<PushSubscription> | null;
  const endpoint = typeof subscription?.endpoint === "string" ? subscription.endpoint.trim() : "";
  if (!endpoint || endpoint.length > 2048) throw new Error("A valid push endpoint is required.");
  let url: URL;
  try { url = new URL(endpoint); } catch { throw new Error("A valid push endpoint is required."); }
  if (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.hostname === "localhost")) throw new Error("Push endpoints must use HTTPS.");
  const p256dh = typeof subscription?.keys?.p256dh === "string" ? subscription.keys.p256dh : undefined;
  const auth = typeof subscription?.keys?.auth === "string" ? subscription.keys.auth : undefined;
  if (!p256dh || !auth || p256dh.length > 256 || auth.length > 256) throw new Error("Push subscription keys are invalid.");
  return { endpoint, keys: { p256dh, auth }, platform: subscription?.platform === "android" ? "android" : "web" };
}

export function savePushSubscription(userId: number, subscription: PushSubscription) {
  const timestamp = now();
  run(
    `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, platform, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, platform=excluded.platform, updated_at=excluded.updated_at`,
    userId,
    subscription.endpoint,
    subscription.keys?.p256dh ?? null,
    subscription.keys?.auth ?? null,
    subscription.platform ?? "web",
    timestamp,
    timestamp,
  );
}

export function removePushSubscription(userId: number, endpoint?: string) {
  if (endpoint) run("DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?", userId, endpoint);
  else run("DELETE FROM push_subscriptions WHERE user_id = ?", userId);
}

export function listPushEndpoints(userId: number) {
  return all<{ endpoint: string }>("SELECT endpoint FROM push_subscriptions WHERE user_id = ? ORDER BY updated_at DESC", userId).map((row) => row.endpoint);
}

export async function sendPushToUser(userId: number, payload: { title: string; body: string; url?: string; tag?: string; type?: string }) {
  if (!configured()) return { configured: false, delivered: 0 };
  const settings = get<{ categories_json: string; quiet_until: number | null }>("SELECT categories_json, quiet_until FROM notification_settings WHERE user_id = ?", userId);
  if (settings?.quiet_until && settings.quiet_until > now()) return { configured: true, delivered: 0, suppressed: "quiet" as const };
  let categories: Record<string, boolean> = {};
  try { categories = JSON.parse(settings?.categories_json || "{}"); } catch { categories = {}; }
  if (payload.type && categories[payload.type] === false) return { configured: true, delivered: 0, suppressed: "category" as const };
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const subscriptions = all<{ id: number; endpoint: string; p256dh: string | null; auth: string | null }>("SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?", userId);
  let delivered = 0;
  for (const subscription of subscriptions) {
    if (!subscription.p256dh || !subscription.auth) continue;
    try {
      await webpush.sendNotification({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } }, JSON.stringify(payload));
      delivered += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) run("DELETE FROM push_subscriptions WHERE id = ?", subscription.id);
    }
  }
  return { configured: true, delivered };
}

export function hasPushSubscription(userId: number) {
  return Boolean(get("SELECT 1 FROM push_subscriptions WHERE user_id = ? LIMIT 1", userId));
}
