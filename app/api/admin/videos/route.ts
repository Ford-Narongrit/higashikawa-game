import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isVideoSlot, listVideos, VIDEO_BUCKET, VIDEO_PATH_RE } from "@/lib/videos";

export const dynamic = "force-dynamic";

/** GET → StageVideo[] (signed URLs valid 12h). */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return Response.json(await listVideos(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

/** POST { slot, title, path, size_bytes?, duration_ms? } → registers a file uploaded via /upload-url. */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (!isVideoSlot(body.slot) || !title) return Response.json({ error: "slot/title" }, { status: 400 });
  if (typeof body.path !== "string" || !VIDEO_PATH_RE.test(body.path) || !body.path.startsWith(`${body.slot}/`)) {
    return Response.json({ error: "path" }, { status: 400 });
  }
  const db = supabaseAdmin();
  const { data: present } = await db.storage.from(VIDEO_BUCKET).exists(body.path);
  if (!present) return Response.json({ error: "not_uploaded" }, { status: 409 });

  const { data: last } = await db
    .from("stage_videos")
    .select("position")
    .eq("slot", body.slot)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await db
    .from("stage_videos")
    .upsert(
      {
        slot: body.slot,
        title,
        path: body.path,
        size_bytes: Number.isInteger(body.size_bytes) ? body.size_bytes : null,
        duration_ms: Number.isInteger(body.duration_ms) && body.duration_ms > 0 ? body.duration_ms : null,
        position: (last?.position ?? -1) + 1,
      },
      { onConflict: "path" },
    )
    .select("id")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}
