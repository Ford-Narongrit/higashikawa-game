"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { teamName } from "@/lib/i18n/player";
import { useT } from "@/lib/i18n/useLang";
import type { MeResponse, Team } from "@/lib/types";
import { BoxForm } from "../BoxForm";
import { SaveTicketButton, Ticket } from "./Gate";
import { CameraIcon, FrameIcon, GiftIcon, LockIcon } from "../icons";
import { STICKERS } from "@/components/booth/stickers";

// หน้าหลักหลังเข้างาน: หนังสือ/สมุดตรงกลาง + ไอคอน 4 อย่าง (ทีม · フォトブース · おもいで · プレゼント)
// ทีม/プレゼント เปิดหนังสือเป็นหน้านั้น · フォトブース/おもいで พาไปอีกหน้า

type Page = "team" | "box" | "locked";

export function HomeBook({ me, team, token, pin, initialBoxCode }: { me: MeResponse; team: Team; token: string; pin: string | null; initialBoxCode?: string }) {
  const [showTicket, setShowTicket] = useState(false);
  const t = useT();
  const tn = teamName(t, team);
  const [page, setPage] = useState<Page | null>(initialBoxCode ? "box" : null);
  const score = me.scores.find((s) => s.team_id === team.id)?.score ?? 0;
  const boothOpen = me.state.photo_open || me.state.booth_open;
  const red = team.key === "heart" || team.key === "diamond";

  return (
    <div
      className="relative min-h-dvh overflow-hidden text-white"
      style={{ background: `radial-gradient(120% 70% at 50% 0%, ${team.color}cc 0%, #3a1f5c 55%, #160c28 100%)` }}
    >
      <Lights />
      <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="flex items-center gap-3 pt-3">
          <button
            onClick={() => setPage("team")}
            aria-label={t.home.yourTeam}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-[3px] border-[#f5c542] bg-[#fff8ea] text-4xl shadow-lg active:scale-95"
            style={{ color: red ? "#d7263d" : "#1e1b2e" }}
          >
            {team.symbol}
          </button>
          <div className="min-w-0 flex-1 pr-28">
            <p className="truncate text-xl font-black drop-shadow">{t.home.hello(me.player.name)}</p>
            <p className="text-sm font-bold text-white/80">
              {tn} · {me.player.room}
            </p>
          </div>
        </header>

        <Book
          page={page}
          onOpen={() => setPage("team")}
          onClose={() => setPage(null)}
          team={team}
          teamLabel={tn}
          coverHint={t.home.coverHint}
          closeLabel={t.common.close}
          ticketLabel={t.ticket.view}
          onTicket={() => setShowTicket(true)}
        >
          {page === "team" && (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <p className="text-base font-black">{t.home.yourTeam}</p>
              <span className="text-[6.5rem] leading-none" style={{ color: red ? "#d7263d" : "#1e1b2e" }}>
                {team.symbol}
              </span>
              <p className="text-3xl font-black" style={{ color: team.color }}>
                {tn}
              </p>
              <div className="mt-3 w-full rounded-2xl border-2 border-[#2a184022] bg-white/60 px-4 py-3">
                <p className="text-base font-black">{t.home.score}</p>
                <motion.p key={score} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="text-5xl font-black tabular-nums">
                  {score}
                </motion.p>
              </div>
              <p className="mt-1 text-xs font-bold opacity-60">{t.home.scoreNote}</p>
            </div>
          )}
          {page === "box" && (
            <div className="flex h-full flex-col justify-center gap-3">
              <div className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG sticker */}
                <img src={STICKERS.gift.url} alt="" className="mx-auto h-16 w-16" />
                <p className="mt-1 text-2xl font-black">{t.home.boxTitle}</p>
              </div>
              <BoxForm token={token} open={me.state.box_open} team={team} initialCode={initialBoxCode} />
            </div>
          )}
          {page === "locked" && (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <LockIcon size={64} className="opacity-70" />
              <p className="text-2xl font-black">{t.home.locked}</p>
            </div>
          )}
        </Book>

        <nav className="mt-auto grid grid-cols-3 gap-3">
          <MenuButton icon={<CameraIcon size={34} />} label={t.home.menu.booth} href={boothOpen ? "/booth" : undefined} onLocked={() => setPage("locked")} />
          <MenuButton icon={<FrameIcon size={34} />} label={t.home.menu.memory} href="/board" />
          <MenuButton
            icon={<GiftIcon size={34} />}
            label={t.home.menu.box}
            onClick={() => setPage("box")}
            dim={!me.state.box_open}
            active={page === "box"}
          />
        </nav>
      </main>
      <AnimatePresence>
        {showTicket && (
          <motion.div
            className="fixed inset-0 z-[950] flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#0a0612e6] p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTicket(false)}
          >
            <motion.div
              className="w-full max-w-[19rem]"
              initial={{ y: 80, rotate: 6, scale: 0.7 }}
              animate={{ y: 0, rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15 }}
              onClick={(e) => e.stopPropagation()}
            >
              <Ticket team={team} name={me.player.name} room={me.player.room} pin={pin} />
            </motion.div>
            <div className="flex w-full max-w-[19rem] flex-col gap-2" onClick={(e) => e.stopPropagation()}>
              <SaveTicketButton team={team} name={me.player.name} room={me.player.room} pin={pin} />
              <button onClick={() => setShowTicket(false)} className="py-2 text-lg font-bold text-white/80 underline underline-offset-4">
                ✕ {t.common.close}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A closed storybook; the cover swings open to show the current page. */
function Book({
  page,
  onOpen,
  onClose,
  team,
  teamLabel,
  coverHint,
  closeLabel,
  ticketLabel,
  onTicket,
  children,
}: {
  page: Page | null;
  onOpen: () => void;
  onClose: () => void;
  team: Team;
  teamLabel: string;
  coverHint: string;
  closeLabel: string;
  ticketLabel: string;
  onTicket: () => void;
  children: ReactNode;
}) {
  const open = page !== null;
  return (
    <div className="relative mx-auto mt-10 aspect-[3/4] w-full max-w-[20rem] [perspective:1800px]">
      {/* the entry ticket tucked into the book: pokes out of the top once it's open; tap to see it whole */}
      <motion.button
        type="button"
        onClick={onTicket}
        aria-label={ticketLabel}
        className="absolute right-6 top-0 flex w-24 flex-col items-center overflow-hidden rounded-t-lg bg-[#fff8ea] shadow-lg"
        style={{ rotate: 6, pointerEvents: open ? "auto" : "none" }}
        initial={false}
        animate={{ y: open ? -54 : 0, opacity: open ? 1 : 0 }}
        transition={{ delay: open ? 0.55 : 0, type: "spring", stiffness: 160, damping: 14 }}
      >
        <span className="flex h-12 w-full flex-col items-center justify-center text-white" style={{ background: `linear-gradient(160deg, ${team.color}, #2a1840 140%)` }}>
          <span className="text-[0.5rem] font-black tracking-[0.25em]">ADMIT ONE</span>
          <span className="text-2xl leading-none">{team.symbol}</span>
        </span>
        <span className="h-14 w-full border-t-2 border-dashed border-[#2a184033] pt-1 text-[0.65rem] font-black text-[#2a1840]">{ticketLabel}</span>
      </motion.button>
      {/* pages (stacked paper edges on the right) */}
      <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-r-2xl rounded-l-md bg-[#d9cdb4]" />
      <div className="absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-r-2xl rounded-l-md bg-[#ebe1cb]" />
      <div
        className="absolute inset-0 overflow-hidden rounded-r-2xl rounded-l-md text-[#2a1840] shadow-2xl"
        style={{
          background: "repeating-linear-gradient(0deg, #0000 0 27px, #2a18400f 27px 28px), radial-gradient(120% 90% at 30% 20%, #fffaf0, #f1e6cf)",
        }}
      >
        <div className="absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#0003] to-transparent" />
        <AnimatePresence mode="wait">
          {open && (
            <motion.div
              key={page}
              className="absolute inset-0 overflow-y-auto px-6 pb-5 pt-10"
              style={{ transformOrigin: "0% 50%" }}
              initial={{ rotateY: 70, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: -60, opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
        {open && (
          <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-[#2a1840] px-3 py-1 text-sm font-bold text-white">
            ✕ {closeLabel}
          </button>
        )}
      </div>

      {/* cover */}
      <motion.button
        type="button"
        onClick={onOpen}
        className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-r-2xl rounded-l-md text-[#f5c542] shadow-2xl [backface-visibility:hidden]"
        style={{
          transformOrigin: "0% 50%",
          background: `radial-gradient(120% 90% at 30% 20%, ${team.color}, #2a1840 120%)`,
          pointerEvents: open ? "none" : "auto",
        }}
        animate={{ rotateY: open ? -175 : 0 }}
        transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
      >
        <span className="absolute inset-3 rounded-r-xl rounded-l-sm border-2 border-[#f5c542aa]" />
        <span className="absolute inset-y-0 left-0 w-4 rounded-l-md bg-black/25" />
        <span className="text-xs font-black tracking-[0.4em]">HIGASHIKAWA</span>
        <span className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#f5c542] bg-black/20 text-7xl text-white">
          {team.symbol}
        </span>
        <span className="text-2xl font-black text-white">{teamLabel}</span>
        <motion.span
          className="mt-4 rounded-full bg-white/90 px-4 py-1.5 text-center text-sm font-black leading-tight text-[#2a1840]"
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          {coverHint}
        </motion.span>
      </motion.button>
    </div>
  );
}

function MenuButton({
  icon,
  label,
  href,
  onClick,
  onLocked,
  dim = false,
  active = false,
}: {
  icon: ReactNode;
  label: string;
  href?: string;
  onClick?: () => void;
  onLocked?: () => void;
  dim?: boolean;
  active?: boolean;
}) {
  const locked = !href && !onClick;
  const inner = (
    <>
      <span
        className={`relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border-[3px] shadow-xl transition ${
          active ? "border-[#f5c542] bg-[#fff8ea] text-[#2a1840]" : "border-white/80 bg-white/15 text-white backdrop-blur"
        } ${locked || dim ? "opacity-50" : ""}`}
      >
        {icon}
        {(locked || dim) && (
          <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#2a1840] text-white">
            <LockIcon size={14} />
          </span>
        )}
      </span>
      <span className="text-center text-sm font-black leading-tight drop-shadow">{label}</span>
    </>
  );
  const cls = "flex flex-col items-center gap-1.5 active:scale-95";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick ?? onLocked} className={cls}>
      {inner}
    </button>
  );
}

/** Coloured fairy lights along the top — the park is open. */
function Lights() {
  const colors = ["#ff5f6d", "#ffd84a", "#7dff9b", "#3de0ff", "#c77dff"];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-10">
      <style>{`@keyframes home-bulb { 0%,100% { opacity: .45 } 50% { opacity: 1 } }`}</style>
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M0 6 Q50 30 100 8 Q150 30 200 8 Q250 30 300 8 Q350 30 400 6" fill="none" stroke="#0007" strokeWidth={1.5} />
      </svg>
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className="absolute h-2.5 w-2.5 rounded-full"
          style={{
            left: `${(i + 0.5) * (100 / 12)}%`,
            top: 8 + Math.abs(Math.sin((i + 0.5) * (Math.PI / 3))) * 12,
            background: colors[i % colors.length],
            boxShadow: `0 0 10px ${colors[i % colors.length]}`,
            animation: `home-bulb ${1.4 + (i % 3) * 0.4}s ease-in-out ${(i % 4) * 0.3}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
