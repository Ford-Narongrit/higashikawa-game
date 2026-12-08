/**
 * Seeds fake players + photos straight into Supabase (no browser needed) to try the 3D tree,
 * the photo review queue and the leaderboard with many photos.
 *
 *   npm run seed-photos                      → 60 approved photos (gives photo points like a real approve)
 *   npm run seed-photos -- --count 450       → 450 photos (225 players × 2)
 *   npm run seed-photos -- --status pending  → leave them in the review queue
 *   npm run seed-photos -- --status mixed    → 70% approved, 20% pending, 10% rejected
 *   npm run seed-photos -- --dir ~/Pictures/party   → use your own .jpg files instead of generated ones
 *   npm run seed-photos -- --credits         → for the end credits: 150 players with realistic names,
 *                                              200 Christmas-style photos (--players N / --count N to change)
 *   npm run seed-photos -- --clean           → delete every seed player (SEED- names and --credits ones)
 *                                              with their photos and points
 *
 * ⚠ .env.local points at the same Supabase project as Vercel, so seeded data shows up there too.
 *   Run --clean (or the admin RESET) before the real event.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import jpeg from "jpeg-js";
import { deleteTestPlayers } from "./test-data";

const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const PREFIX = "SEED-";
const COUNT = Number(arg("count", process.argv.includes("--credits") ? "200" : "60"));
const STATUS = arg("status", "approved") as "approved" | "pending" | "mixed";
const DIR = arg("dir")?.replace(/^~(?=\/|$)/, homedir());
const CREDITS = process.argv.includes("--credits");

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

// ---- generated images ---------------------------------------------------------
// 3×5 pixel digits, scaled up, so each fake photo shows its number.
const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
  "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];

function hsl(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

function makeJpeg(n: number, size: number): Buffer {
  const data = Buffer.alloc(size * size * 4);
  const hue = (n * 47) % 360;
  const label = String(n);
  const cell = Math.floor(size / 22);
  const textW = label.length * 4 * cell - cell;
  const ox = Math.floor((size - textW) / 2);
  const oy = Math.floor((size - 5 * cell) / 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size);
      let [r, g, b] = hsl((hue + t * 70) % 360, 0.65, 0.35 + t * 0.25);
      // soft "bokeh" circles
      for (let c = 0; c < 3; c++) {
        const cx = ((n * 97 + c * 211) % 100) / 100 * size;
        const cy = ((n * 53 + c * 137) % 100) / 100 * size;
        if ((x - cx) ** 2 + (y - cy) ** 2 < (size * 0.12) ** 2) [r, g, b] = [r + 40, g + 40, b + 40];
      }
      // the number
      const gx = Math.floor((x - ox) / cell);
      const gy = Math.floor((y - oy) / cell);
      if (gy >= 0 && gy < 5 && gx >= 0 && gx < label.length * 4 && gx % 4 < 3) {
        const d = DIGITS[Number(label[Math.floor(gx / 4)])];
        if (d[gy * 3 + (gx % 4)] === "1") [r, g, b] = [255, 255, 255];
      }
      const i = (y * size + x) * 4;
      data[i] = Math.min(255, r);
      data[i + 1] = Math.min(255, g);
      data[i + 2] = Math.min(255, b);
      data[i + 3] = 255;
    }
  }
  return jpeg.encode({ data, width: size, height: size }, 80).data;
}

// ---- --credits: realistic names + Christmas pictures ---------------------------
const FIRST = ["Anh", "Bao", "Chen", "Dewi", "Eka", "Fatima", "Gia", "Hoa", "Ivan", "Jun", "Kiet", "Lan", "Minh",
  "Nam", "Oyun", "Phuc", "Quan", "Rin", "Sari", "Tuan", "Bishal", "Sujan", "Aditi", "Bat", "Erdene", "Wei", "Yan",
  "Ploy", "Nattapong", "Rizky", "Putri", "Linh", "Duc", "Hieu", "Mai", "Sabin", "Ji-ho", "Min-seo", "Kiran", "Arjun"];
const LAST = ["Nguyen", "Tran", "Le", "Pham", "Wang", "Li", "Zhang", "Sharma", "Thapa", "Gurung", "Bayar",
  "Putri", "Santoso", "Kim", "Park", "Saetang", "Wongsa", "Hoang", "Vu", "Dorj"];
const KANA = ["グエン", "チャン", "リン", "ワン", "サリ", "ミン", "ナム", "ビシャル", "オユン", "プロイ", "ジュン", "ラン", "ドゥク", "マイ"];

function realisticNames(n: number): string[] {
  const out = new Set<string>();
  for (let i = 0; out.size < n; i++) {
    const name =
      i % 7 === 3
        ? `${KANA[i % KANA.length]}${i >= KANA.length ? ` ${KANA[(i * 5 + 3) % KANA.length]}` : ""}`
        : `${FIRST[(i * 7) % FIRST.length]} ${LAST[(i * 11 + Math.floor(i / FIRST.length)) % LAST.length]}`;
    out.add(name);
  }
  return [...out];
}

/** Deterministic 0..1 noise. */
const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Night scene: snow, ground, and a tree / snowman / gifts (by n). 4:3 like a phone photo. */
function makeXmasJpeg(n: number, w: number): Buffer {
  const h = Math.round((w * 3) / 4);
  const data = Buffer.alloc(w * h * 4);
  const kind = n % 3; // 0 tree, 1 snowman, 2 gifts
  const hue = 210 + rnd(n, 1) * 70; // blue → purple sky
  const cx = w * (0.35 + rnd(n, 2) * 0.3);
  const ground = h * (0.78 + rnd(n, 3) * 0.06);
  const flakes = Array.from({ length: 70 }, (_, k) => ({ x: rnd(n * 100 + k, 4) * w, y: rnd(n * 100 + k, 5) * h, r: 1 + rnd(n * 100 + k, 6) * w * 0.006 }));
  const ornaments = Array.from({ length: 14 }, (_, k) => ({ t: rnd(n * 50 + k, 7), s: rnd(n * 50 + k, 8) - 0.5, c: k % 4 }));
  const ORN: [number, number, number][] = [[239, 68, 68], [250, 204, 21], [59, 130, 246], [244, 114, 182]];
  const treeTop = h * 0.14;
  const treeH = ground - treeTop - h * 0.06;
  const inside = (x: number, y: number, ox: number, oy: number, r: number) => (x - ox) ** 2 + (y - oy) ** 2 < r * r;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = y / h;
      let [r, g, b] = hsl(hue, 0.55, 0.1 + t * 0.18);
      // ground (gentle hill)
      const gy = ground + Math.sin(x / w * Math.PI * 2 + n) * h * 0.02;
      if (y > gy) [r, g, b] = [225 - t * 30, 232 - t * 30, 245 - t * 20];

      if (kind === 0) {
        // tree: three tiers
        const rel = (y - treeTop) / treeH;
        if (rel > 0 && rel < 1) {
          const tier = Math.min(2, Math.floor(rel * 3));
          const local = rel * 3 - tier;
          const half = w * (0.08 + tier * 0.05) * (0.25 + local * 0.75);
          if (Math.abs(x - cx) < half) [r, g, b] = hsl(135, 0.6, 0.22 + local * 0.08);
        }
        if (y > treeTop + treeH && y < treeTop + treeH + h * 0.06 && Math.abs(x - cx) < w * 0.025) [r, g, b] = [110, 70, 40];
        for (const o of ornaments) {
          const oy = treeTop + treeH * (0.2 + o.t * 0.75);
          const span = w * 0.2 * ((oy - treeTop) / treeH);
          if (inside(x, y, cx + o.s * span, oy, w * 0.014)) [r, g, b] = ORN[o.c];
        }
        // star
        const dx = Math.abs(x - cx), dy = y - treeTop;
        if (Math.abs(dy) + dx * 1.6 < w * 0.035 || (Math.abs(dy) * 1.6 + dx < w * 0.035)) [r, g, b] = [253, 224, 71];
      } else if (kind === 1) {
        // snowman
        const b1 = w * 0.11, b2 = w * 0.075, b3 = w * 0.055;
        const y1 = ground - b1 * 0.6, y2 = y1 - b1 - b2 * 0.7, y3 = y2 - b2 - b3 * 0.7;
        if (inside(x, y, cx, y1, b1) || inside(x, y, cx, y2, b2) || inside(x, y, cx, y3, b3)) [r, g, b] = [245, 248, 255];
        if (inside(x, y, cx - b3 * 0.35, y3 - b3 * 0.15, w * 0.008) || inside(x, y, cx + b3 * 0.35, y3 - b3 * 0.15, w * 0.008)) [r, g, b] = [20, 20, 30];
        if (y > y3 - w * 0.008 && y < y3 + w * 0.008 && x > cx && x < cx + w * 0.06 - (y - y3) ** 2 * 0.02) [r, g, b] = [249, 115, 22];
        if (Math.abs(y - (y3 + b3 * 0.85)) < w * 0.012 && Math.abs(x - cx) < b3 * 1.05) [r, g, b] = [220, 38, 38]; // scarf
        if (y < y3 - b3 * 0.6 && y > y3 - b3 * 1.6 && Math.abs(x - cx) < b3 * 0.6) [r, g, b] = [30, 30, 40]; // hat
        if (Math.abs(y - (y3 - b3 * 0.6)) < w * 0.008 && Math.abs(x - cx) < b3 * 0.95) [r, g, b] = [30, 30, 40];
      } else {
        // a pile of gift boxes with ribbons
        for (let k = 0; k < 4; k++) {
          const bw = w * (0.1 + rnd(n * 9 + k, 9) * 0.06);
          const bh = bw * (0.7 + rnd(n * 9 + k, 10) * 0.4);
          const bx = cx + (k - 1.5) * w * 0.12;
          const by = ground - bh - (k === 1 || k === 2 ? 0 : 0);
          if (x > bx - bw / 2 && x < bx + bw / 2 && y > by && y < ground) {
            [r, g, b] = ORN[(k + n) % 4];
            if (Math.abs(x - bx) < w * 0.01 || Math.abs(y - (by + bh / 2)) < w * 0.01) [r, g, b] = [255, 255, 255];
          }
        }
      }
      // falling snow on top
      for (const f of flakes) if (inside(x, y, f.x, f.y, f.r)) [r, g, b] = [255, 255, 255];

      const i = (y * w + x) * 4;
      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
      data[i + 3] = 255;
    }
  }
  return jpeg.encode({ data, width: w, height: h }, 82).data;
}

// ---- main ---------------------------------------------------------------------
async function pool<T>(items: T[], limit: number, fn: (item: T, i: number) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        await fn(items[i], i);
      }
    }),
  );
}

function statusFor(i: number): "approved" | "pending" | "rejected" {
  if (STATUS !== "mixed") return STATUS;
  const r = (i * 37) % 10;
  return r < 7 ? "approved" : r < 9 ? "pending" : "rejected";
}

async function main() {
  if (process.argv.includes("--clean")) {
    const n = await deleteTestPlayers(db, PREFIX, true);
    return console.log(`Removed ${n} seed players with their photos and photo points.`);
  }
  if (!Number.isInteger(COUNT) || COUNT < 1 || COUNT > 1000) throw new Error("--count must be 1–1000");
  if (!["approved", "pending", "mixed"].includes(STATUS)) throw new Error("--status approved|pending|mixed");

  const files = DIR
    ? readdirSync(DIR)
        .filter((f) => /\.jpe?g$/i.test(f))
        .map((f) => join(DIR, f))
    : [];
  if (DIR && !files.length) throw new Error(`No .jpg files in ${DIR}`);

  // Number seeds after any that already exist so repeated runs keep adding.
  const { count: existing } = await db
    .from("players")
    .select("id", { count: "exact", head: true })
    .or(`name.like.${PREFIX}%,pin_hash.eq.seed`);
  const start = existing ?? 0;
  const playerCount = CREDITS ? Number(arg("players", "150")) : Math.ceil(COUNT / 2);
  if (!Number.isInteger(playerCount) || playerCount < 1 || playerCount > 1000) throw new Error("--players must be 1–1000");
  const names = CREDITS ? realisticNames(start + playerCount).slice(start) : [];
  const { data: players, error } = await db
    .from("players")
    .insert(
      Array.from({ length: playerCount }, (_, k) => ({
        name: CREDITS ? names[k] : `${PREFIX}${start + k + 1}`,
        room: "ABCDEF"[(start + k) % 6],
        team_id: ((start + k) % 4) + 1,
        pin_hash: "seed", // can't log in as a seed player
        token_hash: randomBytes(32).toString("hex"),
      })),
    )
    .select("id, team_id");
  if (error) throw error;

  console.log(`Uploading ${COUNT} photos for ${playerCount} SEED- players…`);
  const bucket = db.storage.from("photos");
  let done = 0;
  const photoIds: { id: string; status: ReturnType<typeof statusFor> }[] = [];

  await pool(Array.from({ length: COUNT }, (_, i) => i), 8, async (i) => {
    const player = CREDITS ? players[(i * 7) % players.length] : players[Math.floor(i / 2)];
    const n = start * 2 + i + 1;
    const full = files.length ? readFileSync(files[i % files.length]) : CREDITS ? makeXmasJpeg(n, 800) : makeJpeg(n, 800);
    const thumb = files.length ? full : CREDITS ? makeXmasJpeg(n, 400) : makeJpeg(n, 400);
    const id = randomUUID();
    const path = `${player.id}/${id}.jpg`;
    const thumb_path = `${player.id}/${id}_t.jpg`;
    for (const [p, body] of [
      [path, full],
      [thumb_path, thumb],
    ] as const) {
      const { error: e } = await bucket.upload(p, body, { contentType: "image/jpeg", upsert: true });
      if (e) throw e;
    }
    const { data: row, error: e } = await db
      .from("photos")
      .insert({ player_id: player.id, team_id: player.team_id, path, thumb_path })
      .select("id")
      .single();
    if (e) throw e;
    photoIds.push({ id: row.id, status: statusFor(i) });
    if (++done % 25 === 0 || done === COUNT) console.log(`  ${done}/${COUNT}`);
  });

  // Review through the same DB functions /admin uses (approve awards photo points).
  const approved = photoIds.filter((p) => p.status === "approved");
  const rejected = photoIds.filter((p) => p.status === "rejected");
  await pool(approved, 8, async (p) => void (await db.rpc("approve_photo", { p_photo_id: p.id })));
  await pool(rejected, 8, async (p) => void (await db.rpc("reject_photo", { p_photo_id: p.id })));

  console.log(
    `Done: ${approved.length} approved, ${photoIds.length - approved.length - rejected.length} pending, ${rejected.length} rejected.`,
  );
  console.log("Remove later with: npm run seed-photos -- --clean");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
