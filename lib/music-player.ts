"use client";
// เครื่องเล่นเพลงของหน้า /admin (เล่นจากหน้าต่างแอดมินบน Mac → ลำโพงเดียวกับจอเวที)
// - ไฟล์ทุกเพลงถูกเก็บใน Cache Storage ของเบราว์เซอร์ จึงเล่นได้แม้ Wi-Fi หลุด หรือรีโหลดหน้า
// - กด "หยุด" แล้วเสียงหยุดทันที (สำคัญสำหรับเก้าอี้ดนตรี) กด "เล่นต่อ" เล่นต่อจากจุดเดิม
import { useSyncExternalStore } from "react";
import { postStage } from "./stage-channel";
import { MUSIC_SLOTS, type MusicSlot, type MusicTrack } from "./types";

export type EndMode = "next" | "stop" | "repeat";
export type CacheStatus = "loading" | "ready" | "error";

/** What happens when a track ends, per slot. Performances play once; everything else keeps going. */
export const DEFAULT_END_MODE: Record<MusicSlot, EndMode> = {
  opening: "next",
  show1: "stop",
  game1: "next",
  break: "next",
  game2: "next",
  show2: "stop",
  closing: "next",
  other: "stop",
};

const CACHE_NAME = "music-v1";
const cacheKey = (id: string) => `/__music-cache/${id}`;
const TRACKS_KEY = "music-tracks";

type Snapshot = {
  tracks: MusicTrack[];
  status: Record<string, CacheStatus>;
  currentId: string | null;
  playing: boolean;
  fading: boolean;
  time: number;
  duration: number;
  volume: number;
  endMode: EndMode;
  /** Music is meant to be playing (changes only on real starts/stops, not between tracks). */
  live: boolean;
};

let snap: Snapshot = {
  tracks: [],
  status: {},
  currentId: null,
  playing: false,
  fading: false,
  time: 0,
  duration: 0,
  volume: 1,
  endMode: "next",
  live: false,
};
const listeners = new Set<() => void>();
const objectUrls = new Map<string, string>();
let audio: HTMLAudioElement | null = null;
let fadeTimer: ReturnType<typeof setInterval> | null = null;
let downloading = false;

function set(patch: Partial<Snapshot>) {
  snap = { ...snap, ...patch };
  listeners.forEach((l) => l());
}

/** Tell the stage screen (game1 dance view) at once that music started/stopped. */
function announce(live: boolean) {
  if (snap.live !== live) set({ live });
  postStage({ type: "music", playing: live, at: Date.now() });
}

function el(): HTMLAudioElement {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "auto";
  audio.addEventListener("timeupdate", () => set({ time: audio!.currentTime }));
  audio.addEventListener("durationchange", () => set({ duration: audio!.duration || 0 }));
  audio.addEventListener("play", () => set({ playing: true }));
  audio.addEventListener("pause", () => set({ playing: false }));
  audio.addEventListener("ended", onEnded);
  return audio;
}

function onEnded() {
  const cur = currentTrack();
  if (!cur) return;
  if (snap.endMode === "repeat") return play(cur.id);
  if (snap.endMode === "next") {
    const list = slotTracks(cur.slot);
    if (list.length) return play(list[(list.findIndex((t) => t.id === cur.id) + 1) % list.length].id);
  }
  set({ playing: false, time: 0 });
  announce(false);
}

export function slotTracks(slot: MusicSlot): MusicTrack[] {
  return snap.tracks.filter((t) => t.slot === slot);
}

function currentTrack(): MusicTrack | undefined {
  return snap.tracks.find((t) => t.id === snap.currentId);
}

// ---------------------------------------------------------------------------
// Track list + offline cache
// ---------------------------------------------------------------------------

/** No network: fall back to the last known list (files come from Cache Storage). */
export function loadOfflineTrackList() {
  if (snap.tracks.length) return;
  try {
    const saved: MusicTrack[] = JSON.parse(localStorage.getItem(TRACKS_KEY) ?? "[]");
    if (saved.length) setTracks(saved);
  } catch {}
}

export function setTracks(tracks: MusicTrack[]) {
  const sorted = [...tracks].sort(
    (a, b) => MUSIC_SLOTS.indexOf(a.slot) - MUSIC_SLOTS.indexOf(b.slot) || a.position - b.position,
  );
  try {
    localStorage.setItem(TRACKS_KEY, JSON.stringify(sorted));
  } catch {}
  const ids = new Set(sorted.map((t) => t.id));
  for (const [id, url] of objectUrls) {
    if (!ids.has(id)) {
      URL.revokeObjectURL(url);
      objectUrls.delete(id);
      if (typeof caches !== "undefined") void caches.open(CACHE_NAME).then((c) => c.delete(cacheKey(id)));
    }
  }
  set({ tracks: sorted });
  void downloadAll();
}

/** Downloads every track into Cache Storage (one at a time, so playback isn't starved). */
async function downloadAll() {
  if (downloading) return;
  downloading = true;
  try {
    for (const t of snap.tracks) {
      if (objectUrls.has(t.id)) continue;
      set({ status: { ...snap.status, [t.id]: "loading" } });
      const url = await objectUrlFor(t).catch(() => null);
      set({ status: { ...snap.status, [t.id]: url ? "ready" : "error" } });
    }
  } finally {
    downloading = false;
  }
}

/** Object URL from the browser cache only (fast, works offline); null when not cached yet. */
async function fromCache(t: MusicTrack): Promise<string | null> {
  const existing = objectUrls.get(t.id);
  if (existing) return existing;
  if (typeof caches === "undefined") return null;
  const res = await (await caches.open(CACHE_NAME)).match(cacheKey(t.id));
  if (!res) return null;
  const url = URL.createObjectURL(await res.blob());
  objectUrls.set(t.id, url);
  return url;
}

async function objectUrlFor(t: MusicTrack): Promise<string> {
  const cached = await fromCache(t);
  if (cached) return cached;
  if (!t.url) throw new Error("no url");
  const res = await fetch(t.url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (typeof caches !== "undefined") await (await caches.open(CACHE_NAME)).put(cacheKey(t.id), res.clone());
  const url = URL.createObjectURL(await res.blob());
  objectUrls.set(t.id, url);
  return url;
}

export function retryDownloads() {
  const status = { ...snap.status };
  for (const id in status) if (status[id] === "error") delete status[id];
  set({ status });
  void downloadAll();
}

export async function forgetCached(id: string) {
  const url = objectUrls.get(id);
  if (url) URL.revokeObjectURL(url);
  objectUrls.delete(id);
  if (typeof caches !== "undefined") await (await caches.open(CACHE_NAME)).delete(cacheKey(id));
}

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------

function cancelFade() {
  if (fadeTimer) clearInterval(fadeTimer);
  fadeTimer = null;
  if (audio) audio.volume = snap.volume;
  if (snap.fading) set({ fading: false });
}

export async function play(id: string) {
  const t = snap.tracks.find((x) => x.id === id);
  if (!t) return;
  cancelFade();
  const a = el();
  const slotChanged = currentTrack()?.slot !== t.slot;
  set({ currentId: id, time: 0, duration: 0, ...(slotChanged ? { endMode: DEFAULT_END_MODE[t.slot] } : {}) });
  // Cached copy if we have it, otherwise stream from the signed URL (downloadAll caches it meanwhile).
  const src = (await fromCache(t).catch(() => null)) ?? t.url;
  if (!src || snap.currentId !== id) return;
  a.src = src;
  a.volume = snap.volume;
  announce(true);
  await a.play().catch(() => {
    set({ playing: false });
    announce(false);
  });
}

/** Instant stop that keeps the position (musical chairs). */
export function pause() {
  cancelFade();
  audio?.pause();
  announce(false);
}

export function resume() {
  if (!audio?.src) return;
  cancelFade();
  announce(true);
  void audio.play().catch(() => announce(false));
}

export function step(dir: 1 | -1) {
  const cur = currentTrack();
  if (!cur) return;
  const list = slotTracks(cur.slot);
  const i = list.findIndex((t) => t.id === cur.id);
  void play(list[(i + dir + list.length) % list.length].id);
}

export function seek(seconds: number) {
  if (audio && Number.isFinite(seconds)) audio.currentTime = seconds;
}

export function setVolume(v: number) {
  set({ volume: v });
  if (audio && !fadeTimer) audio.volume = v;
}

export function setEndMode(mode: EndMode) {
  set({ endMode: mode });
}

/** Fade to silence over `ms`, then pause and rewind (for the end of a section). */
export function fadeOut(ms = 3000) {
  if (!audio || audio.paused || fadeTimer) return;
  const a = audio;
  const start = a.volume;
  const t0 = performance.now();
  set({ fading: true });
  fadeTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    a.volume = start * (1 - k);
    if (k >= 1) {
      a.pause();
      a.currentTime = 0;
      cancelFade();
      announce(false);
    }
  }, 50);
}

// ---------------------------------------------------------------------------

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const getSnap = () => snap;

export function useMusic(): Snapshot {
  return useSyncExternalStore(subscribe, getSnap, getSnap);
}
