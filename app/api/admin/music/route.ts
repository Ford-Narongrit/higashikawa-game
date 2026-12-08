import { requireAdmin } from "@/lib/auth";
import { isSlot, listTracks, MUSIC_BUCKET, MUSIC_PATH_RE } from "@/lib/music";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** GET → MusicTrack[] (with signed URLs valid 12h). */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return Response.json(await listTracks(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

/** POST { slot, title, path, size_bytes? } → registers a file uploaded via /upload-url, at the end of its slot. */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  if (!isSlot(body.slot) || !title) return Response.json({ error: "slot/title" }, { status: 400 });
  if (typeof body.path !== "string" || !MUSIC_PATH_RE.test(body.path) || !body.path.startsWith(`${body.slot}/`)) {
    return Response.json({ error: "path" }, { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: present } = await db.storage.from(MUSIC_BUCKET).exists(body.path);
  if (!present) return Response.json({ error: "not_uploaded" }, { status: 409 });

  const { data: last } = await db
    .from("music_tracks")
    .select("position")
    .eq("slot", body.slot)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await db
    .from("music_tracks")
    .upsert(
      {
        slot: body.slot,
        title,
        path: body.path,
        size_bytes: Number.isInteger(body.size_bytes) ? body.size_bytes : null,
        position: (last?.position ?? -1) + 1,
      },
      { onConflict: "path" },
    )
    .select("id")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}
