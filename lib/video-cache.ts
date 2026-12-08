"use client";
// วิดีโอบนจอเวที: ดาวน์โหลดเก็บใน Cache Storage ของเบราว์เซอร์ล่วงหน้า (ทีละไฟล์)
// เล่นจาก blob ในเครื่อง → เน็ตหลุดตอนแสดงก็ไม่สะดุด
import { useEffect, useState } from "react";
import type { StageVideo } from "./types";

const CACHE = "videos-v1";
const key = (id: string) => `/__video-cache/${id}`;
const objectUrls = new Map<string, string>();

async function cachedUrl(v: StageVideo): Promise<string | null> {
  const known = objectUrls.get(v.id);
  if (known) return known;
  if (typeof caches === "undefined") return v.url;
  const cache = await caches.open(CACHE);
  let res = await cache.match(key(v.id));
  if (!res) {
    if (!v.url) return null;
    const net = await fetch(v.url);
    if (!net.ok) throw new Error(`HTTP ${net.status}`);
    await cache.put(key(v.id), net.clone());
    res = net;
  }
  const url = URL.createObjectURL(await res.blob());
  objectUrls.set(v.id, url);
  return url;
}

/**
 * Keeps every stage video downloaded. Returns id → playable URL (local blob once cached,
 * the signed URL meanwhile) and how many are ready. Re-checks the list every minute.
 */
export function useStageVideos(enabled = true) {
  const [list, setList] = useState<StageVideo[]>([]);
  const [local, setLocal] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    async function sync() {
      let videos: StageVideo[];
      try {
        const res = await fetch("/api/screen/videos", { cache: "no-store" });
        if (!res.ok) return;
        videos = await res.json();
      } catch {
        return; // offline: keep what we have
      }
      if (stopped) return;
      setList(videos);
      // forget deleted videos
      const ids = new Set(videos.map((v) => v.id));
      for (const [id, url] of objectUrls) {
        if (!ids.has(id)) {
          URL.revokeObjectURL(url);
          objectUrls.delete(id);
          if (typeof caches !== "undefined") void caches.open(CACHE).then((c) => c.delete(key(id)));
        }
      }
      for (const v of videos) {
        if (stopped) return;
        const url = await cachedUrl(v).catch(() => null);
        if (url && url !== v.url) setLocal((m) => (m[v.id] === url ? m : { ...m, [v.id]: url }));
      }
    }
    void sync();
    const id = setInterval(sync, 60_000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [enabled]);

  const urls: Record<string, string> = {};
  for (const v of list) {
    const u = local[v.id] ?? v.url;
    if (u) urls[v.id] = u;
  }
  return { list, urls, ready: list.filter((v) => local[v.id]).length };
}
