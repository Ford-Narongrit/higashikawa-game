"use client";

/**
 * Saves a picture on the phone: the share sheet ("Save Image" / 画像を保存 goes straight to the photo
 * library) where it can share files, otherwise a normal download.
 */
export async function saveImage(file: File, url?: string) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const href = url ?? URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = href;
  a.download = file.name;
  a.click();
  if (!url) setTimeout(() => URL.revokeObjectURL(href), 10_000);
}
