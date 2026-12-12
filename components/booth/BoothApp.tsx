"use client";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Furi } from "@/components/Furi";
import { SentPhotos } from "@/components/player/SentPhotos";
import { BigButton, ErrorText, Screen } from "@/components/player/ui";
import { CAPTION_MAX, captionLength, cleanCaption } from "@/lib/caption";
import type { Dict } from "@/lib/i18n/player";
import { useT } from "@/lib/i18n/useLang";
import { saveImage } from "@/lib/saveImage";
import { LangSwitcher } from "@/components/player/LangSwitcher";
import { CameraIcon, CheckIcon, PaletteIcon, PencilIcon, PinIcon, RestartIcon, SaveIcon, SparkleIcon, StarIcon, StoreIcon, SwitchCameraIcon, TextIcon } from "@/components/player/icons";
import { supabaseBrowser } from "@/lib/supabase/client";
import { teamById } from "@/lib/teams";
import { loadToken } from "@/lib/token";
import type { Team } from "@/lib/types";
import { uploadPhoto } from "@/lib/uploadPhoto";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import {
  captureCell,
  cellAspect,
  composeBase,
  composeFinal,
  EFFECT_KEYS,
  LAYOUT_KEYS,
  LAYOUTS,
  OUT_H,
  OUT_W,
  THEME_KEYS,
  type Deco,
  type EffectKey,
  type LayoutKey,
  type ThemeKey,
} from "./compose";
import { DecoStage } from "./DecoStage";
import { FONT_KEYS, FONTS, TEXT_COLORS, type FontKey } from "./fonts";
import { STICKER_KEYS, STICKERS, type StickerKey } from "./stickers";

type Phase = "layout" | "camera" | "edit" | "result";
type Facing = "user" | "environment";
type Final = { file: File; url: string; canvas: HTMLCanvasElement };

const COUNT_FROM = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isLine = () => typeof navigator !== "undefined" && /\bLine\//i.test(navigator.userAgent);

/**
 * フォトブース: choose a frame (1 / 4 / 8 shots) → take the shots with the live camera → decorate
 * (frame colour, effect, stickers, text) → save the L-size print on the phone (any number of times)
 * and/or send it to the memory board (max_photos_per_player, reviewed, scores like any photo).
 */
export function BoothApp({ preview = false }: { preview?: boolean } = {}) {
  const t = useT();
  const T = t.booth;
  const status = useBoothStatus();
  const [phase, setPhase] = useState<Phase>("layout");
  const [layout, setLayout] = useState<LayoutKey>("four");
  const [shots, setShots] = useState<HTMLCanvasElement[]>([]);
  const [theme, setTheme] = useState<ThemeKey>("night");
  const [effect, setEffect] = useState<EffectKey>("none");
  const [decos, setDecos] = useState<Deco[]>([]);
  const [final, setFinal] = useState<Final | null>(null);

  const open = preview || status.boothOpen || status.photoOpen;
  if (status.loaded === false && !preview) return <Shell>{null}</Shell>;
  if (!open && phase !== "result") {
    return (
      <Shell>
        <p className="py-16 text-center text-2xl font-bold">{T.closed}</p>
      </Shell>
    );
  }

  const restart = () => {
    setShots([]);
    setDecos([]);
    setFinal(null);
    setPhase("layout");
  };

  if (phase === "layout") {
    return (
      <LayoutPicker
        sent={status.token ? <SentPhotos token={status.token} sendOpen={status.photoOpen} /> : null}
        onPick={(l) => {
          setLayout(l);
          setPhase("camera");
        }}
      />
    );
  }
  if (phase === "camera") {
    return (
      <Camera
        layout={layout}
        team={status.team}
        onBack={() => setPhase("layout")}
        onDone={(cells) => {
          setShots(cells);
          setDecos([]);
          setPhase("edit");
        }}
      />
    );
  }
  if (phase === "edit") {
    return (
      <Editor
        layout={layout}
        shots={shots}
        team={status.team}
        theme={theme}
        setTheme={setTheme}
        effect={effect}
        setEffect={setEffect}
        decos={decos}
        setDecos={setDecos}
        onRetake={restart}
        onDone={(f) => {
          setFinal((old) => {
            if (old) URL.revokeObjectURL(old.url);
            return f;
          });
          setPhase("result");
        }}
      />
    );
  }
  return <Result final={final!} layout={layout} status={status} onEdit={() => setPhase("edit")} onRestart={restart} />;
}

function Shell({ children, back = true }: { children: React.ReactNode; back?: boolean }) {
  const t = useT();
  const T = t.booth;
  const C = t.common;
  return (
    <div
      className="min-h-dvh text-white"
      style={{ background: "radial-gradient(120% 70% at 50% 0%, #3b2a6b 0%, #231a47 50%, #120d26 100%)" }}
    >
      <LangSwitcher />
      <Screen>
        <header className="flex items-center justify-between pt-10">
          {back ? (
            <Link href="/" className="text-lg font-bold text-white/80 underline underline-offset-4">
              {C.back}
            </Link>
          ) : (
            <span className="w-12" />
          )}
          <h1 className="text-2xl font-black text-[#f5c542]">{T.title}</h1>
          <span className="w-12" />
        </header>
        {children}
      </Screen>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Status: open flags (anon), login, team and how many board photos are left
// ---------------------------------------------------------------------------
type Status = {
  loaded: boolean;
  boothOpen: boolean;
  photoOpen: boolean;
  token: string | null;
  team: Team | null;
  max: number;
  left: number;
  reloadQuota: () => void;
};

function useBoothStatus(): Status {
  const [flags, setFlags] = useState<{ booth_open: boolean; photo_open: boolean } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [quota, setQuota] = useState({ max: 2, left: 0 });

  const refresh = useCallback(async () => {
    const { data } = await supabaseBrowser().from("game_state").select("booth_open, photo_open").maybeSingle();
    if (data) setFlags(data);
  }, []);
  useLiveRefresh(refresh, { connectedMs: 20_000 });

  const reloadQuota = useCallback(() => {
    const t = loadToken();
    if (!t) return;
    fetch("/api/photos", { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { max: number; photos: { status: string }[] } | null) => {
        if (d) setQuota({ max: d.max, left: Math.max(0, d.max - d.photos.filter((p) => p.status !== "rejected").length) });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    // ?team=1..4: the link opened outside LINE has no login, but can still use the team frame
    const fromUrl = teamById(Number(new URLSearchParams(location.search).get("team")) || null) ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL and localStorage are only readable after mount
    if (fromUrl) setTeam(fromUrl);
    const t = loadToken();
    setToken(t);
    if (!t) return;
    fetch("/api/me", { headers: { Authorization: `Bearer ${t}` }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setTeam(teamById(d.player.team_id) ?? fromUrl))
      .catch(() => {});
    reloadQuota();
  }, [reloadQuota]);

  return {
    loaded: flags !== null,
    boothOpen: flags?.booth_open ?? false,
    photoOpen: flags?.photo_open ?? false,
    token,
    team,
    ...quota,
    reloadQuota,
  };
}

// ---------------------------------------------------------------------------
// 1. Frame
// ---------------------------------------------------------------------------
function LayoutPicker({ onPick, sent }: { onPick: (l: LayoutKey) => void; sent: React.ReactNode }) {
  const t = useT();
  const T = t.booth;
  return (
    <Shell>
      <p className="text-center text-xl font-bold">{T.layoutTitle}</p>
      <div className="grid grid-cols-3 gap-3">
        {LAYOUT_KEYS.map((l) => (
          <button
            key={l}
            onClick={() => onPick(l)}
            className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-3 ring-2 ring-white/30 active:bg-white/25"
          >
            <LayoutIcon layout={l} />
            <span className="text-xl font-black">{T.layouts[l].name}</span>
            <span className="text-xs font-bold text-white/75">{T.layouts[l].sub}</span>
          </button>
        ))}
      </div>
      {sent}
    </Shell>
  );
}

/** Mini drawing of the print: where the photos go. */
function LayoutIcon({ layout }: { layout: LayoutKey }) {
  return (
    <svg viewBox={`0 0 ${OUT_W} ${OUT_H}`} className="w-full rounded bg-[#2b1f55] shadow-lg">
      {LAYOUTS[layout].cells.map((c, i) => (
        <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} rx={12} fill="#fff7e6" opacity={0.9} />
      ))}
      {layout === "eight" && <line x1={OUT_W / 2} x2={OUT_W / 2} y1={0} y2={OUT_H} stroke="#fff" strokeWidth={8} strokeDasharray="30 30" opacity={0.5} />}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 2. Camera
// ---------------------------------------------------------------------------
function LineHint({ team }: { team: Team | null }) {
  const t = useT();
  const T = t.booth;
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
  layout,
  team,
  onBack,
  onDone,
}: {
  layout: LayoutKey;
  team: Team | null;
  onBack: () => void;
  onDone: (cells: HTMLCanvasElement[]) => void;
}) {
  const t = useT();
  const T = t.booth;
  const C = t.common;
  const total = LAYOUTS[layout].shots;
  const aspect = cellAspect(layout);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const alive = useRef(true);
  const [facing, setFacing] = useState<Facing>("user");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [appMode, setAppMode] = useState(false);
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
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } },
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
    const cells: HTMLCanvasElement[] = [];
    for (let i = 0; i < total; i++) {
      for (let n = COUNT_FROM; n >= 1; n--) {
        setCount(n);
        await sleep(1000);
        if (!alive.current) return;
      }
      setCount(null);
      const cell = captureCell(layout, v, v.videoWidth, v.videoHeight, facing === "user");
      cells.push(cell);
      setFlash((f) => f + 1);
      setTaken((t) => [...t, cell.toDataURL("image/jpeg", 0.5)]);
      await sleep(800);
      if (!alive.current) return;
    }
    onDone(cells);
  }

  if (appMode) return <CameraApp layout={layout} team={team} onDone={onDone} onBack={() => setAppMode(false)} />;

  return (
    <Shell back={false}>
      {!failed && <p className="text-center text-lg font-bold">{T.howTo(total)}</p>}
      {failed ? (
        <div className="flex flex-col gap-4">
          <ErrorText text={T.noCamera} />
          <LineHint team={team} />
          <BigButton onClick={() => setAppMode(true)} className="flex items-center justify-center gap-2">
            <CameraIcon /> {T.takeInstead}
          </BigButton>
          <BigButton variant="ghost" onClick={onBack}>
            {C.back}
          </BigButton>
        </div>
      ) : (
        <>
          <div
            className="relative mx-auto w-full overflow-hidden rounded-2xl border-4 border-white bg-black shadow-2xl"
            style={{ aspectRatio: `${aspect}`, maxWidth: `calc(58dvh * ${aspect})` }}
          >
            <video
              ref={video}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
              style={{ transform: facing === "user" ? "scaleX(-1)" : undefined }}
            />
            {!ready && <p className="absolute inset-0 flex items-center justify-center text-lg text-white/80">{T.loading}</p>}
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
            {running && total > 1 && (
              <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-lg font-black">
                {T.shot(Math.min(taken.length + 1, total), total)}
              </span>
            )}
            {!running && ready && (
              <button
                onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
                className="absolute right-3 top-3 h-12 w-12 rounded-full bg-black/60 text-2xl"
                aria-label="switch camera"
              >
                <SwitchCameraIcon size={26} className="mx-auto" />
              </button>
            )}
          </div>
          {total > 1 && (
            <div className={`grid gap-1.5 ${total > 4 ? "grid-cols-8" : "grid-cols-4"}`}>
              {Array.from({ length: total }, (_, i) => (
                <div key={i} className="overflow-hidden rounded-md border-2 border-white/40 bg-white/10" style={{ aspectRatio: `${aspect}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                  {taken[i] && <img src={taken[i]} alt="" className="h-full w-full object-cover" />}
                </div>
              ))}
            </div>
          )}
          {!running && (
            <>
              <BigButton onClick={shoot} disabled={!ready} className="min-h-16 text-2xl">
                {T.start}
              </BigButton>
              <LineHint team={team} />
              <BigButton variant="ghost" onClick={onBack}>
                {C.back}
              </BigButton>
            </>
          )}
        </>
      )}
    </Shell>
  );
}

/**
 * Without a live camera (LINE browser, permission denied): take each shot with the phone's camera
 * app. `capture` opens the camera directly — no picking from the album.
 */
function CameraApp({
  layout,
  team,
  onDone,
  onBack,
}: {
  layout: LayoutKey;
  team: Team | null;
  onDone: (cells: HTMLCanvasElement[]) => void;
  onBack: () => void;
}) {
  const t = useT();
  const T = t.booth;
  const C = t.common;
  const total = LAYOUTS[layout].shots;
  const aspect = cellAspect(layout);
  const [cells, setCells] = useState<(HTMLCanvasElement | null)[]>(Array(total).fill(null));
  const [previews, setPreviews] = useState<(string | null)[]>(Array(total).fill(null));
  const [error, setError] = useState<string | null>(null);

  async function take(i: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const cell = captureCell(layout, img, img.naturalWidth, img.naturalHeight, false);
      setCells((c) => c.map((x, j) => (j === i ? cell : x)));
      setPreviews((p) => p.map((x, j) => (j === i ? cell.toDataURL("image/jpeg", 0.5) : x)));
    } catch {
      setError(T.noCamera);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <Shell back={false}>
      <p className="text-center text-lg font-bold">{T.takeTitle(total)}</p>
      <div className={`grid gap-2 ${total === 1 ? "mx-auto w-2/3 grid-cols-1" : total === 4 ? "grid-cols-2" : "grid-cols-4"}`}>
        {cells.map((_, i) => (
          <label
            key={i}
            className="relative flex cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/60 bg-white/10 text-sm font-bold"
            style={{ aspectRatio: `${aspect}` }}
          >
            {previews[i] ? (
              // eslint-disable-next-line @next/next/no-img-element -- local data URL
              <img src={previews[i]!} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-1">
                <CameraIcon />
                {T.takeSlot(i + 1)}
              </span>
            )}
            <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => take(i, e)} />
          </label>
        ))}
      </div>
      <ErrorText text={error} />
      <BigButton disabled={!cells.every(Boolean)} onClick={() => onDone(cells as HTMLCanvasElement[])}>
        {T.next}
      </BigButton>
      <LineHint team={team} />
      <BigButton variant="ghost" onClick={onBack}>
        {C.back}
      </BigButton>
    </Shell>
  );
}

// ---------------------------------------------------------------------------
// 3. Decorate
// ---------------------------------------------------------------------------
type Tab = "theme" | "effect" | "sticker" | "text";
const TAB_ICON: Record<Tab, React.ReactNode> = {
  theme: <PaletteIcon size={20} />,
  effect: <SparkleIcon size={20} />,
  sticker: <StarIcon size={20} />,
  text: <TextIcon size={20} />,
};
let nextDecoId = 1;

function Editor({
  layout,
  shots,
  team,
  theme,
  setTheme,
  effect,
  setEffect,
  decos,
  setDecos,
  onRetake,
  onDone,
}: {
  layout: LayoutKey;
  shots: HTMLCanvasElement[];
  team: Team | null;
  theme: ThemeKey;
  setTheme: (t: ThemeKey) => void;
  effect: EffectKey;
  setEffect: (e: EffectKey) => void;
  decos: Deco[];
  setDecos: (fn: (d: Deco[]) => Deco[]) => void;
  onRetake: () => void;
  onDone: (f: Final) => void;
}) {
  const t = useT();
  const T = t.booth;
  const [tab, setTab] = useState<Tab>("sticker");
  const [selected, setSelected] = useState<number | null>(null);
  const [base, setBase] = useState<string | null>(null);
  const baseCanvas = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  // text tool: edits the selected text, or is used for the next one
  const [text, setText] = useState("");
  const [font, setFont] = useState<FontKey>("pop");
  const [color, setColor] = useState(TEXT_COLORS[0]);

  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    const canvas = document.createElement("canvas");
    composeBase(canvas, shots, { layout, theme, effect, team });
    baseCanvas.current = canvas;
    canvas.toBlob(
      (blob) => {
        if (!blob || cancelled) return;
        made = URL.createObjectURL(blob);
        setBase(made);
      },
      "image/jpeg",
      0.9,
    );
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [shots, layout, theme, effect, team]);

  const sel = decos.find((d) => d.id === selected) ?? null;
  const selText = sel?.kind === "text" ? sel : null;

  function select(id: number | null) {
    setSelected(id);
    const d = decos.find((x) => x.id === id);
    if (d?.kind === "text") {
      setText(d.text);
      setFont(d.font);
      setColor(d.color);
      setTab("text");
    }
  }

  function patchText(p: Partial<{ text: string; font: FontKey; color: string }>) {
    if (p.text !== undefined) setText(p.text);
    if (p.font) setFont(p.font);
    if (p.color) setColor(p.color);
    if (selText) {
      const id = selText.id;
      setDecos((ds) => ds.map((d) => (d.id === id && d.kind === "text" ? { ...d, ...p, text: p.text?.trim() ? p.text : d.text } : d)));
    }
  }

  function addSticker(s: StickerKey) {
    const id = nextDecoId++;
    const spread = () => (Math.random() - 0.5) * 240;
    setDecos((ds) => [...ds, { id, kind: "sticker", sticker: s, x: OUT_W / 2 + spread(), y: OUT_H * 0.4 + spread(), size: 300, rot: (Math.random() - 0.5) * 24 }]);
    setSelected(id);
  }

  function addText() {
    const t = text.trim();
    if (!t) return;
    const id = nextDecoId++;
    setDecos((ds) => [...ds, { id, kind: "text", text: t, font, color, x: OUT_W / 2, y: OUT_H * 0.45, size: 120, rot: -4 }]);
    setSelected(id);
  }

  async function done() {
    if (!baseCanvas.current || busy) return;
    setBusy(true);
    setSelected(null);
    try {
      const canvas = await composeFinal(baseCanvas.current, decos);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92));
      if (!blob) return;
      onDone({ file: new File([blob], `higashikawa-xmas-${Date.now()}.jpg`, { type: "image/jpeg" }), url: URL.createObjectURL(blob), canvas });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell back={false}>
      <div className="mx-auto w-full" style={{ maxWidth: `calc(54dvh * ${OUT_W / OUT_H})` }}>
        <DecoStage base={base} decos={decos} onChange={setDecos} selected={selected} onSelect={select} />
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-black/30 p-1">
        {(Object.keys(T.tabs) as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex min-h-12 flex-col items-center justify-center rounded-xl text-xs font-bold leading-tight ${tab === t ? "bg-white text-black" : "text-white/85"}`}
          >
            {TAB_ICON[t]}
            {T.tabs[t]}
          </button>
        ))}
      </div>

      <div className="min-h-[9.5rem]">
        {tab === "theme" && (
          <ChipRow
            options={THEME_KEYS.filter((k) => k !== "team" || team).map((k) => ({ key: k, label: T.themes[k] }))}
            value={theme}
            onChange={setTheme}
          />
        )}
        {tab === "effect" && (
          <ChipRow options={EFFECT_KEYS.map((k) => ({ key: k, label: T.effects[k] }))} value={effect} onChange={setEffect} />
        )}
        {tab === "sticker" && (
          <>
            <div className="grid grid-cols-6 gap-1.5">
              {STICKER_KEYS.map((s) => (
                <button key={s} onClick={() => addSticker(s)} className="flex aspect-square items-center justify-center rounded-xl bg-white/15 p-1.5 active:bg-white/35">
                  {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL */}
                  <img src={STICKERS[s].url} alt="" className="max-h-full max-w-full" />
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-xs text-white/70">{T.stickerHint}</p>
          </>
        )}
        {tab === "text" && (
          <div className="flex flex-col gap-2">
            <textarea
              value={text}
              onChange={(e) => patchText({ text: e.target.value.split("\n").slice(0, 2).join("\n").slice(0, 24) })}
              placeholder={T.textPlaceholder}
              rows={2}
              className="w-full resize-none rounded-xl bg-white px-3 py-2 text-xl text-black outline-none"
              style={{ fontFamily: FONTS[font].family }}
            />
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {FONT_KEYS.map((f) => (
                <button
                  key={f}
                  onClick={() => patchText({ font: f })}
                  className={`shrink-0 rounded-xl px-3 py-2 text-base ${font === f ? "bg-white text-black" : "bg-white/15 text-white"}`}
                  style={{ fontFamily: FONTS[f].family }}
                >
                  {T.fonts[f]}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => patchText({ color: c })}
                    aria-label={c}
                    className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-white ring-2 ring-white" : "border-white/40"}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
              {!selText && (
                <button onClick={addText} disabled={!text.trim()} className="rounded-xl bg-[#f5c542] px-3 py-2 font-bold text-black disabled:opacity-40">
                  {T.textAdd}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <BigButton onClick={done} disabled={!base || busy} className="min-h-16 text-2xl">
        {busy ? T.making : T.done}
      </BigButton>
      <BigButton variant="ghost" onClick={onRetake}>
        <span className="flex items-center justify-center gap-2">
          <RestartIcon size={20} /> {T.retake}
        </span>
      </BigButton>
    </Shell>
  );
}

function ChipRow<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {options.map((o) => (
        <button
          key={o.key}
          onClick={() => onChange(o.key)}
          className={`min-h-12 rounded-xl text-base font-bold transition ${value === o.key ? "bg-white text-black" : "border-2 border-white/40 text-white"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Print → save / send (the message is written on its own page, then the photo is swiped up)
// ---------------------------------------------------------------------------

/** Stamp-like perforated edge around a print. */
const STAMP: CSSProperties = {
  padding: 10,
  background: "#fffdf8",
  WebkitMask: "radial-gradient(5px, #0000 98%, #000) round -5px -5px / 14px 14px, conic-gradient(#000 0 0) content-box",
  mask: "radial-gradient(5px, #0000 98%, #000) round -5px -5px / 14px 14px, conic-gradient(#000 0 0) content-box",
};

function Result({
  final,
  layout,
  status,
  onEdit,
  onRestart,
}: {
  final: Final;
  layout: LayoutKey;
  status: Status;
  onEdit: () => void;
  onRestart: () => void;
}) {
  const t = useT();
  const T = t.booth;
  const [printed, setPrinted] = useState(false);
  const [stage, setStage] = useState<"print" | "send">("print");
  const [sent, setSent] = useState(false);

  if (stage === "send") {
    return (
      <SendPage
        final={final}
        status={status}
        onBack={() => setStage("print")}
        onSent={() => setSent(true)}
      />
    );
  }

  const blocked = sendBlocked(t, status, sent);
  return (
    <Shell>
      <Printer url={final.url} animate={!printed} onPrinted={() => setPrinted(true)} label={T.printing} />

      {printed && (
        <motion.div className="flex flex-col gap-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-center text-2xl font-black">{T.resultTitle}</p>
          <BigButton onClick={() => saveImage(final.file, final.url)} className="min-h-16 text-2xl">
            <span className="flex items-center justify-center gap-2">
              <SaveIcon size={26} /> {T.save}
            </span>
          </BigButton>
          <p className="-mt-3 text-center text-sm text-white/75">{T.saveHint}</p>

          {sent ? (
            <p className="flex items-center justify-center gap-2 rounded-xl bg-green-500 px-3 py-3 text-center text-lg font-black">
              <CheckIcon className="shrink-0" /> {T.sent}
            </p>
          ) : blocked ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-black/35 p-4">{blocked}</div>
          ) : (
            <BigButton onClick={() => setStage("send")} className="min-h-16 bg-[#f5c542]! text-2xl">
              <span className="flex items-center justify-center gap-2">
                <PinIcon size={24} /> {T.send}
              </span>
            </BigButton>
          )}

          <div className="grid grid-cols-2 gap-2">
            <BigButton variant="secondary" onClick={onEdit} className="text-base">
              <span className="flex items-center justify-center gap-2">
                <PencilIcon size={20} /> {T.edit}
              </span>
            </BigButton>
            <BigButton variant="secondary" onClick={onRestart} className="text-base">
              <span className="flex items-center justify-center gap-2">
                <RestartIcon size={20} /> {T.retake}
              </span>
            </BigButton>
          </div>

          <Link
            href="/"
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-white/40 px-5 py-3 text-lg font-bold text-white active:bg-white/10"
          >
            {T.home}
          </Link>

          <section className="rounded-2xl bg-white p-4 text-black">
            <h2 className="mb-2 flex items-center justify-center gap-2 text-lg font-black">
              <StoreIcon /> {T.printTitle}
            </h2>
            <ol className="flex flex-col gap-2">
              {[...T.printSteps, ...(layout === "eight" ? [T.printCut] : [])].map((s, i) => (
                <li key={i} className="flex gap-3 text-base font-bold">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#c8102e] text-white">{i + 1}</span>
                  <span>
                    <Furi text={s} />
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </motion.div>
      )}
    </Shell>
  );
}

/** A little photo printer: the print slides out of the slot, a bit at a time. */
function Printer({ url, animate, onPrinted, label }: { url: string; animate: boolean; onPrinted: () => void; label: string }) {
  return (
    <div className="mx-auto w-full" style={{ maxWidth: `calc(48dvh * ${OUT_W / OUT_H} + 3rem)` }}>
      {/* printer body with the slot */}
      <div className="relative z-10 mx-auto h-14 w-full rounded-2xl bg-gradient-to-b from-white to-[#d9d3e6] shadow-[0_10px_24px_#0008]">
        <div className="absolute inset-x-5 bottom-3 h-2.5 rounded-full bg-[#2a1840] shadow-[inset_0_2px_4px_#000]" />
        <span className="absolute left-4 top-3 h-2 w-2 rounded-full bg-[#7dff9b] shadow-[0_0_8px_#7dff9b]" style={{ animation: animate ? "booth-blink 0.5s steps(2) infinite" : undefined }} />
        <style>{`@keyframes booth-blink { 50% { opacity: .2 } }`}</style>
      </div>
      {/* the print, coming out under the slot */}
      <div className="-mt-4 overflow-hidden px-7 pt-1">
        <motion.div
          style={STAMP}
          className="drop-shadow-xl"
          initial={animate ? { y: "-100%" } : false}
          // feeds out in little pushes, like a real photo printer
          animate={{ y: animate ? ["-100%", "-78%", "-76%", "-52%", "-50%", "-26%", "-24%", "0%"] : "0%" }}
          transition={animate ? { duration: 3.4, ease: "linear", times: [0, 0.2, 0.28, 0.48, 0.56, 0.76, 0.84, 1] } : { duration: 0 }}
          onAnimationComplete={() => animate && onPrinted()}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL; a real <img> so long-press → save works */}
          <img src={url} alt="" className="block w-full" />
        </motion.div>
      </div>
      {animate && (
        <p className="mt-3 text-center text-lg font-bold text-white/85">
          {label}
        </p>
      )}
    </div>
  );
}

/** Why this phone can't send to the board right now (null = it can). */
function sendBlocked(t: Dict, status: Status, sent: boolean): React.ReactNode {
  const T = t.booth;
  if (!status.token) {
    return (
      <>
        <p className="text-center font-bold">{T.needLogin}</p>
        <Link href="/" className="block rounded-xl bg-white py-3 text-center font-bold text-black">
          {t.memory.goJoin}
        </Link>
      </>
    );
  }
  if (!status.photoOpen) return <p className="text-center font-bold text-white/85">{T.sendClosed}</p>;
  if (status.left <= 0 && !sent) return <p className="text-center font-bold text-white/85">{T.sendNone(status.max)}</p>;
  return null;
}

/** Its own page: write a short message, then swipe the photo up to send it to the review queue → the board. */
function SendPage({ final, status, onBack, onSent }: { final: Final; status: Status; onBack: () => void; onSent: () => void }) {
  const t = useT();
  const router = useRouter();
  const T = t.booth;
  const [caption, setCaption] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const controls = useAnimationControls();
  const len = captionLength(caption);

  async function send() {
    if (state !== "idle") return;
    if (len > CAPTION_MAX) {
      controls.start({ y: 0 });
      return setError(T.tooLong(CAPTION_MAX));
    }
    setState("sending");
    setError(null);
    controls.start({ y: "-120vh", rotate: -8, scale: 0.6, transition: { duration: 0.7, ease: "easeIn" } });
    try {
      const thumb = document.createElement("canvas");
      thumb.width = 420;
      thumb.height = Math.round((420 * OUT_H) / OUT_W);
      thumb.getContext("2d")!.drawImage(final.canvas, 0, 0, thumb.width, thumb.height);
      const thumbBlob = await new Promise<Blob | null>((r) => thumb.toBlob(r, "image/jpeg", 0.8));
      if (!thumbBlob) throw new Error("server");
      await uploadPhoto(status.token!, final.file, thumbBlob, cleanCaption(caption));
      setState("sent");
      status.reloadQuota();
      onSent();
      // back to the player's book once the "sent" check has shown for a moment
      setTimeout(() => router.push("/"), 1800);
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      setState("idle");
      controls.start({ y: 0, rotate: 0, scale: 1, transition: { type: "spring", stiffness: 160, damping: 16 } });
      if (code === "photo_limit") {
        status.reloadQuota();
        setError(T.sendNone(status.max));
      } else if (code === "closed") setError(T.sendClosed);
      else if (code === "too_long") setError(T.tooLong(CAPTION_MAX));
      else if (code === "no_team" || code === "unauthorized") setError(T.needLogin);
      else setError(t.photo.failed);
    }
  }

  return (
    <Shell back={false}>
      <p className="text-center text-2xl font-black text-[#f5c542]">{T.send}</p>

      {state === "sent" ? (
        <motion.div className="flex flex-1 flex-col items-center justify-center gap-6 text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-green-500 text-white shadow-[0_0_40px_#22c55e88]">
            <CheckIcon size={56} />
          </span>
          <p className="text-2xl font-black">{T.sent}</p>
          <Link href="/" className="block w-full rounded-2xl bg-white px-5 py-4 text-xl font-bold text-black">
            {T.home}
          </Link>
        </motion.div>
      ) : (
        <>
          <div className="relative flex flex-col items-center">
            {state === "idle" && (
              <motion.div
                className="pointer-events-none mb-2 flex flex-col items-center text-[#f5c542]"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                <SwipeUpIcon />
                <span className="text-sm font-black">{T.swipe}</span>
              </motion.div>
            )}
            <motion.div
              drag={state === "idle" ? "y" : false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.9, bottom: 0.1 }}
              animate={controls}
              onDragEnd={(_, info) => {
                if (info.offset.y < -110 || info.velocity.y < -600) send();
              }}
              className="w-[62%] max-w-[15rem] cursor-grab touch-none active:cursor-grabbing"
              style={STAMP}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
              <img src={final.url} alt="" draggable={false} className="pointer-events-none block w-full" />
            </motion.div>
          </div>

          <p className="text-center text-sm font-bold text-white/85">{T.sendLeft(status.left, status.max)}</p>
          <label className="-mb-3 text-sm font-bold text-white/85">{T.captionLabel}</label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value.split("\n").slice(0, 2).join("\n"))}
            placeholder={T.captionPlaceholder}
            rows={2}
            disabled={state !== "idle"}
            className="w-full resize-none rounded-xl bg-white px-3 py-2 text-lg text-black outline-none"
          />
          <p className={`-mt-4 text-right text-xs ${len > CAPTION_MAX ? "font-bold text-red-300" : "text-white/60"}`}>
            {len} / {CAPTION_MAX}
          </p>
          <ErrorText text={error} />
          {state === "sending" ? (
            <p className="text-center text-lg font-bold">{T.sending}</p>
          ) : (
            <>
              <BigButton onClick={send} disabled={len > CAPTION_MAX} className="bg-[#f5c542]!">
                {T.sendGo}
              </BigButton>
              <BigButton variant="ghost" onClick={onBack}>
                {t.common.back}
              </BigButton>
            </>
          )}
        </>
      )}
    </Shell>
  );
}

function SwipeUpIcon() {
  return (
    <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20V5M6.5 10.5 12 5l5.5 5.5" />
    </svg>
  );
}
