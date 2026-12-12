"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CAPTION_FONT, Collage, LinenBoard } from "@/components/memory/Collage";
import { BigButton, Screen } from "@/components/player/ui";
import { LangSwitcher } from "@/components/player/LangSwitcher";
import { SaveIcon } from "@/components/player/icons";
import { useT } from "@/lib/i18n/useLang";
import { layoutBoards, PHONE_GRID, sortPhotos, type MemoryPhoto } from "@/lib/memory";
import { loadToken } from "@/lib/token";
import { useMemoryPhotos } from "@/lib/useMemoryPhotos";

const PHONE_ASPECT = 3 / 4;

/** /board: the memory board on a phone (participants only). Newest board first; tap a photo to view and save it. */
export function MemoryApp() {
  const t = useT();
  const T = t.memory;
  const [token, setToken] = useState<string | null | undefined>(undefined);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
  useEffect(() => setToken(loadToken()), []);

  return (
    <div
      className="min-h-dvh text-white"
      style={{ background: "radial-gradient(120% 60% at 50% 0%, #3b2a6b 0%, #231a47 50%, #120d26 100%)" }}
    >
      <LangSwitcher />
      <Screen>
        <header className="flex items-center justify-between pt-10">
          <Link href="/" className="text-lg font-bold text-white/80 underline underline-offset-4">
            {t.common.back}
          </Link>
          <h1 className="text-xl font-black text-[#f5c542]">{T.title}</h1>
          <span className="w-12" />
        </header>
        {token === null && (
          <div className="flex flex-col gap-4 py-12 text-center">
            <p className="text-xl font-bold">{T.loginFirst}</p>
            <Link href="/" className="rounded-2xl bg-white py-4 text-xl font-bold text-black">
              {T.goJoin}
            </Link>
          </div>
        )}
        {token && <Boards token={token} />}
      </Screen>
    </div>
  );
}

function Boards({ token }: { token: string }) {
  const t = useT();
  const T = t.memory;
  const auth = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);
  const { photos } = useMemoryPhotos("/api/memories", auth);
  const [open, setOpen] = useState<MemoryPhoto | null>(null);

  const boards = useMemo(
    () => layoutBoards(sortPhotos(photos ?? []), PHONE_GRID, PHONE_ASPECT).reverse(), // newest first
    [photos],
  );

  if (!photos) return <p className="py-12 text-center text-white/70">{t.common.loading}</p>;
  if (!boards.length) return <p className="py-12 text-center text-lg text-white/80">{T.empty}</p>;

  return (
    <>
      <p className="-mt-2 text-center text-sm text-white/75">
        {T.tapHint}
      </p>
      {boards.map((placed, i) => (
        <section key={boards.length - i}>
          <p className="mb-1 text-right text-xs font-bold text-white/60">{T.board(boards.length - i, boards.length)}</p>
          <LinenBoard className="aspect-[3/4] w-full rounded-sm">
            <Collage placed={placed} onPhoto={setOpen} />
          </LinenBoard>
        </section>
      ))}
      <AnimatePresence>{open && <Lightbox photo={open} token={token} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}

/** Full-size photo with a save button (share sheet → 写真に保存; otherwise a download / long-press). */
function Lightbox({ photo, token, onClose }: { photo: MemoryPhoto; token: string; onClose: () => void }) {
  const t = useT();
  const T = t.memory;
  const [full, setFull] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/memories/${photo.id}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        if (!res.ok) return;
        const { url } = await res.json();
        if (!alive) return;
        setFull(url);
        // fetch the bytes now: the share sheet must open straight from the tap, with no await before it
        const blob = await (await fetch(url)).blob();
        if (alive) setFile(new File([blob], `higashikawa-${photo.id.slice(0, 8)}.jpg`, { type: blob.type || "image/jpeg" }));
      } catch {
        // the thumbnail stays on screen; long-press still works
      }
    })();
    return () => {
      alive = false;
    };
  }, [photo.id, token]);

  async function save() {
    if (file && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = file ? URL.createObjectURL(file) : (full ?? photo.url);
    a.download = file?.name ?? "higashikawa.jpg";
    a.target = "_blank";
    a.click();
  }

  return (
    <motion.div
      className="fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-4 bg-black/90 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.8, rotate: -4 }}
        animate={{ scale: 1, rotate: 0 }}
        className="bg-white p-2 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL; a real <img> so long-press → save works */}
        <img src={full ?? photo.url} alt="" className="max-h-[62dvh] max-w-[88vw] object-contain" />
        {photo.caption && (
          <p className="max-w-[80vw] whitespace-pre-line py-2 text-center text-lg leading-tight text-[#3a2f28]" style={{ fontFamily: CAPTION_FONT }}>
            {photo.caption}
          </p>
        )}
      </motion.div>
      <div className="flex w-full max-w-sm flex-col gap-2" onClick={(e) => e.stopPropagation()}>
        <BigButton onClick={save} disabled={!full}>
          <span className="flex items-center justify-center gap-2">
            <SaveIcon size={24} /> {full ? T.save : t.common.loading}
          </span>
        </BigButton>
        <p className="text-center text-sm text-white/70">{T.saveHint}</p>
        <BigButton variant="ghost" onClick={onClose}>
          ✕ {t.common.close}
        </BigButton>
      </div>
    </motion.div>
  );
}
