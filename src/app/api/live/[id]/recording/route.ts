import { route, intParam, HttpError } from "@/lib/server/http";
import { get, run } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { saveUpload } from "@/lib/server/media";
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => { const me = await requireUser(); const id = intParam((await params).id); if (!get("SELECT 1 FROM live_streams WHERE id = ? AND user_id = ?", id, me.id)) throw new HttpError(403, "Only the host can upload a recording."); const file = (await req.formData()).get("file"); if (!(file instanceof File) || !file.size) throw new HttpError(400, "Recording file is required."); const media = await saveUpload(file); if (media.kind !== "video") throw new HttpError(400, "Recording must be a video."); run("UPDATE live_streams SET recording_url = ?, status = 'archived' WHERE id = ?", media.url, id); return { recordingUrl: media.url, archived: true }; });
