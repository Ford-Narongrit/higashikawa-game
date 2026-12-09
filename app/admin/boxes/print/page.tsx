"use client";
import { useCallback, useEffect, useState } from "react";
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

type Card = { code: string; svg: string; suit: number; rank: number; deck: number };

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
          svg: await QRCode.toString(`${base}/box/${r.code}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }),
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

function SuitIcon({ suit, className }: { suit: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <path d={SUIT_PATHS[suit]} fill="white" />
    </svg>
  );
}

/** Minimal card: big white serif rank in two corners, big suit in the middle, QR on a white tile bottom-left. */
function PokerCard({ card }: { card: Card }) {
  const rank = RANKS[card.rank];
  const bg = SUITS[card.suit].red ? RED : GREY;
  const rankSize = rank === "10" ? "text-[44pt] tracking-[-0.06em]" : "text-[56pt]";
  // Times-style serif with lining figures (no dropping 3/4/5/7/9), like the reference card
  const rankFont = { fontFamily: '"Times New Roman", Times, serif', fontVariantNumeric: "lining-nums" } as const;
  return (
    // a thin gap around each card is the cutting line
    <div className="relative h-[88mm] w-[63mm] break-inside-avoid p-[0.6mm]">
      <div
        className="relative h-full w-full overflow-hidden rounded-[4mm] [print-color-adjust:exact] [-webkit-print-color-adjust:exact]"
        style={{ background: bg }}
      >
        <span className={`absolute left-[3.5mm] top-[1mm] leading-none text-white ${rankSize}`} style={rankFont}>
          {rank}
        </span>
        <span className={`absolute bottom-[1mm] right-[3.5mm] rotate-180 leading-none text-white ${rankSize}`} style={rankFont}>
          {rank}
        </span>
        <SuitIcon suit={card.suit} className="absolute left-1/2 top-[21mm] h-[29mm] w-[29mm] -translate-x-1/2" />
        {card.deck > 1 && <span className="absolute right-[3mm] top-[3mm] text-[6pt] text-white/70">#{card.deck}</span>}

        {/* the QR needs dark-on-white with a margin to scan, so it sits on its own white tile */}
        <div className="absolute bottom-[3.5mm] left-[3.5mm] flex flex-col items-center rounded-[2mm] bg-white px-[1.8mm] pb-[1mm] pt-[1.8mm]">
          <div className="h-[22mm] w-[22mm] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: card.svg }} />
          <p className="mt-[0.8mm] font-mono text-[9.5pt] font-black leading-none tracking-[0.08em] text-zinc-800">{card.code}</p>
        </div>
      </div>
    </div>
  );
}
