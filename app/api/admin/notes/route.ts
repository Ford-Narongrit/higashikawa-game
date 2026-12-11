import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { AdminNote } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET → every note, newest first, with its author (admin only: the board itself is anonymous). */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data, error } = await supabaseAdmin()
    .from("notes")
    .select("id, body, color, tilt, hidden, created_at, players(name, room)")
    .order("id", { ascending: false })
    .limit(1000);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const notes: AdminNote[] = (data ?? []).map((n) => {
    const p = n.players as unknown as { name: string; room: string } | null;
    return {
      id: n.id,
      body: n.body,
      color: n.color,
      tilt: n.tilt,
      hidden: n.hidden,
      created_at: n.created_at,
      player_name: p?.name ?? null,
      player_room: p?.room ?? null,
    };
  });
  return Response.json({ notes }, { headers: { "Cache-Control": "no-store" } });
}

/** PATCH { id, hidden } → hide a note from the board (or show it again). Hidden notes are never sent to phones. */
export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  if (!Number.isInteger(body.id) || typeof body.hidden !== "boolean") {
    return Response.json({ error: "id, hidden" }, { status: 400 });
  }
  const { error } = await supabaseAdmin().from("notes").update({ hidden: body.hidden }).eq("id", body.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
