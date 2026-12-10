"use client";
// ภาพเคลื่อนไหวของ ジェスチャー天才 — ลำดับต้องตรงกับ copy.rules.game2.steps
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import { Svg, useCycle } from "./ChairScenes";
import { Bubble, Cross, Person, Staff, TEAM_COLORS } from "./figures";

const g2 = copy.rules.game2;
const TEAM = TEAM_COLORS[1];
const LINE = 10;
const FLOOR = 600;
/** x of each place in a line of 10, front (先頭) on the left. */
const lineX = (i: number, start = 330, gap = 112) => start + i * gap;
/** Distinct colours so people can be followed when the line rotates. */
const RAINBOW = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e", "#14b8a6", "#3b82f6", "#6366f1", "#a855f7", "#ec4899"];

function OdaiCard({ show = true }: { show?: boolean }) {
  return (
    <g>
      <rect x={-62} y={-50} width={124} height={100} rx={12} fill="white" stroke="#f97316" strokeWidth={5} />
      <text textAnchor="middle" y={-20} fontSize={22} fontWeight={900} fill="#f97316">
        {g2.odai}
      </text>
      <text textAnchor="middle" y={34} fontSize={52}>
        {show ? g2.odaiEmoji : "？"}
      </text>
    </g>
  );
}

// 0 — split the team into two lines of 10
function Lines() {
  const lined = useCycle(2, 3000) === 1;
  return (
    <Svg viewBox="0 170 1600 470">
      {Array.from({ length: LINE * 2 }, (_, i) => {
        const row = i % 2;
        const place = Math.floor(i / 2);
        const cluster = { x: 800 + Math.cos(i * 2.4) * (90 + (i % 5) * 45), y: 470 + Math.sin(i * 2.4) * 70 };
        const target = { x: lineX(place, 290, 104), y: row === 0 ? 330 : 620 };
        return (
          <motion.g
            key={i}
            initial={false}
            animate={lined ? target : cluster}
            transition={{ duration: 0.9, ease: "easeInOut", delay: lined ? place * 0.04 : 0 }}
          >
            <g transform="scale(0.8)">
              <Person color={TEAM} />
            </g>
          </motion.g>
        );
      })}
      <AnimatePresence>
        {lined &&
          [300, 590].map((y) => (
            <motion.text
              key={y}
              x={1400}
              y={y}
              fontSize={56}
              fontWeight={900}
              fill="#ff008c"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {g2.people.replace(/\{([^|}]+)\|[^}]+\}/g, "$1")}
            </motion.text>
          ))}
      </AnimatePresence>
    </Svg>
  );
}

// 1 — only the first person sees the topic
function Odai() {
  return (
    <Svg viewBox="60 200 1500 440">
      <g transform={`translate(160 ${FLOOR})`}>
        <Staff badge="S1" />
        <motion.g
          initial={{ x: 40, y: -110, scale: 0.6 }}
          animate={{ x: [40, 10, 10], y: [-110, -250, -250], scale: [0.6, 1.2, 1.2] }}
          transition={{ duration: 3.5, times: [0, 0.25, 1], repeat: Infinity }}
        >
          <OdaiCard />
        </motion.g>
      </g>
      {Array.from({ length: LINE }, (_, i) => (
        <g key={i} transform={`translate(${lineX(i, 360, 115)} ${FLOOR})`}>
          <Person color={TEAM} face={i === 0 ? "wow" : "smile"} dim={i > 0} />
          {i === 0 ? (
            <motion.g animate={{ scale: [0, 0, 1, 1] }} transition={{ duration: 3.5, times: [0, 0.3, 0.4, 1], repeat: Infinity }}>
              <Bubble>{g2.odaiEmoji}</Bubble>
            </motion.g>
          ) : (
            <g transform="translate(0 -140)">
              <text textAnchor="middle" fontSize={44}>
                🙈
              </text>
            </g>
          )}
        </g>
      ))}
    </Svg>
  );
}

// 2 — no words, gestures only, 15 seconds each
function Gesture() {
  const [left, setLeft] = useState(15);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => (s <= 0 ? 15 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const R = 120;
  const C = 2 * Math.PI * R;
  return (
    <Svg viewBox="0 180 1600 460">
      <g transform={`translate(520 ${FLOOR}) scale(1.9)`}>
        <Person color={TEAM} arms="wave" />
        <g transform="translate(70 -150)">
          <circle r={34} fill="white" />
          <text textAnchor="middle" dominantBaseline="central" fontSize={36}>
            💬
          </text>
          <Cross size={58} />
        </g>
      </g>
      <g transform={`translate(900 ${FLOOR}) scale(1.9)`}>
        <Person color={TEAM} face="wow" />
        <Bubble w={70} h={56}>
          ？
        </Bubble>
      </g>
      <g transform="translate(1320 330)">
        <circle r={R} fill="none" stroke="#00000022" strokeWidth={22} />
        <motion.circle
          r={R}
          fill="none"
          stroke={left <= 5 ? "#ef4444" : "#facc15"}
          strokeWidth={22}
          strokeLinecap="round"
          transform="rotate(-90)"
          strokeDasharray={C}
          animate={{ strokeDashoffset: C * (1 - left / 15) }}
          transition={{ duration: 0.9, ease: "linear" }}
        />
        <text textAnchor="middle" dominantBaseline="central" y={-12} fontSize={96} fontWeight={900} fill="#fff7e6">
          {left}
        </text>
        <text textAnchor="middle" y={62} fontSize={34} fontWeight={700} fill="#ffd24a">
          {g2.seconds}
        </text>
      </g>
    </Svg>
  );
}

// 3 — pass it down the line
function Relay() {
  const active = useCycle(LINE, 900);
  return (
    <Svg viewBox="0 200 1600 440">
      {Array.from({ length: LINE }, (_, i) => (
        <g key={i} transform={`translate(${lineX(i, 290)} ${FLOOR})`}>
          {i === active && (
            <motion.ellipse
              rx={60}
              ry={16}
              fill="#ff008c"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.8 }}
            />
          )}
          <Person
            color={TEAM}
            arms={i === active ? "wave" : "down"}
            face={i === active + 1 ? "wow" : "smile"}
            dim={i > active + 1}
          />
          {i === active && <Bubble>👐</Bubble>}
        </g>
      ))}
      <motion.text
        x={800}
        y={290}
        textAnchor="middle"
        fontSize={90}
        fill="#ff008c"
        animate={{ x: [0, 60, 0] }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        ➜ ➜ ➜
      </motion.text>
    </Svg>
  );
}

// 4 — the last person answers; correct = 1 point
function Answer() {
  const loop = { duration: 4, repeat: Infinity };
  return (
    <Svg viewBox="80 200 1500 440">
      {Array.from({ length: LINE }, (_, i) => (
        <g key={i} transform={`translate(${lineX(i, 200, 100)} ${FLOOR})`}>
          <Person color={TEAM} arms={i === LINE - 1 ? "point" : "down"} dim={i < LINE - 1} />
        </g>
      ))}
      <g transform={`translate(${lineX(LINE - 1, 200, 100)} ${FLOOR})`}>
        <motion.g initial={{ scale: 0 }} animate={{ scale: [0, 1, 1, 1] }} transition={{ ...loop, times: [0, 0.12, 0.9, 1] }}>
          <Bubble w={210} h={74}>
            {g2.answer}
          </Bubble>
        </motion.g>
      </g>
      <g transform={`translate(1420 ${FLOOR})`}>
        <Staff badge="S2" />
        <motion.g
          initial={{ scale: 0 }}
          animate={{ scale: [0, 0, 1.2, 1, 1] }}
          transition={{ ...loop, times: [0, 0.3, 0.4, 0.45, 1] }}
        >
          <text textAnchor="middle" y={-235} fontSize={130} fill="#ef4444" fontWeight={900}>
            ⭕
          </text>
        </motion.g>
        <motion.text
          textAnchor="middle"
          y={-330}
          fontSize={80}
          fontWeight={900}
          fill="#ff008c"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 1, 1], y: [0, 0, -20, -20] }}
          transition={{ ...loop, times: [0, 0.5, 0.6, 1] }}
        >
          +1
        </motion.text>
      </g>
    </Svg>
  );
}

// 5 — next question: the front person goes to the back
function Rotate() {
  const offset = useCycle(LINE, 2400);
  return (
    <Svg viewBox="0 200 1600 440">
      <g transform={`translate(130 ${FLOOR})`}>
        <Staff badge="S1" />
        <g transform="translate(100 -200)">
          <OdaiCard show={false} />
        </g>
      </g>
      {Array.from({ length: LINE }, (_, i) => {
        const slot = (i - offset + LINE) % LINE;
        const wrapped = slot === LINE - 1;
        const x = lineX(slot);
        return (
          <motion.g
            key={i}
            initial={false}
            animate={wrapped ? { x: [lineX(0), (lineX(0) + x) / 2, x], y: [FLOOR, FLOOR - 230, FLOOR] } : { x, y: FLOOR }}
            transition={{ duration: wrapped ? 1.2 : 0.6, ease: "easeInOut" }}
          >
            <Person color={RAINBOW[i]} face={slot === 0 ? "wow" : "smile"} />
            {slot === 0 && (
              <text textAnchor="middle" y={-215} fontSize={40}>
                ⭐
              </text>
            )}
          </motion.g>
        );
      })}
    </Svg>
  );
}

// 6 — round 1 (10 min) then round 2 (10 min, harder)
function GestureRounds() {
  return (
    <div className="flex h-full items-center justify-center gap-[3vw]">
      {[g2.round1, g2.round2].map((label, i) => (
        <motion.div
          key={label}
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: i * 0.6 }}
          className={`flex w-[30vw] flex-col items-center gap-[1.5vh] rounded-[2vw] py-[4vh] ${
            i ? "bg-red-100 text-[#1b1424] ring-[0.3vw] ring-red-500" : "bg-white text-[#1b1424] ring-[0.3vw] ring-[#1b1424]"
          }`}
        >
          <p className="text-[4vw] font-black">
            <Furi text={label} />
          </p>
          <p className="text-[6vw] leading-none">⏱</p>
          <p className="text-[3.5vw] font-black text-[#ff008c]">
            <Furi text={g2.minutes} />
          </p>
          {i === 1 && (
            <motion.p
              className="text-[2.4vw] font-black text-red-600"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            >
              🔥 <Furi text={g2.harder} />
            </motion.p>
          )}
        </motion.div>
      ))}
    </div>
  );
}

export const GESTURE_SCENES = [Lines, Odai, Gesture, Relay, Answer, Rotate, GestureRounds];
