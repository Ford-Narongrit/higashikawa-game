"use client";
import type { CSSProperties } from "react";
import "@fontsource/yusei-magic/400.css";
import { rand, type MemoryPhoto, type Placed } from "@/lib/memory";

/** Handwriting for the captions under the prints. */
export const CAPTION_FONT = '"Yusei Magic", "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';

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

/** One board's prints. `drop` = pin each one in with a short stagger (when a board comes into view). */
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
          key={p.photo.id}
          className="absolute"
          style={
            {
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.w}%`,
              zIndex: p.z,
              "--r": `${p.rot}deg`,
              transform: `translate(-50%,-50%) rotate(${p.rot}deg)`,
              animation: drop ? `mem-pin 0.55s cubic-bezier(.2,1.4,.4,1) ${(rand(p.photo.id, 9) * 1.2).toFixed(2)}s both` : undefined,
            } as CSSProperties
          }
        >
          <PhotoPrint photo={p.photo} w={p.w} onClick={onPhoto} />
        </div>
      ))}
    </>
  );
}

function Pin({ w }: { w: number }) {
  const s = `${Math.max(0.9, w * 0.08)}cqw`;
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

/**
 * A print: the photo (L-size proportions) in a white border with a strip underneath for the caption.
 * `w` = width in % of the container (cqw), so everything inside scales with it.
 */
export function PhotoPrint({ photo, w, onClick }: { photo: MemoryPhoto; w: number; onClick?: (p: MemoryPhoto) => void }) {
  return (
    <button
      type="button"
      onClick={onClick ? () => onClick(photo) : undefined}
      className={`relative block w-full bg-[#fdfcf8] text-left ${onClick ? "cursor-pointer" : "cursor-default"}`}
      style={{ padding: `${w * 0.035}cqw ${w * 0.035}cqw 0`, boxShadow: "0.2cqw 0.5cqw 0.9cqw #0000004d" }}
      tabIndex={onClick ? 0 : -1}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
      <img src={photo.url} alt="" loading="lazy" draggable={false} className="block aspect-[89/127] w-full bg-[#e8e2d4] object-cover" />
      <span
        className="flex items-center justify-center overflow-hidden px-[4%] text-center leading-[1.15] text-[#3a2f28]"
        style={{ height: `${w * 0.16}cqw`, fontSize: `${w * captionScale(photo.caption)}cqw`, fontFamily: CAPTION_FONT }}
      >
        <span className="line-clamp-2 whitespace-pre-line [overflow-wrap:anywhere] [text-wrap:balance] [word-break:keep-all]">
          {photo.caption}
        </span>
      </span>
      <Pin w={w} />
    </button>
  );
}

/** Font size (× print width) so up to 40 characters fit in two lines of the strip. */
function captionScale(caption?: string | null) {
  const n = caption ? [...caption].length : 0;
  return n <= 10 ? 0.095 : n <= 20 ? 0.072 : n <= 30 ? 0.058 : 0.048;
}
