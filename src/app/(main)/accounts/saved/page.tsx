"use client";

import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { PrimaryButton, Spinner } from "@/components/ui";

type Collection = { id: number; name: string; shared: number; count: number };
export default function SavedPage() {
  const { data, reload } = useApi<{ collections: Collection[] }>("/api/collections");
  const [name, setName] = useState("");
  const create = async () => { if (!name.trim()) return; await api("/api/collections", { method: "POST", body: { name } }); setName(""); reload(); };
  if (!data) return <div className="flex justify-center py-20"><Spinner /></div>;
  return <main className="mx-auto max-w-[700px] px-4 py-10"><h1 className="text-2xl font-bold">Saved</h1><div className="mt-5 flex gap-2"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection" className="min-w-0 flex-1 rounded-xl border border-border bg-transparent px-4 py-3" /><PrimaryButton onClick={create}>Create</PrimaryButton></div><div className="mt-6 grid gap-3 sm:grid-cols-2">{data.collections.map((collection) => <div key={collection.id} className="rounded-2xl bg-secondary p-4"><div className="font-semibold">{collection.name}</div><div className="mt-1 text-sm text-muted">{collection.count} saved posts {collection.shared ? "· shared" : ""}</div><button type="button" onClick={async () => { await api(`/api/collections?id=${collection.id}`, { method: "DELETE" }); reload(); }} className="mt-3 text-sm font-semibold text-danger">Delete collection</button></div>)}</div></main>;
}
