"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import { copy } from "@/lib/copy";
import { TEAMS } from "@/lib/teams";
import { enableSound } from "@/lib/sound";
import type { GameState, ScreenPlayer, Team, TeamScore } from "@/lib/types";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { Leaderboard } from "./Leaderboard";
import { onStage } from "@/lib/stage-channel";
import { useStageVideos } from "@/lib/video-cache";
import { VideoStage } from "./video/VideoStage";
import { RulesView } from "./rules/RulesView";
import { CreditsView } from "./credits/CreditsView";
import { DanceStage } from "./stage/DanceStage";
import { TimerStage } from "./stage/TimerStage";
import { WonderlandBackdrop } from "./leaderboard/Wonderland";
import { cardBack, CREAM, GOLD, goldText, INK, StageTitle } from "./WonderlandUI";

/** Views drawn on the shared Wonderland night (the leaderboard draws its own). */
const THEMED = ["join", "teams", "rules1", "game1", "rules2", "game2"];
const WITH_FLOOR = ["join", "game1", "game2"];

// three.js only runs in the browser; also keeps it out of the bundle until the tree is shown.
const TreeView = dynamic(() => import("./tree/TreeView").then((m) => m.TreeView), { ssr: false });

type ScreenData = { state: GameState; scores: TeamScore[]; players: ScreenPlayer[] };

export function ScreenApp() {
  const [data, setData] = useState<ScreenData | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/screen", { cache: "no-store" });
      if (res.status === 401) location.href = "/admin/login?next=/screen";
      if (res.ok) setData(await res.json());
    } catch {
      // keep last frame on screen
    }
  }, []);
  // Joins aren't pushed via realtime (players table is private), so poll briskly.
  useLiveRefresh(refresh, { connectedMs: 3_000, fallbackMs: 3_000 });
  // /admin pushes each new game_state over BroadcastChannel → react at once; the newer copy wins.
  const [pushed, setPushed] = useState<GameState | null>(null);
  useEffect(() => onStage((m) => m.type === "state" && setPushed(m.state)), []);
  const shown =
    data && pushed && Date.parse(pushed.updated_at) > Date.parse(data.state.updated_at)
      ? { ...data, state: { ...data.state, ...pushed } }
      : data;
  const musicPlaying = useMusicPlaying(shown?.state);
  // download stage videos in the background, whatever is on screen, so they're ready offline
  const videos = useStageVideos(!!data, shown?.state.screen_view === "video" ? shown.state.video_id : null);

  return (
    <div
      className={`fixed inset-0 overflow-hidden bg-[#07070c] text-white select-none ${
        ["tree", "credits", "finale", "video"].includes(shown?.state.screen_view ?? "") ? "cursor-none" : ""
      }`}
      onDoubleClick={() =>
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      }
    >
      {/* one shared backdrop, outside the view transition, so the night sky stays put between views */}
      {shown && THEMED.includes(shown.state.screen_view) && (
        <WonderlandBackdrop
          floor={WITH_FLOOR.includes(shown.state.screen_view)}
          moon={!shown.state.screen_view.startsWith("rules")}
        />
      )}
      {shown && (
        <AnimatePresence mode="wait">
          <motion.div
            key={shown.state.screen_view}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            {shown.state.screen_view === "join" && <JoinView players={shown.players} />}
            {shown.state.screen_view === "teams" && (
              <TeamsView players={shown.players} revealed={shown.state.teams_revealed} />
            )}
            {(shown.state.screen_view === "rules1" || shown.state.screen_view === "rules2") && (
              <RulesView game={shown.state.screen_view} step={shown.state.rules_step ?? 0} />
            )}
            {shown.state.screen_view === "game1" && (
              <DanceStage playing={musicPlaying} round={shown.state.game_round ?? 1} />
            )}
            {shown.state.screen_view === "game2" && <TimerStage state={shown.state} />}
            {shown.state.screen_view === "leaderboard" && <Leaderboard state={shown.state} />}
            {shown.state.screen_view === "tree" && <TreeView />}
            {/* rules_step doubles as a replay counter: Ford's "replay" button changes it → restart */}
            {shown.state.screen_view === "credits" && (
              <CreditsView key={shown.state.rules_step} players={shown.players} />
            )}
            {shown.state.screen_view === "video" && (
              <VideoStage
                key={shown.state.video_id ?? "none"}
                state={shown.state}
                src={shown.state.video_id ? videos.urls[shown.state.video_id] : undefined}
              />
            )}
            {shown.state.screen_view === "finale" && (
              <CreditsView key={shown.state.rules_step} players={shown.players} startAtFinale />
            )}
          </motion.div>
        </AnimatePresence>
      )}
      {/* The tree is the group-photo backdrop: no UI and no cursor on top of it. */}
      {!["tree", "credits", "finale", "video"].includes(shown?.state.screen_view ?? "") && <SoundToggle />}
    </div>
  );
}

/**
 * Is the /admin music playing? The admin window tells us instantly over BroadcastChannel (same browser);
 * game_state.music_playing is the slower fallback. Whichever changed last wins.
 */
function useMusicPlaying(state: GameState | undefined): boolean {
  const [local, setLocal] = useState<{ playing: boolean; at: number } | null>(null);
  useEffect(() => onStage((m) => m.type === "music" && setLocal({ playing: m.playing, at: m.at })), []);
  const dbAt = state?.music_at ? Date.parse(state.music_at) : 0;
  if (local && local.at >= dbAt) return local.playing;
  return state?.music_playing ?? false;
}

/** Browsers block audio until a click, so sound starts OFF and Ford clicks once to enable. */
function SoundToggle() {
  const [on, setOn] = useState(false);
  return (
    <button
      onClick={() => {
        enableSound(!on);
        setOn(!on);
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      className={`absolute bottom-[1.5vh] right-[1vw] z-50 rounded-full bg-white/10 px-[1vw] py-[0.6vh] text-[1.4vw] transition ${
        on ? "opacity-20 hover:opacity-100" : "opacity-90"
      }`}
    >
      {on ? "🔊" : `🔇 ${copy.screen.soundOff}`}
    </button>
  );
}

export function JoinView({ players }: { players: ScreenPlayer[] }) {
  const [svg, setSvg] = useState("");
  const url = process.env.NEXT_PUBLIC_SITE_URL || (typeof location !== "undefined" ? location.origin : "");

  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then(setSvg);
  }, [url]);

  const recent = players.slice(-8).reverse();

  return (
    <div className="relative grid h-full grid-cols-[1fr_1fr] items-center gap-[4vw] px-[5vw] pb-[8vh] pt-[6vh]">
      <div className="flex flex-col items-center gap-[2vh]">
        <div className="whitespace-nowrap">
          <StageTitle size="2.6vw">{copy.screen.scanTitle}</StageTitle>
        </div>
        {/* the QR on a playing card */}
        <div
          className="relative aspect-[5/6] w-[min(30vw,54vh)] rounded-[1.6vw] border-[0.35vw] p-[2.2vw] shadow-[0_1.2vh_0_#00000066]"
          style={{ background: CREAM, borderColor: GOLD }}
        >
          <span className="absolute left-[0.9vw] top-[0.6vw] text-center font-serif text-[2vw] font-black leading-none text-[#dc2626]">
            A<br />♥
          </span>
          <span className="absolute bottom-[0.6vw] right-[0.9vw] rotate-180 text-center font-serif text-[2vw] font-black leading-none" style={{ color: INK }}>
            A<br />♠
          </span>
          <div className="flex h-full items-center justify-center">
            <div className="aspect-square w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
        </div>
        <p className="font-mono text-[1.6vw] text-[#fde68a]/80">{url.replace(/^https?:\/\//, "")}</p>
      </div>

      <div className="flex h-full flex-col justify-center gap-[3vh]">
        <p className="text-[2.5vw] tracking-[0.3em]">
          <span className="text-[#c4b5fd]">♠</span> <span className="text-[#fda4af]">♥</span>{" "}
          <span className="text-[#fda4af]">♦</span> <span className="text-[#c4b5fd]">♣</span>
        </p>
        <div className="flex items-baseline gap-[1vw]">
          <motion.span
            key={players.length}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            className="text-[11vw] font-black leading-none tabular-nums"
            style={goldText}
          >
            {players.length}
          </motion.span>
          <span className="text-[3vw] font-bold text-[#fde68a]">{copy.screen.joinedLabel}</span>
        </div>
        <ul className="flex flex-col items-start gap-[1vh] overflow-hidden">
          <AnimatePresence initial={false}>
            {recent.map((p, i) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, x: 80 }}
                animate={{ opacity: 1 - i * 0.11, x: 0 }}
                exit={{ opacity: 0 }}
                className="max-w-full truncate rounded-[0.6vw] px-[1vw] py-[0.3vh] text-[2.1vw] font-bold shadow-[0_0.4vh_0_#00000055]"
                style={{ background: CREAM, color: INK, rotate: `${((i % 3) - 1) * 0.8}deg` }}
              >
                {p.name} <span className="opacity-50">({p.room})</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}

export function TeamsView({ players, revealed }: { players: ScreenPlayer[]; revealed: boolean }) {
  const byTeam = new Map<number, ScreenPlayer[]>(TEAMS.map((t) => [t.id, []]));
  for (const p of players) if (p.team_id) byTeam.get(p.team_id)?.push(p);
  const largest = Math.max(1, ...[...byTeam.values()].map((l) => l.length));
  // Two name columns per team; shrink text so the biggest team fits the 16:9 frame.
  const fontVh = Math.min(3, 62 / Math.ceil(largest / 2));

  return (
    <div className="relative flex h-full flex-col gap-[2vh] px-[2vw] pb-[2vw] pt-[6vh]">
      {!revealed && (
        <p className="text-center text-[2.4vw] font-bold" style={goldText}>
          {copy.screen.teamsWaiting}
        </p>
      )}
      <div className="grid flex-1 grid-cols-4 gap-[1.5vw]">
        {TEAMS.map((team, i) => (
          <TeamColumn
            key={team.id}
            team={team}
            members={byTeam.get(team.id) ?? []}
            revealed={revealed}
            delay={i * 0.6}
            fontVh={fontVh}
          />
        ))}
      </div>
    </div>
  );
}

function TeamColumn({
  team,
  members,
  revealed,
  delay,
  fontVh,
}: {
  team: Team;
  members: ScreenPlayer[];
  revealed: boolean;
  delay: number;
  fontVh: number;
}) {
  return (
    <div className="flex min-h-0 flex-col gap-[1.5vh] [perspective:1500px]">
      <motion.div
        initial={false}
        animate={{ rotateY: revealed ? 0 : 180 }}
        transition={{ duration: 1, delay: revealed ? delay : 0, ease: "easeOut" }}
        className="relative h-[14vh] shrink-0 [transform-style:preserve-3d]"
      >
        <div
          className="absolute inset-0 flex items-center justify-center gap-[1vw] rounded-[1vw] border-[0.35vw] shadow-[0_0.8vh_0_#00000066] [backface-visibility:hidden]"
          style={{ background: team.color, borderColor: CREAM }}
        >
          <span className="flex h-[9vh] w-[9vh] items-center justify-center rounded-full text-[5vh] leading-none" style={{ background: CREAM, color: team.color }}>
            {team.symbol}
          </span>
          <span className="text-[2.4vw] font-black">{team.name_ja}</span>
          <span className="rounded-full px-[0.8vw] text-[2vw] font-black" style={{ background: CREAM, color: INK }}>
            {members.length}
          </span>
        </div>
        <div
          className="absolute inset-0 flex items-center justify-center rounded-[1vw] border-[0.35vw] text-[5vw] shadow-[0_0.8vh_0_#00000066] [backface-visibility:hidden] [transform:rotateY(180deg)]"
          style={{ ...cardBack, borderColor: CREAM, color: GOLD }}
        >
          {team.symbol}
        </div>
      </motion.div>

      {revealed && (
        <motion.ul
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delay + 0.8, duration: 0.6 }}
          className="min-h-0 flex-1 columns-2 gap-[0.8vw] overflow-hidden rounded-[1vw] border-t-[0.6vh] p-[0.8vw] shadow-[0_0.8vh_0_#00000055]"
          style={{ background: CREAM, color: INK, borderColor: team.color, fontSize: `${fontVh}vh` }}
        >
          {members.map((p) => (
            <li key={p.id} className="truncate font-bold leading-[1.35]">
              {p.name}
            </li>
          ))}
        </motion.ul>
      )}
    </div>
  );
}
