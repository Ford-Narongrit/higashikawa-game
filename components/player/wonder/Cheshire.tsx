"use client";
import { motion } from "framer-motion";

// แมวเชสเชียร์ (Alice in Wonderland): เหลือแค่ตากับยิ้มลอยในความมืด · ตาเหลือบซ้าย-ขวา กะพริบเป็นระยะ
// pin = แสดง PIN 4 หลักบนฟัน 4 ซี่

const EYE = "M-40 0 Q0 -34 40 0 Q0 34 -40 0 Z";

/** y of the grin's quadratic curve (P0 = (30,110), P2 = (270,110), control y = c) at x. */
const curve = (c: number, x: number) => {
  const t = (x - 30) / 240;
  return 110 + 2 * (c - 110) * t * (1 - t);
};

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
  // PIN: a deeper grin with 4 big teeth; otherwise a thin crescent with many small teeth
  const upper = pin ? 138 : 150;
  const lower = pin ? 300 : 215;
  const teeth = pin ? 4 : 10;
  const [x0, x1] = pin ? [60, 240] : [44, 256];
  const edges = Array.from({ length: teeth + 1 }, (_, i) => x0 + ((x1 - x0) * i) / teeth);
  const height = pin ? 250 : 190;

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
        <filter id="cheshire-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* the faint head and stripes of a cat that is almost not there */}
      <g opacity={0.16} filter="url(#cheshire-soft)">
        <path d="M40 90 L30 -5 L105 40 Q150 25 195 40 L270 -5 L260 90 Q262 200 150 215 Q38 200 40 90 Z" fill="#c86bd8" />
        <path d="M70 150 Q150 180 230 150 M60 120 Q150 150 240 120" stroke="#ff9ed8" strokeWidth={14} fill="none" />
      </g>

      <Eye cx={95} delay={0} />
      <Eye cx={205} delay={0.08} />

      {/* grin */}
      <motion.g
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "150px 140px" }}
      >
        <path
          d={`M22 ${pin ? 104 : 106} Q150 ${lower + 8} 278 ${pin ? 104 : 106}`}
          fill="none"
          stroke="#ff6fb5"
          strokeWidth={6}
          strokeLinecap="round"
          opacity={0.5}
          filter="url(#cheshire-glow)"
        />
        <path d={`M30 110 Q150 ${upper} 270 110 Q150 ${lower} 30 110 Z`} fill="#fffdf5" stroke="#ff6fb5" strokeWidth={4} strokeLinejoin="round" />
        {edges.slice(1, -1).map((x) => (
          <line key={x} x1={x} x2={x} y1={curve(upper, x) + 1} y2={curve(lower, x) - 1} stroke="#d9c9d6" strokeWidth={pin ? 3 : 2.5} />
        ))}
        {pin &&
          [...pin].map((d, i) => {
            const cx = (edges[i] + edges[i + 1]) / 2;
            const cy = (curve(upper, cx) + curve(lower, cx)) / 2;
            return (
              <text
                key={i}
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={46}
                fontWeight={900}
                fill="#2a1840"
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
