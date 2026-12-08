"use client";
import { useEffect, useState } from "react";
import { CreditsView, type CreditPhoto } from "@/components/screen/credits/CreditsView";
import type { ScreenPlayer } from "@/lib/types";

/**
 * Preview the end credits without touching game_state.
 *   /screen/credits-test            → real players + real approved photos
 *   /screen/credits-test?demo=150   → 150 fake names + fake photos (nothing from the database)
 *   &speed=5                        → roll 5× faster
 *   &photos=20                      → with demo: how many fake photos (default 1.5 × names)
 *   ?finale=1                       → only the last page (photo wall + Merry Christmas)
 * Press R to restart.
 */
export default function CreditsTest() {
  const [data, setData] = useState<{ players: ScreenPlayer[]; photos?: CreditPhoto[] } | null>(null);
  const [run, setRun] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [finale, setFinale] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const demo = Number(q.get("demo"));
    /* eslint-disable react-hooks/set-state-in-effect -- read the URL once on mount */
    setSpeed(Number(q.get("speed")) || 1);
    setFinale(q.get("finale") === "1");
    if (demo > 0) {
      const n = q.get("photos");
      setData({ players: fakePlayers(demo), photos: fakePhotos(n !== null ? Number(n) : Math.round(demo * 1.5)) });
    } else {
      fetch("/api/screen", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setData({ players: d.players }));
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    const onKey = (e: KeyboardEvent) => e.key === "r" && setRun((n) => n + 1);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="fixed inset-0 bg-[#07070c] text-white select-none">
      {data && <CreditsView key={run} players={data.players} photos={data.photos} speed={speed} startAtFinale={finale} />}
    </div>
  );
}

const FIRST = ["Anh", "Bao", "Chen", "Dewi", "Eka", "Fatima", "Gia", "Hoa", "Ivan", "Jun", "Kiet", "Lan", "Minh", "Nam", "Oyun", "Phuc", "Quan", "Rin", "Sari", "Tuan"];
const LAST = ["Nguyen", "Tran", "Le", "Wang", "Li", "Sharma", "Bayar", "Putri", "Kim", "Pham"];

function fakePlayers(n: number): ScreenPlayer[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
    room: "ABCDEF"[i % 6] as ScreenPlayer["room"],
    team_id: (i % 4) + 1,
    created_at: "",
  }));
}

function fakePhotos(n: number): CreditPhoto[] {
  const emoji = ["🎄", "🎅", "⛄", "🎁", "⭐", "🦌", "🔔", "🍰", "📸", "🎉"];
  return Array.from({ length: n }, (_, i) => {
    const h = (i * 47) % 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},70%,55%)"/><stop offset="1" stop-color="hsl(${(h + 60) % 360},70%,30%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><text x="200" y="190" font-size="140" text-anchor="middle">${emoji[i % emoji.length]}</text></svg>`;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return { id: `ph${i}`, url, team_id: (i % 4) + 1 };
  });
}
