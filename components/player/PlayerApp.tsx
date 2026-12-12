"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { teamById } from "@/lib/teams";
import { clearToken, loadPin, loadToken, postJson, savePin, saveToken } from "@/lib/token";
import { ROOMS, type MeResponse, type Room, type Team } from "@/lib/types";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { Furi } from "@/components/Furi";
import { teamName } from "@/lib/i18n/player";
import { useT } from "@/lib/i18n/useLang";
import { ErrorText } from "./ui";
import { Cheshire } from "./wonder/Cheshire";
import { LangSwitcher } from "./LangSwitcher";
import { DarkScreen, Portal, SaveTicketButton, Ticket } from "./wonder/Gate";
import { HomeBook } from "./wonder/HomeBook";

const ticketKey = (playerId: string) => `hg_ticket_${playerId}`;

type View = "boot" | "join" | "conflict" | "rejoin" | "pin" | "home";

export function PlayerApp({ initialBoxCode }: { initialBoxCode?: string } = {}) {
  const t = useT();
  const [view, setView] = useState<View>("boot");
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [name, setName] = useState("");
  const [room, setRoom] = useState<Room | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [shownPin, setShownPin] = useState("");
  // remembered on this phone so the ticket can show it (the server only has a hash)
  const [pin, setPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // the team pass is shown once per player on this phone, right after the door opens
  const [ticketSeen, setTicketSeen] = useState<boolean | null>(null);
  const playerId = me?.player.id;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    if (playerId) setTicketSeen(localStorage.getItem(ticketKey(playerId)) === "1");
  }, [playerId]);

  useEffect(() => {
    const saved = loadToken();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setToken(saved);
    setPin(loadPin());
    setView(saved ? "home" : "join");
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/me", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (res.status === 401) {
        clearToken();
        setToken(null);
        setMe(null);
        setView("join");
        return;
      }
      if (res.ok) setMe(await res.json());
    } catch {
      // Offline: keep showing the last known state; polling will retry.
    }
  }, [token]);

  const waitingForTeam = !me?.player.team_id;
  useLiveRefresh(refresh, {
    enabled: !!token && (view === "home" || view === "pin"),
    connectedMs: waitingForTeam ? 5_000 : 10_000,
  });

  function signIn(newToken: string) {
    saveToken(newToken);
    setToken(newToken);
    setError(null);
  }

  function validate(): boolean {
    if (!name.trim()) return setError(t.join.nameRequired), false;
    if (!room) return setError(t.join.roomRequired), false;
    return true;
  }

  async function join(force: boolean) {
    if (!validate()) return;
    setBusy(true);
    const { status, data } = await postJson<{ token?: string; pin?: string }>("/api/join", { name, room, force });
    setBusy(false);
    if (status === 409) return setView("conflict");
    if (status === 200 && data.token && data.pin) {
      signIn(data.token);
      savePin(data.pin);
      setPin(data.pin);
      setShownPin(data.pin);
      return setView("pin");
    }
    setError(status === 0 ? t.common.network : t.common.unknown);
  }

  async function rejoin(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    if (!/^\d{4}$/.test(pinInput)) return setError(t.rejoin.pinFormat);
    setBusy(true);
    const { status, data } = await postJson<{ token?: string }>("/api/rejoin", { name, room, pin: pinInput });
    setBusy(false);
    if (status === 200 && data.token) {
      signIn(data.token);
      savePin(pinInput);
      setPin(pinInput);
      setPinInput("");
      return setView("home");
    }
    setError(
      { 0: t.common.network, 404: t.rejoin.notFound, 401: t.rejoin.pinWrong, 429: t.rejoin.locked }[
        status
      ] ?? t.common.unknown,
    );
  }

  function go(next: View) {
    setError(null);
    setView(next);
  }

  const screen = renderView();
  return (
    <>
      <LangSwitcher />
      {screen}
    </>
  );

  function renderView() {
  if (view === "boot" || (view === "home" && !me)) {
    return (
      <DarkScreen>
        <div className="flex flex-1 items-center justify-center">
          <Cheshire className="w-48 opacity-70" />
        </div>
      </DarkScreen>
    );
  }

  if (view === "join") {
    return (
      <DarkScreen>
        <Cheshire className="mx-auto mt-6 w-60" />
        <h1 className="text-center text-2xl font-black text-[#f5c542]">{t.join.title}</h1>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            join(false);
          }}
        >
          <GateField label={t.join.name}>
            <input
              className={gateInput}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.join.namePlaceholder}
              maxLength={40}
              autoComplete="off"
            />
          </GateField>
          <GateField label={t.join.room}>
            <GateRooms value={room} onChange={setRoom} />
          </GateField>
          <ErrorText text={error} />
          <GateButton type="submit" disabled={busy}>
            {t.join.submit}
          </GateButton>
        </form>
        <button
          onClick={() => go("rejoin")}
          className="mt-auto rounded-2xl border-2 border-[#d9c2ff55] bg-white/5 px-4 py-3.5 text-center text-lg font-bold text-[#efe6ff] active:bg-white/10"
        >
          {t.join.rejoin}
        </button>
      </DarkScreen>
    );
  }

  if (view === "conflict") {
    return (
      <DarkScreen>
        <Cheshire className="mx-auto mt-6 w-44" />
        <div className="flex flex-1 flex-col justify-center gap-5 text-center">
          <h1 className="text-2xl font-bold">{t.conflict.title}</h1>
          <p className="text-3xl font-black text-[#f5c542]">
            {name}（{room}）
          </p>
          <p className="text-xl">{t.conflict.question}</p>
          <ErrorText text={error} />
          <GateButton onClick={() => go("rejoin")}>{t.conflict.itsMe}</GateButton>
          <GateButton variant="dim" disabled={busy} onClick={() => join(true)}>
            {t.conflict.notMe}
          </GateButton>
        </div>
      </DarkScreen>
    );
  }

  if (view === "rejoin") {
    return (
      <DarkScreen>
        <Cheshire className="mx-auto mt-6 w-44" />
        <h1 className="text-center text-3xl font-black text-[#f5c542]">{t.rejoin.title}</h1>
        <form className="flex flex-col gap-4" onSubmit={rejoin}>
          <GateField label={t.join.name}>
            <input className={gateInput} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" />
          </GateField>
          <GateField label={t.join.room}>
            <GateRooms value={room} onChange={setRoom} />
          </GateField>
          <GateField label={t.rejoin.pin}>
            <input
              className={`${gateInput} text-center font-mono text-4xl tracking-[0.5em]`}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••"
            />
          </GateField>
          <ErrorText text={error} />
          <GateButton type="submit" disabled={busy}>
            {t.rejoin.submit}
          </GateButton>
        </form>
        <button onClick={() => go("join")} className="text-center text-lg font-bold text-[#d9c2ff] underline underline-offset-4">
          {t.rejoin.back}
        </button>
      </DarkScreen>
    );
  }

  if (view === "pin") {
    return (
      <DarkScreen>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="mt-6 text-2xl font-black text-[#f5c542]">{t.pin.title}</p>
          <Cheshire pin={shownPin} className="w-full max-w-[22rem]" />
          <p className="text-xl font-bold">
            {name}（{room}）
          </p>
          <p className="text-lg font-bold text-[#f5c542]">{t.ticket.saveHint}</p>
          <p className="text-base text-[#d9c2ff]">{t.pin.why}</p>
        </div>
        <SaveTicketButton team={teamById(me?.player.team_id ?? null) ?? null} name={name} room={room ?? ""} pin={shownPin} />
        <GateButton variant="dim" onClick={() => go("home")}>
          {t.pin.ok}
        </GateButton>
      </DarkScreen>
    );
  }

  // view === "home"
  const team = teamById(me!.player.team_id);
  if (!team) return <Waiting boxLater={!!initialBoxCode} />;
  if (ticketSeen === null) return null;
  if (!ticketSeen) {
    return (
      <EnterAndTicket
        team={team}
        name={me!.player.name}
        room={me!.player.room}
        pin={pin}
        onEnter={() => {
          localStorage.setItem(ticketKey(me!.player.id), "1");
          setTicketSeen(true);
        }}
      />
    );
  }
  return <HomeBook me={me!} team={team} token={token!} pin={pin} initialBoxCode={initialBoxCode} />;
  }
}

// ---------------------------------------------------------------------------
// Gate pieces (before entering): dark purple, glowing gold
// ---------------------------------------------------------------------------
const gateInput =
  "min-h-14 w-full rounded-2xl border-2 border-[#d9c2ff55] bg-[#120a1f] px-4 text-2xl text-white outline-none placeholder:text-white/30 focus:border-[#f5c542]";

function GateField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-lg font-bold [&_rt]:text-[0.5em]">
        <Furi text={label} />
      </span>
      {children}
    </label>
  );
}

function GateRooms({ value, onChange }: { value: Room | null; onChange: (r: Room) => void }) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {ROOMS.map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => onChange(r)}
          className={`h-14 rounded-xl text-2xl font-black transition ${
            value === r ? "bg-[#f5c542] text-[#2a1840] shadow-[0_0_18px_#f5c54288]" : "border-2 border-[#d9c2ff55] bg-[#120a1f] text-white"
          }`}
        >
          {r}
        </button>
      ))}
    </div>
  );
}

function GateButton({
  variant = "gold",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "gold" | "dim" }) {
  const look =
    variant === "gold"
      ? "bg-gradient-to-b from-[#ffe27a] to-[#e9a91c] text-[#2a1840] shadow-[0_6px_24px_#f5c54255]"
      : "border-2 border-[#d9c2ff55] bg-white/5 text-white";
  return <button {...props} className={`min-h-16 w-full rounded-2xl px-5 py-2.5 text-xl font-black transition active:scale-[0.98] disabled:opacity-50 ${look} ${className}`} />;
}

/** Before the teams are revealed: the dimension door. */
export function Waiting({ boxLater }: { boxLater: boolean }) {
  const t = useT();
  return (
    <DarkScreen>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
        <p className="text-2xl font-black text-[#f5c542]">{t.wait.title}</p>
        <Portal className="w-[62%] max-w-[16rem]" />
        <LoadingDots />
        {boxLater && <p className="rounded-xl bg-white/10 px-4 py-3">{t.wait.boxLater}</p>}
      </div>
    </DarkScreen>
  );
}

function LoadingDots() {
  return (
    <p className="mt-2 flex justify-center gap-2" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2.5 w-2.5 rounded-full bg-[#d9c2ff]"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </p>
  );
}

/** The door opens: fly into the portal, then the team pass (shown once per player on this phone). */
export function EnterAndTicket({ team, name, room, pin, onEnter }: { team: Team; name: string; room: string; pin: string | null; onEnter: () => void }) {
  const t = useT();
  const [stage, setStage] = useState<"portal" | "ticket">("portal");
  return (
    <DarkScreen>
      <AnimatePresence mode="wait">
        {stage === "portal" ? (
          <motion.div key="portal" className="flex flex-1 items-center justify-center" exit={{ opacity: 0 }}>
            <motion.div
              className="w-[62%] max-w-[16rem]"
              initial={{ scale: 1 }}
              animate={{ scale: [1, 0.9, 9] }}
              transition={{ duration: 1.8, times: [0, 0.25, 1], ease: "easeIn" }}
              onAnimationComplete={() => setStage("ticket")}
            >
              <Portal />
            </motion.div>
            <motion.div
              className="pointer-events-none fixed inset-0 bg-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0, 1] }}
              transition={{ duration: 1.8, times: [0, 0.6, 1] }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="ticket"
            className="flex flex-1 flex-col items-center justify-center gap-5 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-3xl font-black text-[#f5c542]">{t.ticket.hello}</p>
            <motion.div
              className="w-full"
              initial={{ rotateY: 90, y: 40, scale: 0.8 }}
              animate={{ rotateY: 0, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 90, damping: 12, delay: 0.2 }}
            >
              <Ticket team={team} name={name} room={room} pin={pin} />
            </motion.div>
            <p className="text-lg font-bold">
              {t.ticket.yourTeam}： {team.symbol} {teamName(t, team)}
            </p>
            <SaveTicketButton team={team} name={name} room={room} pin={pin} />
            <GateButton variant="dim" onClick={onEnter}>
              {t.ticket.enter}
            </GateButton>
          </motion.div>
        )}
      </AnimatePresence>
    </DarkScreen>
  );
}
