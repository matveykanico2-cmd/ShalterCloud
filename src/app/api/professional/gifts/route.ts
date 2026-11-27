import { route, jsonBody, HttpError } from "@/lib/server/http";
import { run, now } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
export const POST = route(async (req) => { const me = await requireUser(); const b = await jsonBody<{ recipientId?: number; kind?: string; amountFils?: number }>(req); if (!b.recipientId || b.recipientId === me.id || !String(b.kind ?? "").trim()) throw new HttpError(400, "Recipient and gift kind are required."); return { id: run("INSERT INTO gifts (sender_id, recipient_id, kind, amount_fils, created_at) VALUES (?, ?, ?, ?, ?)", me.id, b.recipientId, String(b.kind).slice(0, 40), Math.max(0, Number(b.amountFils ?? 0)), now()).id, status: "pending" }; });
