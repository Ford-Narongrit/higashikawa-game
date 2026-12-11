"use client";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { BigButton, ErrorText, Screen } from "@/components/player/ui";
import { copy } from "@/lib/copy";
import { supabaseBrowser } from "@/lib/supabase/client";
import { teamById } from "@/lib/teams";
import { loadToken } from "@/lib/token";
import type { Team } from "@/lib/types";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import {
  captureCell,
  CELL_H,
  CELL_W,
  compose,
  FILTERS,
  FRAMES,
  SHOTS,
  type FilterKey,
  type FrameKey,
} from "./compose";

type Phase = "camera" | "shooting" | "pick" | "result";
type Facing = "user" | "environment";

const T = copy.booth;
const COUNT_FROM = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isLine = () => typeof navigator !== "undefined" && /\bLine\//i.test(navigator.userAgent);

/** フォトブース: 4 shots → an L-size print with two strips, saved on the phone (nothing is uploaded). */
export function BoothApp({ preview = false }: { preview?: boolean } = {}) {
  const live = useBoothOpen(!preview);
  const open = preview || live;
  const team = useMyTeam();
  const [phase, setPhase] = useState<Phase>("camera");
  const [shots, setShots] = useState<HTMLCanvasElement[]>([]);

  if (open === null) return <Shell>{null}</Shell>;
  if (!open && phase === "camera") {
    return (
      <Shell>
        <p className="py-16 text-center text-2xl font-bold">{T.closed}</p>
      </Shell>
    );
  }

  if (phase === "result") {
    return (
      <Result
        shots={shots}
        team={team}
        onRetake={() => {
          setShots([]);
          setPhase("camera");
        }}
      />
    );
  }
  if (phase === "pick") {
    return (
      <Picker
        team={team}
        onDone={(cells) => {
          setShots(cells);
          setPhase("result");
        }}
        onBack={() => setPhase("camera")}
      />
    );
  }
  return (
    <Camera
      team={team}
      onShooting={(on) => setPhase(on ? "shooting" : "camera")}
      onDone={(cells) => {
        setShots(cells);
        setPhase("result");
      }}
      onPick={() => setPhase("pick")}
    />
  );
}

function Shell({ children, back = true }: { children: React.ReactNode; back?: boolean }) {
  return (
    <div
      className="min-h-dvh text-white"
      style={{ background: "radial-gradient(120% 70% at 50% 0%, #3b2a6b 0%, #231a47 50%, #120d26 100%)" }}
    >
      <Screen>
        <header className="flex items-center justify-between">
          {back ? (
            <Link href="/" className="text-lg font-bold text-white/80 underline underline-offset-4">
              {T.back}
            </Link>
          ) : (
            <span />
          )}
          <h1 className="text-2xl font-black text-[#f5c542]">📸 {T.title}</h1>
          <span className="w-12" />
        </header>
        {children}
      </Screen>
    </div>
  );
}

/** game_state.booth_open, read with the anon key (no login needed, so the page also works in Safari). */
function useBoothOpen(enabled: boolean): boolean | null {
  const [open, setOpen] = useState<boolean | null>(null);
  const refresh = useCallback(async () => {
    const { data } = await supabaseBrowser().from("game_state").select("booth_open").maybeSingle();
    if (data) setOpen(data.booth_open);
  }, []);
  useLiveRefresh(refresh, { connectedMs: 20_000, enabled });
  return open;
}

/** The player's team for the team frame: from their login, or ?team=1..4 (link opened outside LINE). */
function useMyTeam(): Team | null {
  const [team, setTeam] = useState<Team | null>(null);
  useEffect(() => {
    const fromUrl = teamById(Number(new URLSearchParams(location.search).get("team")) || null) ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only readable after mount
    if (fromUrl) setTeam(fromUrl);
    const token = loadToken();
    if (!token) return;
    fetch("/api/me", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setTeam(teamById(d.player.team_id) ?? fromUrl))
      .catch(() => {});
  }, []);
  return team;
}

function LineHint({ team }: { team: Team | null }) {
  const [line, setLine] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the user agent is only readable after mount
  useEffect(() => setLine(isLine()), []);
  if (!line) return null;
  // LINE opens links with openExternalBrowser=1 in the phone's normal browser
  const href = `/booth?openExternalBrowser=1${team ? `&team=${team.id}` : ""}`;
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-yellow-400 p-3 text-black">
      <p className="font-bold">{T.lineHint}</p>
      <a href={href} className="rounded-xl bg-black py-3 text-center text-lg font-bold text-white">
        {T.openBrowser}
      </a>
    </div>
  );
}

function Camera({
  team,
  onShooting,
  onDone,
  onPick,
}: {
  team: Team | null;
  onShooting: (on: boolean) => void;
  onDone: (cells: HTMLCanvasElement[]) => void;
  onPick: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [facing, setFacing] = useState<Facing>("user");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);
  const [taken, setTaken] = useState<string[]>([]);

  useEffect(() => {
    alive.current = true;
    let cancelled = false;
    async function start() {
      setReady(false);
      setFailed(false);
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        const v = video.current!;
        v.srcObject = s;
        await v.play().catch(() => {});
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }
    start();
    return () => {
      cancelled = true;
      alive.current = false;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, [facing]);

  async function shoot() {
    const v = video.current;
    if (!v || !ready || running) return;
    setRunning(true);
    onShooting(true);
    const cells: HTMLCanvasElement[] = [];
    for (let i = 0; i < SHOTS; i++) {
      for (let n = COUNT_FROM; n >= 1; n--) {
        setCount(n);
        await sleep(1000);
        if (!alive.current) return;
      }
      setCount(null);
      const cell = captureCell(v, v.videoWidth, v.videoHeight, facing === "user");
      cells.push(cell);
      setFlash((f) => f + 1);
      setTaken((t) => [...t, cell.toDataURL("image/jpeg", 0.6)]);
      await sleep(900);
      if (!alive.current) return;
    }
    onDone(cells);
  }

  return (
    <Shell back={!running}>
      {!failed && <p className="text-center text-lg font-bold">{T.howTo}</p>}
      {failed ? (
        <div className="flex flex-col gap-4">
          <ErrorText text={T.noCamera} />
          <LineHint team={team} />
          <BigButton onClick={onPick}>🖼 {T.pickInstead}</BigButton>
        </div>
      ) : (
        <>
          <div
            className="relative w-full overflow-hidden rounded-2xl border-4 border-white bg-black shadow-2xl"
            style={{ aspectRatio: `${CELL_W} / ${CELL_H}` }}
          >
            <video
              ref={video}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
              style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }}
            />
            {!ready && (
              <p className="absolute inset-0 flex items-center justify-center text-lg text-white/80">{T.loading}</p>
            )}
            <AnimatePresence>
              {count !== null && (
                <motion.span
                  key={`${taken.length}-${count}`}
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center text-[7rem] font-black text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
            {flash > 0 && (
              <motion.div
                key={flash}
                className="pointer-events-none absolute inset-0 bg-white"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              />
            )}
            {running && (
              <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-lg font-black">
                {T.shot(Math.min(taken.length + 1, SHOTS), SHOTS)}
              </span>
            )}
            {!running && ready && (
              <button
                onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
                className="absolute right-3 top-3 h-12 w-12 rounded-full bg-black/60 text-2xl"
                aria-label="switch camera"
              >
                {T.switchCam}
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: SHOTS }, (_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-lg border-2 border-white/40 bg-white/10"
                style={{ aspectRatio: `${CELL_W} / ${CELL_H}` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                {taken[i] && <img src={taken[i]} alt="" className="h-full w-full object-cover" />}
              </div>
            ))}
          </div>
          {!running && (
            <>
              <BigButton onClick={shoot} disabled={!ready} className="min-h-16 text-2xl">
                {T.start}
              </BigButton>
              <LineHint team={team} />
              <BigButton variant="ghost" onClick={onPick}>
                {T.pickInstead}
              </BigButton>
            </>
          )}
        </>
      )}
    </Shell>
  );
}

/** Fallback without a live camera (LINE browser, permission denied): pick or take 4 photos one by one. */
function Picker({
  team,
  onDone,
  onBack,
}: {
  team: Team | null;
  onDone: (cells: HTMLCanvasElement[]) => void;
  onBack: () => void;
}) {
  const [cells, setCells] = useState<(HTMLCanvasElement | null)[]>(Array(SHOTS).fill(null));
  const [previews, setPreviews] = useState<(string | null)[]>(Array(SHOTS).fill(null));
  const [error, setError] = useState<string | null>(null);

  async function choose(i: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const cell = captureCell(img, img.naturalWidth, img.naturalHeight, false);
      setCells((c) => c.map((x, j) => (j === i ? cell : x)));
      setPreviews((p) => p.map((x, j) => (j === i ? cell.toDataURL("image/jpeg", 0.6) : x)));
    } catch {
      setError(copy.photo.badFile);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const done = cells.every(Boolean);
  return (
    <Shell back={false}>
      <p className="text-center text-lg font-bold">{T.pickTitle}</p>
      <div className="grid grid-cols-2 gap-3">
        {cells.map((_, i) => (
          <label
            key={i}
            className="relative flex cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/60 bg-white/10 text-lg font-bold"
            style={{ aspectRatio: `${CELL_W} / ${CELL_H}` }}
          >
            {previews[i] ? (
              // eslint-disable-next-line @next/next/no-img-element -- local data URL
              <img src={previews[i]!} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span>＋ {T.pickSlot(i + 1)}</span>
            )}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => choose(i, e)} />
          </label>
        ))}
      </div>
      <ErrorText text={error} />
      <BigButton disabled={!done} onClick={() => onDone(cells as HTMLCanvasElement[])}>
        {T.make}
      </BigButton>
      <LineHint team={team} />
      <BigButton variant="ghost" onClick={onBack}>
        {T.back}
      </BigButton>
    </Shell>
  );
}

function Result({ shots, team, onRetake }: { shots: HTMLCanvasElement[]; team: Team | null; onRetake: () => void }) {
  const [frame, setFrame] = useState<FrameKey>("night");
  const [filter, setFilter] = useState<FilterKey>("color");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    const canvas = document.createElement("canvas");
    compose(canvas, shots, { frame, filter, team });
    canvas.toBlob(
      (blob) => {
        if (!blob || cancelled) return;
        made = URL.createObjectURL(blob);
        setFile(new File([blob], `higashikawa-xmas-${Date.now()}.jpg`, { type: "image/jpeg" }));
        setUrl(made);
      },
      "image/jpeg",
      0.92,
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [shots, frame, filter, team]);

  async function save() {
    if (!file) return;
    // iOS / Android: the share sheet has "Save Image" (写真に保存) → goes straight to the photo library
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = url!;
    a.download = file.name;
    a.click();
  }

  return (
    <Shell>
      <div className="mx-auto w-full max-w-[20rem]" style={{ aspectRatio: "89 / 127" }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob URL; a real <img> so long-press → save works
          <img src={url} alt={T.title} className="h-full w-full rounded-md shadow-2xl" />
        ) : (
          <p className="flex h-full items-center justify-center text-white/70">{T.making}</p>
        )}
      </div>

      <Chips
        label={T.frame}
        options={FRAMES.filter((f) => f !== "team" || team).map((f) => ({ key: f, label: T.frames[f] }))}
        value={frame}
        onChange={setFrame}
      />
      <Chips
        label={T.filter}
        options={FILTERS.map((f) => ({ key: f, label: T.filters[f] }))}
        value={filter}
        onChange={setFilter}
      />

      <BigButton onClick={save} disabled={!file} className="min-h-16 text-2xl">
        {T.save}
      </BigButton>
      <p className="-mt-3 text-center text-sm text-white/75">{T.saveHint}</p>

      <section className="rounded-2xl bg-white p-4 text-black">
        <h2 className="mb-2 text-center text-lg font-black">🏪 {T.printTitle}</h2>
        <ol className="flex flex-col gap-2">
          {T.printSteps.map((s, i) => (
            <li key={i} className="flex gap-3 text-base font-bold">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#c8102e] text-white">
                {i + 1}
              </span>
              <span>
                <Furi text={s} />
              </span>
            </li>
          ))}
        </ol>
      </section>

      <BigButton variant="secondary" onClick={onRetake}>
        📸 {T.retake}
      </BigButton>
    </Shell>
  );
}

function Chips<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-sm font-bold text-white/80">{label}</span>
      <div className="flex flex-1 gap-2">
        {options.map((o) => (
          <button
            key={o.key}
            onClick={() => onChange(o.key)}
            className={`min-h-12 flex-1 rounded-xl text-lg font-bold transition ${
              value === o.key ? "bg-white text-black" : "border-2 border-white/40 text-white"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
