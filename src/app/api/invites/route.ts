import { randomBytes } from "node:crypto";
import { route, jsonBody, HttpError } from "@/lib/server/http";
import { all, run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";

export const GET = route(async () => {
  const me = await requireUser();
  return { invites: all("SELECT id, destination, channel, status, token, created_at AS createdAt FROM contact_invites WHERE user_id = ? ORDER BY created_at DESC", me.id) };
});

export const POST = route(async (req) => {
  const me = await requireUser();
  const body = await jsonBody<{ destination?: string; channel?: string }>(req);
  const destination = String(body.destination ?? "").trim().toLowerCase();
  const channel = body.channel === "phone" ? "phone" : body.channel === "email" ? "email" : "";
  const valid = channel === "email" ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(destination) : /^\+?[\d ()-]{7,20}$/.test(destination);
  if (!channel || !valid) throw new HttpError(400, "Enter a valid email or phone destination.");
  const token = randomBytes(24).toString("hex");
  run("INSERT INTO contact_invites (user_id, destination, channel, token, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)", me.id, destination, channel, token, now());
  return { invite: { destination, channel, status: "pending", token, url: `/invite/${token}` } };
});
