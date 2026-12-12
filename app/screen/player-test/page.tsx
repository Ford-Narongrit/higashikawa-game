"use client";
import { useEffect, useState } from "react";
import { EnterAndTicket, Waiting } from "@/components/player/PlayerApp";
import { LangSwitcher } from "@/components/player/LangSwitcher";
import { HomeBook } from "@/components/player/wonder/HomeBook";
import { teamById } from "@/lib/teams";
import type { MeResponse } from "@/lib/types";

/**
 * Preview the player screens that need a game state: /screen/player-test?view=wait|ticket|home&team=1..4
 * (join / PIN / もどる are on / itself, before joining).
 */
export default function PlayerTest() {
  const [q, setQ] = useState<{ view: string; team: number } | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setQ({ view: p.get("view") ?? "home", team: Number(p.get("team") ?? 3) });
  }, []);
  if (!q) return null;
  return (
    <>
      <LangSwitcher />
      <Preview q={q} onHome={() => setQ({ ...q, view: "home" })} />
    </>
  );
}

function Preview({ q, onHome }: { q: { view: string; team: number }; onHome: () => void }) {
  const team = teamById(q.team)!;
  if (q.view === "wait") return <Waiting boxLater={false} />;
  if (q.view === "ticket") return <EnterAndTicket team={team} name="Ford" room="C" pin="4721" onEnter={onHome} />;
  const me = {
    player: { id: "test", name: "Ford", room: "C", team_id: team.id },
    state: { box_open: true, photo_open: true, booth_open: false },
    playerCount: 57,
    scores: [{ team_id: team.id, score: 245 }],
  } as unknown as MeResponse;
  return <HomeBook me={me} team={team} token="preview" pin="4721" />;
}
