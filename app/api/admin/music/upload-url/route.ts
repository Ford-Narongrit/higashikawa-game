import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import { audioExt, isSlot, MAX_MUSIC_BYTES, MUSIC_BUCKET } from "@/lib/music";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * POST { slot, filename, size } → { path, token }
 * Signed upload URL so the browser sends the file straight to Storage
 * (Vercel functions only accept ~4.5MB request bodies).
 */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  if (!isSlot(body.slot)) return Response.json({ error: "slot" }, { status: 400 });
  const ext = audioExt(body.filename);
  if (!ext) return Response.json({ error: "not an audio file (mp3, m4a, wav, …)" }, { status: 400 });
  if (typeof body.size === "number" && body.size > MAX_MUSIC_BYTES) {
    return Response.json({ error: "file is larger than 50MB" }, { status: 413 });
  }

  const path = `${body.slot}/${randomUUID()}.${ext}`;
  const { data, error } = await supabaseAdmin().storage.from(MUSIC_BUCKET).createSignedUploadUrl(path);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ path, token: data.token });
}
