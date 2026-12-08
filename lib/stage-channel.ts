"use client";
// ช่องสื่อสารระหว่างหน้าต่าง /admin กับ /screen บน Mac เครื่องเดียวกัน (เบราว์เซอร์เดียวกัน)
// ทันที ไม่ต้องผ่านเน็ต — ใช้ให้ภาพเต้นบนจอเวทีหยุดพร้อมเพลง
// (ถ้าเปิดคนละเบราว์เซอร์ จอเวทียังรู้จาก game_state.music_playing แต่ช้ากว่าเล็กน้อย)

import type { GameState } from "./types";

export type StageMessage =
  | { type: "music"; playing: boolean; at: number }
  /** A fresh game_state from the server, so /screen reacts at once instead of waiting for realtime/polling. */
  | { type: "state"; state: GameState }
  /** Sent the moment Ford presses a video button, before the server answers (~1 s), so the stage reacts at once. */
  | { type: "video"; action: "pause" | "resume" | "restart" | "stop" };

const NAME = "higashikawa-stage";

export function postStage(msg: StageMessage) {
  if (typeof BroadcastChannel === "undefined") return;
  const ch = new BroadcastChannel(NAME);
  ch.postMessage(msg);
  ch.close();
}

export function onStage(cb: (msg: StageMessage) => void): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const ch = new BroadcastChannel(NAME);
  ch.onmessage = (e) => cb(e.data as StageMessage);
  return () => ch.close();
}
