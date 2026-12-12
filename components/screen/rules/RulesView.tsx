"use client";
import { motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import { CHAIR_SCENES } from "./ChairScenes";
import { GESTURE_SCENES } from "./GestureScenes";
import { HOWTO_SCENES } from "../howto/HowtoScenes";
import { BOOK_INK, hand, HOT, INDIGO, NOTE } from "../book/Book";

const GAMES = {
  rules1: { text: copy.rules.game1, scenes: CHAIR_SCENES, accent: HOT },
  rules2: { text: copy.rules.game2, scenes: GESTURE_SCENES, accent: HOT },
  howto: { text: copy.howto, scenes: HOWTO_SCENES, accent: HOT },
} as const;

export type RulesGame = keyof typeof GAMES;

/** Full-screen animated rules explainer. Ford moves between steps from /admin. */
export function RulesView({ game, step }: { game: RulesGame; step: number }) {
  const { text, scenes } = GAMES[game];
  const i = Math.max(0, Math.min(step, text.steps.length - 1));
  const Scene = scenes[i];
  const s = text.steps[i];

  return (
    <div className="relative flex h-full flex-col">
      {/* progress: little cards along the top right */}
      <div className="absolute -top-[13vh] right-0 flex items-center gap-[0.6vw]">
        {text.steps.map((_, k) => (
          <span
            key={k}
            className="h-[2.2vw] w-[1.6vw] rounded-[0.3vw] border-[0.18vw]"
            style={{ borderColor: BOOK_INK, background: k === i ? HOT : k < i ? INDIGO : "#ffffff", rotate: `${((k % 3) - 1) * 6}deg` }}
          />
        ))}
      </div>
      <div className="flex items-start gap-[1.5vw]">
        {/* step number on a hot-pink sticker */}
        <motion.span
          initial={{ scale: 0.3, rotate: -40 }}
          animate={{ scale: 1, rotate: -8 }}
          transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.5 }}
          className="flex h-[6vw] w-[6vw] shrink-0 items-center justify-center rounded-full border-[0.25vw] text-[3.4vw] font-black text-white"
          style={{ background: HOT, borderColor: BOOK_INK, boxShadow: `0.4vw 0.4vw 0 ${BOOK_INK}` }}
        >
          {i + 1}
        </motion.span>
        <div className="leading-[1.45]">
          <p className="text-[3.5vw] font-black text-balance [&_rt]:text-[0.4em]">
            <Furi text={s.main} />
          </p>
          <p className="text-[2.4vw] text-balance [&_rt]:text-[0.45em]" style={{ ...hand, color: NOTE }}>
            <Furi text={s.sub} />
          </p>
        </div>
      </div>
      <div className="min-h-0 flex-1 py-[1vh]">
        <Scene />
      </div>
    </div>
  );
}
