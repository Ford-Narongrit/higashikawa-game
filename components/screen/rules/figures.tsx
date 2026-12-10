"use client";
// ตัวละครแบบง่ายสำหรับภาพอธิบายกติกา (SVG, จุดอ้างอิง = ตรงกลางใต้เท้า)
import type { ReactNode } from "react";
import { motion } from "framer-motion";

export const SKIN = "#f6d2b0";
export const CHAIR = "#3b308f";
export const STAFF = "#475569";
/** Team colours (♠ ♥ ♦ ♣) — same as the teams table. */
export const TEAM_COLORS = ["#2563eb", "#dc2626", "#eab308", "#16a34a"];
export const MIXED = ["#2563eb", "#dc2626", "#eab308", "#16a34a", "#dc2626", "#2563eb", "#16a34a", "#eab308"];

type Arms = "down" | "up" | "wave" | "point";

/** Shadow-puppet ink + the page colour that shows through cut-outs (set by BookPage as --page). */
export const INK = "#1b1424";
const HOLE = { fill: "var(--page, #fffaf0)" } as const;
const SUIT_OF: Record<string, string> = { "#2563eb": "♠", "#dc2626": "♥", "#eab308": "♦", "#16a34a": "♣" };

/**
 * A card-soldier shadow puppet (same family as the 恋 MV): black card body with the suit cut out and
 * backed by the team colour, profile head with a crown, jointed arms, held on a rod from below.
 * Anchor = centre under the feet. Props kept from the old figure so every scene works unchanged.
 */
export function Person({
  color,
  arms = "down",
  dim = false,
  sitting = false,
  face = "smile",
}: {
  color: string;
  arms?: Arms;
  dim?: boolean;
  sitting?: boolean;
  face?: "smile" | "sad" | "wow";
}) {
  const suit = SUIT_OF[color] ?? "♥";
  const lift = sitting ? 26 : 0;
  const arm = (side: -1 | 1, rot: number | number[], delay = 0) => {
    const shape = (
      <>
        <rect x={side * 28 - 5} y={-100} width={10} height={30} rx={5} fill={INK} />
        <rect x={side * 28 - 4.5} y={-74} width={9} height={28} rx={4.5} fill={INK} />
        <circle cx={side * 28} cy={-44} r={7} fill={INK} />
      </>
    );
    // SVG-native rotation around the shoulder pin (exact pivot, no CSS transform-box surprises)
    return Array.isArray(rot) ? (
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values={rot.map((r) => `${r} ${side * 28} -98`).join(";")}
          dur="1.6s"
          begin={`${delay}s`}
          repeatCount="indefinite"
          calcMode="spline"
          keySplines={rot.slice(1).map(() => "0.45 0 0.55 1").join(";")}
        />
        {shape}
      </g>
    ) : (
      <g transform={`rotate(${rot} ${side * 28} -98)`}>{shape}</g>
    );
  };
  return (
    <g opacity={dim ? 0.35 : 1}>
      {/* the puppeteer rocks it gently on its rod (pivot at the feet) */}
      <animateTransform attributeName="transform" type="rotate" values="-2.5 0 0;2.5 0 0;-2.5 0 0" dur="2.4s" repeatCount="indefinite" />
      {/* the puppeteer's rod */}
      <line x1={0} y1={-60 + lift} x2={8} y2={90} stroke={INK} strokeWidth={2.5} opacity={0.75} />
      {/* legs */}
      {sitting ? (
        <>
          <rect x={-20} y={-36} width={36} height={10} rx={5} fill={INK} />
          <rect x={6} y={-32} width={10} height={32} rx={5} fill={INK} />
          <rect x={-20} y={-32} width={10} height={32} rx={5} fill={INK} />
        </>
      ) : (
        <>
          <rect x={-16} y={-44} width={11} height={44} rx={4} fill={INK} />
          <rect x={5} y={-44} width={11} height={44} rx={4} fill={INK} />
          <path d="M-16 -4 h14 l6 5 h-20z M5 -4 h14 l6 5 h-20z" fill={INK} />
        </>
      )}
      <g transform={`translate(0 ${lift})`}>
        {arms === "wave" ? (
          <>
            {arm(-1, [20, 150, 60, 170, 20])}
            {arm(1, [-20, -170, -60, -150, -20], 0.2)}
          </>
        ) : (
          <>
            {arm(-1, arms === "up" ? 160 : 14)}
            {arm(1, arms === "up" ? -160 : arms === "point" ? -100 : -14)}
          </>
        )}
        {/* card body with the suit cut out (team colour behind it) */}
        <rect x={-27} y={-106} width={54} height={70} rx={7} fill={INK} />
        <rect x={-22} y={-101} width={44} height={60} rx={4} fill="none" stroke="var(--page, #fffaf0)" strokeWidth={1.6} />
        <text x={0} y={-60} textAnchor="middle" fontSize={34} fill={dim ? "#9ca3af" : color}>
          {suit}
        </text>
        {/* ruff */}
        <path d="M-22 -106 l5 -6 l5 6 l5 -6 l5 6 l5 -6 l5 6 l5 -6 l5 6 l5 -6 l4 6z" fill={INK} />
        {/* head in profile + crown */}
        <circle cx={0} cy={-128} r={17} fill={INK} />
        <path d="M14 -134 L24 -126 L15 -122 L16 -116 L8 -113z" fill={INK} />
        <path d="M-14 -140 v-16 l7 8 l7 -12 l7 12 l7 -8 v16z" fill={INK} />
        <circle cx={7} cy={-131} r={2.6} style={HOLE} />
        {face === "smile" && <path d="M8 -121 q4 3 8 -1" stroke="var(--page, #fffaf0)" strokeWidth={2} fill="none" />}
        {face === "sad" && <path d="M8 -119 q4 -3 8 1" stroke="var(--page, #fffaf0)" strokeWidth={2} fill="none" />}
        {face === "wow" && <circle cx={12} cy={-120} r={3} style={HOLE} />}
      </g>
    </g>
  );
}

/** Side-view chair, seat at y = -44. */
export function Chair({ color = CHAIR, opacity = 1 }: { color?: string; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <rect x={-28} y={-48} width={56} height={10} rx={4} fill={color} />
      <rect x={18} y={-104} width={10} height={64} rx={4} fill={color} />
      <rect x={-26} y={-40} width={8} height={40} rx={3} fill={color} />
      <rect x={18} y={-40} width={8} height={40} rx={3} fill={color} />
    </g>
  );
}

/** Staff member with a name badge ("S1", "S2"…). */
export function Staff({ badge, children }: { badge: string; children?: ReactNode }) {
  return (
    <g>
      <Person color={STAFF} />
      <rect x={-16} y={-80} width={32} height={20} rx={4} fill="white" />
      <text y={-65} textAnchor="middle" fontSize={15} fontWeight={900} fill="#0f172a">
        {badge}
      </text>
      {children}
    </g>
  );
}

/** Speech/thought bubble above a person, centred at (0, y). */
export function Bubble({
  y = -175,
  w = 90,
  h = 64,
  children,
  fill = "white",
}: {
  y?: number;
  w?: number;
  h?: number;
  children: ReactNode;
  fill?: string;
}) {
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={18} fill={fill} />
      <path d={`M-10 ${h / 2 - 1} L0 ${h / 2 + 16} L10 ${h / 2 - 1}`} fill={fill} />
      <text textAnchor="middle" dominantBaseline="central" fontSize={h * 0.6} fontWeight={900} fill="#111827">
        {children}
      </text>
    </g>
  );
}

/** Music notes floating up from (x, y). */
export function Notes({ x, y, on = true }: { x: number; y: number; on?: boolean }) {
  return (
    <g>
      {["♪", "♫", "♪", "♬"].map((n, i) => (
        <motion.text
          key={i}
          x={x + (i - 1.5) * 90}
          y={y}
          fontSize={56}
          fill={["#f472b6", "#60a5fa", "#facc15", "#34d399"][i]}
          textAnchor="middle"
          animate={on ? { y: [0, -90], opacity: [0, 1, 0] } : { opacity: 0 }}
          transition={on ? { duration: 2.2, repeat: Infinity, delay: i * 0.5, ease: "easeOut" } : { duration: 0.2 }}
        >
          {n}
        </motion.text>
      ))}
    </g>
  );
}

/** Big ✕ drawn over something. */
export function Cross({ size = 60, color = "#ef4444" }: { size?: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={size / 5} strokeLinecap="round">
      <line x1={-size / 2} y1={-size / 2} x2={size / 2} y2={size / 2} />
      <line x1={size / 2} y1={-size / 2} x2={-size / 2} y2={size / 2} />
    </g>
  );
}

/** Points on an ellipse — circles drawn in perspective. */
export function ring(n: number, cx: number, cy: number, rx: number, ry: number, offset = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = offset + (i / n) * Math.PI * 2;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), a };
  });
}
