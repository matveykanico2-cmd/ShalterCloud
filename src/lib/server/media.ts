import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import { HttpError } from "./http";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_BYTES = 100 * 1024 * 1024;

export const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
};

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "audio/mpeg": ".mp3",
  "audio/wav": ".wav",
  "audio/mp4": ".m4a",
};
const execFileAsync = promisify(execFile);

export type SavedMedia = { url: string; kind: "image" | "video" | "audio" };

export async function saveUpload(file: File, allow: "image" | "any" = "any"): Promise<SavedMedia> {
  const ext = EXT_BY_MIME[file.type];
  if (!ext) throw new HttpError(400, "This file type isn't supported. Use a photo, video, or MP3/WAV/M4A audio file.");
  const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("audio/") ? "audio" : "image";
  if (allow === "image" && kind !== "image") throw new HttpError(400, "Please choose a photo.");
  if (file.size > MAX_BYTES) throw new HttpError(400, "File is too large (100 MB max).");

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const base = crypto.randomBytes(12).toString("hex");
  const input = Buffer.from(await file.arrayBuffer());
  let output: Uint8Array = input;
  let finalExt = ext;
  if (kind === "image" && file.type !== "image/gif") {
    const image = sharp(input).rotate().resize({ width: 2160, height: 2160, fit: "inside", withoutEnlargement: true });
    output = file.type === "image/png" ? await image.png().toBuffer() : file.type === "image/webp" ? await image.webp().toBuffer() : file.type === "image/avif" ? await image.avif().toBuffer() : await image.jpeg({ quality: 90 }).toBuffer();
  } else if (kind === "video") {
    const tempInput = path.join(UPLOAD_DIR, `${base}.input${ext}`);
    const tempOutput = path.join(UPLOAD_DIR, `${base}.processed.mp4`);
    await fs.writeFile(tempInput, input);
    try {
      await execFileAsync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", tempInput, "-c:v", "libx264", "-preset", "fast", "-c:a", "aac", "-movflags", "+faststart", "-y", tempOutput], { maxBuffer: 2 * 1024 * 1024 });
      output = await fs.readFile(tempOutput);
      finalExt = ".mp4";
    } catch {
      throw new HttpError(400, "This video could not be processed.");
    } finally {
      await fs.rm(tempInput, { force: true });
      await fs.rm(tempOutput, { force: true });
    }
  }
  const name = base + finalExt;
  await fs.writeFile(path.join(UPLOAD_DIR, name), output);
  return { url: `/api/media/${name}`, kind };
}

export async function deleteUpload(url: string | null | undefined) {
  if (!url?.startsWith("/api/media/")) return;
  const name = path.basename(url);
  await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
}
