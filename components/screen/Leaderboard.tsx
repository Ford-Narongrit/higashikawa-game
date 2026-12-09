"use client";
import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { copy } from "@/lib/copy";
import { playSound } from "@/lib/sound";
import { supabaseBrowser } from "@/lib/supabase/client";
import { TEAMS, teamById } from "@/lib/teams";
import type { GameState, ScoreEvent, ScoreKind } from "@/lib/types";
import { breakFields, formatTime, useTimerLeft } from "./stage/TimerStage";
import { CardSoldier, GOLD, PocketWatch, WhiteRabbit, WonderlandBackdrop } from "./leaderboard/Wonderland";
import { useLiveRefresh } from "@/lib/useLiveRefresh";

/** One animation on screen; several same-kind events for one team may be merged. */
type QueueItem = {
  key: number;
  kind: ScoreKind;
  team_id: number;
  points: number;
  count: number;
  label: string | null;
  player_name: string | null;
  photo_id: string | null;
};

const DURATION: Record<ScoreKind, number> = { box: 3600, photo: 2200, admin: 3800 };
/** Above this many waiting items, merge same team+kind box/photo events and speed up. */
const BUSY_QUEUE = 3;

function toItem(e: ScoreEvent): QueueItem {
  return {
    key: e.id,
    kind: e.kind,
    team_id: e.team_id,
    points: e.points,
    count: 1,
    label: e.label,
    player_name: e.player_name,
    photo_id: e.photo_id,
  };
}

function takeNext(queue: QueueItem[]): QueueItem | undefined {
  const head = queue.shift();
  if (!head || head.kind === "admin" || queue.length < BUSY_QUEUE) return head;
  const merged = { ...head };
  for (let i = queue.length - 1; i >= 0; i--) {
    const q = queue[i];
    if (q.kind === head.kind && q.team_id === head.team_id) {
      merged.points += q.points;
      merged.count += q.count;
      queue.splice(i, 1);
    }
  }
  return merged;
}

const EMPTY: Record<number, number> = Object.fromEntries(TEAMS.map((t) => [t.id, 0]));

function totalsUpTo(events: ScoreEvent[], maxId: number): Record<number, number> {
  const totals = { ...EMPTY };
  for (const e of events) if (!e.voided && e.id <= maxId) totals[e.team_id] = (totals[e.team_id] ?? 0) + e.points;
  return totals;
}

/**
 * Totals and the animation queue both come from one read of score_events, so a bar can never
 * count an event twice. Events up to `lastId` are "settled"; newer ones are queued and added to
 * the bar as their animation plays. When the queue is idle the bars snap to the settled totals
 * (this is also how voids show up).
 */
export function Leaderboard({ state }: { state?: GameState }) {
  const [displayed, setDisplayed] = useState<Record<number, number>>(EMPTY);
  const [current, setCurrent] = useState<QueueItem | null>(null);
  const queue = useRef<QueueItem[]>([]);
  const busy = useRef(false);
  const lastId = useRef<number | null>(null);
  const settled = useRef<Record<number, number>>(EMPTY);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  // Signed thumbnail URLs for queued photo events, fetched as soon as they're queued.
  const loadThumbs = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    try {
      const res = await fetch(`/api/screen/thumbs?ids=${ids.join(",")}`, { cache: "no-store" });
      if (res.ok) {
        const map = await res.json();
        setThumbs((t) => ({ ...t, ...map }));
      }
    } catch {}
  }, []);

  const pump = useCallback(() => {
    const step = () => {
      if (busy.current) return;
      const item = takeNext(queue.current);
      if (!item) {
        setDisplayed(settled.current);
        return;
      }
      busy.current = true;
      const speed = queue.current.length > BUSY_QUEUE ? 0.6 : 1;
      const dur = DURATION[item.kind] * speed;
      setCurrent(item);
      playSound(item.points < 0 ? "minus" : item.kind);
      setTimeout(() => {
        setDisplayed((d) => ({ ...d, [item.team_id]: (d[item.team_id] ?? 0) + item.points }));
      }, dur * (item.kind === "box" ? 0.45 : 0.3));
      setTimeout(() => {
        setCurrent(null);
        busy.current = false;
        setTimeout(step, 250);
      }, dur);
    };
    step();
  }, []);

  // Single-flight so overlapping realtime/poll triggers can't queue an event twice.
  const fetching = useRef(false);
  const again = useRef(false);
  const sync = useCallback(async () => {
    if (fetching.current) {
      again.current = true;
      return;
    }
    fetching.current = true;
    try {
      const { data } = await supabaseBrowser()
        .from("score_events")
        .select("id, team_id, points, kind, label, player_name, photo_id, voided, created_at")
        .order("id")
        .limit(10_000)
        .returns<ScoreEvent[]>();
      if (!data) return;
      const maxId = data.length ? data[data.length - 1].id : 0;

      if (lastId.current === null) {
        lastId.current = maxId; // first load: show current totals without replaying history
      } else if (maxId > lastId.current) {
        const prev = lastId.current;
        const fresh = data.filter((e) => e.id > prev && !e.voided);
        loadThumbs(fresh.flatMap((e) => (e.photo_id ? [e.photo_id] : [])));
        queue.current.push(...fresh.map(toItem));
        lastId.current = maxId;
      }
      settled.current = totalsUpTo(data, lastId.current);
      if (busy.current || queue.current.length) pump();
      else setDisplayed(settled.current);
    } finally {
      fetching.current = false;
      if (again.current) {
        again.current = false;
        sync();
      }
    }
  }, [pump, loadThumbs]);

  useLiveRefresh(sync, { tables: ["score_events"], connectedMs: 10_000, fallbackMs: 5_000 });

  const values = TEAMS.map((t) => displayed[t.id] ?? 0);
  const max = Math.max(100, ...values);
  const ranks = values.map((v) => values.filter((o) => o > v).length + 1);
  const top = Math.max(...values);
  const breakOn = state?.break_on ?? false;

  return (
    <div className="relative h-full overflow-hidden">
      <WonderlandBackdrop floor={!breakOn} />
      <AnimatePresence mode="wait">
        {breakOn && state ? (
          <motion.div key="break" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <BreakView state={state} values={values} ranks={ranks} activeTeam={current?.team_id ?? null} />
          </motion.div>
        ) : (
          <motion.div
            key="board"
            className="absolute inset-0 flex flex-col px-[4vw] pt-[6vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Title />
            <div className="grid min-h-0 flex-1 grid-cols-4 gap-[3vw]">
              {TEAMS.map((team, i) => {
                const value = values[i];
                const active = current?.team_id === team.id;
                const king = value === top && top > 0;
                return (
                  <div key={team.id} className="flex h-full flex-col items-center justify-end">
                    <motion.span
                      key={value}
                      initial={{ scale: active ? 1.4 : 1 }}
                      animate={{ scale: 1 }}
                      className="text-[4.2vw] font-black leading-none tabular-nums"
                      style={{ textShadow: `0 0.3vw 0 ${team.color}, 0 0 2vw ${team.color}99` }}
                    >
                      {value}
                    </motion.span>
                    <div className="relative z-10 -mb-[1.2vh] h-[16vh]">
                      <CardSoldier key={active ? `a${current?.key}` : "idle"} team={team} cheer={active} king={king} />
                    </div>
                    <motion.div
                      className="relative w-[78%] rounded-t-[0.8vw] border-x-[0.35vw] border-t-[0.35vw] border-white/90"
                      style={{
                        background: `repeating-linear-gradient(to top, ${team.color} 0 2.4vh, #ffffffd9 2.4vh 2.75vh)`,
                        boxShadow: active ? `0 0 4vw ${team.color}` : `inset -0.8vw 0 0 #00000030`,
                      }}
                      animate={{ height: `${Math.max(2, (Math.max(0, value) / max) * 40)}vh` }}
                      transition={{ type: "spring", stiffness: 60, damping: 14 }}
                    />
                    <div className="relative z-10 mb-[3vh] mt-[1.2vh] flex items-center gap-[0.8vw] rounded-full bg-[#fffdf6] px-[1.4vw] py-[0.6vh] text-[#2a1f3d] shadow-[0_0.5vh_0_#00000055]">
                      <span className="text-[3vw] leading-none" style={{ color: team.color }}>
                        {team.symbol}
                      </span>
                      <span className="text-[1.9vw] font-black">{team.name_ja}</span>
                      <span
                        className="rounded-full px-[0.8vw] text-[1.6vw] font-black text-white"
                        style={{ background: ranks[i] === 1 ? "#d4a017" : "#6b5b8c" }}
                      >
                        {ranks[i]}位
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {current && (
          <EventOverlay
            key={current.key}
            item={current}
            thumb={current.photo_id ? thumbs[current.photo_id] : undefined}
            targetTop={breakOn ? "86vh" : "70vh"}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** 「とくてん」 sign in gold with the four suits. */
function Title() {
  return (
    <h1 className="mb-[1vh] text-center text-[3.4vw] font-black tracking-[0.3em]">
      <span className="mr-[1vw] text-[2.2vw] text-[#c4b5fd]">♠ ♥</span>
      <span style={{ color: GOLD, textShadow: "0 0.25vw 0 #7a5404, 0 0 2vw #f5c54266" }}>{copy.screen.leaderboard}</span>
      <span className="ml-[1vw] text-[2.2vw] text-[#fda4af]">♦ ♣</span>
    </h1>
  );
}

/** Full-screen break clock: the pocket watch in the middle, team scores in a strip at the bottom. */
function BreakView({
  state,
  values,
  ranks,
  activeTeam,
}: {
  state: GameState;
  values: number[];
  ranks: number[];
  activeTeam: number | null;
}) {
  const fields = breakFields(state);
  const left = useTimerLeft(fields);
  const total = Math.max(fields.timer_total_ms, 1000);
  const running = fields.timer_ends_at !== null;
  const done = left <= 0;
  const urgent = !done && left <= 10_000;
  const lastMinute = running && !done && left <= 60_000;
  const b = copy.stage.break;
  const sub = done ? b.endSub : lastMinute ? b.hurry : !running && left < total ? b.paused : null;

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center pt-[5vh]">
        <motion.h1
          className="text-[4vw] font-black tracking-[0.3em]"
          style={{ color: GOLD, textShadow: "0 0.3vw 0 #7a5404, 0 0 2vw #f5c54266" }}
          animate={done ? { scale: [1, 1.08, 1] } : { scale: 1 }}
          transition={done ? { duration: 0.8, repeat: Infinity } : undefined}
        >
          {done ? b.end : `☕ ${b.title}`}
        </motion.h1>

        <div className="relative aspect-[440/490] h-[62vh]">
          <PocketWatch frac={left / total} seconds={Math.ceil(left / 1000)} urgent={urgent || done} />
          <div className="absolute inset-x-0 top-[55%] flex -translate-y-1/2 flex-col items-center">
            <span className={`text-[1.8vw] font-black text-[#5b4320] ${done ? "invisible" : ""}`}>{b.left}</span>
            <motion.span
              className="font-black leading-none tabular-nums"
              style={{ fontSize: "min(6vw, 10.5vh)", color: done || urgent ? "#dc2626" : "#2a1f3d" }}
              animate={urgent && running ? { scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={urgent && running ? { duration: 1, repeat: Infinity } : undefined}
            >
              {formatTime(left)}
            </motion.span>
          </div>
          {/* the White Rabbit runs round the watch in the last minute ("I'm late!") */}
          {(lastMinute || done) && (
            <motion.div
              className="absolute left-1/2 top-[55%] h-0 w-0"
              animate={{ rotate: 360 }}
              transition={{ duration: done ? 3 : 5, repeat: Infinity, ease: "linear" }}
            >
              {/* counter-rotate so the rabbit stays upright as it circles */}
              <motion.div
                className="absolute h-[13vh] -translate-x-1/2 -translate-y-1/2"
                style={{ top: "-35vh" }}
                animate={{ rotate: -360 }}
                transition={{ duration: done ? 3 : 5, repeat: Infinity, ease: "linear" }}
              >
                <WhiteRabbit />
              </motion.div>
            </motion.div>
          )}
        </div>

        {sub && (
          <motion.p
            key={sub}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-[1vh] text-[2.6vw] font-black ${done ? "text-white" : "text-[#fde68a]"}`}
          >
            {sub}
          </motion.p>
        )}
      </div>

      <div className="grid grid-cols-4 gap-[1.5vw] px-[4vw] pb-[3vh] pt-[1vh]">
        {TEAMS.map((team, i) => (
          <motion.div
            key={team.id}
            className="flex items-center justify-between rounded-[1.2vw] border-[0.3vw] bg-[#fffdf6] px-[1.5vw] py-[1vh] text-[#2a1f3d]"
            style={{ borderColor: team.color, boxShadow: activeTeam === team.id ? `0 0 3vw ${team.color}` : "0 0.6vh 0 #00000055" }}
            animate={activeTeam === team.id ? { scale: [1, 1.08, 1] } : { scale: 1 }}
          >
            <span className="flex items-center gap-[0.6vw]">
              <span className="text-[3vw] leading-none" style={{ color: team.color }}>
                {team.symbol}
              </span>
              <span
                className="rounded-full px-[0.7vw] text-[1.4vw] font-black text-white"
                style={{ background: ranks[i] === 1 ? "#d4a017" : "#6b5b8c" }}
              >
                {ranks[i]}位
              </span>
            </span>
            <span className="text-[3.4vw] font-black tabular-nums">{values[i]}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function pointsText(points: number) {
  return points >= 0 ? `+${points}` : `${points}`;
}

function EventOverlay({ item, thumb, targetTop }: { item: QueueItem; thumb?: string; targetTop: string }) {
  const team = teamById(item.team_id)!;
  const teamIndex = TEAMS.findIndex((t) => t.id === team.id);
  const negative = item.points < 0;
  const kindName = copy.screen.kind[item.kind];
  const headline =
    item.kind === "admin" ? item.label || kindName : item.count > 1 ? `${kindName} ×${item.count}` : kindName;

  return (
    <motion.div
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-start pt-[12vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {item.kind === "box" && item.count === 1 && (
        <motion.div
          className="text-[14vw] leading-none"
          initial={{ scale: 0.6, rotate: 0 }}
          animate={{
            scale: [0.6, 1, 1, 1, 1, 1.6, 0],
            rotate: [0, -12, 12, -12, 12, 0, 0],
            opacity: [1, 1, 1, 1, 1, 1, 0],
          }}
          transition={{ duration: 1.5, times: [0, 0.15, 0.3, 0.45, 0.6, 0.85, 1] }}
        >
          🎁
        </motion.div>
      )}

      {item.kind === "photo" && (
        <motion.div
          className="absolute w-[14vw] text-center text-[8vw]"
          initial={{ left: "43vw", top: "28vh", scale: 1.4, opacity: 1 }}
          animate={{ left: `${4 + teamIndex * 23.75 + 10.4 - 7}vw`, top: targetTop, scale: 0.3, opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeIn", delay: 0.5 }}
        >
          {thumb && item.count === 1 ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed private URL
            <img
              src={thumb}
              alt=""
              className="aspect-square w-full rounded-[1vw] border-[0.4vw] border-white object-cover shadow-2xl"
            />
          ) : (
            "📸"
          )}
        </motion.div>
      )}

      <motion.div
        className="flex flex-col items-center gap-[1vh] rounded-[2vw] px-[4vw] py-[3vh] shadow-2xl"
        style={{ background: `${team.color}ee` }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, x: negative ? [0, -20, 20, -20, 20, 0] : 0 }}
        transition={{
          delay: item.kind === "box" && item.count === 1 ? 1.3 : 0,
          type: "spring",
          stiffness: 200,
          // springs only accept two keyframes; the shake needs a tween
          x: { type: "tween", duration: 0.6, delay: item.kind === "box" && item.count === 1 ? 1.6 : 0.3 },
        }}
      >
        <span className="text-[3.5vw] font-black">
          {team.symbol} {team.name_ja}
        </span>
        <span className="text-[4vw] font-black">{headline}</span>
        <span className={`text-[9vw] font-black leading-none ${negative ? "text-black" : ""}`}>
          {pointsText(item.points)}
        </span>
        {item.player_name && item.count === 1 && (
          <span className="text-[2.6vw] font-bold opacity-90">{item.player_name}</span>
        )}
      </motion.div>
    </motion.div>
  );
}
