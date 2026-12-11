import { randomInt } from "node:crypto";
import { playerFromRequest } from "@/lib/auth";
import { cleanNoteBody, NOTE_COLORS, NOTE_MAX_CHARS, noteLength } from "@/lib/notes";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function maxNotes(): Promise<number> {
  const { data, error } = await supabaseAdmin().from("settings").select("max_notes_per_player").single();
  if (error) throw error;
  return data.max_notes_per_player;
}

/**
 * GET (Bearer) → { max, mine: [note ids] }. The board itself is read straight from Supabase
 * (board_notes, anon-readable, no authors); this only tells the phone which notes are its own.
 */
export async function GET(request: Request) {
  const player = await playerFromRequest(request);
  if (!player) return Response.json({ error: "unauthorized" }, { status: 401 });
  const [max, { data, error }] = await Promise.all([
    maxNotes(),
    supabaseAdmin().from("notes").select("id").eq("player_id", player.id).order("id"),
  ]);
  if (error) return Response.json({ error: "server" }, { status: 500 });
  return Response.json({ max, mine: (data ?? []).map((n) => n.id) }, { headers: { "Cache-Control": "no-store" } });
}

/** POST { body, color } (Bearer) → posts a note. The tilt is picked here so every screen shows the same one. */
export async function POST(request: Request) {
  const player = await playerFromRequest(request);
  if (!player) return Response.json({ error: "unauthorized" }, { status: 401 });
  const input = await request.json().catch(() => ({}));
  const body = cleanNoteBody(input.body);
  if (!body) return Response.json({ error: "empty" }, { status: 400 });
  if (noteLength(body) > NOTE_MAX_CHARS) return Response.json({ error: "too_long" }, { status: 400 });
  const color = Number.isInteger(input.color) && input.color >= 0 && input.color < NOTE_COLORS.length ? input.color : 0;

  const { data, error } = await supabaseAdmin().rpc("post_note", {
    p_player_id: player.id,
    p_body: body,
    p_color: color,
    p_tilt: randomInt(-5, 6),
  });
  if (error) {
    if (error.message.includes("note_limit")) return Response.json({ error: "note_limit" }, { status: 429 });
    if (error.message.includes("closed")) return Response.json({ error: "closed" }, { status: 403 });
    console.error("post_note", error);
    return Response.json({ error: "server" }, { status: 500 });
  }
  return Response.json({ id: data.id });
}
