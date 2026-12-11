import { requireAdmin } from "@/lib/auth";
import { gameState } from "@/lib/players";
import { supabaseAdmin } from "@/lib/supabase/server";
import { SCREEN_VIEWS, type ScreenView } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return Response.json(await gameState());
}

/** PATCH { screen_view?, rules_step?, game_round?, music_playing?, box_open?, photo_open?, board_open?, booth_open? }. teams_revealed is only set via /reveal. */
export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (SCREEN_VIEWS.includes(body.screen_view as ScreenView)) patch.screen_view = body.screen_view;
  if (Number.isInteger(body.rules_step) && body.rules_step >= 0 && body.rules_step <= 30) {
    patch.rules_step = body.rules_step;
  }
  if (Number.isInteger(body.game_round) && body.game_round >= 1 && body.game_round <= 10) {
    patch.game_round = body.game_round;
  }
  if (typeof body.music_playing === "boolean") {
    patch.music_playing = body.music_playing;
    patch.music_at = new Date().toISOString();
  }
  if (typeof body.box_open === "boolean") patch.box_open = body.box_open;
  if (typeof body.photo_open === "boolean") patch.photo_open = body.photo_open;
  if (typeof body.board_open === "boolean") patch.board_open = body.board_open;
  if (typeof body.booth_open === "boolean") patch.booth_open = body.booth_open;
  if (!Object.keys(patch).length) return Response.json({ error: "nothing to update" }, { status: 400 });

  const { data, error } = await supabaseAdmin()
    .from("game_state")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}
