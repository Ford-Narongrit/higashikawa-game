import "server-only";
import { supabaseAdmin } from "./supabase/server";
import { MUSIC_SLOTS, type MusicSlot, type MusicTrack } from "./types";

export const MUSIC_BUCKET = "music";
/** Supabase free plan caps a single upload at 50MB. */
export const MAX_MUSIC_BYTES = 50 * 1024 * 1024;
const AUDIO_EXT = ["mp3", "m4a", "aac", "wav", "ogg", "oga", "flac", "mp4", "webm"];

export function isSlot(v: unknown): v is MusicSlot {
  return typeof v === "string" && (MUSIC_SLOTS as string[]).includes(v);
}

/** Lowercase extension from a file name, or null when it isn't an audio type we accept. */
export function audioExt(filename: unknown): string | null {
  if (typeof filename !== "string") return null;
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return AUDIO_EXT.includes(ext) ? ext : null;
}

/** Paths are built on the server: <slot>/<uuid>.<ext>. */
export const MUSIC_PATH_RE = /^[a-z0-9]+\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/;

/** All tracks, ordered for the playlist, with signed URLs that outlive the event day. */
export async function listTracks(): Promise<MusicTrack[]> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("music_tracks")
    .select("id, slot, title, path, size_bytes, position")
    .order("slot")
    .order("position")
    .order("created_at");
  if (error) throw error;
  const rows = data ?? [];
  const urls: Record<string, string> = {};
  if (rows.length) {
    const { data: signed } = await db.storage
      .from(MUSIC_BUCKET)
      .createSignedUrls(
        rows.map((r) => r.path),
        12 * 60 * 60,
      );
    for (const s of signed ?? []) if (s.signedUrl && s.path) urls[s.path] = s.signedUrl;
  }
  return rows.map(({ path, ...r }) => ({ ...r, url: urls[path] ?? null }));
}
