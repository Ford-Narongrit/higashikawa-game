import "server-only";
import { supabaseAdmin } from "./supabase/server";
import { VIDEO_SLOTS, type StageVideo, type VideoSlot } from "./types";

export const VIDEO_BUCKET = "videos";
/** Supabase free plan caps a single upload at 50MB. */
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const VIDEO_MIME: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm" };
/** Paths are built on the server: <slot>/<uuid>.<ext>. */
export const VIDEO_PATH_RE = /^[a-z0-9]+\/[0-9a-f-]{36}\.[a-z0-9]{2,4}$/;

export function isVideoSlot(v: unknown): v is VideoSlot {
  return typeof v === "string" && (VIDEO_SLOTS as string[]).includes(v);
}

export function videoExt(filename: unknown): string | null {
  if (typeof filename !== "string") return null;
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return ext in VIDEO_MIME ? ext : null;
}

/** All videos in slot order, with signed URLs valid 12h (long enough for the event day). */
export async function listVideos(): Promise<StageVideo[]> {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("stage_videos")
    .select("id, slot, title, path, size_bytes, duration_ms, position")
    .order("position")
    .order("created_at");
  if (error) throw error;
  const rows = (data ?? []).sort((a, b) => VIDEO_SLOTS.indexOf(a.slot) - VIDEO_SLOTS.indexOf(b.slot));
  const urls: Record<string, string> = {};
  if (rows.length) {
    const { data: signed } = await db.storage.from(VIDEO_BUCKET).createSignedUrls(rows.map((r) => r.path), 12 * 60 * 60);
    for (const s of signed ?? []) if (s.signedUrl && s.path) urls[s.path] = s.signedUrl;
  }
  return rows.map(({ path, ...r }) => ({ ...r, url: urls[path] ?? null }));
}
