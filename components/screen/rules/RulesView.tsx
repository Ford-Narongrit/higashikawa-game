"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Furi } from "@/components/Furi";
import { copy } from "@/lib/copy";
import { CHAIR_SCENES } from "./ChairScenes";
import { GESTURE_SCENES } from "./GestureScenes";

const GAMES = {
  rules1: { text: copy.rules.game1, scenes: CHAIR_SCENES, accent: "#f97316" },
  rules2: { text: copy.rules.game2, scenes: GESTURE_SCENES, accent: "#fb923c" },
} as const;

export type RulesGame = keyof typeof GAMES;

/** Full-screen animated rules explainer. Ford moves between steps from /admin. */
export function RulesView({ game, step }: { game: RulesGame; step: number }) {
  const { text, scenes, accent } = GAMES[game];
  const i = Math.max(0, Math.min(step, text.steps.length - 1));
  const Scene = scenes[i];
  const s = text.steps[i];

  return (
    <div className="flex h-full flex-col px-[4vw] pt-[3vh] pb-[2vh]">
      <header className="flex items-center justify-between">
        <h1 className="text-[3vw] font-black" style={{ color: accent }}>
          <Furi text={text.title} />
        </h1>
        <div className="flex items-center gap-[0.8vw]">
          {text.steps.map((_, k) => (
            <span
              key={k}
              className="h-[1.4vw] w-[1.4vw] rounded-full transition-all"
              style={{ background: k === i ? accent : k < i ? "#71717a" : "#3f3f46", transform: k === i ? "scale(1.3)" : "" }}
            />
          ))}
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${game}-${i}`}
          className="flex min-h-0 flex-1 flex-col"
          initial={{ opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -60 }}
          transition={{ duration: 0.35 }}
        >
          <div className="mt-[2vh] flex items-start gap-[1.5vw]">
            <span
              className="flex h-[6vw] w-[6vw] shrink-0 items-center justify-center rounded-full text-[3.4vw] font-black text-black"
              style={{ background: accent }}
            >
              {i + 1}
            </span>
            <div className="leading-[1.5]">
              <p className="text-[3.9vw] font-black text-balance [&_rt]:text-[0.4em]">
                <Furi text={s.main} />
              </p>
              <p className="text-[2.6vw] font-bold text-balance text-zinc-300 [&_rt]:text-[0.45em]">
                <Furi text={s.sub} />
              </p>
            </div>
          </div>
          <div className="min-h-0 flex-1 py-[2vh]">
            <Scene />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
