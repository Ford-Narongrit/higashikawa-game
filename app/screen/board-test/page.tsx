"use client";
import { useEffect, useState } from "react";
import { BoardStage } from "@/components/screen/board/BoardView";
import type { MemoryPhoto } from "@/lib/memory";

const CAPTIONS = [
  "メリークリスマス！🎄",
  "ひがしかわ だいすき",
  "Merry Christmas everyone!",
  null,
  "にほんごの べんきょう がんばります！",
  "♥チーム がんばれ〜！！",
  null,
  "みんなと あえて うれしい\nまた あそぼうね",
  "いすとりゲーム たのしかった！ぜったい かつ！",
  "🍰🍗🎁",
  "Chúc mừng Giáng sinh!",
  "ゆきが きれい ❄️",
];
const SCENES = ["🎄", "⛄", "🎅", "🦌", "🎁", "❄️", "🍰", "🔔", "🧦", "⭐"];
const SKIES = ["#7aa7d9", "#e8a87c", "#85cdca", "#c38d9e", "#41b3a3", "#e27d60", "#8d8741", "#659dbd", "#bc986a", "#fbeec1"];

/** A stand-in booth print (L-size, portrait): coloured sky, snowy ground and a big emoji. */
function fakePhoto(i: number): string {
  const [w, h] = [356, 508];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${SKIES[i % SKIES.length]}"/><rect y="${h * 0.7}" width="100%" height="${h * 0.3}" fill="#f4f4f4"/><text x="50%" y="55%" font-size="${w * 0.45}" text-anchor="middle" dominant-baseline="middle">${SCENES[i % SCENES.length]}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const at = (i: number) => new Date(Date.UTC(2026, 11, 25, 1, 0) + i * 60_000).toISOString();
const photo = (i: number): MemoryPhoto => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
  url: fakePhoto(i),
  full: fakePhoto(i),
  caption: CAPTIONS[i % CAPTIONS.length],
  at: at(i),
});

/**
 * Preview the stage memory board without the database: /screen/board-test?p=40
 * P = new photo (spotlight) · H = reject the newest photo · ← → = change board · 0 = empty
 */
export default function BoardTest() {
  const [photos, setPhotos] = useState<MemoryPhoto[] | null>(null);
  useEffect(() => {
    const p = Number(new URLSearchParams(location.search).get("p") ?? 40);
    let next = p;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setPhotos(Array.from({ length: p }, (_, i) => photo(i)));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "p") setPhotos((ps) => [...(ps ?? []), { ...photo(next++), at: new Date().toISOString() }]);
      if (e.key === "h") setPhotos((ps) => ps?.slice(0, -1) ?? ps);
      if (e.key === "0") setPhotos([]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#07070c] text-white">
      <BoardStage photos={photos} />
    </div>
  );
}
