"use client";
import { useCallback, useEffect, useState } from "react";
import { useAdminCopy } from "@/lib/admin-lang";
import {
  fadeOut,
  forgetCached,
  pause,
  play,
  resume,
  retryDownloads,
  seek,
  setEndMode,
  setTracks,
  setVolume,
  step,
  useMusic,
  loadOfflineTrackList,
  type EndMode,
} from "@/lib/music-player";
import { supabaseBrowser } from "@/lib/supabase/client";
import { MUSIC_SLOTS, type MusicSlot, type MusicTrack } from "@/lib/types";
import { api, btn, card } from "./api";
import { MEDIA_DELETE_CONFIRM, useMediaUnlocked } from "@/lib/media-lock";

const MIME_BY_EXT: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  flac: "audio/flac",
  webm: "audio/webm",
};

function titleFromFile(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim().slice(0, 120) || "track";
}

function mmss(s: number) {
  if (!Number.isFinite(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/** Track library by slot: upload, rename, reorder, delete, ▶. */
export function MusicPanel({ onError }: { onError: (e: string) => void }) {
  const t = useAdminCopy();
  const unlocked = useMediaUnlocked();
  const music = useMusic();
  const [uploading, setUploading] = useState<{ slot: MusicSlot; done: number; total: number } | null>(null);

  const load = useCallback(
    // Offline: keep playing from the browser cache with the last known list.
    () => api<MusicTrack[]>("/api/admin/music").then(setTracks).catch(loadOfflineTrackList),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function upload(slot: MusicSlot, files: FileList) {
    const list = [...files];
    setUploading({ slot, done: 0, total: list.length });
    try {
      for (const [i, file] of list.entries()) {
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
        const target = await api<{ path: string; token: string }>("/api/admin/music/upload-url", "POST", {
          slot,
          filename: file.name,
          size: file.size,
        });
        const { error } = await supabaseBrowser()
          .storage.from("music")
          .uploadToSignedUrl(target.path, target.token, file, {
            contentType: file.type.startsWith("audio/") ? file.type : (MIME_BY_EXT[ext] ?? "audio/mpeg"),
          });
        if (error) throw new Error(`${file.name}: ${error.message}`);
        await api("/api/admin/music", "POST", {
          slot,
          title: titleFromFile(file.name),
          path: target.path,
          size_bytes: file.size,
        });
        setUploading({ slot, done: i + 1, total: list.length });
      }
    } catch (e) {
      onError(String(e));
    } finally {
      setUploading(null);
      load();
    }
  }

  async function run(action: () => Promise<unknown>) {
    try {
      await action();
    } catch (e) {
      onError(String(e));
    }
    load();
  }

  const rename = (tr: MusicTrack) => {
    const title = prompt(t.renamePrompt, tr.title)?.trim();
    if (title && title !== tr.title) run(() => api(`/api/admin/music/${tr.id}`, "PATCH", { title }));
  };
  const move = (tr: MusicTrack, dir: -1 | 1) => run(() => api(`/api/admin/music/${tr.id}`, "PATCH", { move: dir }));
  const remove = (tr: MusicTrack) => {
    if (!unlocked) return;
    if (!confirm(t.deleteTrackConfirm(tr.title))) return;
    if (music.currentId === tr.id) pause();
    run(async () => {
      await api(`/api/admin/music/${tr.id}?${MEDIA_DELETE_CONFIRM}`, "DELETE");
      await forgetCached(tr.id);
    });
  };

  const ready = music.tracks.filter((x) => music.status[x.id] === "ready").length;
  const failed = music.tracks.some((x) => music.status[x.id] === "error");

  return (
    <section className={card}>
      <div className="mb-1 flex flex-wrap items-center gap-3">
        <h2 className="font-bold">🎵 {t.music}</h2>
        <span className={`text-sm ${ready === music.tracks.length ? "text-green-400" : "text-yellow-400"}`}>
          {t.musicReady(ready, music.tracks.length)}
        </span>
        {failed && (
          <button onClick={retryDownloads} className={`${btn} bg-zinc-700 py-1 text-sm`}>
            {t.retryDownload}
          </button>
        )}
      </div>
      <p className="mb-3 text-xs text-zinc-500">{t.musicHelp}</p>

      <div className="grid gap-3 md:grid-cols-2">
        {MUSIC_SLOTS.map((slot) => {
          const tracks = music.tracks.filter((x) => x.slot === slot);
          const busy = uploading?.slot === slot;
          return (
            <div key={slot} className="rounded-lg border border-zinc-800 p-2">
              <div className="mb-1 flex items-center gap-2">
                <p className="font-bold">{t.musicSlots[slot]}</p>
                <label
                  className={`${btn} ml-auto cursor-pointer bg-zinc-800 py-1 text-sm ${uploading ? "pointer-events-none opacity-40" : ""}`}
                >
                  {busy ? t.uploading(uploading.done, uploading.total) : t.upload}
                  <input
                    type="file"
                    accept="audio/*,.mp3,.m4a,.wav,.aac"
                    multiple
                    hidden
                    onChange={(e) => {
                      if (e.target.files?.length) upload(slot, e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {!tracks.length && <p className="py-1 text-sm text-zinc-600">{t.noTracks}</p>}
              <ol className="flex flex-col">
                {tracks.map((tr, i) => {
                  const current = music.currentId === tr.id;
                  const status = music.status[tr.id];
                  return (
                    <li
                      key={tr.id}
                      className={`flex items-center gap-1 rounded px-1 text-sm ${current ? "bg-indigo-950" : ""}`}
                    >
                      <button
                        onClick={() => (current && music.playing ? pause() : play(tr.id))}
                        className={`${btn} w-9 shrink-0 px-0 py-1 ${current && music.playing ? "bg-red-600" : "bg-green-700"}`}
                      >
                        {current && music.playing ? "⏸" : "▶"}
                      </button>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          status === "ready" ? "bg-green-500" : status === "error" ? "bg-red-500" : "bg-yellow-500"
                        }`}
                        title={status}
                      />
                      <button onClick={() => rename(tr)} className="min-w-0 flex-1 truncate py-1 text-left" title={tr.title}>
                        {tr.title}
                      </button>
                      <button disabled={i === 0} onClick={() => move(tr, -1)} className="px-1 text-zinc-400 disabled:opacity-20">
                        ↑
                      </button>
                      <button
                        disabled={i === tracks.length - 1}
                        onClick={() => move(tr, 1)}
                        className="px-1 text-zinc-400 disabled:opacity-20"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => remove(tr)}
                        disabled={!unlocked}
                        title={unlocked ? undefined : t.mediaLockedHint}
                        className="px-1 text-red-400 disabled:text-zinc-600"
                      >
                        {unlocked ? "✕" : "🔒"}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Always-visible player at the bottom of /admin. The big button stops instantly (musical chairs). */
export function MusicBar() {
  const t = useAdminCopy();
  const m = useMusic();
  const cur = m.tracks.find((x) => x.id === m.currentId);
  if (!m.tracks.length) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-700 bg-zinc-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-2">
        {cur ? (
          <>
            <button
              onClick={() => (m.playing ? pause() : resume())}
              className={`${btn} w-36 py-3 text-xl ${m.playing ? "bg-red-600 hover:bg-red-500" : "bg-green-600 hover:bg-green-500"}`}
            >
              {m.playing ? t.stop : t.resume}
            </button>
            <button onClick={() => step(-1)} className={`${btn} bg-zinc-800`}>
              ⏮
            </button>
            <button onClick={() => step(1)} className={`${btn} bg-zinc-800`}>
              ⏭
            </button>
            <div className="flex min-w-48 flex-1 flex-col gap-1">
              <p className="truncate text-sm">
                <span className="text-zinc-400">{t.musicSlots[cur.slot]} · </span>
                <b>{cur.title}</b>
              </p>
              <div className="flex items-center gap-2 text-xs tabular-nums text-zinc-400">
                <span>{mmss(m.time)}</span>
                <input
                  type="range"
                  min={0}
                  max={m.duration || 0}
                  step={0.5}
                  value={m.time}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="flex-1 accent-white"
                />
                <span>{mmss(m.duration)}</span>
              </div>
            </div>
            <button
              onClick={() => fadeOut()}
              disabled={!m.playing || m.fading}
              className={`${btn} bg-zinc-800 text-sm`}
              title={t.fadeOut}
            >
              🔉↘ {m.fading ? "…" : ""}
            </button>
            <select
              value={m.endMode}
              onChange={(e) => setEndMode(e.target.value as EndMode)}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm"
            >
              {(Object.keys(t.endModes) as EndMode[]).map((k) => (
                <option key={k} value={k}>
                  {t.endModes[k]}
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="flex-1 text-sm text-zinc-400">🎵 {t.nothingPlaying}</p>
        )}
        <label className="flex items-center gap-1 text-sm text-zinc-400" title={t.volume}>
          🔊
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={m.volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-20 accent-white"
          />
        </label>
      </div>
    </div>
  );
}
