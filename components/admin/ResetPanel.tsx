"use client";
// ข้อมูลและความปลอดภัย: แยก 2 โซนชัดเจน
//   1) ข้อมูลงาน (ผู้เข้าร่วม · คะแนน · รหัสกล่องของขวัญ · รูป) — ลบได้ด้วย RESET (ดาวน์โหลดรูปเก็บก่อน)
//   2) เพลงและวิดีโอ — RESET ไม่แตะเลย · ลบได้ทีละไฟล์เมื่อปลดล็อกเท่านั้น (เซิร์ฟเวอร์ก็ปฏิเสธถ้าไม่ยืนยัน)
import { useCallback, useEffect, useState } from "react";
import { useAdminCopy } from "@/lib/admin-lang";
import { setMediaUnlocked, useMediaUnlocked } from "@/lib/media-lock";
import { api, btn, card } from "./api";
import { PhotoZip } from "./PhotoZip";

type Summary = { wipe: { players: number; scores: number; boxes: number; photos: number; notes: number }; keep: { music: number; videos: number } };

export function ResetPanel({ onError }: { onError: (e: string) => void }) {
  const t = useAdminCopy();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [sum, setSum] = useState<Summary | null>(null);
  const unlocked = useMediaUnlocked();
  const load = useCallback(() => api<Summary>("/api/admin/reset").then(setSum).catch(() => {}), []);
  useEffect(() => {
    load();
  }, [load]);

  async function reset() {
    setBusy(true);
    try {
      await api("/api/admin/reset", "POST", { confirm: typed });
      location.reload();
    } catch (e) {
      onError(String(e));
      setBusy(false);
    }
  }

  return (
    <section className={card}>
      <h2 className="mb-3 font-bold">🛡 {t.dataTitle}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {/* zone 1: event data */}
        <div className="flex flex-col gap-3 rounded-lg border border-red-900 p-3">
          <h3 className="font-bold text-red-400">{t.dataEventTitle}</h3>
          {sum && <p className="text-sm">{t.dataWillDelete(sum.wipe)}</p>}
          <div className="rounded-lg bg-zinc-800/60 p-2">
            <p className="mb-2 text-sm text-zinc-300">{t.downloadFirst}</p>
            <PhotoZip onError={onError} />
          </div>
          <p className="text-sm text-zinc-400">{t.resetHelp}</p>
          <div className="flex flex-wrap gap-2">
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onFocus={load}
              placeholder="RESET"
              className="w-40 rounded-lg border border-red-900 bg-zinc-950 px-3 py-2 font-mono"
            />
            <button onClick={reset} disabled={typed !== "RESET" || busy} className={`${btn} bg-red-700`}>
              {t.resetButton}
            </button>
          </div>
        </div>

        {/* zone 2: music + videos */}
        <div className="flex flex-col gap-3 rounded-lg border border-emerald-800 p-3">
          <h3 className="font-bold text-emerald-400">{t.dataMediaTitle}</h3>
          {sum && <p className="text-sm">{t.dataMediaKeep(sum.keep.music, sum.keep.videos)}</p>}
          <p className="text-sm text-zinc-400">{t.dataMediaHelp}</p>
          <MediaLockToggle />
          {unlocked && <p className="text-sm text-yellow-300">{t.mediaUnlockedWarn}</p>}
        </div>
      </div>
    </section>
  );
}

export function MediaLockToggle({ small = false }: { small?: boolean }) {
  const t = useAdminCopy();
  const unlocked = useMediaUnlocked();
  return (
    <button
      onClick={() => {
        if (!unlocked && !confirm(t.mediaUnlockConfirm)) return;
        setMediaUnlocked(!unlocked);
      }}
      className={`${btn} w-fit ${small ? "py-1 text-xs" : ""} ${unlocked ? "bg-yellow-600 text-black" : "bg-zinc-700"}`}
    >
      {unlocked ? t.mediaLockAgain : t.mediaUnlock}
    </button>
  );
}
