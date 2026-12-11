// フォトブース: วาดรูปขนาด L (89×127 มม.) 1200×1712 px ≈ 342 dpi
// พิมพ์ที่เซเว่น (マルチコピー → しゃしんプリント → L サイズ)
// กรอบ 3 แบบ: 1 รูปใหญ่ · 4 รูป (2×2) · 8 รูป (2 แถบ แถบละ 4 ช็อต ตัดครึ่งแบ่งเพื่อน)
// ทุกอย่างสำคัญอยู่ห่างขอบ ≥ 44 px (~3.3 มม.) เผื่อเครื่องพิมพ์ตัดขอบ

import { copy } from "@/lib/copy";
import type { Team } from "@/lib/types";
import { FONTS, type FontKey } from "./fonts";
import { STICKERS, type StickerKey } from "./stickers";

export const OUT_W = 1200;
export const OUT_H = 1712; // 1200 × 127/89

// ---------------------------------------------------------------------------
// Layouts
// ---------------------------------------------------------------------------
export type LayoutKey = "one" | "four" | "eight";
export const LAYOUT_KEYS: LayoutKey[] = ["one", "four", "eight"];
type Rect = { x: number; y: number; w: number; h: number };
type Layout = { shots: number; cells: Rect[]; /** canvas pixels per print pixel when capturing */ scale: number };

// one / four: one picture area across the print, footer below
const BOX = { x: 84, y: 118, w: 1032, h: 1236 };
const BOX_GAP = 24;
// eight: two strips of 4 (the old booth strip)
const STRIP_W = OUT_W / 2;
const STRIP_PAD = 48;
const STRIP_TOP = 96;
const STRIP_GAP = 20;
const STRIP_FOOTER = 280;
const STRIP_CELL_W = STRIP_W - STRIP_PAD * 2; // 504
const STRIP_CELL_H = Math.floor((OUT_H - STRIP_TOP - STRIP_FOOTER - STRIP_GAP * 3) / 4); // 319

export const LAYOUTS: Record<LayoutKey, Layout> = {
  one: { shots: 1, scale: 1, cells: [BOX] },
  four: {
    shots: 4,
    scale: 1.6,
    cells: Array.from({ length: 4 }, (_, i) => {
      const w = (BOX.w - BOX_GAP) / 2;
      const h = (BOX.h - BOX_GAP) / 2;
      return { x: BOX.x + (i % 2) * (w + BOX_GAP), y: BOX.y + Math.floor(i / 2) * (h + BOX_GAP), w, h };
    }),
  },
  eight: {
    shots: 8,
    scale: 2,
    cells: Array.from({ length: 8 }, (_, i) => ({
      x: (i < 4 ? 0 : STRIP_W) + STRIP_PAD,
      y: STRIP_TOP + (i % 4) * (STRIP_CELL_H + STRIP_GAP),
      w: STRIP_CELL_W,
      h: STRIP_CELL_H,
    })),
  },
};

/** Width / height of one shot of a layout (the camera preview uses the same shape). */
export const cellAspect = (layout: LayoutKey) => LAYOUTS[layout].cells[0].w / LAYOUTS[layout].cells[0].h;

/**
 * Crops a camera frame to one cell of the layout (centre crop), mirrored for the selfie camera so the
 * print matches what people saw on screen.
 */
export function captureCell(layout: LayoutKey, src: CanvasImageSource, sw: number, sh: number, mirror: boolean): HTMLCanvasElement {
  const { cells, scale } = LAYOUTS[layout];
  const cell = document.createElement("canvas");
  cell.width = Math.round(cells[0].w * scale);
  cell.height = Math.round(cells[0].h * scale);
  const ctx = cell.getContext("2d")!;
  const want = cell.width / cell.height;
  let cw = sw, ch = sh;
  if (sw / sh > want) cw = sh * want;
  else ch = sw / want;
  if (mirror) {
    ctx.translate(cell.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, cell.width, cell.height);
  return cell;
}

// ---------------------------------------------------------------------------
// Themes (the paper around the photos)
// ---------------------------------------------------------------------------
export type ThemeKey = "night" | "snow" | "red" | "team";
export const THEME_KEYS: ThemeKey[] = ["night", "snow", "red", "team"];
type Look = { top: string; bottom: string; ink: string; accent: string; border: string; snow: string };

function look(theme: ThemeKey, team: Team | null): Look {
  if (theme === "snow") return { top: "#fbf6ec", bottom: "#f1e9da", ink: "#2b2118", accent: "#c8102e", border: "#ffffff", snow: "#c8102e1f" };
  if (theme === "red") return { top: "#c8102e", bottom: "#7d0a1d", ink: "#fff7e6", accent: "#f5c542", border: "#fff7e6", snow: "#ffffff50" };
  if (theme === "team") {
    const c = team?.color ?? "#c8102e";
    return { top: c, bottom: shade(c, -0.35), ink: "#ffffff", accent: "#ffffff", border: "#ffffff", snow: "#ffffff40" };
  }
  return { top: "#3b2a6b", bottom: "#120d26", ink: "#fff7e6", accent: "#f5c542", border: "#fff7e6", snow: "#ffffff55" };
}

/** Darken (amount < 0) or lighten a #rrggbb colour. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

/** Seeded so the snow is the same every time the picture is redrawn. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// ---------------------------------------------------------------------------
// Effects (per-pixel, so they look the same on every phone — canvas `filter` isn't in Safari)
// ---------------------------------------------------------------------------
export type EffectKey = "none" | "mono" | "retro" | "warm" | "cool" | "vivid" | "soft";
export const EFFECT_KEYS: EffectKey[] = ["none", "mono", "retro", "warm", "cool", "vivid", "soft"];
type Fx = { sat: number; con: number; bri: number; tint: [number, number, number]; lift: number; vignette: number; glow?: number };
const FX: Record<EffectKey, Fx> = {
  none: { sat: 1, con: 1, bri: 0, tint: [0, 0, 0], lift: 0, vignette: 0 },
  mono: { sat: 0, con: 1.12, bri: 0, tint: [0, 0, 0], lift: 0, vignette: 0.25 },
  retro: { sat: 0.55, con: 0.92, bri: 6, tint: [26, 10, -18], lift: 34, vignette: 0.45 },
  warm: { sat: 1.08, con: 1.02, bri: 8, tint: [18, 6, -14], lift: 0, vignette: 0.15 },
  cool: { sat: 0.9, con: 1.02, bri: 10, tint: [-10, 4, 22], lift: 10, vignette: 0.15 },
  vivid: { sat: 1.4, con: 1.12, bri: 0, tint: [0, 0, 0], lift: 0, vignette: 0.1 },
  soft: { sat: 0.9, con: 0.85, bri: 18, tint: [12, 0, 8], lift: 20, vignette: 0, glow: 0.35 },
};

function applyEffect(cell: HTMLCanvasElement, key: EffectKey): HTMLCanvasElement {
  if (key === "none") return cell;
  const fx = FX[key];
  const out = document.createElement("canvas");
  out.width = cell.width;
  out.height = cell.height;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(cell, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  const [tr, tg, tb] = fx.tint;
  const k = 1 - fx.lift / 255;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const px = [y + (r - y) * fx.sat + tr, y + (g - y) * fx.sat + tg, y + (b - y) * fx.sat + tb];
    for (let c = 0; c < 3; c++) {
      const v = (px[c] - 128) * fx.con + 128 + fx.bri;
      d[i + c] = fx.lift + Math.max(0, Math.min(255, v)) * k;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (fx.glow) {
    // dreamy: a blurred, brightened copy on top ("screen")
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(out.width / 12));
    small.height = Math.max(1, Math.round(out.height / 12));
    small.getContext("2d")!.drawImage(out, 0, 0, small.width, small.height);
    ctx.save();
    ctx.globalAlpha = fx.glow;
    ctx.globalCompositeOperation = "screen";
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, out.width, out.height);
    ctx.restore();
  }
  if (fx.vignette) {
    const g = ctx.createRadialGradient(out.width / 2, out.height / 2, Math.min(out.width, out.height) * 0.35, out.width / 2, out.height / 2, Math.hypot(out.width, out.height) / 2);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${fx.vignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, out.width, out.height);
  }
  return out;
}

// ---------------------------------------------------------------------------
// The print
// ---------------------------------------------------------------------------
const SANS = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';

export type BaseOptions = { layout: LayoutKey; theme: ThemeKey; effect: EffectKey; team: Team | null };

/** Paper, photos (with the effect) and the printed footer — everything except stickers and text. */
export function composeBase(canvas: HTMLCanvasElement, shots: HTMLCanvasElement[], opts: BaseOptions) {
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext("2d")!;
  const L = look(opts.theme, opts.team);
  const g = ctx.createLinearGradient(0, 0, 0, OUT_H);
  g.addColorStop(0, L.top);
  g.addColorStop(1, L.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, OUT_W, OUT_H);

  const r = rng(20261225);
  ctx.fillStyle = L.snow;
  for (let i = 0; i < 160; i++) {
    ctx.beginPath();
    ctx.arc(r() * OUT_W, r() * OUT_H, 2 + r() * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const { cells } = LAYOUTS[opts.layout];
  const photos = shots.map((s) => applyEffect(s, opts.effect));
  cells.forEach((c, i) => {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = L.border;
    const b = opts.layout === "one" ? 10 : 7;
    ctx.fillRect(c.x - b, c.y - b, c.w + b * 2, c.h + b * 2);
    ctx.restore();
    if (photos[i]) ctx.drawImage(photos[i], c.x, c.y, c.w, c.h);
  });

  if (opts.layout === "eight") {
    for (const x0 of [0, STRIP_W]) {
      suits(ctx, x0 + STRIP_W / 2, 56, 56, 34, L);
      footer(ctx, x0 + STRIP_W / 2, STRIP_TOP + 4 * (STRIP_CELL_H + STRIP_GAP) - STRIP_GAP, STRIP_W - STRIP_PAD * 2, 1, L, opts.team);
    }
    cutLine(ctx, L);
  } else {
    suits(ctx, OUT_W / 2, 66, 76, 44, L);
    footer(ctx, OUT_W / 2, BOX.y + BOX.h, BOX.w, 1.3, L, opts.team);
  }
}

function suits(ctx: CanvasRenderingContext2D, cx: number, y: number, step: number, size: number, L: Look) {
  ["♠", "♥", "♦", "♣"].forEach((s, i) => {
    const red = s === "♥" || s === "♦";
    ctx.font = `${size}px ${SANS}`;
    ctx.fillStyle = L.accent === "#c8102e" ? (red ? "#c8102e" : "#2b2118") : L.accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s, cx + (i - 1.5) * step, y);
  });
}

/** "Merry Christmas" / HIGASHIKAWA / date · place / team badge, starting just below `top`. */
function footer(ctx: CanvasRenderingContext2D, cx: number, top: number, maxW: number, k: number, L: Look, team: Team | null) {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = L.accent;
  ctx.font = `italic bold ${54 * k}px ${SERIF}`;
  ctx.fillText(copy.booth.print.merry, cx, top + 72 * k, maxW - 16);
  ctx.fillStyle = L.ink;
  ctx.font = `800 ${30 * k}px ${SANS}`;
  letterSpaced(ctx, copy.booth.print.name, cx, top + 116 * k, 6 * k);
  ctx.font = `600 ${24 * k}px ${SANS}`;
  ctx.fillText(`${copy.booth.print.date}  ·  ${copy.booth.print.place}`, cx, top + 152 * k, maxW);
  if (team) {
    const label = `${team.symbol} ${team.name_ja}`;
    ctx.font = `800 ${28 * k}px ${SANS}`;
    const w = ctx.measureText(label).width + 36 * k;
    ctx.fillStyle = L.ink === "#ffffff" ? "rgba(255,255,255,0.22)" : team.color;
    roundRect(ctx, cx - w / 2, top + 170 * k, w, 44 * k, 22 * k);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, cx, top + 202 * k);
  }
}

function cutLine(ctx: CanvasRenderingContext2D, L: Look) {
  ctx.save();
  ctx.strokeStyle = L.ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(STRIP_W, 0);
  ctx.lineTo(STRIP_W, OUT_H);
  ctx.stroke();
  ctx.globalAlpha = 0.6;
  ctx.font = `26px ${SANS}`;
  ctx.fillStyle = L.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✂", STRIP_W, 22);
  ctx.restore();
}

function letterSpaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, spacing: number) {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  const align = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + spacing;
  });
  ctx.textAlign = align;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// Stickers and text on top (positions in print pixels, centre + rotation)
// ---------------------------------------------------------------------------
export type Deco =
  | { id: number; kind: "sticker"; sticker: StickerKey; x: number; y: number; size: number; rot: number }
  | { id: number; kind: "text"; text: string; font: FontKey; color: string; x: number; y: number; size: number; rot: number };

/** Outline colour that keeps text readable on any photo. */
export const outlineFor = (color: string) => (["#ffffff", "#f5c542", "#ffd1e6"].includes(color) ? "#2a2233" : "#ffffff");
/** Outline width as a share of the font size (the same on screen and on the print). */
export const OUTLINE = 0.18;
export const TEXT_LINE_HEIGHT = 1.15;

const stickerImages = new Map<StickerKey, Promise<HTMLImageElement>>();
export function stickerImage(key: StickerKey): Promise<HTMLImageElement> {
  let p = stickerImages.get(key);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = STICKERS[key].url;
    });
    stickerImages.set(key, p);
  }
  return p;
}

/** Draws the finished print: base + stickers + text, in order (later ones on top). */
export async function composeFinal(base: HTMLCanvasElement, decos: Deco[]): Promise<HTMLCanvasElement> {
  const out = document.createElement("canvas");
  out.width = OUT_W;
  out.height = OUT_H;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(base, 0, 0);
  await Promise.all(
    decos.filter((d) => d.kind === "text").map((d) => document.fonts.load(`${d.size}px ${FONTS[d.font].family}`, d.text).catch(() => [])),
  );
  for (const d of decos) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate((d.rot * Math.PI) / 180);
    if (d.kind === "sticker") {
      const img = await stickerImage(d.sticker).catch(() => null);
      const s = STICKERS[d.sticker];
      const h = (d.size * s.h) / s.w;
      if (img) ctx.drawImage(img, -d.size / 2, -h / 2, d.size, h);
    } else {
      ctx.font = `${FONTS[d.font].weight} ${d.size}px ${FONTS[d.font].family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = d.size * OUTLINE;
      ctx.strokeStyle = outlineFor(d.color);
      ctx.fillStyle = d.color;
      const lines = d.text.split("\n");
      lines.forEach((line, i) => {
        const y = (i - (lines.length - 1) / 2) * d.size * TEXT_LINE_HEIGHT;
        ctx.strokeText(line, 0, y);
        ctx.fillText(line, 0, y);
      });
    }
    ctx.restore();
  }
  return out;
}
