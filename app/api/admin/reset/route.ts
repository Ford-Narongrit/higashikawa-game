import { requireAdmin } from "@/lib/auth";
import { removePhotoFiles } from "@/lib/storage-purge";
import { supabaseAdmin } from "@/lib/supabase/server";

/** GET → what a RESET would delete, and the media it keeps (for the confirm screen). */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = supabaseAdmin();
  const count = async (table: string) => (await db.from(table).select("*", { count: "exact", head: true })).count ?? 0;
  const [players, scores, boxes, photos, notes, music, videos] = await Promise.all(
    ["players", "score_events", "box_codes", "photos", "notes", "music_tracks", "stage_videos"].map(count),
  );
  return Response.json({ wipe: { players, scores, boxes, photos, notes }, keep: { music, videos } });
}

/**
 * POST { confirm: "RESET" } → wipes players, scores, box codes, board notes, photos (rows + files) and resets
 * game_state. Keeps teams, settings (prize table, photo rules), music and stage videos
 * (tables music_tracks / stage_videos and their buckets are never touched here).
 */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  if (body.confirm !== "RESET") return Response.json({ error: "type RESET to confirm" }, { status: 400 });

  const db = supabaseAdmin();
  let files = 0;
  try {
    files = await removePhotoFiles(db);
  } catch (e) {
    return Response.json({ error: `storage: ${String(e)}` }, { status: 500 });
  }
  const { error } = await db.rpc("reset_game");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, files });
}
