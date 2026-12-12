"use client";
import { useEffect, useState } from "react";
import { StoryBook } from "@/components/screen/ScreenApp";
import type { GameState, Room, ScreenPlayer } from "@/lib/types";

/**
 * Preview the themed stage views with sample data (no game_state changes):
 * /screen/theme-test?view=join|howto|teams|cards|rules1|rules2|game1|game1stop|game2&step=0 · ← → turn rule pages · Space = music on/off (game1)
 */
const NAMES = ["Lan", "Tuan", "Sari", "Jun", "Mai", "Ken", "Aisha", "Minh", "Yuki", "Rina", "Bao", "Ana", "Leo", "Nadia", "Hoa", "Kai"];
const players: ScreenPlayer[] = Array.from({ length: 84 }, (_, i) => ({
  id: `p${i}`,
  name: `${NAMES[i % NAMES.length]} ${String.fromCharCode(65 + (i % 26))}.`,
  room: "ABCDEF"[i % 6] as Room,
  team_id: (i % 4) + 1,
  created_at: new Date(Date.now() - (84 - i) * 1000).toISOString(),
}));

export default function ThemeTest() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setQ(p); // eslint-disable-line react-hooks/set-state-in-effect -- read the URL once
    setStep(Number(p.get("step") ?? 0));
    if (p.get("view") === "game1stop") setTimeout(() => setPlaying(false), 1500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setStep((n) => n + 1);
      if (e.key === "ArrowLeft") setStep((n) => Math.max(0, n - 1));
      if (e.key === " ") setPlaying((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  if (!q) return null;
  const raw = q.get("view") ?? "join";
  const view = (raw === "cards" ? "teams" : raw === "game1stop" ? "game1" : raw) as GameState["screen_view"];
  const state = {
    screen_view: view, rules_step: step, teams_revealed: raw !== "cards", game_round: 1,
    timer_ends_at: null, timer_left_ms: 432_000, timer_total_ms: 600_000,
  } as GameState;
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#07070c] text-white select-none">
      <StoryBook state={state} players={players} musicPlaying={playing} />
    </div>
  );
}
