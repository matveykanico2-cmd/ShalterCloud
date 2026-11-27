import { route, HttpError } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";

type Ctx = { params: Promise<{ token: string }> };
export const GET = route(async (_req, { params }: Ctx) => {
  const invite = get<{ destination: string; channel: string; status: string }>("SELECT destination, channel, status FROM contact_invites WHERE token = ?", (await params).token);
  if (!invite) throw new HttpError(404, "Invite not found.");
  return { invite };
});
export const POST = route(async (_req, { params }: Ctx) => {
  const token = (await params).token;
  const invite = get<{ id: number }>("SELECT id FROM contact_invites WHERE token = ? AND status = 'pending'", token);
  if (!invite) throw new HttpError(404, "Invite not found or already used.");
  run("UPDATE contact_invites SET status = 'accepted' WHERE id = ?", invite.id);
  return { accepted: true };
});
