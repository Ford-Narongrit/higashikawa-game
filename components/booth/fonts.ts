// ฟอนต์สำหรับเขียนข้อความบนรูป (@fontsource = ไฟล์ฟอนต์อยู่ในโปรเจกต์เอง ไม่เรียก Google)
// โหลดเฉพาะตัวอักษรที่ใช้จริง (unicode-range) เพราะฟอนต์ญี่ปุ่นทั้งชุดใหญ่มาก
import "@fontsource/mochiy-pop-one/400.css";
import "@fontsource/yusei-magic/400.css";
import "@fontsource/hachi-maru-pop/400.css";
import "@fontsource/dela-gothic-one/400.css";
import "@fontsource/rampart-one/400.css";

export type FontKey = "pop" | "hand" | "round" | "bold" | "puffy";
export const FONT_KEYS: FontKey[] = ["pop", "hand", "round", "bold", "puffy"];
const FALLBACK = '"Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';
export const FONTS: Record<FontKey, { family: string; weight: number }> = {
  pop: { family: `"Mochiy Pop One", ${FALLBACK}`, weight: 400 },
  hand: { family: `"Yusei Magic", ${FALLBACK}`, weight: 400 },
  round: { family: `"Hachi Maru Pop", ${FALLBACK}`, weight: 400 },
  bold: { family: `"Dela Gothic One", ${FALLBACK}`, weight: 400 },
  puffy: { family: `"Rampart One", ${FALLBACK}`, weight: 400 },
};

export const TEXT_COLORS = ["#ffffff", "#2a2233", "#e23b4e", "#f5c542", "#2e9e5b", "#ffd1e6", "#3d7bf5"];
