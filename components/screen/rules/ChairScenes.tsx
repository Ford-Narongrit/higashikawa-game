"use client";
// ภาพเคลื่อนไหวของ 椅子とりゲーム — ลำดับต้องตรงกับ copy.rules.game1.steps
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useTime, useTransform } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import { Bubble, byDepth, Chair, MIXED, Notes, Person, ring, TEAM_COLORS, useDepthOrder } from "./figures";

const g1 = copy.rules.game1;
const CX = 800;
const CY = 400;
/** the chairs scenes are drawn zoomed out: draw soldiers and chairs bigger so they read on the projector */
const K = 1.35;

/** Scene canvas. Crop `viewBox` to the part a scene uses so it fills the stage. */
export function Svg({ children, viewBox = "0 0 1600 640" }: { children: ReactNode; viewBox?: string }) {
  return (
    <svg viewBox={viewBox} className="h-full w-full overflow-visible">
      {children}
    </svg>
  );
}

/** Cycles 0..n-1 every `ms`. */
export function useCycle(n: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, ms]);
  return i;
}

const RING_VIEW = "260 150 1080 480";
const CHAIRS = 6;
// chairs in one row (a ring of tall soldiers hid each other); the walkers circle around the row
const chairRing = Array.from({ length: CHAIRS }, (_, i) => ({ x: CX + (i - (CHAIRS - 1) / 2) * 150, y: CY + 70, a: 0 }));
const walkRing = (offset: number) => ring(CHAIRS + 1, CX, CY + 60, 560, 165, offset);

// 0 — music plays, walk around the chairs
function Walker({ i, n }: { i: number; n: number }) {
  const time = useTime();
  const angle = (t: number) => t / 2200 + (i / n) * Math.PI * 2;
  const x = useTransform(time, (t) => CX + 560 * Math.cos(angle(t)));
  const y = useTransform(time, (t) => CY + 60 + 165 * Math.sin(angle(t)) - Math.abs(Math.sin(t / 160 + i)) * 10);
  return (
    <motion.g style={{ x, y }}>
      <Person size={K} color={MIXED[i % MIXED.length]} />
    </motion.g>
  );
}

function Walk() {
  const time = useTime();
  const N = CHAIRS + 1;
  // chairs 0..CHAIRS-1, walkers after; nearer (lower on screen) is drawn on top
  const order = useDepthOrder(CHAIRS + N, (k) =>
    k < CHAIRS ? chairRing[k].y : CY + 60 + 165 * Math.sin(time.get() / 2200 + ((k - CHAIRS) / N) * Math.PI * 2),
  );
  return (
    <Svg viewBox={RING_VIEW}>
      {order.map((k) =>
        k < CHAIRS ? (
          <g key={`c${k}`} transform={`translate(${chairRing[k].x} ${chairRing[k].y})`}>
            <Chair size={K} />
          </g>
        ) : (
          <Walker key={`w${k}`} i={k - CHAIRS} n={N} />
        ),
      )}
      <Notes x={CX} y={300} />
    </Svg>
  );
}

// 1 — music stops, everyone sits; one person is left standing
function Sit() {
  const phase = useCycle(2, 3200); // 0 = walking, 1 = stopped
  const stopped = phase === 1;
  const from = walkRing(-Math.PI / 2);
  return (
    <Svg viewBox={RING_VIEW}>
      {byDepth(
        [
          ...chairRing.map((c, i) => ({ chair: i, y: c.y })),
          ...from.map((p, i) => ({ person: i, y: stopped ? (i === CHAIRS ? CY + 230 : chairRing[i].y) : p.y })),
        ],
        (it) => it.y,
      ).map((it) => {
        if ("chair" in it) {
          const c = chairRing[it.chair as number];
          return (
            <g key={`c${it.chair}`} transform={`translate(${c.x} ${c.y})`}>
              <Chair size={K} />
            </g>
          );
        }
        const i = it.person as number;
        const p = from[i];
        const left = i === CHAIRS;
        const target = left ? { x: CX, y: CY + 230 } : { x: chairRing[i].x - 4, y: chairRing[i].y };
        return (
          <motion.g
            key={i}
            initial={false}
            animate={stopped ? target : { x: p.x, y: p.y }}
            transition={{ duration: stopped ? 0.45 : 0.8, ease: "easeOut" }}
          >
            <Person size={K} color={MIXED[i]} sitting={stopped && !left} face={stopped && left ? "wow" : "smile"} />
            {stopped && left && <Bubble y={-240 * K}>？</Bubble>}
          </motion.g>
        );
      })}
      <Notes x={CX} y={300} on={!stopped} />
      <AnimatePresence>
        {stopped && (
          <motion.text
            x={CX}
            y={330}
            textAnchor="middle"
            fontSize={120}
            fontWeight={900}
            fill="#ef4444"
            stroke="#07070c"
            strokeWidth={14}
            paintOrder="stroke"
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ originX: "50%", originY: "50%" }}
          >
            {g1.stop}
          </motion.text>
        )}
      </AnimatePresence>
    </Svg>
  );
}

// 2 — the person without a chair is out
function Out() {
  return (
    <Svg viewBox={RING_VIEW}>
      {byDepth(chairRing.map((p, i) => ({ p, i })), (it) => it.p.y).map(({ p, i }) => (
        <g key={i}>
          <g transform={`translate(${p.x} ${p.y})`}>
            <Chair size={K} />
          </g>
          <g transform={`translate(${p.x - 4} ${p.y})`}>
            <Person size={K} color={MIXED[i]} sitting />
          </g>
        </g>
      ))}
      <motion.g
        animate={{ x: [CX, CX, 1480], y: [CY + 230, CY + 230, CY + 230], opacity: [1, 1, 0] }}
        transition={{ duration: 3.2, times: [0, 0.3, 1], repeat: Infinity, repeatDelay: 0.6 }}
      >
        <Person size={K} color={MIXED[CHAIRS]} dim face="sad" />
        <g transform={`translate(0 ${-245 * K})`}>
          <rect x={-90} y={-36} width={180} height={64} rx={16} fill="#ef4444" />
          <text textAnchor="middle" y={10} fontSize={42} fontWeight={900} fill="white">
            {g1.out}
          </text>
        </g>
      </motion.g>
    </Svg>
  );
}

// 3 — fewer chairs each round, until one winner
function Fewer() {
  const stages = [6, 5, 4, 3, 2, 1, 1];
  const k = stages[useCycle(stages.length, 1500)];
  const spots = k === 1 ? [{ x: CX, y: CY + 60 }] : ring(k, CX, CY + 40, 220, 80, Math.PI / 6);
  return (
    <Svg viewBox={RING_VIEW}>
      <AnimatePresence>
        {byDepth(spots.map((p, i) => ({ p, i })), (it) => it.p.y).map(({ p, i }) => (
          <motion.g
            key={i}
            initial={{ opacity: 0, x: p.x, y: p.y }}
            animate={{ opacity: 1, x: p.x, y: p.y }}
            exit={{ opacity: 0, y: p.y + 60 }}
            transition={{ duration: 0.5 }}
          >
            <Chair size={K} />
            <g transform="translate(-4 0)">
              <Person size={K} color={MIXED[i]} sitting />
            </g>
          </motion.g>
        ))}
      </AnimatePresence>
      <text x={1260} y={230} textAnchor="middle" fontSize={64} fontWeight={900} fill="#ff008c">
        🪑 × {k}
      </text>
      {k === 1 && (
        <motion.text
          x={CX}
          y={CY - 110}
          textAnchor="middle"
          fontSize={110}
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          👑
        </motion.text>
      )}
    </Svg>
  );
}

// 4 — rounds 1-2 inside each team, then winners play all together
function MiniCircle({ x, y, color, chairs, people }: { x: number; y: number; color: string; chairs: number; people: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(0.55)`}>
      {ring(chairs, 0, 0, 90, 34, Math.PI / 4).map((p, i) => (
        <g key={`c${i}`} transform={`translate(${p.x} ${p.y})`}>
          <Chair size={K} />
        </g>
      ))}
      {ring(people, 0, 20, 200, 70).map((p, i) => (
        <g key={`p${i}`} transform={`translate(${p.x} ${p.y})`}>
          <Person size={K} color={color} />
        </g>
      ))}
    </g>
  );
}

function Rounds() {
  const all = ring(12, 0, 30, 300, 110);
  return (
    <Svg>
      {TEAM_COLORS.map((c, i) => (
        <MiniCircle key={c} x={200 + (i % 2) * 330} y={250 + Math.floor(i / 2) * 260} color={c} chairs={3} people={5} />
      ))}
      <text x={365} y={630} textAnchor="middle" fontSize={44} fontWeight={900} fill="#fff7e6">
        {g1.roundsTeam}
      </text>
      <motion.text
        x={850}
        y={400}
        textAnchor="middle"
        fontSize={120}
        fontWeight={900}
        fill="#ff008c"
        animate={{ x: [0, 40, 0] }}
        transition={{ duration: 1.2, repeat: Infinity }}
      >
        ➜
      </motion.text>
      <g transform="translate(1250 360) scale(0.6)">
        {ring(7, 0, 0, 170, 60, Math.PI / 7).map((p, i) => (
          <g key={`c${i}`} transform={`translate(${p.x} ${p.y})`}>
            <Chair size={K} />
          </g>
        ))}
        {all.map((p, i) => (
          <motion.g
            key={i}
            initial={{ x: p.x - 900, y: p.y, opacity: 0 }}
            animate={{ x: [p.x - 900, p.x, p.x], y: p.y, opacity: [0, 1, 1] }}
            transition={{ duration: 3.5, times: [0, 0.35, 1], delay: i * 0.08, repeat: Infinity, repeatDelay: 0.5 }}
          >
            <Person size={K} color={TEAM_COLORS[i % 4]} />
          </motion.g>
        ))}
      </g>
      <text x={1250} y={630} textAnchor="middle" fontSize={44} fontWeight={900} fill="#fff7e6">
        {g1.roundsAll}
      </text>
    </Svg>
  );
}

// 5 — 1st 100, 2nd 50, 3rd 25
function Podium() {
  const places = [
    { rank: 2, x: 540, h: 170, pts: 50, color: TEAM_COLORS[0] },
    { rank: 1, x: 800, h: 250, pts: 100, color: TEAM_COLORS[1] },
    { rank: 3, x: 1060, h: 110, pts: 25, color: TEAM_COLORS[3] },
  ];
  const floor = 620;
  return (
    <Svg>
      {places.map((p) => (
        <g key={p.rank}>
          <motion.rect
            x={p.x - 110}
            width={220}
            fill={p.rank === 1 ? "#facc15" : p.rank === 2 ? "#cbd5e1" : "#d97706"}
            rx={10}
            initial={{ y: floor, height: 0 }}
            animate={{ y: [floor, floor - p.h, floor - p.h], height: [0, p.h, p.h] }}
            transition={{ duration: 4, times: [0, 0.2, 1], delay: (3 - p.rank) * 0.25, repeat: Infinity }}
          />
          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 1, 1] }}
            transition={{ duration: 4, times: [0, 0.2, 0.3, 1], delay: (3 - p.rank) * 0.25, repeat: Infinity }}
          >
            <text x={p.x} y={floor - p.h / 2 + 30} textAnchor="middle" fontSize={84} fontWeight={900} fill="#111827">
              {p.rank}
            </text>
            <g transform={`translate(${p.x} ${floor - p.h})`}>
              <Person size={K} color={p.color} arms="up" />
            </g>
            <text x={p.x} y={floor - p.h - 175} textAnchor="middle" fontSize={64} fontWeight={900} fill="#ff008c">
              +{p.pts}
            </text>
          </motion.g>
        </g>
      ))}
    </Svg>
  );
}

// 6 — promises (no pushing, no pulling, don't move chairs)
function Promises() {
  return (
    <div className="flex h-full items-center justify-center gap-[3vw]">
      {g1.promises.map((p, i) => (
        <motion.div
          key={p.text}
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: i * 0.4 }}
          className="flex w-[24vw] flex-col items-center gap-[2vh] rounded-[2vw] border-[0.3vw] border-[#1b1424] bg-white py-[4vh] text-[#1b1424] shadow-[0.6vw_0.6vw_0_#1b1424]"
        >
          <div className="relative text-[9vw] leading-none">
            {p.icon}
            <motion.span
              className="absolute inset-0 flex items-center justify-center text-[10vw] font-black text-red-500"
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}
            >
              ✕
            </motion.span>
          </div>
          <p className="text-[3vw] font-black">
            <Furi text={p.text} />
          </p>
        </motion.div>
      ))}
    </div>
  );
}

export const CHAIR_SCENES = [Walk, Sit, Out, Fewer, Rounds, Podium, Promises];
