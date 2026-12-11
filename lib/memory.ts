// Memory board: รูปที่ผ่านการตรวจ (พร้อมข้อความใต้รูป) กระจายแบบสุ่มบนบอร์ดผ้าลินิน
// ตำแหน่ง/มุมเอียงสุ่มจาก id (deterministic) → ทุกจอเห็นเหมือนกัน และโหลดใหม่ก็ไม่ขยับ

export type MemoryPhoto = { id: string; url: string; full?: string; caption?: string | null; at: string };

export type Placed = {
  photo: MemoryPhoto;
  /** centre, % of board width / height */
  x: number;
  y: number;
  /** width, % of board width */
  w: number;
  rot: number;
  z: number;
};

export type BoardGrid = { cols: number; rows: number };
export const STAGE_GRID: BoardGrid = { cols: 8, rows: 3 };
export const PHONE_GRID: BoardGrid = { cols: 3, rows: 3 };

/** Height of a print ÷ its width: an L-size photo (127/89) + white border + caption strip. */
export const PRINT_RATIO = 1.62;

/** Small fast string hash → [0, 1). `salt` gives independent values from the same id. */
export function rand(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function sortPhotos(photos: MemoryPhoto[]): MemoryPhoto[] {
  return [...photos].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
}

/**
 * Splits photos (oldest first) into boards of cols×rows and scatters each board: every print gets a
 * shuffled cell, then jitter, a tilt and a size, so they overlap a little like a real memory board.
 * `aspect` = board width / height (to keep prints inside the board).
 */
export function layoutBoards(photos: MemoryPhoto[], grid: BoardGrid, aspect: number): Placed[][] {
  const per = grid.cols * grid.rows;
  const cw = 100 / grid.cols;
  const ch = 100 / grid.rows;
  // a print about as tall as its cell (+10%), but no wider than the cell
  const base = Math.min(cw * 0.96, ((ch / aspect) * 1.1) / PRINT_RATIO);
  const boards: Placed[][] = [];
  for (let start = 0; start < photos.length; start += per) {
    const chunk = photos.slice(start, start + per);
    const seed = `board${start}`;
    const cells = Array.from({ length: per }, (_, i) => i).sort((a, b) => rand(seed, a) - rand(seed, b));
    boards.push(
      chunk.map((photo, i) => {
        const cell = cells[i];
        const col = cell % grid.cols;
        const row = Math.floor(cell / grid.cols);
        const w = base * (0.92 + rand(photo.id, 1) * 0.16);
        const h = w * PRINT_RATIO * aspect; // % of board height
        const jx = (rand(photo.id, 2) - 0.5) * cw * 0.25;
        const jy = (rand(photo.id, 3) - 0.5) * ch * 0.2;
        const clamp = (v: number, half: number) => Math.min(100 - half - 0.5, Math.max(half + 0.5, v));
        return {
          photo,
          x: clamp(col * cw + cw / 2 + jx, w / 2),
          y: clamp(row * ch + ch / 2 + jy, Math.min(h / 2, 50)),
          w,
          rot: (rand(photo.id, 4) - 0.5) * 12,
          z: Math.floor(rand(photo.id, 5) * 100),
        };
      }),
    );
  }
  return boards;
}
