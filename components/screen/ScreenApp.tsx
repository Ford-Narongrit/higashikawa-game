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
import { BoardView } from "./board/BoardView";
import { DanceStage } from "./stage/DanceStage";
import { TimerStage } from "./stage/TimerStage";
import { BOOK_INK, BOOK_PAGES, BookPage, hand, HOT, INDIGO, NOTE, PageTurner, TEXT } from "./book/Book";

/** Page numbers of the storybook: join 1 · teams 2 · rules1 steps · game1 · rules2 steps · game2. */
const R1 = copy.rules.game1.steps.length;
const R2 = copy.rules.game2.steps.length;
function pageOf(view: string, step: number) {
  const s1 = Math.min(step, R1 - 1), s2 = Math.min(step, R2 - 1);
  return { join: 1, teams: 2, rules1: 3 + s1, game1: 3 + R1, rules2: 4 + R1 + s2, game2: 4 + R1 + R2 }[view] ?? 1;
}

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
      {/* join → game2 are pages of a storybook that turn like a real book */}
      {shown && shown.state.screen_view in BOOK_PAGES && (
        <StoryBook state={shown.state} players={shown.players} musicPlaying={musicPlaying} />
      )}
      {shown && (
        <AnimatePresence mode="wait">
          {!(shown.state.screen_view in BOOK_PAGES) && (
          <motion.div
            key={shown.state.screen_view}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            {shown.state.screen_view === "leaderboard" && <Leaderboard state={shown.state} />}
            {shown.state.screen_view === "tree" && <TreeView />}
            {shown.state.screen_view === "board" && <BoardView />}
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
          )}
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

/** The storybook: every view / rules step is a page; changing it turns the page. */
export function StoryBook({ state, players, musicPlaying }: { state: GameState; players: ScreenPlayer[]; musicPlaying: boolean }) {
  const view = state.screen_view;
  const step = state.rules_step ?? 0;
  const isRules = view === "rules1" || view === "rules2";
  const spec = { ...BOOK_PAGES[view], page: pageOf(view, step) };
  return (
    <PageTurner pageKey={isRules ? `${view}-${step}` : view}>
      <BookPage spec={spec}>
        {view === "join" && <JoinView players={players} />}
        {view === "teams" && <TeamsView players={players} revealed={state.teams_revealed} />}
        {isRules && <RulesView game={view} step={step} />}
        {view === "game1" && <DanceStage playing={musicPlaying} round={state.game_round ?? 1} />}
        {view === "game2" && <TimerStage state={state} />}
      </BookPage>
    </PageTurner>
  );
}

const STICKERS = [
  { bg: HOT, fg: "#fff" },
  { bg: INDIGO, fg: "#fff" },
  { bg: "#ffffff", fg: BOOK_INK },
  { bg: "#a4f6f8", fg: BOOK_INK },
];

export function JoinView({ players }: { players: ScreenPlayer[] }) {
  const [svg, setSvg] = useState("");
  const url = process.env.NEXT_PUBLIC_SITE_URL || (typeof location !== "undefined" ? location.origin : "");
  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" }).then(setSvg);
  }, [url]);
  const recent = players.slice(-7).reverse();

  return (
    <div className="grid h-full grid-cols-[auto_1fr] items-center gap-[6vw] pl-[4vw]">
      <div className="relative flex flex-col items-center">
        <p className="mb-[2vh] -rotate-3 whitespace-nowrap text-[2.4vw] font-bold" style={{ ...hand, color: HOT }}>
          {copy.screen.scanTitle} ↓
        </p>
        {/* the invitation: the QR on a tilted white card with a hard ink shadow */}
        <div
          className="aspect-square h-[min(52vh,28vw)] -rotate-2 rounded-[1.2vw] border-[0.35vw] bg-white p-[1.2vw] [&>svg]:h-full [&>svg]:w-full"
          style={{ borderColor: BOOK_INK, boxShadow: `0.8vw 0.8vw 0 ${BOOK_INK}` }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="mt-[3vh] font-mono text-[1.6vw] font-bold" style={{ color: NOTE }}>{url.replace(/^https?:\/\//, "")}</p>
      </div>

      <div className="flex h-full flex-col justify-center gap-[2.5vh]">
        <div className="flex items-baseline gap-[1vw]">
          <motion.span
            key={players.length}
            initial={{ scale: 1.3, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            className="text-[10vw] font-black leading-none tabular-nums"
            style={{ color: TEXT, textShadow: `0.4vw 0.4vw 0 ${HOT}` }}
          >
            {players.length}
          </motion.span>
          <span className="text-[3vw] font-black">{copy.screen.joinedLabel}</span>
        </div>
        <ul className="flex flex-wrap content-start gap-[1vw] overflow-hidden">
          <AnimatePresence initial={false}>
            {recent.map((p, i) => {
              const st = STICKERS[i % STICKERS.length];
              return (
                <motion.li
                  key={p.id}
                  layout
                  initial={{ opacity: 0, scale: 0.4, rotate: -20 }}
                  animate={{ opacity: 1 - i * 0.08, scale: 1, rotate: ((i % 3) - 1) * 3 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  className="max-w-[28vw] truncate rounded-full border-[0.2vw] px-[1.2vw] py-[0.5vh] text-[2vw] font-black"
                  style={{ background: st.bg, color: st.fg, borderColor: BOOK_INK, boxShadow: `0.3vw 0.3vw 0 ${BOOK_INK}` }}
                >
                  {p.name} <span className="opacity-60">({p.room})</span>
                </motion.li>
              );
            })}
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
  // Two name columns per team; shrink text so the biggest team fits the page.
  const fontVh = Math.min(2.6, 48 / Math.ceil(largest / 2));

  return (
    <div className="flex h-full flex-col gap-[1.5vh]">
      {!revealed && (
        <p className="-rotate-1 text-center text-[2.4vw]" style={{ ...hand, color: HOT }}>
          {copy.screen.teamsWaiting}
        </p>
      )}
      <div className="grid min-h-0 flex-1 grid-cols-4 gap-[1.8vw] px-[1vw]">
        {TEAMS.map((team, i) => (
          <TeamColumn
            key={team.id}
            team={team}
            members={byTeam.get(team.id) ?? []}
            revealed={revealed}
            delay={i * 0.6}
            fontVh={fontVh}
            tilt={[-2.5, 1.5, -1.5, 2.5][i]}
          />
        ))}
      </div>
    </div>
  );
}

/** One kingdom: a tilted card (team colour header + names on white), flips over at the reveal. */
function TeamColumn({
  team,
  members,
  revealed,
  delay,
  fontVh,
  tilt,
}: {
  team: Team;
  members: ScreenPlayer[];
  revealed: boolean;
  delay: number;
  fontVh: number;
  tilt: number;
}) {
  const ink = { borderColor: BOOK_INK, boxShadow: `0.6vw 0.6vw 0 ${BOOK_INK}` };
  return (
    <div className="flex min-h-0 flex-col [perspective:1500px]" style={{ rotate: `${tilt}deg` }}>
      <motion.div
        initial={false}
        animate={{ rotateY: revealed ? 0 : 180 }}
        transition={{ duration: 1, delay: revealed ? delay : 0, ease: "easeOut" }}
        className="relative min-h-0 flex-1 [transform-style:preserve-3d]"
      >
        {/* front: the kingdom */}
        <div
          className="absolute inset-0 flex flex-col overflow-hidden rounded-[1.2vw] border-[0.3vw] bg-white [backface-visibility:hidden]"
          style={ink}
        >
          <div className="flex shrink-0 items-center justify-center gap-[0.8vw] border-b-[0.3vw] py-[1.6vh] text-white" style={{ background: team.color, borderColor: BOOK_INK }}>
            <span className="text-[4vw] leading-none">{team.symbol}</span>
            <span className="text-[2.2vw] font-black">{team.name_ja}</span>
            <span className="rounded-full bg-white px-[0.7vw] text-[1.8vw] font-black" style={{ color: BOOK_INK }}>
              {members.length}
            </span>
          </div>
          {revealed && (
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: delay + 0.8, duration: 0.6 }}
              className="min-h-0 flex-1 columns-2 gap-[0.8vw] overflow-hidden p-[0.8vw]"
              style={{ fontSize: `${fontVh}vh`, color: BOOK_INK }}
            >
              {members.map((p) => (
                <li key={p.id} className="truncate font-bold leading-[1.35]">
                  {p.name}
                </li>
              ))}
            </motion.ul>
          )}
        </div>
        {/* back: a playing-card back in indigo and pink */}
        <div
          className="absolute inset-0 flex items-center justify-center rounded-[1.2vw] border-[0.3vw] text-[7vw] [backface-visibility:hidden] [transform:rotateY(180deg)]"
          style={{
            ...ink,
            color: "#fff",
            background: `repeating-linear-gradient(45deg, ${HOT}66 0 0.3vw, transparent 0.3vw 1.6vw), repeating-linear-gradient(-45deg, ${HOT}66 0 0.3vw, transparent 0.3vw 1.6vw), ${INDIGO}`,
          }}
        >
          {team.symbol}
        </div>
      </motion.div>
    </div>
  );
}
