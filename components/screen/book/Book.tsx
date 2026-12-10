"use client";
// จอเวทีแบบหนังสือนิทาน: ทุกหน้า (join → game2) เป็นหน้ากระดาษเต็มจอ เปลี่ยนหน้าด้วยการพลิกหน้าหนังสือ
// สีและท่าทางได้แรงบันดาลใจจาก aardvarkbookclub.com (สีป็อปจัด · พื้นหลังคลื่นโค้ง · ตัวหนังสือหนาดำ · โน้ตลายมือเอียงๆ)
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";

export const BOOK_INK = "#1b1424";
export const HOT = "#ff4fa8";
export const INDIGO = "#3b308f";
/** Text on the (dark) pages: warm white, and sunny yellow for notes / narration. */
export const TEXT = "#fff7e6";
export const NOTE = "#ffd24a";
/** Japanese handwriting font on the stage Mac (Klee), rounded gothic as fallback. */
export const HAND = '"Klee", "Klee One", "Hiragino Maru Gothic ProN", sans-serif';
/** "Note" lettering: Klee was too thin for the projector, so notes use a heavy gothic (still tilted/coloured like notes). */
export const hand = { fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif', fontWeight: 800 } as const;
const HEAVY = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif';

type Chapter = { chapter: string; title: string; narration: string };
export type BookPageSpec = { chapter: Chapter; page: number; paper: string; blob: string; blob2: string };

/** Paper colour + wavy blob colours per chapter (aardvark-like pop palette). */
export const BOOK_PAGES: Record<string, Omit<BookPageSpec, "page">> = {
  // deep versions of the pop palette so the text and the demo stand out (Ford: the light pages were too bright)
  join: { chapter: copy.book.join, paper: "#2b2470", blob: "#3a3192", blob2: "#4c41b8" },
  teams: { chapter: copy.book.teams, paper: "#4f1240", blob: "#6a1a57", blob2: "#8f2176" },
  rules1: { chapter: copy.book.game1, paper: "#0c4a52", blob: "#115e68", blob2: "#167d89" },
  game1: { chapter: copy.book.game1, paper: "#0c4a52", blob: "#115e68", blob2: "#167d89" },
  rules2: { chapter: copy.book.game2, paper: "#2f1f66", blob: "#3e2a84", blob2: "#5338a8" },
  game2: { chapter: copy.book.game2, paper: "#2f1f66", blob: "#3e2a84", blob2: "#5338a8" },
};

/** Soft organic blobs in the corners of the page (the wavy shapes of the reference). */
function Blobs({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
      <motion.path
        d="M0 0 H620 C560 120 700 200 600 320 C500 440 260 380 160 520 C90 620 60 700 0 720 Z"
        fill={a}
        animate={{ d: [
          "M0 0 H620 C560 120 700 200 600 320 C500 440 260 380 160 520 C90 620 60 700 0 720 Z",
          "M0 0 H660 C600 140 640 240 560 340 C470 450 300 420 190 540 C110 630 70 690 0 740 Z",
          "M0 0 H620 C560 120 700 200 600 320 C500 440 260 380 160 520 C90 620 60 700 0 720 Z",
        ] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.path
        d="M1600 900 H900 C980 800 880 700 1000 620 C1120 540 1320 600 1420 480 C1500 380 1540 300 1600 280 Z"
        fill={b}
        opacity={0.55}
        animate={{ d: [
          "M1600 900 H900 C980 800 880 700 1000 620 C1120 540 1320 600 1420 480 C1500 380 1540 300 1600 280 Z",
          "M1600 900 H860 C950 780 900 680 1030 600 C1150 520 1300 580 1400 450 C1490 350 1530 280 1600 250 Z",
          "M1600 900 H900 C980 800 880 700 1000 620 C1120 540 1320 600 1420 480 C1500 380 1540 300 1600 280 Z",
        ] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

/** One full-screen storybook page: chapter + title + a handwritten narration line, page number, curled corner. */
export function BookPage({ spec, children, header = true }: { spec: BookPageSpec; children: ReactNode; header?: boolean }) {
  const { chapter } = spec;
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: spec.paper, color: TEXT, ["--page" as string]: spec.paper } as CSSProperties}
    >
      <Blobs a={spec.blob} b={spec.blob2} />
      {/* paper grain */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.25] mix-blend-screen"
        style={{ backgroundImage: "radial-gradient(#ffffff22 0.06vw, transparent 0.07vw)", backgroundSize: "0.5vw 0.5vw" }}
      />
      {/* binding: shadow at the left edge, stacked page edges at the right */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[4vw] bg-gradient-to-r from-black/25 to-transparent" />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-[0.9vw]"
        style={{ background: "repeating-linear-gradient(90deg, #ffffff 0 0.12vw, #d9d2c3 0.12vw 0.18vw)" }}
      />
      <div className="relative flex h-full flex-col px-[5vw] pb-[5vh] pt-[4vh]">
        {header && (
          <header className="mb-[1vh]">
            <p className="inline-block -rotate-3 text-[2.2vw] font-bold" style={{ ...hand, color: HOT }}>
              {chapter.chapter}
            </p>
            <h1 className="text-[4.2vw] font-black leading-[1.05] tracking-tight [&_rt]:text-[0.35em]" style={{ fontFamily: HEAVY }}>
              <Furi text={chapter.title} />
            </h1>
            <p className="mt-[0.6vh] text-[2.2vw]" style={{ ...hand, color: NOTE }}>
              <Furi text={chapter.narration} />
            </p>
          </header>
        )}
        <div className="relative min-h-0 flex-1">{children}</div>
      </div>
      {/* page number + curled corner */}
      <p className="absolute bottom-[2.2vh] right-[6vw] text-[2vw]" style={{ ...hand, color: NOTE }}>
        {copy.book.page(spec.page)}
      </p>
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-[7vw] w-[7vw]"
        style={{ background: `linear-gradient(135deg, transparent 50%, #00000033 50%, #fffaf0 56%, #e8dfcc 100%)` }}
      />
    </div>
  );
}

/**
 * Page turn: the old page lifts at its right edge and swings over to the left (pinned at the spine),
 * revealing the new page underneath. `pageKey` changes → turn.
 */
export function PageTurner({ pageKey, children }: { pageKey: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 [perspective:2400px]">
      <AnimatePresence initial={false}>
        <motion.div
          key={pageKey}
          className="absolute inset-0 [backface-visibility:hidden] [transform-style:preserve-3d]"
          style={{ transformOrigin: "0% 50%" }}
          initial={{ zIndex: 1 }}
          animate={{ zIndex: 1, rotateY: 0 }}
          exit={{ zIndex: 30, rotateY: -112, transition: { duration: 1.05, ease: [0.5, 0, 0.25, 1] } }}
        >
          {children}
          {/* the page darkens as it lifts */}
          <motion.div
            className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/40 via-black/10 to-transparent"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 1, transition: { duration: 1 } }}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
