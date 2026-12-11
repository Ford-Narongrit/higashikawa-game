// กระดานโพสต์อิท: ค่าที่ใช้ร่วมกันทั้งมือถือ จอเวที และ API

/** Longest note, in characters (emoji count as one). */
export const NOTE_MAX_CHARS = 40;
export const NOTE_MAX_LINES = 3;

/** Sticky-note paper colours; a note stores the index. Ink is dark on all of them. */
export const NOTE_COLORS = ["#fff27a", "#ffb3d1", "#9ee6ff", "#b6f5a2", "#ffc98a", "#d9c2ff"] as const;
export const NOTE_INK = "#2a2233";

/** Characters as a person counts them (code points, so 🎄 is one). */
export function noteLength(text: string): number {
  return [...text].length;
}

/** Trims, drops control characters, and keeps at most NOTE_MAX_LINES non-empty lines. */
export function cleanNoteBody(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f​-‏‪-‮⁦-⁩]/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, NOTE_MAX_LINES)
    .join("\n");
}
