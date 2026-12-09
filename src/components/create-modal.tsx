"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CircleCheck, Images, MapPin } from "lucide-react";
import { api } from "@/lib/client";
import { useApp } from "./app-context";
import { MediaCarousel } from "./media";
import { Avatar, Modal, PrimaryButton, Spinner } from "./ui";

type Picked = { file: File; url: string; kind: "image" | "video" };
type EditSettings = { crop: "original" | "square"; filter: "none" | "grayscale" | "sepia" | "warm"; brightness: number; contrast: number };

const filterCss = (edit: EditSettings) => {
  const preset = edit.filter === "grayscale" ? "grayscale(1)" : edit.filter === "sepia" ? "sepia(.8)" : edit.filter === "warm" ? "sepia(.18) saturate(1.3)" : "none";
  return `${preset} brightness(${edit.brightness}%) contrast(${edit.contrast}%)`;
};

async function processImage(file: File, edit: EditSettings) {
  if (!file.type.startsWith("image/") || (edit.crop === "original" && edit.filter === "none" && edit.brightness === 100 && edit.contrast === 100)) return file;
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not read this image."));
      image.src = sourceUrl;
    });
    const size = edit.crop === "square" ? Math.min(image.naturalWidth, image.naturalHeight) : image.naturalWidth;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = edit.crop === "square" ? size : image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image editing is unavailable in this browser.");
    context.filter = filterCss(edit);
    const sx = edit.crop === "square" ? Math.floor((image.naturalWidth - size) / 2) : 0;
    const sy = edit.crop === "square" ? Math.floor((image.naturalHeight - size) / 2) : 0;
    context.drawImage(image, sx, sy, size, canvas.height, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not export this image.")), "image/jpeg", 0.92));
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg", lastModified: file.lastModified });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

/** Instagram's "Create new post" flow: pick files → preview → caption → share. Also posts stories. */
export function CreateModal() {
  const { createOpen, setCreateOpen } = useApp();
  if (!createOpen) return null;
  return <CreateFlow onClose={() => setCreateOpen(false)} />;
}

function CreateFlow({ onClose }: { onClose: () => void }) {
  const { me, toast } = useApp();
  const [mode, setMode] = useState<"post" | "story">("post");
  const [files, setFiles] = useState<Picked[]>([]);
  const [step, setStep] = useState<"pick" | "preview" | "details" | "sharing" | "done">("pick");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [altText, setAltText] = useState("");
  const [tags, setTags] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [music, setMusic] = useState<File | null>(null);
  const [musicTitle, setMusicTitle] = useState("");
  const [musicArtist, setMusicArtist] = useState("");
  const [storyText, setStoryText] = useState("");
  const [storyLink, setStoryLink] = useState("");
  const [storyLocation, setStoryLocation] = useState("");
  const [storyMention, setStoryMention] = useState("");
  const [storyPoll, setStoryPoll] = useState("");
  const [storyAudience, setStoryAudience] = useState<"followers" | "close_friends">("followers");
  const [storyMusic, setStoryMusic] = useState("");
  const [storyGif, setStoryGif] = useState("");
  const [storySticker, setStorySticker] = useState("");
  const [storyQuestion, setStoryQuestion] = useState("");
  const [storySlider, setStorySlider] = useState("");
  const [storyCountdown, setStoryCountdown] = useState("");
  const [storyDrawing, setStoryDrawing] = useState("");
  const [storyHiddenUsers, setStoryHiddenUsers] = useState("");
  const [reelSpeed, setReelSpeed] = useState(1);
  const [reelText, setReelText] = useState("");
  const [reelSubtitles, setReelSubtitles] = useState("");
  const [reelEffects, setReelEffects] = useState("");
  const [reelTemplate, setReelTemplate] = useState("");
  const [reelAllowDownload, setReelAllowDownload] = useState(false);
  const [edit, setEdit] = useState<EditSettings>({ crop: "original", filter: "none", brightness: 100, contrast: 100 });
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => files.forEach((f) => URL.revokeObjectURL(f.url)), [files]);

  const pick = (list: FileList | null) => {
    if (!list?.length) return;
    const picked = [...list]
      .filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"))
      .slice(0, mode === "story" ? 1 : 10)
      .map((file) => ({ file, url: URL.createObjectURL(file), kind: file.type.startsWith("video/") ? "video" : "image" }) as Picked);
    if (!picked.length) {
      setError("This file is not supported. Please choose photos or videos.");
      return;
    }
    setError(null);
    setFiles(picked);
    setStep("preview");
  };

  const share = async () => {
    setStep("sharing");
    try {
      const form = new FormData();
      if (mode === "story") {
        const storyMedia = await processImage(files[0].file, edit);
        form.append("file", storyMedia);
        form.append("text", storyText);
        form.append("link", storyLink); form.append("location", storyLocation); form.append("mention", storyMention); form.append("poll", storyPoll); form.append("audience", storyAudience); form.append("music", storyMusic); form.append("gif", storyGif); form.append("sticker", storySticker); form.append("question", storyQuestion); form.append("slider", storySlider); form.append("countdown", storyCountdown); form.append("drawing", storyDrawing); form.append("hiddenUsers", storyHiddenUsers);
        await api("/api/stories", { body: form });
      } else {
        const processed = await Promise.all(files.map((f) => processImage(f.file, edit)));
        processed.forEach((file) => form.append("files", file));
        form.append("caption", caption);
        form.append("location", location);
        form.append("altText", altText);
        form.append("tags", tags);
        form.append("collaborators", collaborators);
        if (music) { form.append("music", music); form.append("musicTitle", musicTitle); form.append("musicArtist", musicArtist); }
        if (files.length === 1 && files[0].kind === "video") { form.append("speed", String(reelSpeed)); form.append("reelText", reelText); form.append("subtitles", reelSubtitles); form.append("effects", reelEffects); form.append("template", reelTemplate); form.append("allowDownload", reelAllowDownload ? "1" : "0"); }
        await api("/api/posts", { body: form });
      }
      setStep("done");
    } catch (e) {
      toast((e as Error).message);
      setStep(mode === "story" ? "preview" : "details");
    }
  };

  const saveDraft = async () => {
    try {
      const form = new FormData();
      files.forEach((picked) => form.append("files", picked.file));
      form.append("caption", caption); form.append("location", location); form.append("altText", altText); form.append("tags", tags); form.append("collaborators", collaborators);
      await api("/api/posts/drafts", { method: "POST", body: form });
      toast("Draft saved.");
      onClose();
    } catch (e) { toast((e as Error).message); }
  };

  const close = () => {
    if (step === "done") {
      onClose();
      // Lets the feed, stories bar and profile reload so the new post/story shows up.
      window.dispatchEvent(new Event("snapgram:created"));
      return;
    }
    if (files.length && step !== "sharing") setConfirmDiscard(true);
    else if (step !== "sharing") onClose();
  };

  const title =
    step === "pick"
      ? mode === "story" ? "Add to your story" : "Create new post"
      : step === "preview"
        ? mode === "story" ? "Preview story" : "Preview"
        : step === "details"
          ? "Create new post"
          : step === "sharing"
            ? "Sharing"
            : mode === "story" ? "Story shared" : "Post shared";

  const wide = step === "details";

  return (
    <Modal onClose={close} className={`flex flex-col ${wide ? "w-[min(1100px,95vw)]" : "w-[min(740px,95vw)]"}`}>
      <div className="flex h-[43px] shrink-0 items-center border-b border-separator px-3">
        {step === "preview" || step === "details" ? (
          <button onClick={() => (step === "details" ? setStep("preview") : setConfirmDiscard(true))} className="p-1" aria-label="Back">
            <ArrowLeft size={24} />
          </button>
        ) : (
          <span className="w-8" />
        )}
        <h2 className="flex-1 text-center text-base font-semibold">{title}</h2>
        {step === "preview" ? (
          <button
            className="font-semibold text-link hover:text-link-text"
            onClick={() => (mode === "story" ? share() : setStep("details"))}
          >
            {mode === "story" ? "Share" : "Next"}
          </button>
        ) : step === "details" ? (
          <button className="font-semibold text-link hover:text-link-text" onClick={share}>
            Share
          </button>
        ) : (
          <span className="w-8" />
        )}
      </div>

      <div className={`flex ${wide ? "h-[min(75vh,740px)] max-md:h-auto max-md:flex-col" : mode === "story" && step === "preview" ? "h-[min(75vh,740px)] max-md:flex-col" : "h-[min(75vh,740px)]"}`}>
        {step === "pick" && (
          <div
            className={`flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center ${drag ? "bg-hover" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pick(e.dataTransfer.files);
            }}
          >
            <Images size={88} strokeWidth={0.8} />
            <p className="text-xl">{error ?? "Drag photos and videos here"}</p>
            <PrimaryButton onClick={() => input.current?.click()}>Select from computer</PrimaryButton>
            <input
              ref={input}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              multiple={mode === "post"}
              hidden
              onChange={(e) => pick(e.target.files)}
            />
            <div className="mt-4 flex rounded-lg bg-secondary p-1 text-sm font-semibold">
              {(["post", "story"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded-md px-4 py-1.5 ${mode === m ? "bg-bg shadow-sm" : "text-muted"}`}
                >
                  {m === "post" ? "Post" : "Story"}
                </button>
              ))}
            </div>
          </div>
        )}

        {(step === "preview" || step === "details") && (
          <div className={`relative flex min-h-0 items-center justify-center bg-black ${wide ? "min-w-0 flex-1 max-md:aspect-square" : mode === "story" ? "min-w-0 flex-1 max-md:min-h-[38vh]" : "flex-1"}`}>
            <div className={mode === "story" ? "relative aspect-[9/16] h-full max-h-full max-w-full" : "h-full w-full"}>
              <div className="h-full w-full" style={{ filter: filterCss(edit) }}>
                <MediaCarousel media={files.map((f) => ({ url: f.url, kind: f.kind }))} fit="contain" dotsInside />
              </div>
              {mode === "story" && storyText.trim() && <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 break-words text-center text-2xl font-bold text-white [text-shadow:0_2px_12px_rgba(0,0,0,.9)]">{storyText}</div>}
              {mode === "story" && storySticker && <div className="pointer-events-none absolute bottom-8 left-0 right-0 text-center text-5xl drop-shadow-lg">{storySticker}</div>}
            </div>
          </div>
        )}

        {step === "preview" && mode === "story" && (
          <aside className="flex w-[290px] shrink-0 flex-col gap-3 overflow-y-auto border-l border-separator p-3 text-sm max-md:max-h-[40%] max-md:w-full max-md:border-l-0 max-md:border-t">
            <label className="space-y-1"><span className="font-semibold">Text on story</span><textarea value={storyText} onChange={(e) => setStoryText(e.target.value.slice(0, 1000))} placeholder="Write something…" rows={2} className="w-full resize-none rounded-lg bg-field px-3 py-2 outline-none" /></label>
            <label className="space-y-1"><span className="font-semibold">Audience</span><select value={storyAudience} onChange={(e) => setStoryAudience(e.target.value as "followers" | "close_friends")} className="w-full rounded-lg bg-field px-3 py-2"><option value="followers">Followers</option><option value="close_friends">Close friends</option></select></label>
            <div className="space-y-2 rounded-xl bg-field p-3"><div className="font-semibold">Photo editing</div>
              <label className="flex items-center justify-between gap-2">Crop<select value={edit.crop} onChange={(e) => setEdit({ ...edit, crop: e.target.value as EditSettings["crop"] })} className="rounded-lg bg-bg px-2 py-1"><option value="original">Original</option><option value="square">Square</option></select></label>
              <label className="flex items-center justify-between gap-2">Filter<select value={edit.filter} onChange={(e) => setEdit({ ...edit, filter: e.target.value as EditSettings["filter"] })} className="rounded-lg bg-bg px-2 py-1"><option value="none">None</option><option value="warm">Warm</option><option value="sepia">Sepia</option><option value="grayscale">Grayscale</option></select></label>
              <label className="block">Brightness<input type="range" min="50" max="150" value={edit.brightness} onChange={(e) => setEdit({ ...edit, brightness: Number(e.target.value) })} className="w-full" /></label>
              <label className="block">Contrast<input type="range" min="50" max="150" value={edit.contrast} onChange={(e) => setEdit({ ...edit, contrast: Number(e.target.value) })} className="w-full" /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={storyLink} onChange={(e) => setStoryLink(e.target.value)} placeholder="Link" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyLocation} onChange={(e) => setStoryLocation(e.target.value)} placeholder="Location" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyMention} onChange={(e) => setStoryMention(e.target.value)} placeholder="@Mention" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storySticker} onChange={(e) => setStorySticker(e.target.value)} placeholder="Emoji sticker" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyPoll} onChange={(e) => setStoryPoll(e.target.value)} placeholder="Poll: question|yes|no" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyQuestion} onChange={(e) => setStoryQuestion(e.target.value)} placeholder="Question" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storySlider} onChange={(e) => setStorySlider(e.target.value)} placeholder="Emoji slider" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyCountdown} onChange={(e) => setStoryCountdown(e.target.value)} placeholder="Countdown date" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyGif} onChange={(e) => setStoryGif(e.target.value)} placeholder="GIF URL" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyMusic} onChange={(e) => setStoryMusic(e.target.value)} placeholder="Music URL" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyDrawing} onChange={(e) => setStoryDrawing(e.target.value)} placeholder="Drawing data" className="min-w-0 rounded-lg bg-field px-2 py-2" />
              <input value={storyHiddenUsers} onChange={(e) => setStoryHiddenUsers(e.target.value)} placeholder="Hide usernames" className="min-w-0 rounded-lg bg-field px-2 py-2" />
            </div>
          </aside>
        )}

        {step === "details" && (
          <div className="flex w-full flex-col border-l border-separator md:w-[340px]">
            <div className="flex items-center gap-3 p-4">
              <Avatar src={me.avatar} size={28} />
              <span className="font-semibold">{me.username}</span>
            </div>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value.slice(0, 2200))}
              placeholder="Write a caption..."
              className="h-40 resize-none bg-transparent px-4 text-base outline-none placeholder:text-muted"
              autoFocus
            />
            <div className="border-b border-separator px-4 pb-2 text-right text-xs text-muted">
              {caption.length.toLocaleString()}/2,200
            </div>
            <label className="flex items-center gap-2 border-b border-separator px-4 py-3">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add location"
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
                maxLength={100}
              />
              <MapPin size={18} />
            </label>
            <label className="border-b border-separator px-4 py-3">
              <span className="mb-1 block text-sm font-semibold">Accessibility</span>
              <textarea
                value={altText}
                onChange={(e) => setAltText(e.target.value.slice(0, 1000))}
                placeholder="Write alt text for people using screen readers"
                className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted"
                rows={2}
              />
            </label>
            <label className="flex items-center gap-2 border-b border-separator px-4 py-3">
              <input value={tags} onChange={(e) => setTags(e.target.value.slice(0, 500))} placeholder="Tag people (usernames)" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
            </label>
            <label className="flex items-center gap-2 border-b border-separator px-4 py-3">
              <input value={collaborators} onChange={(e) => setCollaborators(e.target.value.slice(0, 500))} placeholder="Collaborators (usernames)" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
            </label>
            <div className="space-y-2 border-b border-separator px-4 py-3 text-sm">
              <div className="font-semibold">Music from your device</div>
              <input type="file" accept="audio/mpeg,audio/wav,audio/mp4,.mp3,.wav,.m4a" onChange={(e) => setMusic(e.target.files?.[0] ?? null)} className="w-full text-xs" />
              {music && <div className="grid grid-cols-2 gap-2"><input value={musicTitle} onChange={(e) => setMusicTitle(e.target.value)} placeholder="Track title" className="rounded-lg border border-border bg-transparent px-2 py-1" /><input value={musicArtist} onChange={(e) => setMusicArtist(e.target.value)} placeholder="Artist" className="rounded-lg border border-border bg-transparent px-2 py-1" /></div>}
            </div>
            <div className="space-y-3 border-b border-separator px-4 py-3 text-sm">
              <div className="font-semibold">Edit media</div>
              <label className="flex items-center justify-between gap-3">
                <span>Crop</span>
                <select value={edit.crop} onChange={(e) => setEdit({ ...edit, crop: e.target.value as EditSettings["crop"] })} className="rounded-lg bg-secondary px-2 py-1">
                  <option value="original">Original</option><option value="square">Square</option>
                </select>
              </label>
              <label className="flex items-center justify-between gap-3">
                <span>Filter</span>
                <select value={edit.filter} onChange={(e) => setEdit({ ...edit, filter: e.target.value as EditSettings["filter"] })} className="rounded-lg bg-secondary px-2 py-1">
                  <option value="none">None</option><option value="warm">Warm</option><option value="sepia">Sepia</option><option value="grayscale">Grayscale</option>
                </select>
              </label>
              <label className="block">Brightness <input type="range" min="50" max="150" value={edit.brightness} onChange={(e) => setEdit({ ...edit, brightness: Number(e.target.value) })} className="w-full" /></label>
              <label className="block">Contrast <input type="range" min="50" max="150" value={edit.contrast} onChange={(e) => setEdit({ ...edit, contrast: Number(e.target.value) })} className="w-full" /></label>
            </div>
            {files.length === 1 && files[0].kind === "video" && <div className="space-y-2 border-b border-separator px-4 py-3 text-sm"><div className="font-semibold">Reel tools</div><label className="block">Speed <select value={reelSpeed} onChange={(e) => setReelSpeed(Number(e.target.value))} className="ml-2 rounded-lg bg-secondary px-2 py-1"><option value="0.5">0.5×</option><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><input value={reelText} onChange={(e) => setReelText(e.target.value)} placeholder="Overlay text" className="w-full rounded-lg border border-border bg-transparent px-2 py-1" /><input value={reelSubtitles} onChange={(e) => setReelSubtitles(e.target.value)} placeholder="Subtitles" className="w-full rounded-lg border border-border bg-transparent px-2 py-1" /><input value={reelEffects} onChange={(e) => setReelEffects(e.target.value)} placeholder="Effect name" className="w-full rounded-lg border border-border bg-transparent px-2 py-1" /><input value={reelTemplate} onChange={(e) => setReelTemplate(e.target.value)} placeholder="Template" className="w-full rounded-lg border border-border bg-transparent px-2 py-1" /><label className="flex items-center gap-2"><input type="checkbox" checked={reelAllowDownload} onChange={(e) => setReelAllowDownload(e.target.checked)} /> Allow downloads</label></div>}
          </div>
        )}

        {step === "sharing" && (
          <div className="flex flex-1 items-center justify-center">
            <div className="rounded-full p-1 story-ring" style={{ animation: "spin 1.2s linear infinite" }}>
              <div className="h-20 w-20 rounded-full bg-elevated p-1">
                <Spinner size={72} />
              </div>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <CircleCheck size={96} strokeWidth={1} className="text-[#ff3040]" />
            <p className="text-xl">{mode === "story" ? "Your story has been shared." : "Your post has been shared."}</p>
          </div>
        )}
      </div>

      {mode === "post" && step === "details" && <button type="button" onClick={saveDraft} className="border-t border-separator px-4 py-3 text-sm font-semibold text-link">Save draft</button>}

      {confirmDiscard && (
        <Modal onClose={() => setConfirmDiscard(false)} showClose={false} className="w-[400px] max-w-full">
          <div className="px-8 pb-6 pt-8 text-center">
            <h3 className="text-xl">Discard post?</h3>
            <p className="mt-1 text-muted">If you leave, your edits won&apos;t be saved.</p>
          </div>
          <button
            className="min-h-12 w-full border-t border-border text-sm font-bold text-danger"
            onClick={() => {
              setConfirmDiscard(false);
              if (step === "preview") {
                setFiles([]);
                setStep("pick");
              } else onClose();
            }}
          >
            Discard
          </button>
          <button className="min-h-12 w-full border-t border-border text-sm" onClick={() => setConfirmDiscard(false)}>
            Cancel
          </button>
        </Modal>
      )}
    </Modal>
  );
}

