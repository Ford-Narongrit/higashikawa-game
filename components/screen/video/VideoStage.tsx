"use client";
// จอเวทีโหมด 'video': เล่นวิดีโอเต็มจอตามคำสั่งจาก /admin (เล่น/หยุด/เริ่มใหม่)
import { useEffect, useRef, useState } from "react";
import { onStage } from "@/lib/stage-channel";
import type { GameState } from "@/lib/types";

/** Where the video should be right now, in seconds. */
function targetSeconds(s: GameState): number {
  if (s.video_state === "playing" && s.video_started_at) return Math.max(0, (Date.now() - Date.parse(s.video_started_at)) / 1000);
  return (s.video_pos_ms ?? 0) / 1000;
}

export function VideoStage({ state, src }: { state: GameState; src: string | undefined }) {
  // Re-sync only when the playback state itself changes — not on every re-render of /screen,
  // which would undo an instant command from /admin before the server has caught up.
  const { video_state, video_started_at, video_pos_ms } = state;
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);

  // Instant commands from /admin (same browser). The server state arriving ~1 s later agrees with them.
  useEffect(
    () =>
      onStage((m) => {
        const v = ref.current;
        if (m.type !== "video" || !v) return;
        if (m.action === "pause") v.pause();
        if (m.action === "stop") {
          v.pause();
          v.currentTime = 0;
        }
        if (m.action === "restart") v.currentTime = 0;
        if (m.action === "resume" || m.action === "restart") void v.play().catch(() => setBlocked(true));
      }),
    [],
  );

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    const apply = () => {
      const want = targetSeconds({ video_state, video_started_at, video_pos_ms } as GameState);
      if (video_state === "playing") {
        // only jump when clearly off (e.g. the screen was reloaded mid-song) — small clock skew is fine
        if (Math.abs(v.currentTime - want) > 1.5 && (!v.duration || want < v.duration)) v.currentTime = want;
        if (v.paused && !v.ended) {
          v.play().then(
            () => setBlocked(false),
            (e: DOMException) => e.name === "NotAllowedError" && setBlocked(true),
          );
        }
      } else {
        v.pause();
        // the server's pause position is a little later than the instant pause above — don't jump for that
        if (video_state === "stopped" ? v.currentTime > 0.05 : Math.abs(v.currentTime - want) > 1.5) v.currentTime = want;
      }
    };
    if (v.readyState >= 1) apply();
    else v.addEventListener("loadedmetadata", apply, { once: true });
    return () => v.removeEventListener("loadedmetadata", apply);
  }, [video_state, video_started_at, video_pos_ms, src]);

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black">
      {src && <video ref={ref} src={src} className="h-full w-full object-contain" playsInline preload="auto" />}
      {blocked && (
        // the browser refused to start with sound because nobody clicked this window yet
        <button
          onClick={() => {
            setBlocked(false);
            void ref.current?.play();
          }}
          onDoubleClick={(e) => e.stopPropagation()}
          className="absolute rounded-full bg-white px-[4vw] py-[2vh] text-[3vw] font-black text-black shadow-2xl"
        >
          ▶ クリックで再生
        </button>
      )}
    </div>
  );
}
