"use client";
import { useState } from "react";
import { LANG_NAMES, LANGS } from "@/lib/i18n/player";
import { setLang, useLang } from "@/lib/i18n/useLang";
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "./icons";

/** Language picker in the top-right corner of every player page. */
export function LangSwitcher() {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[900]">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Language"
        aria-expanded={open}
        className="flex items-center gap-1 rounded-full border border-white/30 bg-black/45 px-2.5 py-1.5 text-sm font-bold text-white shadow-lg backdrop-blur"
      >
        <GlobeIcon size={16} />
        {LANG_NAMES[lang]}
        <ChevronDownIcon size={14} />
      </button>
      {open && (
        <>
          <button aria-label="close" className="fixed inset-0 -z-10 cursor-default" onClick={() => setOpen(false)} />
          <ul className="mt-2 overflow-hidden rounded-2xl border border-white/20 bg-[#1d1030f2] py-1 shadow-2xl backdrop-blur">
            {LANGS.map((l) => (
              <li key={l}>
                <button
                  lang={l}
                  onClick={() => {
                    setLang(l);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-6 px-4 py-2.5 text-left text-base font-bold ${l === lang ? "text-[#f5c542]" : "text-white"}`}
                >
                  {LANG_NAMES[l]}
                  {l === lang && <CheckIcon size={16} />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
