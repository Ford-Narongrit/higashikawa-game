import { requireAdmin } from "@/lib/auth";
import { UUID_RE } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * POST { action, id? } — controls the video on the stage screen. Times come from the server clock.
 *   play    { id } → switch the stage to 'video' and play `id` from the start
 *   pause          → keep the position
 *   resume         → continue from the position
 *   restart        → back to 0 and play
 *   stop           → stop and rewind (the stage keeps showing the first frame)
 */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const db = supabaseAdmin();
  const { data: cur, error } = await db
    .from("game_state")
    .select("video_id, video_state, video_started_at, video_pos_ms")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const pos = cur.video_state === "playing" && cur.video_started_at ? Math.max(0, now - Date.parse(cur.video_started_at)) : cur.video_pos_ms;
  let patch: Record<string, unknown>;

  switch (body.action) {
    case "play":
      if (typeof body.id !== "string" || !UUID_RE.test(body.id)) return Response.json({ error: "id" }, { status: 400 });
      patch = { screen_view: "video", video_id: body.id, video_state: "playing", video_started_at: iso(now), video_pos_ms: 0 };
      break;
    case "pause":
      if (cur.video_state !== "playing") return Response.json({ error: "not playing" }, { status: 400 });
      patch = { video_state: "paused", video_pos_ms: Math.round(pos), video_started_at: null };
      break;
    case "resume":
      if (!cur.video_id) return Response.json({ error: "no video" }, { status: 400 });
      patch = { video_state: "playing", video_started_at: iso(now - pos) };
      break;
    case "restart":
      if (!cur.video_id) return Response.json({ error: "no video" }, { status: 400 });
      patch = { video_state: "playing", video_started_at: iso(now), video_pos_ms: 0 };
      break;
    case "stop":
      patch = { video_state: "stopped", video_started_at: null, video_pos_ms: 0 };
      break;
    default:
      return Response.json({ error: "unknown action" }, { status: 400 });
  }

  const { data, error: upErr } = await db
    .from("game_state")
    .update({ ...patch, updated_at: iso(now) })
    .eq("id", true)
    .select()
    .single();
  if (upErr) return Response.json({ error: upErr.message }, { status: 500 });
  return Response.json(data);
}
