"use client";
import { useEffect, useState } from "react";
import { RulesView, type RulesGame } from "@/components/screen/rules/RulesView";

/**
 * Preview the rules explainer without touching game_state: /screen/rules-test?game=rules2&step=3
 * ← → change step, 1 / 2 switch game.
 */
export default function RulesTest() {
  const [game, setGame] = useState<RulesGame>("rules1");
  const [step, setStep] = useState(0);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- read the URL once on mount */
    if (q.get("game") === "rules2") setGame("rules2");
    setStep(Number(q.get("step")) || 0);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setStep((s) => Math.min(s + 1, 6));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(s - 1, 0));
      if (e.key === "1" || e.key === "2") {
        setGame(e.key === "1" ? "rules1" : "rules2");
        setStep(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#07070c] text-white select-none">
      <RulesView game={game} step={step} />
    </div>
  );
}
