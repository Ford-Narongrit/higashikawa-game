"use client";
// จอเวทีระหว่างเล่น ジェスチャー天才: ตัวจับเวลาถอยหลังตัวใหญ่ (Ford กดเริ่ม/หยุดจาก /admin)
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import type { GameState } from "@/lib/types";
import { PocketWatch } from "../leaderboard/Wonderland";
import { BOOK_INK, HOT, INDIGO } from "../book/Book";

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

  return (
    <div className="relative flex h-full flex-col">
      <span
        className="absolute -top-[13vh] right-0 -rotate-3 rounded-full border-[0.25vw] px-[1.4vw] py-[0.4vh] text-[2.4vw] font-black text-white [&_rt]:text-[0.4em]"
        style={{ background: round2 ? "#ed2630" : HOT, borderColor: BOOK_INK, boxShadow: `0.3vw 0.3vw 0 ${BOOK_INK}` }}
      >
        <Furi text={round2 ? g2.round2 : g2.round1} />
        {round2 && " 🔥"}
      </span>

      <div className="flex min-h-0 flex-1 items-center justify-center gap-[5vw]">
        {/* the White Rabbit's pocket watch (same as the break clock) */}
        <div className="relative aspect-[440/490] h-full max-h-[60vh]">
          <PocketWatch frac={left / total} seconds={Math.ceil(left / 1000)} urgent={urgent || done} />
          <div className="absolute inset-x-0 top-[55%] flex -translate-y-1/2 justify-center">
            <motion.span
              className="font-black leading-none tabular-nums"
              style={{ fontSize: "min(6.4vw, 11vh)", color: done || urgent ? "#dc2626" : "#2a1f3d" }}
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
              className={`font-black leading-tight ${phase === "end" ? "text-[7vw] text-red-500 [-webkit-text-stroke:0.2vw_white]" : "text-[4vw]"}`}
              style={phase === "end" ? undefined : phase === "paused" ? { color: INDIGO } : { color: BOOK_INK }}
              initial={{ scale: phase === "end" ? 2 : 1, opacity: 0, y: phase === "end" ? 0 : 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {phase === "end" ? s2.end : phase === "running" ? s2.running : phase === "paused" ? s2.paused : s2.ready}
              {phase === "end" && <span className="block text-[3.5vw] text-white [-webkit-text-stroke:0]">{s2.endSub}</span>}
            </motion.p>
          </AnimatePresence>
          {phase !== "end" &&
            s2.tips.map((tip) => (
              <div
                key={tip.icon}
                className="flex items-center gap-[1.2vw] rounded-[1.2vw] border-[0.25vw] bg-white px-[1.5vw] py-[1.2vh]"
                style={{ color: BOOK_INK, borderColor: BOOK_INK, boxShadow: `0.4vw 0.4vw 0 ${BOOK_INK}` }}
              >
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
