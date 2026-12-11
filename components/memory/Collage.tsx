"use client";
import type { CSSProperties } from "react";
import { rand, type MemoryPhoto, type Placed } from "@/lib/memory";
import { NOTE_COLORS, NOTE_INK } from "@/lib/notes";
import type { BoardNote } from "@/lib/types";

/** Linen pin board in a white frame. Sizes inside use cqw (% of the board width), so it scales anywhere. */
export function LinenBoard({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`@container relative isolate overflow-hidden ${className}`}
      style={{
        background:
          "repeating-linear-gradient(0deg, #00000008 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, #ffffff12 0 1px, transparent 1px 3px), radial-gradient(130% 100% at 50% 40%, #ece6d8, #d9d0bd)",
        border: "solid #f7f3ea",
        borderWidth: "clamp(6px, 1.2cqw, 18px)",
        boxShadow: "inset 0 0 2.5cqw #0000002e, 0 1.2cqw 3cqw #00000066",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** One board's items. `drop` = pin each item in with a short stagger (when a board comes into view). */
export function Collage({
  placed,
  drop = false,
  onPhoto,
}: {
  placed: Placed[];
  drop?: boolean;
  onPhoto?: (p: MemoryPhoto) => void;
}) {
  return (
    <>
      <style>{`@keyframes mem-pin { from { opacity: 0; transform: translate(-50%,-50%) rotate(var(--r)) scale(1.35); } to { opacity: 1; transform: translate(-50%,-50%) rotate(var(--r)) scale(1); } }`}</style>
      {placed.map((p) => (
        <div
          key={p.item.key}
          className="absolute"
          style={
            {
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.w}%`,
              zIndex: p.z,
              "--r": `${p.rot}deg`,
              transform: `translate(-50%,-50%) rotate(${p.rot}deg)`,
              animation: drop ? `mem-pin 0.55s cubic-bezier(.2,1.4,.4,1) ${(rand(p.item.key, 9) * 1.2).toFixed(2)}s both` : undefined,
            } as CSSProperties
          }
        >
          {p.item.kind === "photo" ? (
            <PhotoPrint photo={p.item.photo} w={p.w} onClick={onPhoto} />
          ) : (
            <NotePaper note={p.item.note} w={p.w} />
          )}
        </div>
      ))}
    </>
  );
}

function Pin({ w }: { w: number }) {
  const s = `${Math.max(0.9, w * 0.07)}cqw`;
  return (
    <span
      className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/3 rounded-full"
      style={{
        width: s,
        height: s,
        background: "radial-gradient(circle at 35% 30%, #fff6c8, #e2b23a 45%, #9a6d12)",
        boxShadow: "0.15cqw 0.3cqw 0.4cqw #0007",
      }}
    />
  );
}

function timeLabel(at: string) {
  return new Date(at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tokyo" });
}

export function PhotoPrint({ photo, w, onClick }: { photo: MemoryPhoto; w: number; onClick?: (p: MemoryPhoto) => void }) {
  const tag = rand(photo.id, 7) < 0.35; // a little paper tag with the time on some prints
  return (
    <button
      type="button"
      onClick={onClick ? () => onClick(photo) : undefined}
      className={`relative block w-full bg-white ${onClick ? "cursor-pointer" : "cursor-default"}`}
      style={{ padding: `${w * 0.035}cqw`, boxShadow: "0.2cqw 0.5cqw 0.9cqw #0000004d" }}
      tabIndex={onClick ? 0 : -1}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
      <img src={photo.url} alt="" loading="lazy" draggable={false} className="block max-h-[38cqw] w-full object-cover" />
      <Pin w={w} />
      {tag && (
        <span
          className="absolute bg-[#fbf8f1] px-[0.6em] py-[0.15em] text-[#4a4036] shadow"
          style={{
            fontSize: `${Math.max(0.9, w * 0.085)}cqw`,
            fontFamily: '"Bradley Hand", "Segoe Print", cursive',
            bottom: `${-w * 0.03}cqw`,
            right: `${w * 0.06}cqw`,
            rotate: `${(rand(photo.id, 8) - 0.5) * 16}deg`,
          }}
        >
          {timeLabel(photo.at)}
        </span>
      )}
    </button>
  );
}

export function NotePaper({ note, w }: { note: BoardNote; w: number }) {
  const len = [...note.body].length;
  const k = len <= 8 ? 0.16 : len <= 16 ? 0.13 : len <= 28 ? 0.11 : 0.092;
  return (
    <div
      className="relative flex aspect-square w-full items-center justify-center text-center"
      style={{
        background: NOTE_COLORS[note.color] ?? NOTE_COLORS[0],
        color: NOTE_INK,
        padding: `${w * 0.08}cqw`,
        paddingTop: `${w * 0.12}cqw`,
        boxShadow: "0.2cqw 0.5cqw 0.9cqw #0000004d",
        fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif',
      }}
    >
      <Pin w={w} />
      <p
        className="line-clamp-6 whitespace-pre-line font-extrabold leading-tight [overflow-wrap:anywhere] [text-wrap:balance] [word-break:keep-all]"
        style={{ fontSize: `${w * k}cqw` }}
      >
        {note.body}
      </p>
    </div>
  );
}
