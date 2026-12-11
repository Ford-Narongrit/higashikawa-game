"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { copy } from "@/lib/copy";
import { NOTE_COLORS, NOTE_INK } from "@/lib/notes";
import type { BoardNote } from "@/lib/types";
import { useBoardNotes } from "@/lib/useBoardNotes";
import { GOLD, WonderlandBackdrop } from "../leaderboard/Wonderland";

const COLS = 7;
const ROWS = 4;
const SPOTLIGHT_MS = 2600;

/** Stage view 'board': everyone's sticky notes on a cork board; each new note is shown big first. */
export function BoardView() {
  const { notes, total } = useBoardNotes({ limit: COLS * ROWS });
  return <BoardStage notes={notes} total={total} />;
}

/** The board itself, fed with notes (newest first); /screen/board-test feeds it sample notes. */
export function BoardStage({ notes: all, total }: { notes: BoardNote[] | null; total: number }) {
  const notes = all?.slice(0, COLS * ROWS) ?? null;
  const spotlight = useSpotlight(notes);

  return (
    <div className="absolute inset-0">
      <WonderlandBackdrop floor={false} moon={false} />
      <header className="absolute inset-x-0 top-[3vh] flex items-baseline justify-center gap-[2vw]">
        <h1 className="text-[3.6vw] font-black" style={{ color: GOLD, textShadow: "0 0.3vw 0 #0006" }}>
          📝 {copy.screen.board.title}
        </h1>
        <span className="text-[2vw] font-bold text-white/85">{copy.screen.board.sub}</span>
        <span className="rounded-full bg-white/15 px-[1vw] text-[2vw] font-black tabular-nums text-white">
          {copy.screen.board.count(total)}
        </span>
      </header>

      {/* cork board in a wooden frame */}
      <div
        className="absolute bottom-[4vh] left-[4vw] right-[4vw] top-[13vh] rounded-[1vw] border-[0.9vw] p-[1.6vw] shadow-2xl"
        style={{
          borderColor: "#6b4224",
          background: "radial-gradient(#00000022 1px, transparent 1.6px) 0 0 / 0.7vw 0.7vw, radial-gradient(#ffffff18 1px, transparent 1.6px) 0.35vw 0.35vw / 0.7vw 0.7vw, #b07d4f",
          boxShadow: "inset 0 0 3vw #0007, 0 1.5vw 3vw #0008",
        }}
      >
        {notes && notes.length === 0 && (
          <p className="flex h-full items-center justify-center text-[2.6vw] font-black text-white/90 drop-shadow">
            {copy.screen.board.empty}
          </p>
        )}
        <ul
          className="grid h-full gap-[1.4vw]"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }}
        >
          <AnimatePresence initial={false}>
            {notes?.map((n) => (
              <motion.li
                key={n.id}
                layout
                initial={{ opacity: 0, scale: 0.3 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.4 }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="min-h-0"
              >
                <Sticky note={n} size={1} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>

      <AnimatePresence>
        {spotlight && (
          <motion.div
            key={spotlight.id}
            className="absolute inset-0 z-10 flex items-center justify-center bg-black/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="h-[46vh] w-[30vw]"
              initial={{ scale: 0.2, y: "-60vh", rotate: -30 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              exit={{ scale: 0.25, opacity: 0 }}
              transition={{ type: "spring", stiffness: 160, damping: 15 }}
            >
              <Sticky note={spotlight} size={2.6} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Sticky({ note, size }: { note: BoardNote; size: number }) {
  const len = [...note.body].length;
  // shrink long notes so all 40 characters fit the square
  const font = (len <= 8 ? 1.8 : len <= 16 ? 1.5 : len <= 28 ? 1.25 : 1.05) * size;
  return (
    <div
      className="relative flex h-full w-full items-center justify-center p-[0.8vw] pt-[1.4vw] text-center"
      style={{
        background: NOTE_COLORS[note.color] ?? NOTE_COLORS[0],
        color: NOTE_INK,
        rotate: `${note.tilt}deg`,
        boxShadow: "0.3vw 0.5vw 0.8vw #0006",
        fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif',
      }}
    >
      <span
        className="absolute left-1/2 top-[0.4vw] -translate-x-1/2 rounded-full"
        style={{ width: `${0.9 * size}vw`, height: `${0.9 * size}vw`, background: "radial-gradient(circle at 35% 35%, #ff8a8a, #c81e1e)", boxShadow: "0 0.15vw 0.2vw #0007" }}
      />
      <p
        className="line-clamp-6 whitespace-pre-line font-extrabold leading-tight [overflow-wrap:anywhere] [text-wrap:balance] [word-break:keep-all]"
        style={{ fontSize: `${font}vw` }}
      >
        {note.body}
      </p>
    </div>
  );
}

/** Notes that arrive while the board is up are shown big one at a time (queued, never overlapping). */
function useSpotlight(notes: BoardNote[] | null): BoardNote | null {
  const seen = useRef<Set<number> | null>(null);
  const [queue, setQueue] = useState<BoardNote[]>([]);

  useEffect(() => {
    if (!notes) return;
    if (!seen.current) {
      seen.current = new Set(notes.map((n) => n.id)); // what was already there isn't "new"
      return;
    }
    const fresh = notes.filter((n) => !seen.current!.has(n.id)).reverse(); // oldest first
    if (!fresh.length) return;
    fresh.forEach((n) => seen.current!.add(n.id));
    // a long queue would hold the board for minutes: only spotlight the latest few
    setQueue((q) => [...q, ...fresh].slice(-4));
  }, [notes]);

  const head = queue[0] ?? null;
  useEffect(() => {
    if (!head) return;
    const id = setTimeout(() => setQueue((q) => q.slice(1)), SPOTLIGHT_MS);
    return () => clearTimeout(id);
  }, [head]);

  // a note hidden by the admin while queued must not be spotlighted
  if (head && notes && !notes.some((n) => n.id === head.id)) return null;
  return head;
}
