"use client";
// จอเวทีโหมด 'video': เล่นวิดีโอเต็มจอตามคำสั่งจาก /admin (เล่น/หยุด/เริ่มใหม่)
import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/types";

/** Where the video should be right now, in seconds. */
function targetSeconds(s: GameState): number {
  if (s.video_state === "playing" && s.video_started_at) return Math.max(0, (Date.now() - Date.parse(s.video_started_at)) / 1000);
  return (s.video_pos_ms ?? 0) / 1000;
}

export function VideoStage({ state, src }: { state: GameState; src: string | undefined }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    const apply = () => {
      const want = targetSeconds(state);
      if (state.video_state === "playing") {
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
        if (Math.abs(v.currentTime - want) > 0.25) v.currentTime = want;
      }
    };
    if (v.readyState >= 1) apply();
    else v.addEventListener("loadedmetadata", apply, { once: true });
    return () => v.removeEventListener("loadedmetadata", apply);
  }, [state, src]);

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
