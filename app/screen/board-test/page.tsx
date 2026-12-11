"use client";
import { useEffect, useState } from "react";
import { BoardStage } from "@/components/screen/board/BoardView";
import type { MemoryPhoto } from "@/lib/memory";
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
const SCENES = ["🎄", "⛄", "🎅", "🦌", "🎁", "❄️", "🍰", "🔔", "🧦", "⭐"];
const SKIES = ["#7aa7d9", "#e8a87c", "#85cdca", "#c38d9e", "#41b3a3", "#e27d60", "#8d8741", "#659dbd", "#bc986a", "#fbeec1"];

/** A stand-in "photo": coloured sky, snowy ground and a big emoji, some portrait. */
function fakePhoto(i: number): string {
  const portrait = i % 4 === 1;
  const [w, h] = portrait ? [300, 400] : [400, 300];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${SKIES[i % SKIES.length]}"/><rect y="${h * 0.7}" width="100%" height="${h * 0.3}" fill="#f4f4f4"/><text x="50%" y="58%" font-size="${w * 0.4}" text-anchor="middle" dominant-baseline="middle">${SCENES[i % SCENES.length]}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const at = (i: number) => new Date(Date.UTC(2026, 11, 25, 1, 0) + i * 60_000).toISOString();
const note = (id: number): BoardNote => ({ id, body: SAMPLES[id % SAMPLES.length], color: id % 6, tilt: 0, created_at: at(id * 2) });
const photo = (i: number): MemoryPhoto => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, url: fakePhoto(i), full: fakePhoto(i), at: at(i * 2 + 1) });

/**
 * Preview the stage memory board without the database: /screen/board-test?n=30&p=40
 * N = new note · P = new photo (spotlight) · H = hide the newest note · ← → = change board · 0 = empty
 */
export default function BoardTest() {
  const [notes, setNotes] = useState<BoardNote[] | null>(null);
  const [photos, setPhotos] = useState<MemoryPhoto[] | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const n = Number(q.get("n") ?? 30);
    const p = Number(q.get("p") ?? 40);
    let nextN = n;
    let nextP = p;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setNotes(Array.from({ length: n }, (_, i) => note(n - 1 - i)));
    setPhotos(Array.from({ length: p }, (_, i) => photo(i)));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n") setNotes((ns) => [{ ...note(nextN), created_at: new Date().toISOString(), id: nextN++ }, ...(ns ?? [])]);
      if (e.key === "p") setPhotos((ps) => [...(ps ?? []), { ...photo(nextP++), at: new Date().toISOString() }]);
      if (e.key === "h") setNotes((ns) => ns?.slice(1) ?? ns);
      if (e.key === "0") {
        setNotes([]);
        setPhotos([]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#07070c] text-white">
      <BoardStage notes={notes} photos={photos} />
    </div>
  );
}
