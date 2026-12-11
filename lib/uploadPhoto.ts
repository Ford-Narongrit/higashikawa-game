"use client";
import { supabaseBrowser } from "./supabase/client";

/**
 * Sends a finished booth picture to the review queue: signed upload URLs → both files → register.
 * Throws Error(code) with the API's error code (photo_limit, closed, no_team, too_long, upload, server…).
 */
export async function uploadPhoto(token: string, full: Blob, thumb: Blob, caption: string): Promise<void> {
  const auth = { Authorization: `Bearer ${token}` };
  const res = await fetch("/api/photos/upload-url", { method: "POST", headers: auth });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "server");
  const target = await res.json();
  const bucket = supabaseBrowser().storage.from("photos");
  const opts = { contentType: "image/jpeg", upsert: true };
  const [a, b] = await Promise.all([
    bucket.uploadToSignedUrl(target.full.path, target.full.token, full, opts),
    bucket.uploadToSignedUrl(target.thumb.path, target.thumb.token, thumb, opts),
  ]);
  if (a.error || b.error) throw new Error("upload");
  const done = await fetch("/api/photos", {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ id: target.id, caption }),
  });
  if (!done.ok) throw new Error((await done.json().catch(() => ({}))).error ?? "server");
}
