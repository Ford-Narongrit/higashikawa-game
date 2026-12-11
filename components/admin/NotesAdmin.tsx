"use client";
import { useCallback, useState } from "react";
import { useAdminCopy } from "@/lib/admin-lang";
import { NOTE_COLORS, NOTE_INK } from "@/lib/notes";
import type { AdminNote } from "@/lib/types";
import { useLiveRefresh } from "@/lib/useLiveRefresh";
import { api, btn, card } from "./api";

/** Every sticky note with its author; Hide takes it off every phone and the stage at once. */
export function NotesAdmin({ onError }: { onError: (e: string) => void }) {
  const t = useAdminCopy();
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(() => {
    api<{ notes: AdminNote[] }>("/api/admin/notes")
      .then((d) => setNotes(d.notes))
      .catch(() => {});
  }, []);
  useLiveRefresh(load, { tables: ["board_notes"], connectedMs: 10_000 });

  async function setHidden(note: AdminNote, hidden: boolean) {
    setBusy(note.id);
    setNotes((ns) => ns.map((n) => (n.id === note.id ? { ...n, hidden } : n)));
    try {
      await api("/api/admin/notes", "PATCH", { id: note.id, hidden });
    } catch (e) {
      onError(String(e));
      load();
    } finally {
      setBusy(null);
    }
  }

  const hiddenCount = notes.filter((n) => n.hidden).length;
  return (
    <section className={card}>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="font-bold">📝 {t.notes}</h2>
        <span className="text-sm text-zinc-400">{t.notesCount(notes.length, hiddenCount)}</span>
      </div>
      <p className="mb-3 text-sm text-zinc-400">{t.notesHelp}</p>
      {notes.length === 0 ? (
        <p className="text-zinc-500">{t.noNotes}</p>
      ) : (
        <ul className="grid max-h-[32rem] grid-cols-2 gap-3 overflow-y-auto md:grid-cols-4">
          {notes.map((n) => (
            <li
              key={n.id}
              className={`flex flex-col gap-2 rounded p-3 ${n.hidden ? "opacity-40" : ""}`}
              style={{ background: NOTE_COLORS[n.color] ?? NOTE_COLORS[0], color: NOTE_INK }}
            >
              <p className="flex-1 whitespace-pre-line break-words text-lg font-bold leading-snug [overflow-wrap:anywhere]">
                {n.body}
              </p>
              <p className="text-xs opacity-70">
                {n.player_name ?? "—"}
                {n.player_room ? `（${n.player_room}）` : ""} ·{" "}
                {new Date(n.created_at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}
                {n.hidden && ` · ${t.noteHidden}`}
              </p>
              <button
                disabled={busy === n.id}
                onClick={() => setHidden(n, !n.hidden)}
                className={`${btn} ${n.hidden ? "bg-zinc-800 text-white" : "bg-red-700 text-white"}`}
              >
                {n.hidden ? t.noteShow : t.noteHide}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
