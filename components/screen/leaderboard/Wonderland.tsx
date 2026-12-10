"use client";
// ภาพประกอบหน้ากระดานคะแนน ธีม Alice in Wonderland × Christmas (ออกแบบเอง ไม่ใช้ตัวละครของ Disney)
//   CardSoldier: ทหารไพ่ถือธงทีม · WhiteRabbit: กระต่ายขาววิ่ง · PocketWatch: นาฬิกาพก
//   WonderlandBackdrop: ท้องฟ้ากลางคืน + ไฟประดับ + หิมะ + ไพ่/ถ้วยชาลอย + พื้นหมากรุก
import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import type { Team } from "@/lib/types";

const rand = (i: number, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const GOLD = "#f5c542";
const SKIN = "#ffe3cf";
const INK = "#2a1f3d";

/** Gold crown (also used above the leader). */
function Crown({ x, y, w }: { x: number; y: number; w: number }) {
  const h = w * 0.62;
  return (
    <g transform={`translate(${x - w / 2} ${y - h})`}>
      <path
        d={`M0 ${h}L${w * 0.04} ${h * 0.2}L${w * 0.3} ${h * 0.55}L${w * 0.5} 0L${w * 0.7} ${h * 0.55}L${w * 0.96} ${h * 0.2}L${w} ${h}Z`}
        fill={GOLD}
        stroke="#a87b12"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <circle cx={w * 0.5} cy={h * 0.62} r={w * 0.07} fill="#e11d48" />
      <circle cx={w * 0.22} cy={h * 0.75} r={w * 0.05} fill="#38bdf8" />
      <circle cx={w * 0.78} cy={h * 0.75} r={w * 0.05} fill="#38bdf8" />
    </g>
  );
}

/**
 * A playing-card soldier holding the team flag. `cheer` = points just came in (jump + wave),
 * `king` = 1st place (gold crown instead of the cap).
 */
export function CardSoldier({ team, cheer, king }: { team: Team; cheer: boolean; king: boolean }) {
  const c = team.color;
  return (
    <motion.svg
      viewBox="0 0 120 170"
      className="h-full w-auto overflow-visible"
      animate={cheer ? { y: ["0%", "-14%", "0%", "-9%", "0%"] } : { y: ["0%", "-2%", "0%"] }}
      transition={cheer ? { duration: 1.1 } : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
    >
      {/* flag pole + flag (right hand) */}
      <line x1={100} y1={18} x2={100} y2={160} stroke="#8b5a2b" strokeWidth={4} strokeLinecap="round" />
      <motion.g
        style={{ originX: "100px", originY: "22px" }}
        animate={{ skewY: [0, -6, 0, 6, 0] }}
        transition={{ duration: cheer ? 0.6 : 2.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d="M100 18 L100 52 Q118 44 132 50 L132 18 Q118 12 100 18Z" fill={c} stroke="#fff" strokeWidth={2} />
        <text x={116} y={41} textAnchor="middle" fontSize={20} fill="#fff" fontWeight={900}>
          {team.symbol}
        </text>
      </motion.g>
      <circle cx={100} cy={15} r={4} fill={GOLD} />

      {/* legs */}
      <rect x={44} y={128} width={9} height={30} rx={3} fill={INK} />
      <rect x={67} y={128} width={9} height={30} rx={3} fill={INK} />
      <ellipse cx={47} cy={159} rx={9} ry={4.5} fill="#111" />
      <ellipse cx={73} cy={159} rx={9} ry={4.5} fill="#111" />

      {/* arms */}
      <motion.path
        d="M28 80 Q12 70 10 52"
        stroke={SKIN}
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
        style={{ originX: "28px", originY: "80px" }}
        animate={cheer ? { rotate: [0, -25, 10, -25, 0] } : { rotate: [0, -6, 0] }}
        transition={{ duration: cheer ? 1 : 2, repeat: cheer ? 0 : Infinity }}
      />
      <path d="M92 82 Q99 76 100 68" stroke={SKIN} strokeWidth={7} strokeLinecap="round" fill="none" />

      {/* card body */}
      <rect x={26} y={60} width={68} height={74} rx={7} fill="#fffdf6" stroke={c} strokeWidth={4} />
      <rect x={32} y={66} width={56} height={62} rx={4} fill="none" stroke={c} strokeWidth={1.2} strokeDasharray="3 3" />
      <text x={36} y={80} fontSize={12} fontWeight={900} fill={c} fontFamily="Georgia, serif">
        A
      </text>
      <text x={84} y={124} fontSize={12} fontWeight={900} fill={c} fontFamily="Georgia, serif" textAnchor="end">
        A
      </text>
      <text x={60} y={112} textAnchor="middle" fontSize={36} fill={c}>
        {team.symbol}
      </text>
      {/* collar ruff */}
      <path d="M38 60 Q44 68 50 60 Q56 68 62 60 Q68 68 74 60 Q80 68 84 60" fill="#fff" stroke="#e5e7eb" strokeWidth={1.5} />

      {/* head */}
      <circle cx={60} cy={42} r={18} fill={SKIN} />
      <circle cx={53} cy={42} r={2.4} fill={INK} />
      <circle cx={67} cy={42} r={2.4} fill={INK} />
      <circle cx={49} cy={49} r={3.2} fill="#fda4af" opacity={0.7} />
      <circle cx={71} cy={49} r={3.2} fill="#fda4af" opacity={0.7} />
      <path d={cheer ? "M53 50 Q60 58 67 50Z" : "M54 50 Q60 55 66 50"} stroke={INK} strokeWidth={2} fill={cheer ? "#be123c" : "none"} strokeLinecap="round" />

      {/* hat: team cap with a pompom (Christmas), or the crown for the leader */}
      {king ? (
        <Crown x={60} y={28} w={34} />
      ) : (
        <g>
          <path d="M42 30 Q60 2 80 28 Z" fill={c} />
          <rect x={40} y={26} width={42} height={7} rx={3.5} fill="#fff" />
          <circle cx={66} cy={9} r={5} fill="#fff" />
        </g>
      )}
    </motion.svg>
  );
}

/** Original white rabbit in a red waistcoat, mid-run (legs cycle). */
export function WhiteRabbit({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 120 110" className="h-full w-auto overflow-visible" style={{ transform: flip ? "scaleX(-1)" : undefined }}>
      {/* ears */}
      <motion.g style={{ originX: "78px", originY: "30px" }} animate={{ rotate: [-8, 4, -8] }} transition={{ duration: 0.35, repeat: Infinity }}>
        <ellipse cx={74} cy={8} rx={6} ry={20} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5} transform="rotate(-18 74 8)" />
        <ellipse cx={74} cy={8} rx={2.8} ry={14} fill="#fbcfe8" transform="rotate(-18 74 8)" />
        <ellipse cx={86} cy={10} rx={6} ry={20} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5} transform="rotate(12 86 10)" />
        <ellipse cx={86} cy={10} rx={2.8} ry={14} fill="#fbcfe8" transform="rotate(12 86 10)" />
      </motion.g>
      {/* back legs */}
      <motion.ellipse cx={38} cy={88} rx={16} ry={7} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5}
        style={{ originX: "44px", originY: "80px" }} animate={{ rotate: [-25, 20, -25] }} transition={{ duration: 0.35, repeat: Infinity }} />
      {/* body */}
      <ellipse cx={58} cy={66} rx={30} ry={22} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5} />
      {/* waistcoat */}
      <path d="M62 46 Q82 52 84 70 Q72 86 56 84 Q52 64 62 46Z" fill="#dc2626" />
      <circle cx={72} cy={62} r={2} fill={GOLD} />
      <circle cx={70} cy={72} r={2} fill={GOLD} />
      {/* tail */}
      <circle cx={28} cy={60} r={7} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5} />
      {/* front legs */}
      <motion.ellipse cx={80} cy={88} rx={12} ry={5.5} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5}
        style={{ originX: "74px", originY: "80px" }} animate={{ rotate: [20, -25, 20] }} transition={{ duration: 0.35, repeat: Infinity }} />
      {/* head */}
      <circle cx={84} cy={40} r={17} fill="#fff" stroke="#d4d4d8" strokeWidth={1.5} />
      <circle cx={90} cy={37} r={2.6} fill="#be123c" />
      <circle cx={100} cy={44} r={2.2} fill="#f9a8d4" />
      <path d="M94 50 Q97 52 100 49" stroke={INK} strokeWidth={1.4} fill="none" />
      {/* bow tie */}
      <path d="M74 54 L68 50 L68 58Z M74 54 L80 50 L80 58Z" fill="#fbbf24" />
    </svg>
  );
}

const NUMERALS = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

/**
 * Gold pocket watch. `frac` = time left (1 → 0) drawn as a ring around the face;
 * the second hand sweeps with the real clock so it feels alive.
 */
export function PocketWatch({ frac, seconds, urgent }: { frac: number; seconds: number; urgent: boolean }) {
  const R = 168;
  const C = 2 * Math.PI * R;
  const ring = urgent ? "#ef4444" : frac < 0.2 ? "#fb923c" : "#f472b6";
  return (
    <svg viewBox="-220 -270 440 490" className="h-full w-full overflow-visible">
      <defs>
        <radialGradient id="pw-gold" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.45" stopColor={GOLD} />
          <stop offset="1" stopColor="#9a6b06" />
        </radialGradient>
        <radialGradient id="pw-face" cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#fffdf5" />
          <stop offset="1" stopColor="#f3e6c8" />
        </radialGradient>
      </defs>
      {/* chain + bow */}
      <path d="M0 -232 C-60 -300 -150 -250 -190 -200" stroke={GOLD} strokeWidth={5} fill="none" strokeDasharray="10 5" />
      <circle cx={0} cy={-240} r={20} fill="none" stroke="url(#pw-gold)" strokeWidth={9} />
      <rect x={-16} y={-226} width={32} height={22} rx={6} fill="url(#pw-gold)" />
      {/* case */}
      <circle r={205} fill="url(#pw-gold)" stroke="#7a5404" strokeWidth={3} />
      <circle r={190} fill="none" stroke="#fff6c4" strokeWidth={2} opacity={0.6} />
      <circle r={182} fill="url(#pw-face)" />
      {/* time-left ring */}
      <circle r={R} fill="none" stroke="#ead9b4" strokeWidth={14} />
      <circle
        r={R}
        fill="none"
        stroke={ring}
        strokeWidth={14}
        strokeLinecap="round"
        transform="rotate(-90)"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - frac)}
        style={{ transition: "stroke-dashoffset 0.25s linear, stroke 0.4s" }}
      />
      {/* numerals */}
      {NUMERALS.map((n, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <text
            key={n}
            x={Math.sin(a) * 138}
            y={-Math.cos(a) * 138 + 9}
            textAnchor="middle"
            fontSize={i % 3 === 0 ? 26 : 18}
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight={700}
            fill="#5b4320"
          >
            {n}
          </text>
        );
      })}
      {/* second hand (decorative, behind the digits) */}
      <g transform={`rotate(${(seconds % 60) * 6})`} style={{ transition: "transform 0.2s" }} opacity={0.35}>
        <line y1={30} y2={-150} stroke="#b91c1c" strokeWidth={3} />
        <path d="M0 -150 l-7 18 h14z" fill="#b91c1c" />
      </g>
      <circle r={7} fill="#5b4320" opacity={0.5} />
    </svg>
  );
}

const DECOR = ["♠", "♥", "♦", "♣", "🫖", "☕", "🍄", "🌹", "⏱", "🎁"];

/** Night sky + fairy lights + snow + floating cards/teacups + checkerboard floor. */
const noop = () => () => {};
/** True only in the browser: the random sprinkles are drawn client-side so hydration always matches. */
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

export function WonderlandBackdrop({ floor = true, moon = true }: { floor?: boolean; moon?: boolean }) {
  const mounted = useMounted();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`
        @keyframes wl-snow { from { transform: translate3d(0,-5vh,0); } to { transform: translate3d(var(--drift),105vh,0); } }
        @keyframes wl-float { 0%,100% { transform: translate3d(0,0,0) rotate(var(--r0)); } 50% { transform: translate3d(0,-3vh,0) rotate(var(--r1)); } }
        @keyframes wl-twinkle { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }
      `}</style>
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(120% 90% at 50% 0%, #3b2a6b 0%, #231a47 45%, #120d26 100%)" }}
      />
      {/* moon */}
      {moon && (
      <div
        className="absolute right-[7vw] top-[9vh] h-[9vw] w-[9vw] rounded-full"
        style={{ background: "radial-gradient(circle at 40% 40%, #fffbe8, #f6e7b0 60%, #e9d48c)", boxShadow: "0 0 6vw 1vw #f6e7b055" }}
      />
      )}
      {/* floating cards / teacups / roses */}
      {mounted && Array.from({ length: 16 }, (_, i) => {
        const d = DECOR[i % DECOR.length];
        const suit = "♠♥♦♣".includes(d);
        return (
          <span
            key={i}
            className="absolute"
            style={
              {
                left: `${3 + rand(i, 1) * 92}%`,
                top: `${12 + rand(i, 2) * 50}%`,
                fontSize: `${1.8 + rand(i, 3) * 2.2}vw`,
                opacity: 0.18 + rand(i, 4) * 0.2,
                color: suit ? (d === "♥" || d === "♦" ? "#fda4af" : "#c4b5fd") : undefined,
                "--r0": `${-20 + rand(i, 5) * 40}deg`,
                "--r1": `${-20 + rand(i, 6) * 40}deg`,
                animation: `wl-float ${6 + rand(i, 7) * 6}s ease-in-out ${-rand(i, 8) * 6}s infinite`,
              } as React.CSSProperties
            }
          >
            {suit ? (
              <span className="inline-flex h-[1.5em] w-[1.05em] items-center justify-center rounded-[0.12em] border-[0.06em] border-current bg-white/10">
                {d}
              </span>
            ) : (
              d
            )}
          </span>
        );
      })}
      {/* snow */}
      {mounted && Array.from({ length: 70 }, (_, i) => {
        const size = 0.25 + rand(i, 15) * 0.7;
        return (
          <span
            key={`s${i}`}
            className="absolute top-0 rounded-full bg-white"
            style={
              {
                left: `${rand(i, 16) * 100}%`,
                width: `${size}vw`,
                height: `${size}vw`,
                opacity: 0.3 + rand(i, 17) * 0.5,
                "--drift": `${(rand(i, 18) - 0.5) * 10}vw`,
                animation: `wl-snow ${10 + rand(i, 19) * 10}s linear ${-rand(i, 20) * 20}s infinite`,
              } as React.CSSProperties
            }
          />
        );
      })}
      {mounted && <FairyLights />}
      {floor && <CheckerFloor />}
    </div>
  );
}

const BULBS = ["#f472b6", "#facc15", "#60a5fa", "#4ade80", "#f87171"];

function FairyLights() {
  const n = 30;
  return (
    <div className="absolute inset-x-0 top-0 h-[6vh]">
      <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path
          d={Array.from({ length: 7 }, (_, k) => (k === 0 ? "M0 6" : `Q${(k - 0.5) * 166.7} 46 ${k * 166.7} 6`)).join(" ")}
          stroke="#1c3a2a"
          strokeWidth={3}
          fill="none"
        />
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) / n;
        const t = x * 6 - Math.floor(x * 6);
        const sag = 4 * t * (1 - t);
        const color = BULBS[i % BULBS.length];
        return (
          <span
            key={i}
            className="absolute h-[1.2vw] w-[0.8vw] rounded-full"
            style={{
              left: `${x * 100}%`,
              top: `${10 + sag * 50}%`,
              background: color,
              boxShadow: `0 0 0.9vw 0.25vw ${color}`,
              animation: `wl-twinkle ${1.2 + rand(i, 21) * 1.5}s ease-in-out ${-rand(i, 22) * 2}s infinite`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Black & cream checkerboard floor in perspective (the Queen's croquet ground). */
function CheckerFloor() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[17vh] overflow-hidden" style={{ perspective: "40vh" }}>
      <div
        className="absolute -inset-x-[40%] bottom-0 h-[34vh] origin-bottom"
        style={{
          transform: "rotateX(58deg)",
          backgroundImage: "conic-gradient(#f5ecd7 0 25%, #2b2140 0 50%, #f5ecd7 0 75%, #2b2140 0)",
          backgroundSize: "6vw 6vw",
          maskImage: "linear-gradient(to top, #000 55%, transparent)",
          WebkitMaskImage: "linear-gradient(to top, #000 55%, transparent)",
        }}
      />
      <div className="absolute inset-x-0 top-0 h-[1.2vh] bg-gradient-to-b from-black/50 to-transparent" />
    </div>
  );
}
