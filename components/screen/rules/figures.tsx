"use client";
// ตัวละครแบบง่ายสำหรับภาพอธิบายกติกา (SVG, จุดอ้างอิง = ตรงกลางใต้เท้า)
import { useState, type ReactNode } from "react";
import { motion, useAnimationFrame } from "framer-motion";

export const SKIN = "#f6d2b0";
export const CHAIR = "#ffd24a";
export const STAFF = "#475569";
/** Team colours (♠ ♥ ♦ ♣) — same as the teams table. */
export const TEAM_COLORS = ["#2563eb", "#dc2626", "#eab308", "#16a34a"];
export const MIXED = ["#2563eb", "#dc2626", "#eab308", "#16a34a", "#dc2626", "#2563eb", "#16a34a", "#eab308"];

type Arms = "down" | "up" | "wave" | "point";

/** Ink colour for outlines/legs, and the page colour that shows through (set by BookPage as --page). */
export const INK = "#2a1f3d";
const SUIT_OF: Record<string, string> = { "#2563eb": "♠", "#dc2626": "♥", "#eab308": "♦", "#16a34a": "♣" };
/** Drawn ~20% bigger than the old figure so the soldiers read from the back of the hall. */
const S = 1.2;

/**
 * Card soldier — the same character as on the score page: a cream playing card with a coloured border
 * and the suit, rosy face, team cap with a pompom. Anchor = centre under the feet.
 * Props kept from the old figure so every rules scene works unchanged.
 */
export function Person({
  color,
  arms = "down",
  dim = false,
  sitting = false,
  face = "smile",
  size = 1,
}: {
  color: string;
  arms?: Arms;
  dim?: boolean;
  sitting?: boolean;
  face?: "smile" | "sad" | "wow";
  /** extra scale for scenes drawn zoomed out (chairs scenes, the dance) */
  size?: number;
}) {
  const suit = SUIT_OF[color] ?? "♥";
  const c = dim ? "#9ca3af" : color;
  // arm: pinned at the shoulder, pointing down; rotated outward (left +, right −)
  const arm = (sx: number, sy: number, rot: number | number[], delay = 0) => {
    const shape = (
      <>
        <line x1={sx} y1={sy} x2={sx} y2={sy + 30} stroke={SKIN} strokeWidth={7} strokeLinecap="round" />
        <circle cx={sx} cy={sy + 32} r={4.5} fill={SKIN} />
      </>
    );
    return Array.isArray(rot) ? (
      <g>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values={rot.map((r) => `${r} ${sx} ${sy}`).join(";")}
          dur="1.6s"
          begin={`${delay}s`}
          repeatCount="indefinite"
          calcMode="spline"
          keySplines={rot.slice(1).map(() => "0.45 0 0.55 1").join(";")}
        />
        {shape}
      </g>
    ) : (
      <g transform={`rotate(${rot} ${sx} ${sy})`}>{shape}</g>
    );
  };
  const L = arms === "wave" ? [20, 150, 60, 170, 20] : arms === "up" ? 160 : 25;
  const R = arms === "wave" ? [-20, -170, -60, -150, -20] : arms === "up" ? -160 : arms === "point" ? -100 : -25;
  return (
    <g opacity={dim ? 0.5 : 1}>
      {/* a little bob, like the score-page soldiers */}
      <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="1.6s" repeatCount="indefinite" />
      <g transform={`scale(${S * size}) translate(-60 -162)`}>
        {/* legs */}
        {sitting ? (
          <>
            <path d="M48 128 h-24 v28" stroke={INK} strokeWidth={9} fill="none" strokeLinejoin="round" />
            <path d="M72 128 h-24 v28" stroke={INK} strokeWidth={9} fill="none" strokeLinejoin="round" />
            <ellipse cx={22} cy={160} rx={9} ry={4.5} fill="#111" />
            <ellipse cx={46} cy={160} rx={9} ry={4.5} fill="#111" />
          </>
        ) : (
          <>
            <rect x={44} y={128} width={9} height={30} rx={3} fill={INK} />
            <rect x={67} y={128} width={9} height={30} rx={3} fill={INK} />
            <ellipse cx={47} cy={159} rx={9} ry={4.5} fill="#111" />
            <ellipse cx={73} cy={159} rx={9} ry={4.5} fill="#111" />
          </>
        )}
        {/* arms */}
        {arm(29, 76, L)}
        {arm(91, 76, R, 0.2)}
        {/* card body */}
        <rect x={26} y={60} width={68} height={74} rx={7} fill="#fffdf6" stroke={c} strokeWidth={4} />
        <rect x={32} y={66} width={56} height={62} rx={4} fill="none" stroke={c} strokeWidth={1.2} strokeDasharray="3 3" />
        <text x={36} y={80} fontSize={12} fontWeight={900} fill={c} fontFamily="Georgia, serif">A</text>
        <text x={84} y={124} fontSize={12} fontWeight={900} fill={c} fontFamily="Georgia, serif" textAnchor="end">A</text>
        <text x={60} y={112} textAnchor="middle" fontSize={36} fill={c}>{suit}</text>
        <path d="M38 60 Q44 68 50 60 Q56 68 62 60 Q68 68 74 60 Q80 68 84 60" fill="#fff" stroke="#e5e7eb" strokeWidth={1.5} />
        {/* head */}
        <circle cx={60} cy={42} r={18} fill={dim ? "#d4d4d8" : SKIN} />
        <circle cx={53} cy={42} r={2.4} fill={INK} />
        <circle cx={67} cy={42} r={2.4} fill={INK} />
        <circle cx={49} cy={49} r={3.2} fill="#fda4af" opacity={0.7} />
        <circle cx={71} cy={49} r={3.2} fill="#fda4af" opacity={0.7} />
        {face === "smile" && <path d="M54 50 Q60 55 66 50" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />}
        {face === "sad" && <path d="M54 53 Q60 48 66 53" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />}
        {face === "wow" && <ellipse cx={60} cy={52} rx={3.5} ry={4.5} fill="#be123c" />}
        {/* team cap with a pompom */}
        <path d="M42 30 Q60 2 80 28 Z" fill={c} />
        <rect x={40} y={26} width={42} height={7} rx={3.5} fill="#fff" />
        <circle cx={66} cy={9} r={5} fill="#fff" />
      </g>
    </g>
  );
}

/** Side-view chair, seat at y = -44. */
export function Chair({ color = CHAIR, opacity = 1, size = 1 }: { color?: string; opacity?: number; size?: number }) {
  return (
    <g opacity={opacity} transform={size !== 1 ? `scale(${size})` : undefined}>
      <rect x={-28} y={-48} width={56} height={10} rx={4} fill={color} />
      <rect x={18} y={-104} width={10} height={64} rx={4} fill={color} />
      <rect x={-26} y={-40} width={8} height={40} rx={3} fill={color} />
      <rect x={18} y={-40} width={8} height={40} rx={3} fill={color} />
    </g>
  );
}

/** Staff member with a name badge ("S1", "S2"…). */
export function Staff({ badge, children, size = 1 }: { badge: string; children?: ReactNode; size?: number }) {
  return (
    <g>
      <Person color={STAFF} size={size} />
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
  y = -240,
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

/**
 * Painter's order for a scene in perspective: items further back (smaller y) are drawn first so the
 * nearer ones overlap them. Re-sorted every frame for things that move; returns item indices.
 */
export function useDepthOrder(n: number, yAt: (i: number) => number) {
  const [order, setOrder] = useState(() => Array.from({ length: n }, (_, i) => i));
  useAnimationFrame(() => {
    const next = Array.from({ length: n }, (_, i) => i).sort((a, b) => yAt(a) - yAt(b) || a - b);
    setOrder((prev) => (prev.length === next.length && prev.every((v, k) => v === next[k]) ? prev : next));
  });
  return order;
}

/** Same, for still scenes: sort once by y (ties keep the given order, e.g. chair before its sitter). */
export function byDepth<T>(items: T[], y: (t: T) => number): T[] {
  return items.map((t, i) => ({ t, i })).sort((a, b) => y(a.t) - y(b.t) || a.i - b.i).map((x) => x.t);
}
