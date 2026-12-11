// ข้อความใต้รูป (ส่งพร้อมรูปจากフォトブース) · ใช้ร่วมกันทั้งมือถือ จอเวที และ API

/** Longest caption, in characters (emoji count as one). */
export const CAPTION_MAX = 40;
export const CAPTION_MAX_LINES = 2;

/** Characters as a person counts them (code points, so 🎄 is one). */
export function captionLength(text: string): number {
  return [...text].length;
}

/** Trims, drops control characters, and keeps at most CAPTION_MAX_LINES non-empty lines. */
export function cleanCaption(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, CAPTION_MAX_LINES)
    .join("\n");
}
