"use client";

import Link from "next/link";
import { ChevronLeft, RotateCcw } from "lucide-react";
import { api, useApi } from "@/lib/client";
import type { Post } from "@/lib/types";
import { Spinner } from "@/components/ui";
import { useApp } from "@/components/app-context";

export default function ArchivePage() {
  const { toast } = useApp();
  const { data, loading, setData } = useApi<{ posts: Post[] }>("/api/posts/archived");

  const restore = async (post: Post) => {
    try {
      await api(`/api/posts/${post.id}`, { method: "PATCH", body: { archived: false } });
      setData((current) => current ? { posts: current.posts.filter((item) => item.id !== post.id) } : current);
      toast("Post restored to your profile.");
    } catch (error) {
      toast((error as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-[935px] px-4 pb-10 md:px-8 md:pt-9">
      <header className="-mx-4 mb-6 flex h-11 items-center border-b border-separator px-2 md:mx-0 md:border-0 md:px-0">
        <Link href="/accounts/edit" className="p-1" aria-label="Back">
          <ChevronLeft size={28} />
        </Link>
        <h1 className="flex-1 text-center text-lg font-bold md:text-left">Archive</h1>
        <span className="w-8 md:hidden" />
      </header>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : data?.posts.length ? (
        <div className="grid grid-cols-2 gap-1 md:grid-cols-3 md:gap-4">
          {data.posts.map((post) => (
            <article key={post.id} className="group relative aspect-square overflow-hidden rounded-md bg-secondary">
              {post.media[0] && (post.media[0].kind === "video" ? (
                <video src={post.media[0].url} muted playsInline className="h-full w-full object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.media[0].url} alt={post.altText || post.caption} className="h-full w-full object-cover" />
              ))}
              <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between gap-2 bg-black/65 p-3 text-sm text-white transition-transform group-hover:translate-y-0 group-focus-within:translate-y-0">
                <span className="truncate">{post.caption || "Archived post"}</span>
                <button type="button" onClick={() => restore(post)} className="flex shrink-0 items-center gap-1 font-semibold" aria-label="Restore post">
                  <RotateCcw size={16} /> Restore
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-secondary px-6 py-16 text-center">
          <h2 className="text-xl font-semibold">Your archive is empty</h2>
          <p className="mt-2 text-sm text-muted">Posts you archive will appear here.</p>
        </div>
      )}
    </div>
  );
}
