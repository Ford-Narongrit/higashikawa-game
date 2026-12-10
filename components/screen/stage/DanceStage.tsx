"use client";
// จอเวทีระหว่างเล่น 椅子とりゲーム: คนเต้นรอบเก้าอี้ตอนเพลงเล่น และหยุดนิ่งทันทีเมื่อเพลงหยุด
// ทุกท่าเต้นคำนวณจากนาฬิกา `clock` ที่เดินเฉพาะตอนเพลงเล่น → กดหยุดแล้วทุกคนค้างท่าเดิม
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import { Chair, MIXED, Notes, Person, ring, useDepthOrder } from "../rules/figures";
import { BOOK_INK, hand, HOT, NOTE, TEXT } from "../book/Book";

const s1 = copy.stage.game1;
const W = 1600;
const H = 820;
const CX = W / 2;
const CY = 500;
const CHAIRS = 7;
const DANCERS = 8;
const chairSpots = ring(CHAIRS, CX, CY + 30, 310, 105, Math.PI / 7);
const BEAMS = ["#f472b6", "#60a5fa", "#facc15", "#34d399", "#a78bfa"];

/** One dancer: walks the ellipse, bounces, sways and swings both arms — all from `clock`. */
function Dancer({ clock, i, frozen }: { clock: MotionValue<number>; i: number; frozen: boolean }) {
  const phase = i * 1.7;
  const angle = (t: number) => t / 2600 + (i / DANCERS) * Math.PI * 2;
  const x = useTransform(clock, (t) => CX + 580 * Math.cos(angle(t)));
  const y = useTransform(clock, (t) => CY + 40 + 200 * Math.sin(angle(t)) - Math.abs(Math.sin(t / 190 + phase)) * 26);
  const scale = useTransform(clock, (t) => 1.55 + 0.25 * Math.sin(angle(t))); // nearer = bigger
  const sway = useTransform(clock, (t) => Math.sin(t / 380 + phase) * 12);
  const color = MIXED[i % MIXED.length];

  return (
    <motion.g style={{ x, y, scale }}>
      <motion.g style={{ rotate: sway, originX: "50%", originY: "100%" }}>
        {/* card-soldier shadow puppet: arms wave while dancing, shoot up when the music stops */}
        <Person color={color} arms={frozen ? "up" : "wave"} face={frozen ? "wow" : "smile"} />
        <AnimatePresence>
          {frozen && (
            <motion.text
              y={-235}
              textAnchor="middle"
              fontSize={44}
              fontWeight={900}
              fill="#ff008c"
              stroke="#1b1424"
              strokeWidth={6}
              paintOrder="stroke"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 15, delay: (i % 4) * 0.04 }}
            >
              ！
            </motion.text>
          )}
        </AnimatePresence>
      </motion.g>
    </motion.g>
  );
}

/** Coloured disco light beams that sweep while music plays and freeze with it. */
function Beam({ clock, i }: { clock: MotionValue<number>; i: number }) {
  const rotate = useTransform(clock, (t) => Math.sin(t / 900 + i * 1.3) * 32);
  const x0 = 200 + i * 300;
  return (
    <motion.polygon
      points={`${x0},-20 ${x0 - 150},${H} ${x0 + 150},${H}`}
      fill={BEAMS[i]}
      opacity={0.13}
      style={{ rotate, originX: "50%", originY: "0%" }}
    />
  );
}

export function DanceStage({ playing, round }: { playing: boolean; round: number }) {
  const clock = useMotionValue(0);
  const playingRef = useRef(playing);
  // "ready" until the music plays once on this view; after that a stop shows ストップ！
  const [started, setStarted] = useState(playing);
  if (playing && !started) setStarted(true);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useAnimationFrame((_, delta) => {
    if (playingRef.current) clock.set(clock.get() + Math.min(delta, 60));
  });

  const frozen = started && !playing;
  const order = useDepthOrder(CHAIRS + DANCERS, (k) =>
    k < CHAIRS ? chairSpots[k].y : CY + 40 + 200 * Math.sin(clock.get() / 2600 + ((k - CHAIRS) / DANCERS) * Math.PI * 2),
  );
  const teamRound = round <= 2;

  return (
    <div className="relative flex h-full flex-col">

      {/* round label, top right of the page (the chapter title is on the book page) */}
      <div className="absolute -top-[13vh] right-0 z-10 flex items-center gap-[1vw]">
        <span className="text-[2.2vw] [&_rt]:text-[0.45em]" style={{ ...hand, color: NOTE }}>
          <Furi text={teamRound ? s1.teamRound : s1.allRound} />
        </span>
        <span
          className="-rotate-3 rounded-full border-[0.25vw] px-[1.4vw] py-[0.4vh] text-[2.4vw] font-black text-white"
          style={{ background: HOT, borderColor: BOOK_INK, boxShadow: `0.3vw 0.3vw 0 ${BOOK_INK}` }}
        >
          {s1.round(round)}
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        <svg viewBox={`0 120 ${W} ${H - 120}`} className="h-full w-full">
          {!frozen && BEAMS.map((_, i) => <Beam key={i} clock={clock} i={i} />)}
          {/* painter's order: whoever is further back (higher up) is drawn first, nearer ones on top */}
          {order.map((k) =>
            k < CHAIRS ? (
              <g key={`c${k}`} transform={`translate(${chairSpots[k].x} ${chairSpots[k].y}) scale(1.6)`}>
                <Chair />
              </g>
            ) : (
              <Dancer key={`d${k}`} clock={clock} i={k - CHAIRS} frozen={frozen} />
            ),
          )}
          <Notes x={CX} y={300} on={playing} />
        </svg>
      </div>

      {/* caption */}
      <div className="relative z-10 flex h-[22vh] items-center justify-center pb-[2vh]">
        <AnimatePresence mode="wait">
          {frozen ? (
            <motion.p
              key="stop"
              className="text-center font-black leading-none"
              initial={{ scale: 2.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, x: [0, -14, 14, -10, 10, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, x: { delay: 0.3, duration: 0.4 } }}
            >
              <span className="text-[9vw] text-red-600 [-webkit-text-stroke:0.25vw_white]">{s1.stop}</span>
              <span className="ml-[2vw] text-[6vw]" style={{ color: HOT }}>{s1.sit}</span>
            </motion.p>
          ) : (
            <motion.p
              key={started ? "dance" : "ready"}
              className="text-[5vw] font-black"
              style={{ color: TEXT, textShadow: `0.3vw 0.3vw 0 ${HOT}88` }}
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1, scale: started ? [1, 1.05, 1] : 1 }}
              exit={{ opacity: 0 }}
              transition={started ? { scale: { duration: 0.6, repeat: Infinity } } : undefined}
            >
              {started ? s1.dance : s1.ready}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
