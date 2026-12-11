"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Collage, LinenBoard, NotePaper } from "@/components/memory/Collage";
import { copy } from "@/lib/copy";
import { layoutBoards, mergeItems, STAGE_GRID, type MemoryItem, type MemoryPhoto } from "@/lib/memory";
import type { BoardNote } from "@/lib/types";
import { useBoardNotes } from "@/lib/useBoardNotes";
import { useMemoryPhotos } from "@/lib/useMemoryPhotos";
import { GOLD, WonderlandBackdrop } from "../leaderboard/Wonderland";

const ADVANCE_MS = 14_000;
const SPOTLIGHT_MS = 3_000;
/** The board area below the title: 92vw × 83vh on a 16:9 screen. */
const BOARD_ASPECT = (0.92 * 16) / (0.83 * 9);

/** Stage view 'board': the memory board — approved photos + sticky notes, several boards shown like a gallery. */
export function BoardView() {
  const { notes } = useBoardNotes({ limit: 2000 });
  const { photos } = useMemoryPhotos("/api/screen/photos?full=1");
  return <BoardStage notes={notes} photos={photos} />;
}

/** Fed with data directly by /screen/board-test. */
export function BoardStage({ notes, photos }: { notes: BoardNote[] | null; photos: MemoryPhoto[] | null }) {
  const items = useMemo(() => mergeItems(notes ?? [], photos ?? []), [notes, photos]);
  const boards = useMemo(() => layoutBoards(items, STAGE_GRID, BOARD_ASPECT), [items]);
  const loaded = notes !== null && photos !== null;
  const spotlight = useSpotlight(loaded ? items : null);
  const [index, setIndex] = useState(0);
  const [visit, setVisit] = useState(0);
  const count = boards.length;
  const shown = count ? Math.min(index, count - 1) : 0;

  const go = (i: number) => {
    if (!count) return;
    setIndex(((i % count) + count) % count);
    setVisit((v) => v + 1);
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  // gallery: next board every ADVANCE_MS (paused while a new item is spotlighted)
  useEffect(() => {
    if (count < 2 || spotlight) return;
    const id = setTimeout(() => goRef.current(shown + 1), ADVANCE_MS);
    return () => clearTimeout(id);
  }, [count, shown, visit, spotlight]);

  // after a spotlight, show the newest board, where the item was just pinned
  const lastSpot = useRef<string | null>(null);
  useEffect(() => {
    if (spotlight) lastSpot.current = spotlight.key;
    else if (lastSpot.current && count) {
      lastSpot.current = null;
      goRef.current(count - 1);
    }
  }, [spotlight, count]);

  // ← → for Ford on the stage laptop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goRef.current(shown + 1);
      if (e.key === "ArrowLeft") goRef.current(shown - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  return (
    <div className="absolute inset-0">
      <WonderlandBackdrop floor={false} moon={false} />
      <header className="absolute inset-x-0 top-[2.6vh] flex items-baseline justify-center gap-[2vw]">
        <h1 className="text-[3.4vw] font-black" style={{ color: GOLD, textShadow: "0 0.3vw 0 #0006" }}>
          📌 {copy.screen.board.title}
        </h1>
        <span className="text-[1.9vw] font-bold text-white/85">{copy.screen.board.sub}</span>
        <span className="rounded-full bg-white/15 px-[1vw] text-[1.8vw] font-black tabular-nums text-white">
          📷 {photos?.length ?? 0}　📝 {notes?.length ?? 0}
        </span>
      </header>

      <div className="absolute bottom-[4vh] left-[4vw] right-[4vw] top-[13vh] overflow-hidden">
        {loaded && count === 0 && (
          <LinenBoard className="h-full w-full">
            <p className="flex h-full items-center justify-center text-[2.6vw] font-black text-[#5b4d3c]">
              {copy.screen.board.empty}
            </p>
          </LinenBoard>
        )}
        <div
          className="flex h-full transition-transform duration-[1200ms] ease-in-out"
          style={{ transform: `translateX(-${shown * 100}%)` }}
        >
          {boards.map((placed, i) => (
            <div key={i} className="h-full w-full shrink-0 px-[0.6vw]">
              {/* only the boards next to the one on screen are rendered */}
              {Math.abs(i - shown) <= 1 && (
                <LinenBoard className="h-full w-full">
                  <Collage key={i === shown ? `on-${visit}` : "off"} placed={placed} drop={i === shown} />
                </LinenBoard>
              )}
            </div>
          ))}
        </div>
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-[1vh] flex items-center justify-center gap-[0.6vw]">
          {boards.map((_, i) => (
            <span
              key={i}
              className={`h-[0.8vw] rounded-full transition-all ${i === shown ? "w-[2.4vw] bg-white" : "w-[0.8vw] bg-white/35"}`}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {spotlight && (
          <motion.div
            key={spotlight.key}
            className="absolute inset-0 z-[200] flex items-center justify-center bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="@container"
              style={{ width: spotlight.kind === "photo" ? "40vw" : "28vw" }}
              initial={{ scale: 0.2, y: "-60vh", rotate: -25 }}
              animate={{ scale: 1, y: 0, rotate: -2 }}
              exit={{ scale: 0.25, opacity: 0 }}
              transition={{ type: "spring", stiffness: 150, damping: 15 }}
            >
              {spotlight.kind === "photo" ? (
                <div className="bg-white p-[1.2vw] shadow-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
                  <img src={spotlight.photo.full ?? spotlight.photo.url} alt="" className="max-h-[62vh] w-full object-contain" />
                </div>
              ) : (
                <NotePaper note={spotlight.note} w={100} />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Items that arrive while the board is up are shown big one at a time (queued, at most 4 waiting). */
function useSpotlight(items: MemoryItem[] | null): MemoryItem | null {
  const seen = useRef<Set<string> | null>(null);
  const [queue, setQueue] = useState<MemoryItem[]>([]);

  useEffect(() => {
    if (!items) return;
    if (!seen.current) {
      seen.current = new Set(items.map((i) => i.key)); // what was already there isn't "new"
      return;
    }
    const fresh = items.filter((i) => !seen.current!.has(i.key));
    if (!fresh.length) return;
    fresh.forEach((i) => seen.current!.add(i.key));
    setQueue((q) => [...q, ...fresh].slice(-4));
  }, [items]);

  const head = queue[0] ?? null;
  useEffect(() => {
    if (!head) return;
    const id = setTimeout(() => setQueue((q) => q.slice(1)), SPOTLIGHT_MS);
    return () => clearTimeout(id);
  }, [head]);

  // hidden by the admin while waiting → skip it
  if (head && items && !items.some((i) => i.key === head.key)) return null;
  return head;
}
