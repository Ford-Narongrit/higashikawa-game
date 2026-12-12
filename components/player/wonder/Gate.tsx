"use client";
import type { CSSProperties, ReactNode } from "react";
import { motion } from "framer-motion";
import type { Team } from "@/lib/types";

// ก่อนเข้างาน: โทนม่วงมืดหม่น + ประตูมิติสีสันสลับไปมา → ตั๋วเข้างาน (pass สวนสนุก) ของทีม

const DUST = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37) % 100,
  top: (i * 53) % 100,
  size: 1 + (i % 3),
  delay: (i % 7) * 0.7,
}));

/** Dark, misty purple — the world before the door opens. */
export function DarkScreen({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative min-h-dvh overflow-hidden text-[#efe6ff]"
      style={{ background: "radial-gradient(120% 80% at 50% 10%, #3a2257 0%, #1d1030 45%, #0a0612 100%)" }}
    >
      <style>{`@keyframes gate-dust { 0%,100% { opacity: .1; transform: translateY(0) } 50% { opacity: .7; transform: translateY(-14px) } }
        @keyframes gate-fog { from { transform: translateX(-20%) } to { transform: translateX(20%) } }`}</style>
      <div
        className="pointer-events-none absolute -inset-x-1/4 bottom-0 h-1/2 opacity-40"
        style={{
          background: "radial-gradient(50% 60% at 30% 80%, #6b4a8f55, transparent 70%), radial-gradient(50% 50% at 75% 90%, #8a5fae44, transparent 70%)",
          animation: "gate-fog 18s ease-in-out infinite alternate",
        }}
      />
      {DUST.map((d, i) => (
        <span
          key={i}
          className="pointer-events-none absolute rounded-full bg-[#d9c2ff]"
          style={{ left: `${d.left}%`, top: `${d.top}%`, width: d.size * 2, height: d.size * 2, animation: `gate-dust ${5 + (i % 4)}s ease-in-out ${d.delay}s infinite` }}
        />
      ))}
      <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        {children}
      </main>
    </div>
  );
}

/** Japanese line with a small English helper underneath (for people still learning Japanese). */
export function Duo({ ja, en, className = "", enClass = "" }: { ja: ReactNode; en: string; className?: string; enClass?: string }) {
  return (
    <span className={`flex flex-col items-center leading-tight ${className}`}>
      <span>{ja}</span>
      <span className={`text-[0.62em] font-semibold opacity-70 ${enClass}`}>{en}</span>
    </span>
  );
}

/** The dimension door: a swirling oval whose colours keep changing. */
export function Portal({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={`relative aspect-[0.66] ${className}`} style={style}>
      <style>{`@keyframes portal-spin { to { transform: rotate(360deg) } }
        @keyframes portal-hue { to { filter: hue-rotate(360deg) saturate(1.3) } }
        @keyframes portal-pulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.04) } }`}</style>
      <div className="absolute inset-0" style={{ animation: "portal-hue 9s linear infinite, portal-pulse 3.2s ease-in-out infinite" }}>
        {/* glow */}
        <div className="absolute -inset-6 rounded-[50%] opacity-80 blur-2xl" style={{ background: "conic-gradient(from 0deg, #ff5fd2, #7a5cff, #3de0ff, #7dff9b, #ffd84a, #ff5fd2)" }} />
        {/* rim + swirl */}
        <div className="absolute inset-0 overflow-hidden rounded-[50%] border-4 border-white/70 shadow-[inset_0_0_40px_#000a]">
          <div
            className="absolute -inset-1/2"
            style={{
              background:
                "conic-gradient(from 0deg, #ff5fd2, #7a5cff, #3de0ff, #7dff9b, #ffd84a, #ff8a3d, #ff5fd2)",
              animation: "portal-spin 6s linear infinite",
            }}
          />
          <div
            className="absolute -inset-1/2 mix-blend-overlay"
            style={{
              background: "repeating-conic-gradient(from 0deg, #0000 0deg 12deg, #ffffff55 14deg 18deg, #0000 20deg 30deg)",
              animation: "portal-spin 3.5s linear infinite reverse",
            }}
          />
          {/* the dark centre it pulls you into */}
          <div className="absolute inset-0" style={{ background: "radial-gradient(closest-side, #12061f 0%, #12061fcc 30%, #0000 72%)" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(closest-side, #fff8 0%, #0000 18%)", animation: "portal-pulse 1.6s ease-in-out infinite" }} />
        </div>
      </div>
      {/* sparks being drawn in */}
      {Array.from({ length: 10 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-white"
          initial={false}
          animate={{
            x: [Math.cos(i * 0.63) * 170, 0],
            y: [Math.sin(i * 0.63) * 210, 0],
            opacity: [0, 1, 0],
            scale: [1.4, 0.3],
          }}
          transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.24, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

/** Theme-park pass for the player's team. */
export function Ticket({ team, name, room }: { team: Team; name: string; room: string }) {
  const red = team.key === "heart" || team.key === "diamond";
  return (
    <div className="relative mx-auto w-full max-w-[19rem] drop-shadow-[0_20px_30px_#0009]">
      <div className="overflow-hidden rounded-[1.4rem] bg-[#fff8ea] text-[#2a1840]">
        {/* band */}
        <div className="relative px-5 pb-4 pt-5 text-center text-white" style={{ background: `linear-gradient(160deg, ${team.color}, #2a1840 140%)` }}>
          <p className="text-[0.65rem] font-black tracking-[0.35em] opacity-90">HIGASHIKAWA WONDERLAND</p>
          <p className="mt-1 text-xs font-bold tracking-[0.3em] opacity-80">✦ ADMIT ONE ✦</p>
          <div className="mx-auto mt-3 flex aspect-[5/7] w-32 items-center justify-center rounded-xl border-4 border-[#f5c542] bg-[#fff8ea] shadow-inner">
            <span className="text-[5.5rem] leading-none" style={{ color: red ? "#d7263d" : "#1e1b2e" }}>
              {team.symbol}
            </span>
          </div>
        </div>
        {/* perforation */}
        <div className="relative h-0">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#120a1f]" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#120a1f]" />
          <div className="mx-5 border-t-2 border-dashed border-[#2a184033]" />
        </div>
        <div className="flex flex-col items-center gap-1 px-5 pb-5 pt-4">
          <p className="text-3xl font-black" style={{ color: team.color }}>
            {team.name_ja}
          </p>
          <p className="text-lg font-bold">
            {name}
            <span className="ml-2 rounded bg-[#2a1840] px-1.5 text-sm text-white">{room}</span>
          </p>
          <div className="mt-2 flex w-full items-end justify-between text-[0.65rem] font-bold opacity-70">
            <span>2026.12.25</span>
            <span className="h-4 w-20" style={{ background: "repeating-linear-gradient(90deg, #2a1840 0 2px, #0000 2px 4px, #2a1840 4px 7px, #0000 7px 9px)" }} />
            <span>せんとぴゅあ</span>
          </div>
        </div>
      </div>
    </div>
  );
}
