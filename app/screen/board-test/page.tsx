"use client";
import { useEffect, useState } from "react";
import { BoardStage } from "@/components/screen/board/BoardView";
import type { BoardNote } from "@/lib/types";

const SAMPLES = [
  "メリークリスマス！🎄",
  "ひがしかわ だいすき",
  "Merry Christmas everyone!",
  "にほんごの べんきょう がんばります！",
  "ありがとう せんせい",
  "♥チーム がんばれ〜！！",
  "雪がきれい❄️",
  "Feliz Navidad 🎅",
  "みんなと あえて うれしい\nまた あそぼうね",
  "いすとりゲーム たのしかった！ぜったい かつ！",
  "🍰🍗🎁",
  "Chúc mừng Giáng sinh!",
];

const sample = (id: number): BoardNote => ({
  id,
  body: SAMPLES[id % SAMPLES.length],
  color: id % 6,
  tilt: ((id * 7) % 11) - 5,
  created_at: new Date(Date.now() - (1000 - id) * 60_000).toISOString(),
});

/**
 * Preview the stage message board without the database: /screen/board-test?n=20
 * N = a new note arrives (spotlight) · H = hide the newest · 0 = empty board
 */
export default function BoardTest() {
  const [notes, setNotes] = useState<BoardNote[] | null>(null);
  useEffect(() => {
    const n = Number(new URLSearchParams(location.search).get("n") ?? 20);
    let next = n;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setNotes(Array.from({ length: n }, (_, i) => sample(n - 1 - i)));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n") setNotes((ns) => [sample(next++), ...(ns ?? [])]);
      if (e.key === "h") setNotes((ns) => ns?.slice(1) ?? ns);
      if (e.key === "0") setNotes([]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#07070c] text-white">
      <BoardStage notes={notes} total={notes?.length ?? 0} />
    </div>
  );
}
