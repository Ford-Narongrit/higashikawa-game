"use client";
import { useEffect, useSyncExternalStore } from "react";
import { DICTS, HTML_LANG, LANGS, type Dict, type Lang } from "./player";

const KEY = "hg_lang";
const EVENT = "hg-lang";

function read(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    return (LANGS as readonly string[]).includes(v ?? "") ? (v as Lang) : "ja";
  } catch {
    return "ja";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** The player's language (saved on this phone; Japanese by default). */
export function useLang(): Lang {
  const lang = useSyncExternalStore(subscribe, read, () => "ja" as Lang);
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);
  return lang;
}

/** Texts for the player's language. */
export function useT(): Dict {
  return DICTS[useLang()];
}
