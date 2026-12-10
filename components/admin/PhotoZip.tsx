"use client";
// ดาวน์โหลดรูปทั้งหมดเป็น .zip — ดึงไฟล์ในเบราว์เซอร์แล้วรวมเป็น zip เอง (ไม่ผ่านเซิร์ฟเวอร์ ไม่ติดขนาด response ของ Vercel)
import { useState } from "react";
import { useAdminCopy } from "@/lib/admin-lang";
import { makeZip } from "@/lib/zip";
import { api, btn } from "./api";

export function PhotoZip({ onError, compact = false }: { onError: (e: string) => void; compact?: boolean }) {
  const t = useAdminCopy();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [status, setStatus] = useState<"approved" | "all">("approved");

  async function download() {
    try {
      const list = await api<{ name: string; url: string }[]>(`/api/admin/photos/export?status=${status}`);
      if (!list.length) {
        onError(t.zipNone);
        return;
      }
      setProgress({ done: 0, total: list.length });
      const files: { name: string; data: Uint8Array }[] = new Array(list.length);
      let next = 0, done = 0;
      const worker = async () => {
        while (next < list.length) {
          const i = next++;
          const res = await fetch(list[i].url);
          if (!res.ok) throw new Error(`${list[i].name}: ${res.status}`);
          files[i] = { name: list[i].name, data: new Uint8Array(await res.arrayBuffer()) };
          setProgress({ done: ++done, total: list.length });
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
      const blob = makeZip(files);
      const a = document.createElement("a");
      const d = new Date();
      a.href = URL.createObjectURL(blob);
      a.download = `higashikawa-photos-${status}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    } catch (e) {
      onError(String(e));
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!compact && (
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as "approved" | "all")}
          className="rounded-lg bg-zinc-800 px-2 py-2 text-sm"
        >
          <option value="approved">{t.zipApproved}</option>
          <option value="all">{t.zipAll}</option>
        </select>
      )}
      <button disabled={!!progress} onClick={download} className={`${btn} bg-sky-700 ${compact ? "py-1 text-sm" : ""}`}>
        {progress ? t.zipProgress(progress.done, progress.total) : `📦 ${t.zipButton}`}
      </button>
    </div>
  );
}
