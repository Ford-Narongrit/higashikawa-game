"use client";
// ตัวละครแบบง่ายสำหรับภาพอธิบายกติกา (SVG, จุดอ้างอิง = ตรงกลางใต้เท้า)
import type { ReactNode } from "react";
import { motion } from "framer-motion";

export const SKIN = "#f6d2b0";
export const CHAIR = "#f2c14e";
export const STAFF = "#475569";
/** Team colours (♠ ♥ ♦ ♣) — same as the teams table. */
export const TEAM_COLORS = ["#2563eb", "#dc2626", "#eab308", "#16a34a"];
export const MIXED = ["#2563eb", "#dc2626", "#eab308", "#16a34a", "#dc2626", "#2563eb", "#16a34a", "#eab308"];

type Arms = "down" | "up" | "wave" | "point";

/** Simple person. `arms="wave"` animates both arms (gesturing). */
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
  const body = dim ? "#52525b" : color;
  const lift = sitting ? 26 : 0;
  return (
    <g opacity={dim ? 0.55 : 1}>
      {/* legs */}
      {sitting ? (
        <>
          <rect x={-18} y={-34} width={34} height={12} rx={6} fill="#1e293b" />
          <rect x={4} y={-30} width={12} height={30} rx={6} fill="#1e293b" />
          <rect x={-18} y={-30} width={12} height={30} rx={6} fill="#1e293b" />
        </>
      ) : (
        <>
          <rect x={-17} y={-40} width={13} height={40} rx={6} fill="#1e293b" />
          <rect x={4} y={-40} width={13} height={40} rx={6} fill="#1e293b" />
        </>
      )}
      <g transform={`translate(0 ${lift})`}>
        {/* arms */}
        {arms === "wave" ? (
          <>
            <motion.rect
              x={-34}
              y={-92}
              width={12}
              height={44}
              rx={6}
              fill={body}
              style={{ originX: "50%", originY: "10%" }}
              animate={{ rotate: [20, 150, 60, 170, 20] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.rect
              x={22}
              y={-92}
              width={12}
              height={44}
              rx={6}
              fill={body}
              style={{ originX: "50%", originY: "10%" }}
              animate={{ rotate: [-20, -170, -60, -150, -20] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
            />
          </>
        ) : (
          <>
            <rect
              x={-34}
              y={-92}
              width={12}
              height={44}
              rx={6}
              fill={body}
              transform={arms === "up" ? "rotate(160 -28 -88)" : "rotate(12 -28 -88)"}
            />
            <rect
              x={22}
              y={-92}
              width={12}
              height={44}
              rx={6}
              fill={body}
              transform={
                arms === "up" ? "rotate(-160 28 -88)" : arms === "point" ? "rotate(-100 28 -88)" : "rotate(-12 28 -88)"
              }
            />
          </>
        )}
        {/* body */}
        <rect x={-24} y={-96} width={48} height={60} rx={18} fill={body} />
        {/* head */}
        <circle cy={-118} r={24} fill={dim ? "#a1a1aa" : SKIN} />
        <circle cx={-8} cy={-121} r={3} fill="#1f2937" />
        <circle cx={8} cy={-121} r={3} fill="#1f2937" />
        {face === "smile" && <path d="M-8 -110 Q0 -103 8 -110" stroke="#1f2937" strokeWidth={3} fill="none" strokeLinecap="round" />}
        {face === "sad" && <path d="M-8 -105 Q0 -112 8 -105" stroke="#1f2937" strokeWidth={3} fill="none" strokeLinecap="round" />}
        {face === "wow" && <circle cy={-108} r={5} fill="#1f2937" />}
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
