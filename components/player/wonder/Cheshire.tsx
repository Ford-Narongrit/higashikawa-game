"use client";
import { motion } from "framer-motion";

// แมวเชสเชียร์ (Alice in Wonderland): เหลือแค่ตากับยิ้มลอยในความมืด · ตาเหลือบซ้าย-ขวา กะพริบเป็นระยะ
// pin = แสดง PIN 4 หลักบนฟัน 4 ซี่

const EYE = "M-40 0 Q0 -34 40 0 Q0 34 -40 0 Z";

// ยิ้มแบบภาพวาดเส้นของ Tenniel: ปากรูปตัว U มุมปากชี้ขึ้น จมูกสามเหลี่ยมเล็กตรงกลาง หนวด ฟันเป็นเส้นแนวตั้ง
type Pt = [number, number];
type Cubic = [Pt, Pt, Pt, Pt];
const at = ([a, b, c, d]: Cubic, t: number): Pt => {
  const u = 1 - t;
  const f = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [f(0), f(1)];
};
/** y of a curve at x (the curves only move left → right, so sampling is enough). */
function yAtX(curves: Cubic[], x: number): number {
  let best: Pt = curves[0][0];
  for (const c of curves) {
    for (let i = 0; i <= 60; i++) {
      const p = at(c, i / 60);
      if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
    }
  }
  return best[1];
}
const path = (c: Cubic) => `C${c[1].join(" ")} ${c[2].join(" ")} ${c[3].join(" ")}`;

function Eye({ cx, delay }: { cx: number; delay: number }) {
  return (
    <g transform={`translate(${cx} 62)`}>
      <motion.g
        animate={{ scaleY: [1, 1, 0.08, 1, 1] }}
        transition={{ duration: 5.5, times: [0, 0.9, 0.93, 0.96, 1], repeat: Infinity, delay }}
      >
        <path d={EYE} fill="url(#cheshire-iris)" filter="url(#cheshire-glow)" />
        <clipPath id={`cheshire-eye-${cx}`}>
          <path d={EYE} />
        </clipPath>
        <g clipPath={`url(#cheshire-eye-${cx})`}>
          <motion.ellipse
            rx={7}
            ry={24}
            fill="#120a1c"
            animate={{ cx: [-16, -16, 16, 16, 0, -16] }}
            transition={{ duration: 6, times: [0, 0.2, 0.35, 0.6, 0.8, 1], repeat: Infinity, ease: "easeInOut" }}
          />
        </g>
        <path d={EYE} fill="none" stroke="#2b5c12" strokeWidth={3} />
      </motion.g>
    </g>
  );
}

export function Cheshire({ pin, className = "" }: { pin?: string; className?: string }) {
  const deep = pin ? 70 : 0; // the PIN grin opens wider so 4 digits fit on the teeth
  const L: Pt = [46, 112];
  const R: Pt = [254, 112];
  // upper lip (left → nose → right) and the bottom of the U (left → right)
  const upL: Cubic = [L, [70, 150], [118, 150], [150, 148]];
  const upR: Cubic = [[150, 148], [182, 150], [230, 150], R];
  const low: Cubic = [L, [42, 196 + deep], [258, 196 + deep], R];
  const up = (x: number) => yAtX([upL, upR], x);
  const down = (x: number) => yAtX([low], x);
  // teeth edges (x); the PIN version has 4 wide middle teeth for the digits
  const edges = pin ? [64, 80, 94, 122, 150, 178, 206, 220, 236] : Array.from({ length: 11 }, (_, i) => 62 + i * 17.6);
  const height = pin ? 245 : 190;
  const ink = "#2a1840";
  const light = "#efe3ff";

  return (
    <svg viewBox={`0 0 300 ${height}`} className={className} role="img" aria-label="Cheshire cat">
      <defs>
        <radialGradient id="cheshire-iris" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#fbff9e" />
          <stop offset="0.6" stopColor="#d4f23d" />
          <stop offset="1" stopColor="#7fb21c" />
        </radialGradient>
        <filter id="cheshire-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* a little wobble so the lines look drawn with a pen */}
        <filter id="cheshire-pen" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.6" />
        </filter>
      </defs>

      <Eye cx={95} delay={0} />
      <Eye cx={205} delay={0.08} />

      <motion.g
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "150px 160px" }}
      >
        <g filter="url(#cheshire-pen)">
          {/* whiskers */}
          <g stroke={light} strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.85}>
            <path d="M4 104 Q60 108 118 128 M8 118 Q62 120 114 136 M16 134 Q60 132 104 142" />
            <path d="M296 104 Q240 108 182 128 M292 118 Q238 120 186 136 M284 134 Q240 132 196 142" />
          </g>
          {/* mouth */}
          <path
            d={`M${L.join(" ")} ${path(upL)} ${path(upR)} C${low[2].join(" ")} ${low[1].join(" ")} ${L.join(" ")} Z`}
            fill="#fffdf5"
            stroke={ink}
            strokeWidth={4}
            strokeLinejoin="round"
            filter="url(#cheshire-glow)"
          />
          {edges.map((x) => {
            // slightly fanned towards the bottom, like the drawing
            const x2 = 150 + (x - 150) * 0.9;
            return <line key={x} x1={x} y1={up(x) + 2} x2={x2} y2={down(x2) - 2} stroke={ink} strokeWidth={pin ? 2.6 : 2.2} strokeLinecap="round" />;
          })}
          {/* curled corners of the grin */}
          <path d="M46 114 Q40 98 42 84 L46 80 L50 86 Q50 100 53 112 Z" fill={light} stroke={ink} strokeWidth={1.6} />
          <path d="M254 114 Q260 98 258 84 L254 80 L250 86 Q250 100 247 112 Z" fill={light} stroke={ink} strokeWidth={1.6} />
          {/* nose */}
          <path d="M136 136 Q150 130 164 136 Q158 146 150 152 Q142 146 136 136 Z" fill="#ff8fc8" stroke={ink} strokeWidth={2.4} strokeLinejoin="round" />
        </g>
        {pin &&
          [...pin].map((d, i) => {
            const x = (edges[i + 2] + edges[i + 3]) / 2;
            const yTop = up(x);
            const yBottom = down(150 + (x - 150) * 0.9);
            return (
              <text
                key={i}
                x={x}
                y={(yTop + yBottom) / 2 + 2}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={38}
                fontWeight={900}
                fill={ink}
                fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
              >
                {d}
              </text>
            );
          })}
      </motion.g>
    </svg>
  );
}
