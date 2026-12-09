"use client";
import { useEffect, useState } from "react";
import { Leaderboard } from "@/components/screen/Leaderboard";
import type { GameState } from "@/lib/types";

/**
 * Preview the leaderboard + break clock without touching game_state: /screen/leaderboard-test?break=1&left=45
 * B = break clock on/off · Space = start/pause · R = reset to 10 min · ← → = −/+ 10 s
 * (scores are the real ones from score_events)
 */
export default function LeaderboardTest() {
  const [on, setOn] = useState(false);
  const [timer, setTimer] = useState({ ends: null as number | null, left: 600_000 });

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount */
    if (q.get("break") === "1") setOn(true);
    const left = Number(q.get("left"));
    if (q.has("left")) setTimer({ ends: q.get("run") === "1" ? Date.now() + left * 1000 : null, left: left * 1000 });
    const nudge = (ms: number) =>
      setTimer((t) => {
        const cur = t.ends ? Math.max(0, t.ends - Date.now()) : t.left;
        const next = Math.max(0, cur + ms);
        return t.ends ? { ends: Date.now() + next, left: next } : { ends: null, left: next };
      });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "b") setOn((v) => !v);
      if (e.key === "r") setTimer({ ends: null, left: 600_000 });
      if (e.key === "ArrowLeft") nudge(-10_000);
      if (e.key === "ArrowRight") nudge(10_000);
      if (e.key === " ") {
        e.preventDefault();
        setTimer((t) =>
          t.ends ? { ends: null, left: Math.max(0, t.ends - Date.now()) } : { ends: Date.now() + t.left, left: t.left },
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const state = {
    break_on: on,
    break_ends_at: timer.ends ? new Date(timer.ends).toISOString() : null,
    break_left_ms: timer.left,
    break_total_ms: 600_000,
  } as GameState;

  return (
    <div className="fixed inset-0 bg-[#07070c] text-white select-none">
      <Leaderboard state={state} />
    </div>
  );
}
