"use client";
import type { CSSProperties } from "react";
import { motion } from "framer-motion";

// ประตูมิติสไตล์การ์ตูน (Ford 2026-12-12): ขอบเป็นก้อนไม่เรียบ วงก้นหอยหลายชั้นหลายสีหมุนเร็วไม่เท่ากัน
// จุดประกายสีขาวกะพริบ · สีทั้งหมดค่อยๆ เลื่อนไปเรื่อยๆ (hue-rotate)

const W = 200;
const H = 300;
const CX = W / 2;
const CY = H / 2;
const STRETCH = 1.45; // swirls are drawn in a circle and stretched into the oval

/** Seeded random, so every phone draws the same portal. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Wobbly blob outline around the oval. */
function blob(rx: number, ry: number, seed: number): string {
  const r = rng(seed);
  const k = [r() * 6, r() * 6, r() * 6];
  const pts = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const f = 1 + 0.045 * Math.sin(2 * a + k[0]) + 0.03 * Math.sin(4 * a + k[1]) + 0.015 * Math.sin(7 * a + k[2]);
    return [CX + rx * f * Math.cos(a), CY + ry * f * Math.sin(a)];
  });
  return `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L")} Z`;
}

/** One tapered spiral arm (a filled ribbon), around (0,0). */
function arm(phase: number, turns: number, r0: number, r1: number, w0: number, w1: number): string {
  const n = 56;
  const outer: string[] = [];
  const inner: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = phase + t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    // fatter in the middle of the ribbon, pointed at both ends
    const w = (w0 + (w1 - w0) * t) * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05));
    outer.push(`${((r + w / 2) * Math.cos(a)).toFixed(1)} ${((r + w / 2) * Math.sin(a)).toFixed(1)}`);
    inner.push(`${((r - w / 2) * Math.cos(a)).toFixed(1)} ${((r - w / 2) * Math.sin(a)).toFixed(1)}`);
  }
  return `M${outer.join(" L")} L${inner.reverse().join(" L")} Z`;
}

type Layer = { color: string; arms: number; turns: number; r0: number; r1: number; w0: number; w1: number; dur: number; dir: 1 | -1; offset: number };

// outside → inside; each layer its own colour and speed
const LAYERS: Layer[] = [
  { color: "#ff4fb8", arms: 3, turns: 0.9, r0: 26, r1: 100, w0: 14, w1: 40, dur: 16, dir: 1, offset: 0 },
  { color: "#8f5cff", arms: 3, turns: 1.1, r0: 16, r1: 88, w0: 10, w1: 30, dur: 12, dir: 1, offset: 1 },
  { color: "#3de0ff", arms: 3, turns: 1.3, r0: 8, r1: 72, w0: 7, w1: 22, dur: 9, dir: 1, offset: 2 },
  { color: "#9dff5c", arms: 3, turns: 1.5, r0: 3, r1: 56, w0: 4, w1: 15, dur: 6.5, dir: 1, offset: 0.5 },
  { color: "#fff6a8", arms: 4, turns: 1.2, r0: 12, r1: 90, w0: 1.6, w1: 5, dur: 5, dir: 1, offset: 1.7 },
];

const LAYER_PATHS = LAYERS.map((l) =>
  Array.from({ length: l.arms }, (_, i) => arm((i / l.arms) * Math.PI * 2 + l.offset, l.turns, l.r0, l.r1, l.w0, l.w1)),
);

const OUTER = blob(94, 140, 11);
const RIM = blob(86, 130, 23);

// white specks, mostly near the rim
const SPECKS = (() => {
  const r = rng(77);
  return Array.from({ length: 38 }, () => {
    const a = r() * Math.PI * 2;
    const d = 0.55 + r() * 0.42;
    return {
      x: CX + 86 * d * Math.cos(a),
      y: CY + 130 * d * Math.sin(a),
      rx: 1.2 + r() * 3.2,
      ry: 1 + r() * 2.2,
      rot: r() * 180,
      delay: r() * 3,
      dur: 1.6 + r() * 2.4,
    };
  });
})();

export function Portal({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={`relative aspect-[2/3] ${className}`} style={style}>
      <style>{`@keyframes portal-hue { to { filter: hue-rotate(360deg) } }
        @keyframes portal-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.035) } }
        @keyframes portal-twinkle { 0%,100% { opacity: .15 } 50% { opacity: 1 } }`}</style>
      {/* glow: soft edge from a mask, not filter: blur() — the hue animation also sets `filter`, and Safari then
          dropped the blur, leaving a hard-edged oval behind the door */}
      <div
        className="pointer-events-none absolute -inset-10 opacity-75"
        style={{
          background: "conic-gradient(#ff4fb8, #8f5cff, #3de0ff, #9dff5c, #ffd84a, #ff4fb8)",
          WebkitMaskImage: "radial-gradient(closest-side, #000 35%, transparent 100%)",
          maskImage: "radial-gradient(closest-side, #000 35%, transparent 100%)",
          animation: "portal-hue 14s linear infinite",
        }}
      />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="relative h-full w-full overflow-visible"
        style={{ animation: "portal-hue 24s linear infinite, portal-breathe 3.4s ease-in-out infinite" }}
        aria-hidden
      >
        <defs>
          <clipPath id="portal-clip">
            <path d={RIM} />
          </clipPath>
          <radialGradient id="portal-core" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#14062a" />
            <stop offset="0.55" stopColor="#2c0f5c" />
            <stop offset="1" stopColor="#5a1c8f" />
          </radialGradient>
          {/* a gentle wobble, like hand-painted cel shading */}
          <filter id="portal-wobble" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="1" seed="4">
              <animate attributeName="baseFrequency" values="0.022;0.03;0.022" dur="6s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" scale="5" />
          </filter>
        </defs>

        {/* outer bright rim + edge */}
        <path d={OUTER} fill="#ffd84a" stroke="#ff8ad8" strokeWidth={5} strokeLinejoin="round" />
        <path d={RIM} fill="url(#portal-core)" />

        {/* swirl layers, each spinning at its own speed */}
        <g clipPath="url(#portal-clip)">
          <g filter="url(#portal-wobble)">
            <g transform={`translate(${CX} ${CY}) scale(1 ${STRETCH})`}>
              {LAYERS.map((l, i) => (
                <g key={i}>
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0"
                    to={`${l.dir * -360}`}
                    dur={`${l.dur}s`}
                    repeatCount="indefinite"
                  />
                  {LAYER_PATHS[i].map((d, j) => (
                    <path key={j} d={d} fill={l.color} opacity={i === LAYERS.length - 1 ? 0.9 : 1} />
                  ))}
                </g>
              ))}
              {/* the dark eye in the middle */}
              <circle r={9} fill="#14062a">
                <animate attributeName="r" values="8;11;8" dur="2.4s" repeatCount="indefinite" />
              </circle>
            </g>
          </g>
        </g>

        {/* white specks */}
        {SPECKS.map((s, i) => (
          <ellipse
            key={i}
            cx={s.x}
            cy={s.y}
            rx={s.rx}
            ry={s.ry}
            fill="#ffffff"
            transform={`rotate(${s.rot} ${s.x} ${s.y})`}
            style={{ animation: `portal-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite` }}
          />
        ))}
      </svg>

      {/* sparks being drawn in */}
      {Array.from({ length: 10 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-white"
          initial={false}
          animate={{ x: [Math.cos(i * 0.63) * 170, 0], y: [Math.sin(i * 0.63) * 210, 0], opacity: [0, 1, 0], scale: [1.4, 0.3] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.24, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}
