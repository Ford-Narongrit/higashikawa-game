"use client";
import { useEffect, useState } from "react";
import { JoinView, TeamsView } from "@/components/screen/ScreenApp";
import { WonderlandBackdrop } from "@/components/screen/leaderboard/Wonderland";
import { RulesView } from "@/components/screen/rules/RulesView";
import { DanceStage } from "@/components/screen/stage/DanceStage";
import { TimerStage } from "@/components/screen/stage/TimerStage";
import type { GameState, Room, ScreenPlayer } from "@/lib/types";

/**
 * Preview the themed stage views with sample data (no game_state changes):
 * /screen/theme-test?view=join|teams|cards|rules1|rules2|game1|game1stop|game2&step=0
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
  useEffect(() => setQ(new URLSearchParams(location.search)), []); // eslint-disable-line react-hooks/set-state-in-effect -- read the URL once
  if (!q) return null;
  const view = q.get("view") ?? "join";
  const step = Number(q.get("step") ?? 0);
  const state = { game_round: 1, timer_ends_at: null, timer_left_ms: 432_000, timer_total_ms: 600_000 } as GameState;
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#07070c] text-white select-none">
      <WonderlandBackdrop floor={["join", "game1", "game1stop", "game2"].includes(view)} moon={!view.startsWith("rules")} />
      <div className="absolute inset-0">
        {view === "join" && <JoinView players={players} />}
        {view === "teams" && <TeamsView players={players} revealed />}
        {view === "cards" && <TeamsView players={players} revealed={false} />}
        {(view === "rules1" || view === "rules2") && <RulesView game={view} step={step} />}
        {view === "game1" && <DanceStage playing round={3} />}
        {view === "game1stop" && <StopAfter />}
        {view === "game2" && <TimerStage state={state} />}
      </div>
    </div>
  );
}

function StopAfter() {
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setPlaying(false), 1500);
    return () => clearTimeout(id);
  }, []);
  return <DanceStage playing={playing} round={1} />;
}
