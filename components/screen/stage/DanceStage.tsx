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
import { Chair, MIXED, Notes, ring, SKIN } from "../rules/figures";
import { goldText, PaperPill, StageTitle } from "../WonderlandUI";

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
  const scale = useTransform(clock, (t) => 1.25 + 0.2 * Math.sin(angle(t))); // nearer = bigger
  const sway = useTransform(clock, (t) => Math.sin(t / 380 + phase) * 12);
  const armL = useTransform(clock, (t) => 90 + 70 * Math.sin(t / 210 + phase));
  const armR = useTransform(clock, (t) => -90 - 70 * Math.sin(t / 210 + phase + 1.4));
  const legL = useTransform(clock, (t) => Math.sin(t / 190 + phase) * 18);
  const legR = useTransform(clock, (t) => -Math.sin(t / 190 + phase) * 18);
  const color = MIXED[i % MIXED.length];

  return (
    <motion.g style={{ x, y, scale }}>
      <motion.g style={{ rotate: sway, originX: "50%", originY: "100%" }}>
        <motion.rect x={-17} y={-40} width={13} height={40} rx={6} fill="#1e293b" style={{ rotate: legL, originX: "50%", originY: "0%" }} />
        <motion.rect x={4} y={-40} width={13} height={40} rx={6} fill="#1e293b" style={{ rotate: legR, originX: "50%", originY: "0%" }} />
        <motion.rect x={-34} y={-92} width={12} height={44} rx={6} fill={color} style={{ rotate: armL, originX: "50%", originY: "10%" }} />
        <motion.rect x={22} y={-92} width={12} height={44} rx={6} fill={color} style={{ rotate: armR, originX: "50%", originY: "10%" }} />
        <rect x={-24} y={-96} width={48} height={60} rx={18} fill={color} />
        <circle cy={-118} r={24} fill={SKIN} />
        <circle cx={-8} cy={-121} r={3} fill="#1f2937" />
        <circle cx={8} cy={-121} r={3} fill="#1f2937" />
        {frozen ? (
          <circle cy={-108} r={5} fill="#1f2937" />
        ) : (
          <path d="M-9 -110 Q0 -101 9 -110" stroke="#1f2937" strokeWidth={3} fill="none" strokeLinecap="round" />
        )}
        <AnimatePresence>
          {frozen && (
            <motion.text
              y={-152}
              textAnchor="middle"
              fontSize={44}
              fontWeight={900}
              fill="#facc15"
              stroke="#07070c"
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
  const teamRound = round <= 2;

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* red flash the moment the music stops */}
      <AnimatePresence>
        {frozen && (
          <motion.div
            key="flash"
            className="pointer-events-none absolute inset-0 bg-red-600"
            initial={{ opacity: 0.55 }}
            animate={{ opacity: 0.12 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          />
        )}
      </AnimatePresence>

      <header className="relative z-10 flex items-center justify-between px-[4vw] pt-[6vh]">
        <StageTitle>
          <Furi text={copy.rules.game1.title} />
        </StageTitle>
        <div className="flex items-center gap-[1.2vw]">
          <span className="text-[2vw] font-bold text-[#fde68a] [&_rt]:text-[0.45em]">
            <Furi text={teamRound ? s1.teamRound : s1.allRound} />
          </span>
          <span className="text-[2.6vw]">
            <PaperPill gold>{s1.round(round)}</PaperPill>
          </span>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <svg viewBox={`0 120 ${W} ${H - 120}`} className="h-full w-full">
          {!frozen && BEAMS.map((_, i) => <Beam key={i} clock={clock} i={i} />)}
          {/* back half of the walkers is drawn behind the chairs by painting chairs first */}
          {chairSpots.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y}) scale(1.3)`}>
              <Chair />
            </g>
          ))}
          {Array.from({ length: DANCERS }, (_, i) => (
            <Dancer key={i} clock={clock} i={i} frozen={frozen} />
          ))}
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
              <span className="text-[9vw] text-red-500 [-webkit-text-stroke:0.25vw_white]">{s1.stop}</span>
              <span className="ml-[2vw] text-[6vw] text-yellow-300">{s1.sit}</span>
            </motion.p>
          ) : (
            <motion.p
              key={started ? "dance" : "ready"}
              className="text-[5vw] font-black"
              style={goldText}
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
