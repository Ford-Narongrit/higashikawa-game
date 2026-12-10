"use client";
// วิดีโอบนจอเวที: อัปโหลด / เปลี่ยนชื่อ / ลบ และสั่งเล่นบน /screen
import { useCallback, useEffect, useState } from "react";
import { useAdminCopy } from "@/lib/admin-lang";
import { pause as pauseMusic } from "@/lib/music-player";
import { postStage } from "@/lib/stage-channel";
import { supabaseBrowser } from "@/lib/supabase/client";
import { VIDEO_SLOTS, type GameState, type StageVideo, type VideoSlot } from "@/lib/types";
import { MEDIA_DELETE_CONFIRM, useMediaUnlocked } from "@/lib/media-lock";
import { api, btn, card } from "./api";

const MIME: Record<string, string> = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm" };
type Action = "play" | "pause" | "resume" | "restart" | "stop";

const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Reads the video length in the browser before uploading (so the admin can show progress). */
function durationMs(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : null);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    v.src = url;
  });
}

/** Live position of the stage video. */
function useVideoPos(state: GameState) {
  const [now, setNow] = useState(() => Date.now());
  const playing = state.video_state === "playing";
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [playing]);
  return playing && state.video_started_at ? now - Date.parse(state.video_started_at) : state.video_pos_ms;
}

export function VideoPanel({
  state,
  onState,
  onError,
}: {
  state: GameState;
  onState: (s: GameState) => void;
  onError: (e: string) => void;
}) {
  const t = useAdminCopy();
  const [videos, setVideos] = useState<StageVideo[]>([]);
  const [uploading, setUploading] = useState<VideoSlot | null>(null);
  const unlocked = useMediaUnlocked();
  const load = useCallback(() => api<StageVideo[]>("/api/admin/videos").then(setVideos).catch(() => {}), []);
  useEffect(() => {
    load();
  }, [load]);

  async function control(action: Action, id?: string) {
    try {
      if (action === "play" || action === "resume" || action === "restart") pauseMusic(); // one soundtrack at a time
      if (action !== "play") postStage({ type: "video", action }); // the stage reacts now; the server state follows
      onState(await api<GameState>("/api/admin/videos/control", "POST", { action, id }));
    } catch (e) {
      onError(String(e));
    }
  }

  async function upload(slot: VideoSlot, file: File) {
    setUploading(slot);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const duration_ms = await durationMs(file);
      const target = await api<{ path: string; token: string }>("/api/admin/videos/upload-url", "POST", {
        slot,
        filename: file.name,
        size: file.size,
      });
      const { error } = await supabaseBrowser()
        .storage.from("videos")
        .uploadToSignedUrl(target.path, target.token, file, { contentType: file.type || MIME[ext] || "video/mp4" });
      if (error) throw new Error(`${file.name}: ${error.message}`);
      await api("/api/admin/videos", "POST", {
        slot,
        title: file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "video",
        path: target.path,
        size_bytes: file.size,
        duration_ms,
      });
      await load();
    } catch (e) {
      onError(String(e));
    } finally {
      setUploading(null);
    }
  }

  async function rename(v: StageVideo) {
    const title = prompt(t.renamePrompt, v.title)?.trim();
    if (!title || title === v.title) return;
    await api(`/api/admin/videos/${v.id}`, "PATCH", { title }).catch((e) => onError(String(e)));
    load();
  }

  async function remove(v: StageVideo) {
    if (!unlocked) return;
    if (!confirm(t.deleteVideoConfirm(v.title))) return;
    await api(`/api/admin/videos/${v.id}?${MEDIA_DELETE_CONFIRM}`, "DELETE").catch((e) => onError(String(e)));
    load();
  }

  const current = videos.find((v) => v.id === state.video_id);
  const onStage = state.screen_view === "video" && current;

  return (
    <section className={card}>
      <h2 className="font-bold">🎬 {t.videos}</h2>
      <p className="mb-3 text-sm text-zinc-400">{t.videoHelp}</p>

      {onStage && <NowPlaying video={current} state={state} onControl={control} />}

      <div className="grid gap-3 md:grid-cols-3">
        {VIDEO_SLOTS.map((slot) => {
          const list = videos.filter((v) => v.slot === slot);
          return (
            <div key={slot} className="rounded-lg border border-zinc-800 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-bold">{t.videoSlots[slot]}</span>
                <label className={`${btn} cursor-pointer bg-zinc-800 text-sm ${uploading ? "pointer-events-none opacity-40" : ""}`}>
                  {t.uploadVideo}
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void upload(slot, f);
                    }}
                  />
                </label>
              </div>
              {uploading === slot && <p className="mb-2 text-sm text-yellow-300">{t.uploadingVideo}</p>}
              {list.length === 0 && uploading !== slot && <p className="text-sm text-zinc-500">{t.noVideos}</p>}
              <ul className="flex flex-col gap-2">
                {list.map((v) => (
                  <li key={v.id} className={`rounded-md p-2 ${v.id === state.video_id && onStage ? "bg-orange-950" : "bg-zinc-800/60"}`}>
                    <p className="truncate font-bold">{v.title}</p>
                    <p className="mb-2 text-xs text-zinc-400">
                      {v.duration_ms ? mmss(v.duration_ms) : "–"} · {v.size_bytes ? `${(v.size_bytes / 1e6).toFixed(1)} MB` : ""}
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => control("play", v.id)} className={`${btn} flex-1 bg-orange-600 text-sm`}>
                        {t.playOnStage}
                      </button>
                      <button onClick={() => rename(v)} className={`${btn} bg-zinc-700 text-sm`} title={t.renamePrompt}>
                        ✎
                      </button>
                      <button
                        onClick={() => remove(v)}
                        disabled={!unlocked}
                        title={unlocked ? undefined : t.mediaLockedHint}
                        className={`${btn} bg-zinc-700 text-sm`}
                      >
                        {unlocked ? "✕" : "🔒"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function NowPlaying({
  video,
  state,
  onControl,
}: {
  video: StageVideo;
  state: GameState;
  onControl: (a: Action) => void;
}) {
  const t = useAdminCopy();
  const pos = useVideoPos(state);
  const total = video.duration_ms ?? 0;
  const ended = total > 0 && pos >= total;
  return (
    <div className="mb-3 rounded-lg border border-orange-500/60 bg-orange-950/40 p-3">
      <p className="text-sm text-orange-300">
        {t.videoNow} · {ended ? "✓" : t.videoStates[state.video_state]}
      </p>
      <p className="truncate text-lg font-black">{video.title}</p>
      <div className="my-2 h-2 overflow-hidden rounded bg-zinc-800">
        <div className="h-full bg-orange-500" style={{ width: total ? `${Math.min(100, (pos / total) * 100)}%` : "0%" }} />
      </div>
      <p className="mb-2 text-sm tabular-nums text-zinc-300">
        {mmss(Math.min(pos, total || pos))} / {total ? mmss(total) : "–"}
      </p>
      <div className="flex flex-wrap gap-2">
        {state.video_state === "playing" && !ended ? (
          <button onClick={() => onControl("pause")} className={`${btn} bg-red-600 px-6 py-3 text-lg`}>
            {t.videoPause}
          </button>
        ) : (
          <button
            onClick={() => onControl(ended || state.video_state === "stopped" ? "restart" : "resume")}
            className={`${btn} bg-green-600 px-6 py-3 text-lg`}
          >
            {t.videoResume}
          </button>
        )}
        <button onClick={() => onControl("restart")} className={`${btn} bg-zinc-700 px-4 py-3`}>
          {t.videoRestart}
        </button>
        <button onClick={() => onControl("stop")} className={`${btn} bg-zinc-700 px-4 py-3`}>
          {t.videoStop}
        </button>
      </div>
    </div>
  );
}
