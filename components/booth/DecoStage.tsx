"use client";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { OUT_H, OUT_W, OUTLINE, outlineFor, TEXT_LINE_HEIGHT, type Deco } from "./compose";
import { FONTS } from "./fonts";
import { STICKERS } from "./stickers";

type Pt = { x: number; y: number };
type Gesture =
  | { mode: "drag"; id: number; from: Pt; start: Deco }
  | { mode: "pinch"; id: number; dist: number; angle: number; start: Deco }
  | { mode: "handle"; id: number; center: Pt; dist: number; angle: number; start: Deco };

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const angle = (a: Pt, b: Pt) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
const SIZE = { sticker: [70, 1500], text: [28, 420] } as const;

/**
 * The print with its stickers and text on top. One finger drags; two fingers (anywhere) or the ↻
 * handle resize and rotate the selected item. Positions are in print pixels (1200×1712), so what
 * is drawn here matches composeFinal() exactly.
 */
export function DecoStage({
  base,
  decos,
  onChange,
  selected,
  onSelect,
}: {
  base: string | null;
  decos: Deco[];
  onChange: (fn: (d: Deco[]) => Deco[]) => void;
  selected: number | null;
  onSelect: (id: number | null) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0); // screen px per print px
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<Gesture | null>(null);

  useEffect(() => {
    const el = stage.current!;
    const ro = new ResizeObserver(() => setK(el.clientWidth / OUT_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const find = (id: number) => decos.find((d) => d.id === id);
  const update = (id: number, patch: Partial<Deco>) =>
    onChange((ds) => ds.map((d) => (d.id === id ? ({ ...d, ...patch } as Deco) : d)));
  const limit = (d: Deco, size: number) => Math.min(SIZE[d.kind][1], Math.max(SIZE[d.kind][0], size));

  function startPinch(id: number) {
    const [a, b] = [...pointers.current.values()];
    const start = find(id);
    if (start) gesture.current = { mode: "pinch", id, dist: dist(a, b), angle: angle(a, b), start };
  }

  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    const el = e.target as HTMLElement;
    if (el.closest("[data-remove]")) return; // the ✕ button handles its own tap
    stage.current!.setPointerCapture(e.pointerId);
    const pt = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, pt);
    const handle = el.closest<HTMLElement>("[data-handle]");
    const item = el.closest<HTMLElement>("[data-deco]");

    if (handle && selected !== null) {
      const d = find(selected);
      if (!d) return;
      const r = stage.current!.getBoundingClientRect();
      const center = { x: r.left + d.x * k, y: r.top + d.y * k };
      gesture.current = { mode: "handle", id: d.id, center, dist: dist(center, pt), angle: angle(center, pt), start: d };
      return;
    }
    if (pointers.current.size >= 2) {
      if (selected !== null) startPinch(selected);
      return;
    }
    if (item) {
      const id = Number(item.dataset.deco);
      onSelect(id);
      // bring to front
      onChange((ds) => [...ds.filter((d) => d.id !== id), ...ds.filter((d) => d.id === id)]);
      const start = find(id);
      if (start) gesture.current = { mode: "drag", id, from: pt, start };
    } else {
      onSelect(null);
      gesture.current = null;
    }
  }

  function onMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    const pt = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, pt);
    const g = gesture.current;
    if (!g || !k) return;
    if (g.mode === "drag") {
      update(g.id, {
        x: Math.min(OUT_W, Math.max(0, g.start.x + (pt.x - g.from.x) / k)),
        y: Math.min(OUT_H, Math.max(0, g.start.y + (pt.y - g.from.y) / k)),
      });
    } else if (g.mode === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      update(g.id, { size: limit(g.start, (g.start.size * dist(a, b)) / g.dist), rot: g.start.rot + angle(a, b) - g.angle });
    } else if (g.mode === "handle") {
      update(g.id, {
        size: limit(g.start, (g.start.size * dist(g.center, pt)) / Math.max(1, g.dist)),
        rot: g.start.rot + angle(g.center, pt) - g.angle,
      });
    }
  }

  function onUp(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    if (pointers.current.size === 1 && g.mode === "pinch") {
      // one finger left: carry on dragging from where it is
      const start = find(g.id);
      const from = [...pointers.current.values()][0];
      gesture.current = start ? { mode: "drag", id: g.id, from, start } : null;
    } else if (pointers.current.size === 0) {
      gesture.current = null;
    }
  }

  return (
    <div
      ref={stage}
      className="relative w-full touch-none select-none overflow-hidden rounded-md bg-black/30 shadow-2xl"
      style={{ aspectRatio: `${OUT_W} / ${OUT_H}` }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
      {base && <img src={base} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full" />}
      {k > 0 &&
        decos.map((d) => {
          const on = d.id === selected;
          return (
            <div
              key={d.id}
              data-deco={d.id}
              className="absolute"
              style={{ left: d.x * k, top: d.y * k, transform: `translate(-50%,-50%) rotate(${d.rot}deg)` }}
            >
              {d.kind === "sticker" ? (
                // eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL
                <img src={STICKERS[d.sticker].url} alt="" draggable={false} className="block max-w-none" style={{ width: d.size * k }} />
              ) : (
                <TextDeco d={d} k={k} />
              )}
              {on && (
                <>
                  <span className="pointer-events-none absolute -inset-1.5 rounded border-2 border-dashed border-white shadow-[0_0_0_1px_#0006]" />
                  <button
                    data-remove
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onChange((ds) => ds.filter((x) => x.id !== d.id));
                      onSelect(null);
                    }}
                    className="absolute -left-5 -top-5 flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-lg font-black text-white shadow-lg"
                    aria-label="remove"
                  >
                    ✕
                  </button>
                  <span
                    data-handle
                    className="absolute -bottom-5 -right-5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl font-black text-black shadow-lg"
                  >
                    ↻
                  </span>
                </>
              )}
            </div>
          );
        })}
    </div>
  );
}

/** Text with an outline: a thick outline copy underneath, the colour on top (same as strokeText + fillText). */
function TextDeco({ d, k }: { d: Extract<Deco, { kind: "text" }>; k: number }) {
  const outline = outlineFor(d.color);
  const style = {
    fontFamily: FONTS[d.font].family,
    fontWeight: FONTS[d.font].weight,
    fontSize: d.size * k,
    lineHeight: TEXT_LINE_HEIGHT,
    gridArea: "1 / 1",
  } as const;
  return (
    <div className="grid whitespace-pre text-center">
      <span aria-hidden style={{ ...style, color: outline, WebkitTextStroke: `${d.size * OUTLINE * k}px ${outline}` }}>
        {d.text}
      </span>
      <span style={{ ...style, color: d.color }}>{d.text}</span>
    </div>
  );
}
