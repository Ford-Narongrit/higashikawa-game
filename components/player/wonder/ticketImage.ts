// ตั๋วเข้างานเป็นไฟล์รูป (PNG) ให้ผู้เล่นบันทึกเก็บไว้แทนการแคปหน้าจอ — มี PIN สำหรับกลับเข้า
import type { Team } from "@/lib/types";

const W = 900;
const H = 1400;
const SANS = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Noto Sans Thai", sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, "Roboto Mono", monospace';

export type TicketInfo = {
  team: Team | null;
  teamLabel: string;
  name: string;
  room: string;
  pin: string | null;
  /** "PIN" label, "team still secret" text, "no PIN on this phone" text */
  secretLabel: string;
  noPinLabel: string;
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function spaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, gap: number) {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  let x = cx - (widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)) / 2;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + gap;
  });
  ctx.textAlign = "center";
}

/** Draws the team pass with the PIN on it. */
export function drawTicket(info: TicketInfo): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const color = info.team?.color ?? "#6b45b0";
  const red = info.team?.key === "heart" || info.team?.key === "diamond";

  // night background
  const bg = ctx.createRadialGradient(W / 2, 200, 50, W / 2, 500, 1100);
  bg.addColorStop(0, "#3a2257");
  bg.addColorStop(1, "#0a0612");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d9c2ff55";
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc((i * 337) % W, (i * 521) % H, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  const x = 70, y = 70, w = W - 140, h = H - 140, cut = 760;
  ctx.save();
  ctx.shadowColor = "#0009";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, x, y, w, h, 48);
  ctx.fillStyle = "#fff8ea";
  ctx.fill();
  ctx.restore();

  // coloured band
  ctx.save();
  roundRect(ctx, x, y, w, h, 48);
  ctx.clip();
  const band = ctx.createLinearGradient(x, y, x + w * 0.6, cut + 200);
  band.addColorStop(0, color);
  band.addColorStop(1, "#2a1840");
  ctx.fillStyle = band;
  ctx.fillRect(x, y, w, cut - y);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 30px ${SANS}`;
  spaced(ctx, "HIGASHIKAWA WONDERLAND", W / 2, 150, 7);
  ctx.globalAlpha = 0.85;
  ctx.font = `700 26px ${SANS}`;
  spaced(ctx, "✦ ADMIT ONE ✦", W / 2, 200, 8);
  ctx.globalAlpha = 1;

  // card with the suit
  const cw = 300, ch = 420, cx = W / 2 - cw / 2, cy = 250;
  roundRect(ctx, cx, cy, cw, ch, 26);
  ctx.fillStyle = "#fff8ea";
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#f5c542";
  ctx.stroke();
  ctx.fillStyle = info.team ? (red ? "#d7263d" : "#1e1b2e") : "#6b45b0";
  ctx.font = `${info.team ? 250 : 200}px ${SANS}`;
  ctx.textBaseline = "middle";
  ctx.fillText(info.team?.symbol ?? "?", W / 2, cy + ch / 2 + 10);
  ctx.textBaseline = "alphabetic";

  // perforation
  ctx.fillStyle = "#1a0f2c";
  for (const px of [x, x + w]) {
    ctx.beginPath();
    ctx.arc(px, cut, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.setLineDash([14, 12]);
  ctx.strokeStyle = "#2a184040";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 40, cut);
  ctx.lineTo(x + w - 40, cut);
  ctx.stroke();
  ctx.restore();

  // team, name, class
  ctx.fillStyle = info.team ? color : "#6b45b0";
  ctx.font = info.team ? `900 72px ${SANS}` : `900 46px ${SANS}`;
  ctx.fillText(info.team ? info.teamLabel : info.secretLabel, W / 2, 860, w - 80);
  ctx.fillStyle = "#2a1840";
  ctx.font = `800 48px ${SANS}`;
  ctx.fillText(`${info.name}  (${info.room})`, W / 2, 940, w - 80);

  // PIN
  roundRect(ctx, x + 70, 985, w - 140, 170, 28);
  ctx.fillStyle = "#2a1840";
  ctx.fill();
  ctx.fillStyle = "#f5c542";
  ctx.font = `800 28px ${SANS}`;
  spaced(ctx, "PIN", W / 2, 1030, 10);
  if (info.pin) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 96px ${MONO}`;
    spaced(ctx, info.pin, W / 2, 1125, 36);
  } else {
    ctx.fillStyle = "#ffffffcc";
    ctx.font = `700 34px ${SANS}`;
    ctx.fillText(info.noPinLabel, W / 2, 1105, w - 200);
  }

  // date · barcode · venue
  ctx.fillStyle = "#2a1840aa";
  ctx.font = `700 26px ${SANS}`;
  ctx.textAlign = "left";
  ctx.fillText("2026.12.25", x + 50, 1265);
  ctx.textAlign = "right";
  ctx.fillText("せんとぴゅあ", x + w - 50, 1265);
  ctx.textAlign = "center";
  ctx.fillStyle = "#2a1840";
  let bx = W / 2 - 110;
  for (let i = 0; bx < W / 2 + 110; i++) {
    const bw = [3, 6, 2, 4, 8, 3][i % 6];
    ctx.fillRect(bx, 1235, bw, 40);
    bx += bw + [4, 3, 6, 3, 4, 5][i % 6];
  }
  return c;
}

export async function ticketFile(info: TicketInfo): Promise<File | null> {
  const canvas = drawTicket(info);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  return blob ? new File([blob], `higashikawa-ticket-${info.name}.png`, { type: "image/png" }) : null;
}
