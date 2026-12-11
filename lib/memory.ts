// Memory board: รูปที่ผ่านการตรวจ + โพสต์อิท กระจายแบบสุ่มบนบอร์ดผ้าลินิน
// ตำแหน่ง/มุมเอียงสุ่มจาก id (deterministic) → ทุกจอเห็นเหมือนกัน และโหลดใหม่ก็ไม่ขยับ

import type { BoardNote } from "./types";

export type MemoryPhoto = { id: string; url: string; full?: string; at: string };
export type MemoryItem =
  | { kind: "note"; key: string; at: string; note: BoardNote }
  | { kind: "photo"; key: string; at: string; photo: MemoryPhoto };

export type Placed = {
  item: MemoryItem;
  /** centre, % of board width / height */
  x: number;
  y: number;
  /** width, % of board width */
  w: number;
  rot: number;
  z: number;
};

export type BoardGrid = { cols: number; rows: number };
export const STAGE_GRID: BoardGrid = { cols: 7, rows: 4 };
export const PHONE_GRID: BoardGrid = { cols: 3, rows: 4 };

/** Small fast string hash → [0, 1). `salt` gives independent values from the same id. */
export function rand(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function mergeItems(notes: BoardNote[], photos: MemoryPhoto[]): MemoryItem[] {
  const items: MemoryItem[] = [
    ...notes.map((n) => ({ kind: "note" as const, key: `n${n.id}`, at: n.created_at, note: n })),
    ...photos.map((p) => ({ kind: "photo" as const, key: `p${p.id}`, at: p.at, photo: p })),
  ];
  return items.sort((a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key));
}

/**
 * Splits items (oldest first) into boards of cols×rows and scatters each board: every item gets a
 * shuffled cell, then jitter, a tilt and a size — photos larger than notes, so they overlap like
 * a real memory board. `aspect` = board width / height (to keep items inside the board).
 */
export function layoutBoards(items: MemoryItem[], grid: BoardGrid, aspect: number): Placed[][] {
  const per = grid.cols * grid.rows;
  const boards: Placed[][] = [];
  for (let start = 0; start < items.length; start += per) {
    const chunk = items.slice(start, start + per);
    const seed = `board${start}`;
    // shuffled cell order, so photos and notes mix instead of filling rows in time order
    const cells = Array.from({ length: per }, (_, i) => i).sort((a, b) => rand(seed, a) - rand(seed, b));
    const cw = 100 / grid.cols;
    const ch = 100 / grid.rows;
    boards.push(
      chunk.map((item, i) => {
        const cell = cells[i];
        const col = cell % grid.cols;
        const row = Math.floor(cell / grid.cols);
        const photo = item.kind === "photo";
        const w = cw * (photo ? 0.98 + rand(item.key, 1) * 0.22 : 0.68 + rand(item.key, 1) * 0.1);
        // height in % of board height: photos ≈ 4:3 + border, notes square
        const h = (w * aspect) * (photo ? 0.85 : 1);
        const jx = (rand(item.key, 2) - 0.5) * cw * 0.3;
        const jy = (rand(item.key, 3) - 0.5) * ch * 0.3;
        const clamp = (v: number, half: number) => Math.min(100 - half - 0.5, Math.max(half + 0.5, v));
        return {
          item,
          x: clamp(col * cw + cw / 2 + jx, w / 2),
          y: clamp(row * ch + ch / 2 + jy, Math.min(h / 2, 50)),
          w,
          rot: (rand(item.key, 4) - 0.5) * (photo ? 12 : 14),
          z: Math.floor(rand(item.key, 5) * 100) + (photo ? 0 : 20), // notes tend to sit on top
        };
      }),
    );
  }
  return boards;
}
