"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MemoryPhoto } from "./memory";
import { supabaseBrowser } from "./supabase/client";

/** Signed URLs last 2 h; re-sign well before that, otherwise keep the old URL so images aren't re-downloaded. */
const RESIGN_MS = 80 * 60_000;

/**
 * Approved photos for the memory board. `url` is /api/screen/photos?full=1 (stage) or /api/memories
 * (phones, with the player's token). Reloads when a photo is approved — that writes a 'photo'
 * score_event, which is anon-readable realtime — with a random delay so 150 phones don't ask at once.
 */
export function useMemoryPhotos(url: string, headers?: Record<string, string>, enabled = true) {
  const [photos, setPhotos] = useState<MemoryPhoto[] | null>(null);
  const known = useRef(new Map<string, { p: MemoryPhoto; at: number }>());
  const headerKey = JSON.stringify(headers ?? {});

  const reload = useCallback(async () => {
    try {
      const res = await fetch(url, { headers: JSON.parse(headerKey), cache: "no-store" });
      if (!res.ok) return;
      const list: MemoryPhoto[] = await res.json();
      const now = Date.now();
      const next = new Map<string, { p: MemoryPhoto; at: number }>();
      for (const p of list) {
        const old = known.current.get(p.id);
        next.set(p.id, old && now - old.at < RESIGN_MS ? { p: { ...p, url: old.p.url, full: old.p.full ?? p.full }, at: old.at } : { p, at: now });
      }
      known.current = next;
      setPhotos([...next.values()].map((v) => v.p));
    } catch {
      // offline: keep what we have
    }
  }, [url, headerKey]);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = (max: number) => {
      clearTimeout(timer);
      timer = setTimeout(reload, Math.random() * max);
    };
    const supabase = supabaseBrowser();
    const channel = supabase
      .channel(`memory-photos-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "score_events", filter: "kind=eq.photo" }, () =>
        soon(4000),
      )
      .subscribe();
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch; state is set after the await
    reload();
    const poll = setInterval(() => document.visibilityState === "visible" && reload(), 60_000);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [enabled, reload]);

  return { photos, reload };
}
