import { createHash } from "node:crypto";
import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, get, run, tx, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

function normalize(value: string) {
  const raw = value.trim().toLowerCase();
  if (raw.includes("@")) return raw;
  return raw.replace(/[^\d+]/g, "");
}
function hash(value: string) { return createHash("sha256").update(normalize(value)).digest("hex"); }

export const GET = route(async () => {
  const me = await requireUser();
  const consent = get<{ consented_at: number; revoked_at: number | null }>("SELECT consented_at, revoked_at FROM contact_sync_consents WHERE user_id = ?", me.id);
  const hashes = all<{ contact_hash: string }>("SELECT contact_hash FROM synced_contacts WHERE user_id = ?", me.id).map((row) => row.contact_hash);
  const candidates = all<{ id: number; username: string; name: string; avatar: string | null; email: string | null; phone: string | null }>("SELECT id, username, name, avatar, email, phone FROM users WHERE id != ? AND deactivated_at IS NULL", me.id);
  const matches = candidates.filter((user) => [user.email, user.phone].filter(Boolean).some((value) => hashes.includes(hash(value!)))).map((user) => ({ id: user.id, username: user.username, name: user.name, avatar: user.avatar }));
  return { consented: !!consent && !consent.revoked_at, contactsCount: hashes.length, matches };
});

export const POST = route(async (req) => {
  const me = await requireUser();
  const body = await jsonBody<{ consent?: boolean; contacts?: string[] }>(req);
  if (body.consent !== true) throw new HttpError(400, "Explicit contact-sync consent is required.");
  const contacts = [...new Set((body.contacts ?? []).map(String).map(normalize).filter((value) => value.length >= 3))].slice(0, 500);
  if (!contacts.length) throw new HttpError(400, "Provide at least one contact.");
  tx(() => {
    run("INSERT INTO contact_sync_consents (user_id, consented_at, revoked_at) VALUES (?, ?, NULL) ON CONFLICT(user_id) DO UPDATE SET consented_at = excluded.consented_at, revoked_at = NULL", me.id, now());
    run("DELETE FROM synced_contacts WHERE user_id = ?", me.id);
    for (const contact of contacts) run("INSERT INTO synced_contacts (user_id, contact_hash, created_at) VALUES (?, ?, ?)", me.id, hash(contact), now());
  });
  return { consented: true, contactsCount: contacts.length };
});

export const DELETE = route(async () => {
  const me = await requireUser();
  tx(() => {
    run("DELETE FROM synced_contacts WHERE user_id = ?", me.id);
    run("UPDATE contact_sync_consents SET revoked_at = ? WHERE user_id = ?", now(), me.id);
  });
  return { consented: false, contactsCount: 0, matches: [] };
});
