"use client";

import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { PrimaryButton } from "@/components/ui";

type Live = { id: number; title: string; status: string; scheduledAt: number | null; startedAt: number | null; viewers: number; username: string };

export default function LivePage() {
  const { data, reload } = useApi<{ lives: Live[] }>("/api/live");
  const [title, setTitle] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const create = async () => { if (!title.trim()) return; await api("/api/live", { body: { title, scheduledAt: scheduledAt ? new Date(scheduledAt).getTime() : undefined } }); setTitle(""); setScheduledAt(""); reload(); };
  const end = async (id: number) => { await api(`/api/live/${id}`, { method: "PATCH", body: { action: "end" } }); reload(); };
  return <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10"><h1 className="text-2xl font-bold">Live</h1><p className="mt-1 text-muted">Start a live room or schedule one for your followers.</p>
    <section className="mt-6 rounded-2xl border border-border bg-elevated p-4"><div className="flex flex-wrap gap-2"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Live title" className="min-w-[220px] flex-1 rounded-xl bg-field p-3 outline-none" /><input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="rounded-xl bg-field p-3 outline-none" /><PrimaryButton disabled={!title.trim()} onClick={create}>{scheduledAt ? "Schedule" : "Go live"}</PrimaryButton></div></section>
    <div className="mt-6 space-y-3">{data?.lives.map((live) => <article key={live.id} className="rounded-2xl border border-border bg-elevated p-4"><div className="flex items-center justify-between"><div><h2 className="font-semibold">{live.title}</h2><p className="text-sm text-muted">@{live.username} · {live.viewers} viewers · {live.status}</p></div>{live.status === "live" && <button onClick={() => end(live.id)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-500 hover:bg-hover">End live</button>}</div></article>)}{data && data.lives.length === 0 && <p className="text-muted">No live rooms yet.</p>}</div>
  </main>;
}
