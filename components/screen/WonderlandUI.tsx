"use client";
// ชิ้นส่วน UI ร่วมของจอเวทีธีม Wonderland × Christmas (สีเดียวกับหน้าคะแนน)
import type { ReactNode } from "react";
import { GOLD } from "./leaderboard/Wonderland";

export { GOLD };
export const CREAM = "#fffdf6";
export const INK = "#2a1f3d";
export const PLUM = "#6b5b8c";
/** Gold sign lettering with a dark drop and a soft glow. */
export const goldText = { color: GOLD, textShadow: "0 0.25vw 0 #7a5404, 0 0 2vw #f5c54266" } as const;

/** 「タイトル」 in gold with the four suits either side. */
export function StageTitle({ children, size = "3vw", suits = true }: { children: ReactNode; size?: string; suits?: boolean }) {
  return (
    <h1 className="flex items-center gap-[1vw] font-black tracking-[0.08em]" style={{ fontSize: size }}>
      {suits && <span className="text-[0.6em] text-[#c4b5fd]">♠ ♥</span>}
      <span style={goldText} className="[&_rt]:text-[0.4em]">
        {children}
      </span>
      {suits && <span className="text-[0.6em] text-[#fda4af]">♦ ♣</span>}
    </h1>
  );
}

/** Cream paper pill (round labels etc.). */
export function PaperPill({ children, gold = false }: { children: ReactNode; gold?: boolean }) {
  return (
    <span
      className="rounded-full px-[1.6vw] py-[0.6vh] font-black shadow-[0_0.5vh_0_#00000055] [&_rt]:text-[0.4em]"
      style={{ background: gold ? GOLD : CREAM, color: INK }}
    >
      {children}
    </span>
  );
}

/** Back of a playing card: navy with a gold lattice, cream border. */
export const cardBack = {
  background: `repeating-linear-gradient(45deg, #f5c54255 0 0.25vw, transparent 0.25vw 1.4vw), repeating-linear-gradient(-45deg, #f5c54255 0 0.25vw, transparent 0.25vw 1.4vw), #2b2150`,
} as const;
