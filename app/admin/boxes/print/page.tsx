"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { useAdminCopy } from "@/lib/admin-lang";

/**
 * Box codes printed as a full poker deck (52 cards, ♠♥♦♣ × A–K, 63×88 mm, 9 per A4 sheet).
 * Codes are sorted, then dealt in deck order; a 53rd code starts a second deck.
 * ?since=ISO prints one batch, ?unused=1 all unused codes.
 */

/** Suit shapes as paths (100×100) so every printer/font draws them the same. */
const SUIT_PATHS = [
  // ♠
  "M50 4C36 24 6 38 6 60c0 14 11 22 23 22 9 0 16-4 19-10-1 11-6 19-15 24h34c-9-5-14-13-15-24 3 6 10 10 19 10 12 0 23-8 23-22C94 38 64 24 50 4Z",
  // ♥
  "M50 90C22 68 5 52 5 31 5 16 16 6 30 6c9 0 16 5 20 13 4-8 11-13 20-13 14 0 25 10 25 25 0 21-17 37-45 59Z",
  // ♦
  "M50 3 86 50 50 97 14 50Z",
  // ♣
  "M50 8a20 20 0 0 1 17 30 20 20 0 1 1-13 33c1 10 6 18 14 23H32c8-5 13-13 14-23a20 20 0 1 1-13-33A20 20 0 0 1 50 8Z",
];
const SUITS = [
  { s: "♠", red: false },
  { s: "♥", red: true },
  { s: "♦", red: true },
  { s: "♣", red: false },
];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const DECK = 52;
/** Card colours: the grey of the reference card; ♥♦ in a muted red like a normal deck. */
const GREY = "#757777";
const RED = "#c2414e";

type Card = { code: string; url: string; suit: number; rank: number; deck: number };

export default function PrintBoxes() {
  const t = useAdminCopy();
  const [cards, setCards] = useState<Card[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<{ since: string | null; unused: boolean }>({ since: null, unused: false });

  const load = useCallback(async (since: string | null, unusedOnly: boolean) => {
    const base = process.env.NEXT_PUBLIC_SITE_URL || location.origin;
    const rows: { code: string; redeemed_at: string | null }[] = await fetch(
      `/api/admin/boxes${since ? `?since=${encodeURIComponent(since)}` : ""}`,
      { cache: "no-store" },
    ).then((r) => r.json());
    const list = rows.filter((r) => !unusedOnly || !r.redeemed_at).sort((a, b) => a.code.localeCompare(b.code));
    setCards(
      await Promise.all(
        list.map(async (r, i) => ({
          code: r.code,
          url: `${base}/box/${r.code}`,
          suit: Math.floor((i % DECK) / 13),
          rank: i % 13,
          deck: Math.floor(i / DECK) + 1,
        })),
      ),
    );
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const m = { since: params.get("since"), unused: params.get("unused") === "1" };
    setMode(m); // eslint-disable-line react-hooks/set-state-in-effect -- read the URL once on mount
    void load(m.since, m.unused);
  }, [load]);

  /** Tops the codes up to a full deck of 52, then shows every unused code. */
  async function fillDeck(missing: number) {
    setBusy(true);
    try {
      await fetch("/api/admin/boxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: missing }),
      });
      history.replaceState(null, "", "?unused=1");
      setMode({ since: null, unused: true });
      await load(null, true);
    } finally {
      setBusy(false);
    }
  }

  if (!cards) return <p className="p-8">Loading…</p>;
  const n = cards.length;
  const missing = n % DECK === 0 ? 0 : DECK - (n % DECK);

  return (
    <div className="min-h-screen bg-zinc-200 text-black print:bg-white">
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print { .no-print { display: none !important; } body { background: white !important; } }
      `}</style>
      <div className="no-print flex flex-wrap items-center gap-4 bg-zinc-900 p-4 text-white">
        <span>{t.printCount(n)}</span>
        {n < DECK && <span className="text-yellow-300">{t.deckShort(n)}</span>}
        {n > DECK && <span className="text-yellow-300">{t.deckOver(n)}</span>}
        {missing > 0 && (mode.unused || n < DECK) && (
          <button
            disabled={busy}
            onClick={() => fillDeck(missing)}
            className="rounded-lg bg-yellow-400 px-4 py-2 font-bold text-black disabled:opacity-40"
          >
            {t.makeFullDeck(missing)}
          </button>
        )}
        <button onClick={() => window.print()} className="rounded-lg bg-white px-4 py-2 font-bold text-black">
          🖨 {t.print}
        </button>
      </div>
      <div className="mx-auto grid w-[189mm] grid-cols-3 py-4 print:py-0">
        {cards.map((c) => (
          <PokerCard key={c.code} card={c} />
        ))}
      </div>
    </div>
  );
}

/** Blank modules kept around the real QR inside the decorative pattern (scanners need a quiet zone). */
const QUIET = 2;
const fitCache = new Map<string, { x: number; y: number; s: number }>();

/**
 * Biggest square (plus its quiet zone) that fits inside the suit shape, in the shape's 100×100 units.
 * Measured with the browser's own point-in-path test, so it follows the real outline.
 */
function fitSquare(suit: number, modules: number) {
  const key = `${suit}:${modules}`;
  const hit = fitCache.get(key);
  if (hit) return hit;
  const ctx = document.createElement("canvas").getContext("2d")!;
  const path = new Path2D(SUIT_PATHS[suit]);
  const inside = (x: number, y: number) => ctx.isPointInPath(path, x, y);
  let best = { x: 30, y: 30, s: 40 };
  search: for (let s = 70; s >= 20; s -= 0.5) {
    const m = (s / modules) * QUIET + 2.5; // quiet zone + room for the outline stroke
    for (let cy = 15; cy <= 85; cy += 0.5) {
      const x0 = 50 - s / 2 - m, x1 = 50 + s / 2 + m, y0 = cy - s / 2 - m, y1 = cy + s / 2 + m;
      let ok = true;
      for (let k = 0; k <= 20 && ok; k++) {
        const f = k / 20;
        ok = inside(x0 + (x1 - x0) * f, y0) && inside(x0 + (x1 - x0) * f, y1) && inside(x0, y0 + (y1 - y0) * f) && inside(x1, y0 + (y1 - y0) * f);
      }
      if (ok) {
        best = { x: 50 - s / 2, y: cy - s / 2, s };
        break search;
      }
    }
  }
  fitCache.set(key, best);
  return best;
}

/** Small stable hash so each card's decorative pattern differs but never changes between prints. */
function seedOf(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * The suit drawn as a QR: the real code sits in the widest part of the shape and the rest of the shape
 * is filled with decorative squares on the same grid, clipped to the outline (like a checkered suit).
 */
/** Square cells of the suit pattern: the real QR plus decorative modules on the same grid. */
function suitCells(suit: number, url: string, code: string): string {
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const box = fitSquare(suit, n);
  const m = box.s / n;
  const cells: string[] = [];
  const cell = (r: number, c: number) => cells.push(`M${box.x + c * m} ${box.y + r * m}h${m}v${m}h${-m}Z`);
  // real QR modules
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.modules.get(r, c)) cell(r, c);
  // decorative modules everywhere else inside the shape (outside the quiet zone)
  let seed = seedOf(code);
  const rand = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) ^ Math.imul(seed ^ (seed >>> 13), 3266489909)) >>> 0;
    return seed / 4294967296;
  };
  const c0 = -Math.ceil(box.x / m), c1 = Math.ceil((100 - box.x) / m);
  const r0 = -Math.ceil(box.y / m), r1 = Math.ceil((100 - box.y) / m);
  for (let r = r0; r < r1; r++)
    for (let c = c0; c < c1; c++) {
      if (r >= -QUIET && r < n + QUIET && c >= -QUIET && c < n + QUIET) continue;
      if (rand() < 0.5) cell(r, c);
    }
  return cells.join("");
}

/**
 * The suit drawn as a QR: the real code sits in the widest part of the shape and the rest of the shape
 * is filled with decorative squares on the same grid, clipped to the outline (like a checkered suit).
 */
function SuitQR({ suit, url, code, ink }: { suit: number; url: string; code: string; ink: string }) {
  const cells = useMemo(() => suitCells(suit, url, code), [suit, url, code]);
  const clip = `clip-${code}`;
  return (
    <svg viewBox="-4 -4 108 108" className="h-full w-full">
      <defs>
        <clipPath id={clip}>
          <path d={SUIT_PATHS[suit]} />
        </clipPath>
      </defs>
      <path d={SUIT_PATHS[suit]} fill="white" />
      <path d={cells} fill={ink} clipPath={`url(#${clip})`} shapeRendering="crispEdges" />
      <path d={SUIT_PATHS[suit]} fill="none" stroke={ink} strokeWidth={3.2} strokeLinejoin="round" />
    </svg>
  );
}

/** Card: big white serif rank in two corners and the suit in the middle, drawn as the card's QR code. */
function PokerCard({ card }: { card: Card }) {
  const rank = RANKS[card.rank];
  const bg = SUITS[card.suit].red ? RED : GREY;
  const rankSize = rank === "10" ? "text-[34pt] tracking-[-0.06em]" : "text-[42pt]";
  // Times-style serif with lining figures (no dropping 3/4/5/7/9), like the reference card
  const rankFont = { fontFamily: '"Times New Roman", Times, serif', fontVariantNumeric: "lining-nums" } as const;
  return (
    // a thin gap around each card is the cutting line
    <div className="relative h-[88mm] w-[63mm] break-inside-avoid p-[0.6mm]">
      <div
        className="relative h-full w-full overflow-hidden rounded-[4mm] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
        style={{ background: bg }}
      >
        <span className={`absolute left-[3mm] top-[1mm] leading-none text-white ${rankSize}`} style={rankFont}>
          {rank}
        </span>
        <span className={`absolute bottom-[1mm] right-[3mm] rotate-180 leading-none text-white ${rankSize}`} style={rankFont}>
          {rank}
        </span>
        {card.deck > 1 && <span className="absolute right-[3mm] top-[3mm] text-[6pt] text-white/70">#{card.deck}</span>}

        <div className="absolute left-1/2 top-[15mm] h-[52mm] w-[52mm] -translate-x-1/2">
          <SuitQR suit={card.suit} url={card.url} code={card.code} ink="#1c1830" />
        </div>
        <p className="absolute left-1/2 top-[68mm] -translate-x-1/2 rounded-[1mm] bg-white px-[1.5mm] py-[0.4mm] font-mono text-[10pt] font-black leading-none tracking-[0.1em] text-zinc-900">
          {card.code}
        </p>
      </div>
    </div>
  );
}
