"use client";
// Lock for deleting music / stage videos. Locked by default (per browser); the RESET never touches them anyway.
import { useSyncExternalStore } from "react";

const KEY = "higashikawa-media-unlocked";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setMediaUnlocked(on: boolean) {
  try {
    if (on) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((l) => l());
}

/** true = delete buttons for music/videos are enabled (only until this tab is closed). */
export function useMediaUnlocked(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => false,
  );
}

/** Query string the server requires on music/video DELETE, so a stray request can't remove media. */
export const MEDIA_DELETE_CONFIRM = "confirm=delete-media";
