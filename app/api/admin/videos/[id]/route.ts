import { requireAdmin } from "@/lib/auth";
import { UUID_RE } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isVideoSlot, VIDEO_BUCKET } from "@/lib/videos";

type Params = { params: Promise<{ id: string }> };

/** PATCH { title? , slot? } */
export async function PATCH(request: Request, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return Response.json({ error: "id" }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim().slice(0, 120);
  if (isVideoSlot(body.slot)) patch.slot = body.slot;
  if (!Object.keys(patch).length) return Response.json({ error: "nothing to update" }, { status: 400 });
  const { error } = await supabaseAdmin().from("stage_videos").update(patch).eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

/** DELETE → removes the row and its file (the stage stops it if it was playing). */
export async function DELETE(request: Request, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;
  // media is protected: the admin UI only sends this after the lock is opened
  if (new URL(request.url).searchParams.get("confirm") !== "delete-media") {
    return Response.json({ error: "media is locked (confirm=delete-media required)" }, { status: 403 });
  }
  const { id } = await params;
  if (!UUID_RE.test(id)) return Response.json({ error: "id" }, { status: 400 });
  const db = supabaseAdmin();
  const { data: video } = await db.from("stage_videos").select("path").eq("id", id).maybeSingle();
  if (!video) return Response.json({ ok: true });
  const { error: fileError } = await db.storage.from(VIDEO_BUCKET).remove([video.path]);
  if (fileError) return Response.json({ error: fileError.message }, { status: 500 });
  await db.from("game_state").update({ video_state: "stopped", video_pos_ms: 0 }).eq("video_id", id);
  const { error } = await db.from("stage_videos").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
