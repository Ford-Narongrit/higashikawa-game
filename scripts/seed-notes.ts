/**
 * Seeds sticky notes onto the memory board, written by the existing seed players (pin_hash = 'seed',
 * made by `npm run seed-photos`), to try the board on the stage screen and on phones.
 *
 *   npm run seed-notes                → 60 notes
 *   npm run seed-notes -- --count 200 → 200 notes (max 3 per seed player)
 *   npm run seed-notes -- --clean     → delete the seed players' notes only
 *
 * Notes are spread over the last 3 hours so they mix with the photos on the boards.
 * `npm run seed-photos -- --clean` (or the admin RESET) removes them too, with the seed players.
 * ⚠ .env.local points at the same Supabase project as Vercel, so seeded notes show up there too.
 */
import { createClient } from "@supabase/supabase-js";

const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};

const MESSAGES = [
  "メリークリスマス！🎄",
  "ひがしかわ だいすき",
  "Merry Christmas everyone!",
  "にほんごの べんきょう がんばります！",
  "せんせい ありがとう",
  "♥チーム がんばれ〜！！",
  "ゆきが きれい ❄️",
  "Feliz Navidad 🎅",
  "みんなと あえて うれしい\nまた あそぼうね",
  "いすとりゲーム たのしかった！",
  "🍰🍗🎁",
  "Chúc mừng Giáng sinh!",
  "圣诞快乐！",
  "메리 크리스마스!",
  "สุขสันต์วันคริสต์มาส 🎄",
  "Selamat Hari Natal!",
  "ジェスチャー むずかしい〜😂",
  "♠チーム さいこう！",
  "♦ ダイヤ ファイト！",
  "♣ クラブ まけないよ",
  "ほっかいどう さむい！でも たのしい",
  "また らいねんも あいたい",
  "日本に きて よかった",
  "ともだち いっぱい できた！",
  "プレゼント なにかな？🎁",
  "サンタさん まってるよ 🎅",
  "おいしい ごはん ありがとう",
  "しゃしん いっぱい とろう 📸",
  "Happy holidays from class C!",
  "クラスA さいこう！",
  "Love you all ❤️",
  "がんばれ みんな！",
  "ゆきだるま つくりたい ⛄",
  "ことしも ありがとう\nよい おとしを！",
  "かぜに きをつけてね",
  "Thank you Higashikawa!",
  "せんぱい ありがとう！",
  "ダンス たのしかった 💃",
  "いちばん たのしい クリスマス",
  "🎄✨🎅✨🎁",
];

async function main() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

  const { data: players, error } = await db.from("players").select("id").eq("pin_hash", "seed").limit(1000);
  if (error) throw error;
  const ids = (players ?? []).map((p) => p.id);

  if (process.argv.includes("--clean")) {
    let removed = 0;
    for (let i = 0; i < ids.length; i += 100) {
      const { count } = await db.from("notes").delete({ count: "exact" }).in("player_id", ids.slice(i, i + 100));
      removed += count ?? 0;
    }
    return console.log(`Removed ${removed} seed notes.`);
  }

  if (!ids.length) throw new Error("No seed players. Run `npm run seed-photos -- --credits` first.");
  const count = Number(arg("count", "60"));
  if (!Number.isInteger(count) || count < 1 || count > ids.length * 3) {
    throw new Error(`--count must be 1–${ids.length * 3} (3 per seed player)`);
  }

  const now = Date.now();
  const rows = Array.from({ length: count }, (_, i) => ({
    player_id: ids[i % ids.length],
    body: MESSAGES[i % MESSAGES.length],
    color: i % 6,
    tilt: (i % 11) - 5,
    created_at: new Date(now - Math.random() * 3 * 60 * 60 * 1000).toISOString(),
  }));
  const { error: insertError } = await db.from("notes").insert(rows);
  if (insertError) throw insertError;
  console.log(`Added ${count} notes from ${Math.min(count, ids.length)} seed players.`);
  console.log("Remove later with: npm run seed-notes -- --clean  (or seed-photos -- --clean)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
