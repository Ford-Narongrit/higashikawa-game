"use client";
import { useEffect, useState } from "react";
import { DanceStage } from "@/components/screen/stage/DanceStage";
import { TimerStage } from "@/components/screen/stage/TimerStage";
import type { GameState } from "@/lib/types";

/**
 * Preview the in-game stage views without touching game_state: /screen/stage-test?game=2
 * 1 / 2 switch game · Space = music play/stop (game 1) or timer start/pause (game 2)
 * ← → change round · R = reset the timer (game 2)
 */
export default function StageTest() {
  const [game, setGame] = useState<1 | 2>(1);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(1);
  const [timer, setTimer] = useState({ ends: null as number | null, left: 600_000 });

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount */
    if (q.get("game") === "2") setGame(2);
    const left = Number(q.get("left"));
    if (left > 0) setTimer({ ends: null, left: left * 1000 });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "1" || e.key === "2") setGame(e.key === "1" ? 1 : 2);
      if (e.key === "ArrowRight") setRound((r) => Math.min(r + 1, 7));
      if (e.key === "ArrowLeft") setRound((r) => Math.max(r - 1, 1));
      if (e.key === "r") setTimer({ ends: null, left: 600_000 });
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
        setTimer((t) =>
          t.ends ? { ends: null, left: Math.max(0, t.ends - Date.now()) } : { ends: Date.now() + t.left, left: t.left },
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const state = {
    game_round: round,
    timer_ends_at: timer.ends ? new Date(timer.ends).toISOString() : null,
    timer_left_ms: timer.left,
    timer_total_ms: 600_000,
  } as GameState;

  return (
    <div className="fixed inset-0 bg-[#07070c] text-white select-none">
      {game === 1 ? <DanceStage playing={playing} round={round} /> : <TimerStage state={state} />}
    </div>
  );
}
