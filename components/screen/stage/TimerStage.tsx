"use client";
// จอเวทีระหว่างเล่น ジェスチャー天才: ตัวจับเวลาถอยหลังตัวใหญ่ (Ford กดเริ่ม/หยุดจาก /admin)
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import type { GameState } from "@/lib/types";

const s2 = copy.stage.game2;
const g2 = copy.rules.game2;

export type TimerFields = Pick<GameState, "timer_ends_at" | "timer_left_ms" | "timer_total_ms">;

/** The break clock (きゅうけい) in the same shape as the game timer, so the same hooks/controls work. */
export function breakFields(s: GameState): TimerFields {
  return { timer_ends_at: s.break_ends_at, timer_left_ms: s.break_left_ms, timer_total_ms: s.break_total_ms };
}

/** Milliseconds left, ticking locally while the timer runs. */
export function useTimerLeft(t: TimerFields): number {
  const [now, setNow] = useState(() => Date.now());
  const running = t.timer_ends_at !== null;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [running]);
  return running ? Math.max(0, Date.parse(t.timer_ends_at!) - now) : t.timer_left_ms;
}

export function formatTime(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function TimerStage({ state }: { state: GameState }) {
  const left = useTimerLeft(state);
  const total = Math.max(state.timer_total_ms, 1000);
  const running = state.timer_ends_at !== null;
  const done = left <= 0;
  const urgent = !done && left <= 10_000;
  const phase = done ? "end" : running ? "running" : left >= total ? "ready" : "paused";
  const round2 = state.game_round === 2;

  const R = 300;
  const C = 2 * Math.PI * R;
  const color = done ? "#ef4444" : urgent ? "#ef4444" : left <= 60_000 ? "#f97316" : "#facc15";

  return (
    <div className="flex h-full flex-col px-[4vw] pt-[3vh] pb-[3vh]">
      <header className="flex items-center justify-between">
        <h1 className="text-[3vw] font-black text-orange-400">
          <Furi text={g2.title} />
        </h1>
        <span
          className={`rounded-full px-[1.6vw] py-[0.6vh] text-[2.6vw] font-black [&_rt]:text-[0.4em] ${
            round2 ? "bg-red-600 text-white" : "bg-white text-black"
          }`}
        >
          <Furi text={round2 ? g2.round2 : g2.round1} />
          {round2 && " 🔥"}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center gap-[5vw]">
        <div className="relative aspect-square h-full max-h-[62vh]">
          <svg viewBox="-340 -340 680 680" className="h-full w-full">
            <circle r={R} fill="none" stroke="#27272a" strokeWidth={36} />
            <circle
              r={R}
              fill="none"
              stroke={color}
              strokeWidth={36}
              strokeLinecap="round"
              transform="rotate(-90)"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - left / total)}
              style={{ transition: "stroke-dashoffset 0.25s linear, stroke 0.3s" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span
              className="font-black leading-none tabular-nums"
              style={{ fontSize: "min(8.5vw, 15vh)", color: done || urgent ? "#ef4444" : "white" }}
              animate={urgent && running ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              transition={urgent && running ? { duration: 1, repeat: Infinity } : undefined}
            >
              {formatTime(left)}
            </motion.span>
          </div>
        </div>

        <div className="flex w-[34vw] flex-col gap-[2.5vh]">
          <AnimatePresence mode="wait">
            <motion.p
              key={phase}
              className={`font-black leading-tight ${phase === "end" ? "text-[7vw] text-red-500" : "text-[4vw]"} ${
                phase === "paused" ? "text-yellow-300" : ""
              }`}
              initial={{ scale: phase === "end" ? 2 : 1, opacity: 0, y: phase === "end" ? 0 : 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {phase === "end" ? s2.end : phase === "running" ? s2.running : phase === "paused" ? s2.paused : s2.ready}
              {phase === "end" && <span className="block text-[3.5vw] text-white">{s2.endSub}</span>}
            </motion.p>
          </AnimatePresence>
          {phase !== "end" &&
            s2.tips.map((tip) => (
              <div key={tip.icon} className="flex items-center gap-[1.2vw] rounded-[1.2vw] bg-white/10 px-[1.5vw] py-[1.5vh]">
                <span className="text-[3.5vw] leading-none">{tip.icon}</span>
                <span className="text-[2.6vw] font-black [&_rt]:text-[0.45em]">
                  <Furi text={tip.text} />
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
