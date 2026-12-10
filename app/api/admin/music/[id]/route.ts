import { requireAdmin } from "@/lib/auth";
import { isSlot, MUSIC_BUCKET } from "@/lib/music";
import { UUID_RE } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH { title? } rename · { slot? } move to another slot (goes to the end) ·
 * { move: -1 | 1 } swap with the neighbour in the same slot.
 */
export async function PATCH(request: Request, { params }: Params) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!UUID_RE.test(id)) return Response.json({ error: "id" }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const db = supabaseAdmin();

  const { data: track } = await db.from("music_tracks").select("id, slot, position").eq("id", id).maybeSingle();
  if (!track) return Response.json({ error: "not found" }, { status: 404 });

  if (body.move === -1 || body.move === 1) {
    // Re-number the slot 0..n-1 in its current order, then swap the two neighbours.
    const { data: rows } = await db
      .from("music_tracks")
      .select("id")
      .eq("slot", track.slot)
      .order("position")
      .order("created_at");
    const ids = (rows ?? []).map((r) => r.id);
    const i = ids.indexOf(id);
    const j = i + body.move;
    if (i < 0 || j < 0 || j >= ids.length) return Response.json({ ok: true });
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const results = await Promise.all(
      ids.map((tid, position) => db.from("music_tracks").update({ position }).eq("id", tid)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) return Response.json({ error: failed.error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim().slice(0, 120);
  if (isSlot(body.slot) && body.slot !== track.slot) {
    const { data: last } = await db
      .from("music_tracks")
      .select("position")
      .eq("slot", body.slot)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    patch.slot = body.slot;
    patch.position = (last?.position ?? -1) + 1;
  }
  if (!Object.keys(patch).length) return Response.json({ error: "nothing to update" }, { status: 400 });
  const { error } = await db.from("music_tracks").update(patch).eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

/** DELETE → removes the row and its file. */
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
  const { data: track } = await db.from("music_tracks").select("path").eq("id", id).maybeSingle();
  if (!track) return Response.json({ ok: true });
  const { error: fileError } = await db.storage.from(MUSIC_BUCKET).remove([track.path]);
  if (fileError) return Response.json({ error: fileError.message }, { status: 500 });
  const { error } = await db.from("music_tracks").delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
