// フォトブース: วาดรูปขนาด L (89×127 มม.) = แถบรูป 4 ช็อต 2 แถบเหมือนกัน วางข้างกัน
// พิมพ์ที่เซเว่น (マルチコピー → しゃしんプリント → L サイズ) แล้วตัดตรงกลาง ได้แถบตู้ถ่ายรูปคนละแถบ
// 1200×1712 px ≈ 342 dpi · ทุกอย่างสำคัญอยู่ห่างขอบ ≥ 44 px (~3.3 มม.) เผื่อเครื่องพิมพ์ตัดขอบ

import { copy } from "@/lib/copy";
import type { Team } from "@/lib/types";

export const OUT_W = 1200;
export const OUT_H = 1712; // 1200 × 127/89
export const SHOTS = 4;

const STRIP_W = OUT_W / 2;
const PAD_X = 48;
const TOP = 96;
const GAP = 20;
const FOOTER = 280;
export const CELL_W = STRIP_W - PAD_X * 2; // 504
export const CELL_H = Math.floor((OUT_H - TOP - FOOTER - GAP * (SHOTS - 1)) / SHOTS); // 319

export type FrameKey = "night" | "snow" | "team";
export const FRAMES: FrameKey[] = ["night", "snow", "team"];
export type FilterKey = "color" | "mono";
export const FILTERS: FilterKey[] = ["color", "mono"];

type Look = { bg: (ctx: CanvasRenderingContext2D) => void; ink: string; accent: string; border: string; snow: string };

const SANS = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';

function look(frame: FrameKey, team: Team | null): Look {
  if (frame === "snow") {
    return {
      bg: (ctx) => {
        ctx.fillStyle = "#fbf6ec";
        ctx.fillRect(0, 0, OUT_W, OUT_H);
      },
      ink: "#2b2118",
      accent: "#c8102e",
      border: "#ffffff",
      snow: "#c8102e22",
    };
  }
  if (frame === "team") {
    const c = team?.color ?? "#c8102e";
    return {
      bg: (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, OUT_H);
        g.addColorStop(0, c);
        g.addColorStop(1, shade(c, -0.35));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, OUT_W, OUT_H);
      },
      ink: "#ffffff",
      accent: "#ffffff",
      border: "#ffffff",
      snow: "#ffffff40",
    };
  }
  return {
    bg: (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, OUT_H);
      g.addColorStop(0, "#3b2a6b");
      g.addColorStop(0.5, "#231a47");
      g.addColorStop(1, "#120d26");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, OUT_W, OUT_H);
    },
    ink: "#fff7e6",
    accent: "#f5c542",
    border: "#fff7e6",
    snow: "#ffffff55",
  };
}

/** Darken (amount < 0) or lighten a #rrggbb colour. */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

/** Seeded so the snow is the same every time the picture is redrawn (frame/filter changes). */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Crops a camera frame / picked photo to one cell (centre crop), mirrored for the selfie camera so the
 * print matches what people saw on screen.
 */
export function captureCell(src: CanvasImageSource, sw: number, sh: number, mirror: boolean): HTMLCanvasElement {
  const cell = document.createElement("canvas");
  cell.width = CELL_W * 2; // keep 2× so the print stays sharp
  cell.height = CELL_H * 2;
  const ctx = cell.getContext("2d")!;
  const want = CELL_W / CELL_H;
  let cw = sw, ch = sh;
  if (sw / sh > want) cw = sh * want;
  else ch = sw / want;
  const cx = (sw - cw) / 2, cy = (sh - ch) / 2;
  if (mirror) {
    ctx.translate(cell.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, cx, cy, cw, ch, 0, 0, cell.width, cell.height);
  return cell;
}

function monoCopy(cell: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = cell.width;
  out.height = cell.height;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(cell, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    // luminance with a little extra contrast, like a booth print
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = Math.max(0, Math.min(255, (y - 128) * 1.12 + 128));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function suit(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string) {
  ctx.font = `${size}px ${SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

function strip(
  ctx: CanvasRenderingContext2D,
  x0: number,
  cells: HTMLCanvasElement[],
  L: Look,
  team: Team | null,
) {
  // suits across the top
  const suits = ["♠", "♥", "♦", "♣"];
  suits.forEach((s, i) => {
    const red = s === "♥" || s === "♦";
    const color = L.accent === "#c8102e" ? (red ? "#c8102e" : "#2b2118") : L.accent;
    suit(ctx, s, x0 + STRIP_W / 2 + (i - 1.5) * 56, 56, 34, color);
  });

  // photos with a white border and a soft shadow
  cells.forEach((cell, i) => {
    const x = x0 + PAD_X;
    const y = TOP + i * (CELL_H + GAP);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = L.border;
    ctx.fillRect(x - 7, y - 7, CELL_W + 14, CELL_H + 14);
    ctx.restore();
    ctx.drawImage(cell, x, y, CELL_W, CELL_H);
  });

  // footer
  const cx = x0 + STRIP_W / 2;
  const fy = TOP + SHOTS * (CELL_H + GAP) - GAP;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = L.accent;
  ctx.font = `italic bold 54px ${SERIF}`;
  ctx.fillText(copy.booth.print.merry, cx, fy + 72, STRIP_W - PAD_X * 2 - 16);

  ctx.fillStyle = L.ink;
  ctx.font = `800 30px ${SANS}`;
  letterSpaced(ctx, copy.booth.print.name, cx, fy + 116, 6);
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText(`${copy.booth.print.date}  ·  ${copy.booth.print.place}`, cx, fy + 152, STRIP_W - PAD_X * 2);

  if (team) {
    const label = `${team.symbol} ${team.name_ja}`;
    ctx.font = `800 28px ${SANS}`;
    const w = ctx.measureText(label).width + 36;
    ctx.fillStyle = L.ink === "#ffffff" ? "rgba(255,255,255,0.22)" : team.color;
    roundRect(ctx, cx - w / 2, fy + 170, w, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, cx, fy + 202);
  }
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

/** Draws the whole L-size print: two identical strips and a dashed cutting line between them. */
export function compose(
  canvas: HTMLCanvasElement,
  shots: HTMLCanvasElement[],
  opts: { frame: FrameKey; filter: FilterKey; team: Team | null },
) {
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext("2d")!;
  const L = look(opts.frame, opts.team);
  L.bg(ctx);

  // snow
  const r = rng(20261225);
  ctx.fillStyle = L.snow;
  for (let i = 0; i < 160; i++) {
    ctx.beginPath();
    ctx.arc(r() * OUT_W, r() * OUT_H, 2 + r() * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const cells = opts.filter === "mono" ? shots.map(monoCopy) : shots;
  strip(ctx, 0, cells, L, opts.team);
  strip(ctx, STRIP_W, cells, L, opts.team);

  // cutting guide
  ctx.save();
  ctx.strokeStyle = L.ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(STRIP_W, 0);
  ctx.lineTo(STRIP_W, OUT_H);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 0.6;
  suit(ctx, "✂", STRIP_W, 22, 26, L.ink);
  ctx.globalAlpha = 1;
}
