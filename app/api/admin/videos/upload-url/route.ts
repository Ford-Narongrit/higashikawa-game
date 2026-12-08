import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isVideoSlot, MAX_VIDEO_BYTES, VIDEO_BUCKET, videoExt } from "@/lib/videos";

/** POST { slot, filename, size } → { path, token } — the browser uploads straight to Storage. */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  if (!isVideoSlot(body.slot)) return Response.json({ error: "slot" }, { status: 400 });
  const ext = videoExt(body.filename);
  if (!ext) return Response.json({ error: "not a video file (mp4, mov, webm)" }, { status: 400 });
  if (typeof body.size === "number" && body.size > MAX_VIDEO_BYTES) {
    return Response.json({ error: "file is larger than 50MB" }, { status: 413 });
  }
  const path = `${body.slot}/${randomUUID()}.${ext}`;
  const { data, error } = await supabaseAdmin().storage.from(VIDEO_BUCKET).createSignedUploadUrl(path);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ path, token: data.token });
}
