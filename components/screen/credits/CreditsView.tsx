"use client";
// จอเวที "เครดิตตอนจบ": รายชื่อทุกคนเลื่อนขึ้นช้าๆ พร้อมรูป (โพลารอยด์ซ้าย-ขวา) บรรยากาศคริสต์มาส
// เลื่อนจบแล้ว → กำแพงรูปเต็มจอ + Merry Christmas · หิมะตกตลอด
import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import { TEAMS } from "@/lib/teams";
import type { ScreenPlayer } from "@/lib/types";

export type CreditPhoto = { id: string; url: string; full?: string; team_id: number | null };

const c = copy.credits;
/** Roll speed: fraction of the screen height per second. */
const SPEED = 0.07;
/** Photos beside the names (the rest appear in the final wall). */
const SIDE_PHOTOS = 40;
const MAX_WALL = 240;
/** The final wall never has fewer cells than this; cells without a photo get a placeholder card. */
const MIN_WALL = 96;

/** A photo, or null = Christmas placeholder card (not enough photos sent). */
type Slot = CreditPhoto | null;

/** Spreads photos evenly over `total` slots (sampling if there are more), placeholders fill the rest. */
function spreadOver(photos: CreditPhoto[], total: number): Slot[] {
  if (photos.length >= total) return Array.from({ length: total }, (_, i) => photos[Math.floor((i * photos.length) / total)]);
  const out: Slot[] = Array(total).fill(null);
  photos.forEach((p, k) => (out[Math.floor((k * total) / photos.length)] = p));
  return out;
}

const PLACEHOLDERS = [
  { emoji: "🎄", from: "#15803d", to: "#052e16" },
  { emoji: "🎅", from: "#dc2626", to: "#450a0a" },
  { emoji: "⛄", from: "#1d4ed8", to: "#172554" },
  { emoji: "🎁", from: "#ca8a04", to: "#422006" },
  { emoji: "⭐", from: "#4338ca", to: "#1e1b4b" },
  { emoji: "🔔", from: "#be185d", to: "#500724" },
  { emoji: "❄️", from: "#0891b2", to: "#083344" },
  { emoji: "🦌", from: "#c2410c", to: "#431407" },
];

/** Festive card used where a photo is missing. `big` = polaroid size with a caption. */
function PlaceholderArt({ i, big = false }: { i: number; big?: boolean }) {
  const ph = PLACEHOLDERS[Math.floor(rand(i, 13) * PLACEHOLDERS.length)];
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
      style={{ background: `radial-gradient(circle at 30% 25%, ${ph.from}, ${ph.to})` }}
    >
      {/* a few sparkles */}
      {[0, 1, 2, 3].map((k) => (
        <span
          key={k}
          className="absolute rounded-full bg-white"
          style={{
            left: `${10 + rand(i * 4 + k, 14) * 80}%`,
            top: `${10 + rand(i * 4 + k, 15) * 80}%`,
            width: big ? "0.5vw" : "0.25vw",
            height: big ? "0.5vw" : "0.25vw",
            opacity: 0.7,
            animation: `credits-twinkle ${1.5 + rand(i * 4 + k, 16)}s ease-in-out ${-rand(i * 4 + k, 17) * 2}s infinite`,
          }}
        />
      ))}
      <span className="leading-none drop-shadow-[0_0.3vw_0.6vw_rgba(0,0,0,0.5)]" style={{ fontSize: big ? "8vw" : "3.2vw" }}>
        {ph.emoji}
      </span>
      {big && <span className="mt-[1vh] font-serif text-[1.8vw] font-black italic text-yellow-200">{c.merry}</span>}
    </div>
  );
}
const LIGHTS = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#f472b6"];

/** Deterministic 0..1 "random" so renders stay pure. */
const rand = (i: number, salt = 0) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function CreditsView({
  players,
  photos: given,
  speed = 1,
  startAtFinale = false,
}: {
  players: ScreenPlayer[];
  photos?: CreditPhoto[];
  /** Roll speed multiplier (preview page only). */
  speed?: number;
  /** Skip the roll: show the photo wall + Merry Christmas straight away ("finale" view). */
  startAtFinale?: boolean;
}) {
  const [fetched, setFetched] = useState<CreditPhoto[] | null>(null);
  const [finale, setFinale] = useState(startAtFinale);
  const photos = given ?? fetched;

  useEffect(() => {
    if (given) return;
    let alive = true;
    fetch("/api/screen/photos?full=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((list: CreditPhoto[]) => alive && setFetched(list));
    return () => {
      alive = false;
    };
  }, [given]);

  return (
    <div
      className="relative h-full overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 120%, #14532d 0%, #0b1f17 35%, #070b16 75%)" }}
    >
      <CreditStyles />
      {photos && !finale && <Roll players={players} photos={photos} speed={speed} onDone={() => setFinale(true)} />}
      {photos && finale && <Finale photos={photos} />}
      <Snow />
      <Lights />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rolling credits
// ---------------------------------------------------------------------------

function Roll({
  players,
  photos,
  speed,
  onDone,
}: {
  players: ScreenPlayer[];
  photos: CreditPhoto[];
  speed: number;
  onDone: () => void;
}) {
  const y = useMotionValue(0);
  const content = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const vh = window.innerHeight;
    const h = content.current?.offsetHeight ?? vh;
    // The first screen is the title card, so start with it in view and hold it a moment.
    y.set(0);
    const controls = animate(y, -h, {
      delay: 4,
      duration: h / (vh * SPEED * speed),
      ease: "linear",
      onComplete: () => done.current(),
    });
    return () => controls.stop();
  }, [y, speed]);

  // How many polaroids depends on how many names there are (so the roll length fits the crowd),
  // not on how many photos were sent; missing ones become placeholder cards.
  const sideCount = Math.min(SIDE_PHOTOS, Math.max(10, Math.round(players.length / 3)));
  const side = useMemo(() => spreadOver(photos, sideCount), [photos, sideCount]);
  const pairs = Math.ceil(side.length / 2);

  const groups = TEAMS.map((t) => ({ team: t, names: players.filter((p) => p.team_id === t.id) }));
  const noTeam = players.filter((p) => !p.team_id);

  return (
    <motion.div ref={content} className="absolute inset-x-0 top-0" style={{ y, minHeight: `${pairs * 42 + 170}vh` }}>
      {/* polaroids on both sides */}
      {side.map((p, i) => {
        const k = Math.floor(i / 2);
        const right = i % 2 === 1;
        const frac = (k + (right ? 0.5 : 0)) / Math.max(pairs, 1);
        const team = p ? TEAMS.find((t) => t.id === p.team_id) : undefined;
        return (
          <div
            key={p?.id ?? `ph-${i}`}
            className="absolute w-[22vw] bg-white p-[0.7vw] pb-[2.6vw] shadow-[0_1vw_3vw_rgba(0,0,0,0.6)]"
            style={{
              // after the title card, spread over the rest (stop before the closing "ありがとう")
              top: `calc(100vh + ${frac.toFixed(4)} * (100% - 170vh))`,
              [right ? "right" : "left"]: `${3 + rand(i, 1) * 3}vw`,
              transform: `rotate(${(right ? 1 : -1) * (3 + rand(i, 2) * 6)}deg)`,
            }}
          >
            {p ? (
              /* eslint-disable-next-line @next/next/no-img-element -- signed URLs, no optimisation */
              <img src={p.full ?? p.url} alt="" className="aspect-[4/3] w-full object-cover" loading="eager" />
            ) : (
              <div className="aspect-[4/3] w-full">
                <PlaceholderArt i={i} big />
              </div>
            )}
            {team && (
              <span className="absolute bottom-[0.5vw] right-[1vw] text-[1.8vw] font-black" style={{ color: team.color }}>
                {team.symbol}
              </span>
            )}
          </div>
        );
      })}

      {/* names column */}
      <div className="mx-auto flex w-[46vw] flex-col items-center text-center">
        <section className="flex h-[100vh] flex-col items-center justify-center gap-[2vh]">
          <p className="text-[7vw] leading-none">🎄</p>
          <h1 className="whitespace-nowrap text-[4.2vw] font-black text-yellow-300 [text-shadow:0_0_2vw_rgba(250,204,21,0.6)] [&_rt]:text-[0.35em]">
            <Furi text={c.title} />
          </h1>
          <p className="whitespace-nowrap text-[2.4vw] font-bold text-zinc-200 [&_rt]:text-[0.4em]">
            {c.date} · <Furi text={c.place} />
          </p>
        </section>

        <h2 className="mb-[6vh] text-[3.4vw] font-black [&_rt]:text-[0.4em]">
          <Furi text={c.everyone} /> <span className="text-yellow-300">
            <Furi text={c.people(players.length)} />
          </span>
        </h2>

        {groups.map(({ team, names }) =>
          names.length ? (
            <section key={team.id} className="mb-[10vh] w-full">
              <h3
                className="mx-auto mb-[3vh] w-fit rounded-full px-[2.4vw] py-[0.8vh] text-[3vw] font-black"
                style={{ background: team.color }}
              >
                {team.symbol} {team.name_ja}
              </h3>
              <NameGrid names={names} />
            </section>
          ) : null,
        )}
        {noTeam.length > 0 && (
          <section className="mb-[10vh] w-full">
            <h3 className="mb-[3vh] text-[3vw] font-black text-yellow-300">{c.noTeam}</h3>
            <NameGrid names={noTeam} />
          </section>
        )}

        <section className="flex h-[70vh] flex-col items-center justify-center gap-[2vh]">
          <p className="text-[6vw] font-black text-yellow-300 [text-shadow:0_0_2vw_rgba(250,204,21,0.6)]">{c.thanks}</p>
          <p className="text-[5vw] leading-none">🎁 ⛄ 🎅</p>
        </section>
      </div>
    </motion.div>
  );
}

function NameGrid({ names }: { names: ScreenPlayer[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-[2vw] gap-y-[1.2vh]">
      {names.map((p) => (
        <li key={p.id} className="truncate text-[2.3vw] font-bold text-white/95">
          {p.name}
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Final photo wall
// ---------------------------------------------------------------------------

function Finale({ photos }: { photos: CreditPhoto[] }) {
  const tiles = useMemo(() => {
    const shown = photos.slice(0, MAX_WALL);
    const n = Math.max(shown.length, MIN_WALL);
    const cols = Math.ceil(Math.sqrt((n * 16) / 9));
    const rows = Math.ceil(n / cols);
    // every cell is filled: real photos spread evenly, placeholder cards in between
    return { cols, rows, list: spreadOver(shown, cols * rows) };
  }, [photos]);
  const spread = Math.min(4, 1 + tiles.list.length / 40); // seconds over which tiles arrive

  return (
    <div className="absolute inset-0">
      {(
        <motion.div
          className="absolute inset-0 grid gap-[0.3vw] p-[0.3vw]"
          style={{
            gridTemplateColumns: `repeat(${tiles.cols}, 1fr)`,
            gridTemplateRows: `repeat(${tiles.rows}, 1fr)`,
          }}
          initial={{ scale: 1 }}
          animate={{ scale: 1.08 }}
          transition={{ duration: 40, ease: "linear" }}
        >
          {tiles.list.map((p, i) => (
            <motion.div
              key={i}
              className="overflow-hidden rounded-[0.4vw] bg-zinc-800"
              initial={{ opacity: 0, scale: 0.2, rotate: (rand(i, 3) - 0.5) * 60 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.7, delay: rand(i, 4) * spread, ease: "backOut" }}
            >
              {p ? (
                /* eslint-disable-next-line @next/next/no-img-element -- signed URLs */
                <img src={p.url} alt="" className="h-full w-full object-cover" />
              ) : (
                <PlaceholderArt i={i} />
              )}
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* darken the middle, then the message */}
      <motion.div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse at center, rgba(5,10,20,0.88) 0%, rgba(5,10,20,0.55) 45%, rgba(5,10,20,0.1) 80%)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: spread + 1, duration: 1.5 }}
      />
      <motion.div
        className="absolute inset-0 flex flex-col items-center justify-center gap-[1.5vh] text-center"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: spread + 1.5, duration: 1.2, ease: "easeOut" }}
      >
        <p className="font-serif text-[8vw] font-black italic leading-none text-yellow-300 [text-shadow:0_0_3vw_rgba(250,204,21,0.8)]">
          {c.merry}
        </p>
        <p className="text-[4.5vw] font-black text-white [text-shadow:0_0_2vw_rgba(0,0,0,0.9)]">{c.merryJa}</p>
        <p className="text-[3vw] font-bold text-red-300 [text-shadow:0_0_2vw_rgba(0,0,0,0.9)]">
          {c.thanks} {c.seeYou}
        </p>
      </motion.div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Decorations (CSS animations: cheap even with many photos on screen)
// ---------------------------------------------------------------------------

function CreditStyles() {
  return (
    <style>{`
      @keyframes credits-snow { from { transform: translate3d(0,-5vh,0); } to { transform: translate3d(var(--drift),105vh,0); } }
      @keyframes credits-twinkle { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }
    `}</style>
  );
}

function Snow() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 90 }, (_, i) => {
        const size = 0.3 + rand(i, 5) * 0.9;
        return (
          <span
            key={i}
            className="absolute top-0 rounded-full bg-white"
            style={
              {
                left: `${rand(i, 6) * 100}%`,
                width: `${size}vw`,
                height: `${size}vw`,
                opacity: 0.35 + rand(i, 7) * 0.55,
                filter: size > 0.9 ? "blur(1px)" : undefined,
                "--drift": `${(rand(i, 8) - 0.5) * 12}vw`,
                animation: `credits-snow ${9 + rand(i, 9) * 10}s linear ${-rand(i, 10) * 18}s infinite`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/** Garland of fairy lights along the top edge. */
function Lights() {
  const n = 28;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[7vh]">
      <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path
          d={Array.from({ length: 8 }, (_, k) => `${k === 0 ? "M" : "Q"}${k === 0 ? "0 8" : `${(k - 0.5) * 142.8} 48 ${k * 142.8} 8`}`).join(" ")}
          stroke="#1f3b2a"
          strokeWidth={3}
          fill="none"
        />
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) / n;
        const seg = x * 7;
        const t = seg - Math.floor(seg);
        const sag = 4 * t * (1 - t); // 0 at the hooks, 1 mid-swag
        const color = LIGHTS[i % LIGHTS.length];
        return (
          <span
            key={i}
            className="absolute h-[1.4vw] w-[0.9vw] rounded-full"
            style={{
              left: `${x * 100}%`,
              top: `${13 + sag * 33}%`,
              background: color,
              boxShadow: `0 0 1vw 0.3vw ${color}`,
              animation: `credits-twinkle ${1.2 + rand(i, 11) * 1.5}s ease-in-out ${-rand(i, 12) * 2}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
}
