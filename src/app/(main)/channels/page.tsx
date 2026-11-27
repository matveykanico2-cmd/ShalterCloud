"use client";

import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { PrimaryButton } from "@/components/ui";

type Channel = { id: number; name: string; description: string; members: number; subscribed: boolean };
export default function ChannelsPage() {
  const { data, reload } = useApi<{ channels: Channel[] }>("/api/channels");
  const [name, setName] = useState(""); const [description, setDescription] = useState("");
  const create = async () => { if (!name.trim()) return; await api("/api/channels", { body: { name, description } }); setName(""); setDescription(""); reload(); };
  const toggle = async (c: Channel) => { await api(`/api/channels/${c.id}/join`, { method: c.subscribed ? "DELETE" : "POST" }); reload(); };
  return <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10"><h1 className="text-2xl font-bold">Channels</h1><p className="mt-1 text-muted">Follow creators, read updates and react to channel posts.</p>
    <section className="mt-6 space-y-2 rounded-2xl border border-border bg-elevated p-4"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Channel name" className="w-full rounded-xl bg-field p-3 outline-none" /><input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className="w-full rounded-xl bg-field p-3 outline-none" /><PrimaryButton disabled={!name.trim()} onClick={create}>Create channel</PrimaryButton></section>
    <div className="mt-6 space-y-3">{data?.channels.map((c) => <article key={c.id} className="flex items-center justify-between rounded-2xl border border-border bg-elevated p-4"><div><h2 className="font-semibold">{c.name}</h2><p className="text-sm text-muted">{c.description || "No description"} · {c.members} members</p></div><button onClick={() => toggle(c)} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-hover">{c.subscribed ? "Leave" : "Join"}</button></article>)}{data && data.channels.length === 0 && <p className="text-muted">No channels yet.</p>}</div>
  </main>;
}
