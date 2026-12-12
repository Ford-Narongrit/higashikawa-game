"use client";
import { useState, type ReactNode } from "react";
import { saveImage } from "@/lib/saveImage";
import { SaveIcon } from "../icons";
import { ticketFile } from "./ticketImage";
import { teamName } from "@/lib/i18n/player";
import { useT } from "@/lib/i18n/useLang";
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

export { Portal } from "./Portal";

/** Theme-park pass for the player's team (team null = before the reveal), with the PIN for coming back. */
export function Ticket({ team, name, room, pin }: { team: Team | null; name: string; room: string; pin: string | null }) {
  const t = useT();
  const red = team?.key === "heart" || team?.key === "diamond";
  const color = team?.color ?? "#6b45b0";
  return (
    <div className="relative mx-auto w-full max-w-[19rem] drop-shadow-[0_20px_30px_#0009]">
      <div className="overflow-hidden rounded-[1.4rem] bg-[#fff8ea] text-[#2a1840]">
        {/* band */}
        <div className="relative px-5 pb-4 pt-5 text-center text-white" style={{ background: `linear-gradient(160deg, ${color}, #2a1840 140%)` }}>
          <p className="text-[0.65rem] font-black tracking-[0.35em] opacity-90">HIGASHIKAWA WONDERLAND</p>
          <p className="mt-1 text-xs font-bold tracking-[0.3em] opacity-80">✦ ADMIT ONE ✦</p>
          <div className="mx-auto mt-3 flex aspect-[5/7] w-28 items-center justify-center rounded-xl border-4 border-[#f5c542] bg-[#fff8ea] shadow-inner">
            <span className="text-[5rem] leading-none" style={{ color: team ? (red ? "#d7263d" : "#1e1b2e") : "#6b45b0" }}>
              {team?.symbol ?? "?"}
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
          <p className={`${team ? "text-3xl" : "text-xl"} font-black`} style={{ color }}>
            {team ? teamName(t, team) : t.ticket.secret}
          </p>
          <p className="text-lg font-bold">
            {name}
            <span className="ml-2 rounded bg-[#2a1840] px-1.5 text-sm text-white">{room}</span>
          </p>
          <div className="mt-1 w-full rounded-xl bg-[#2a1840] px-3 py-2 text-center">
            <p className="text-[0.65rem] font-black tracking-[0.4em] text-[#f5c542]">PIN</p>
            {pin ? (
              <p className="font-mono text-4xl font-black tracking-[0.35em] text-white">{pin}</p>
            ) : (
              <p className="py-1 text-sm font-bold text-white/80">{t.ticket.noPin}</p>
            )}
          </div>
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

/** "Save ticket" — the PNG version of the pass, saved to the photo library. */
export function SaveTicketButton({ team, name, room, pin, className = "" }: { team: Team | null; name: string; room: string; pin: string | null; className?: string }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const file = await ticketFile({
        team,
        teamLabel: team ? teamName(t, team) : "",
        name,
        room,
        pin,
        secretLabel: t.ticket.secret,
        noPinLabel: t.ticket.noPin,
      });
      if (file) await saveImage(file);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      onClick={save}
      disabled={busy}
      className={`flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#ffe27a] to-[#e9a91c] px-5 py-2.5 text-xl font-black text-[#2a1840] shadow-[0_6px_24px_#f5c54255] transition active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      <SaveIcon size={26} /> {t.ticket.save}
    </button>
  );
}
