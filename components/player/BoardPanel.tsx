"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { copy } from "@/lib/copy";
import { cleanNoteBody, NOTE_COLORS, NOTE_INK, NOTE_MAX_CHARS, noteLength } from "@/lib/notes";
import { BigButton, ErrorText } from "./ui";

/** メッセージボード: write an anonymous sticky note; the memory board itself is at /board. */
export function BoardPanel({ token, open }: { token: string; open: boolean }) {
  const [mine, setMine] = useState<number[]>([]);
  const [max, setMax] = useState(3);
  const [text, setText] = useState("");
  const [color, setColor] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);

  const loadMine = useCallback(() => {
    fetch("/api/notes", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setMine(d.mine);
        setMax(d.max);
      })
      .catch(() => {});
  }, [token]);
  useEffect(loadMine, [loadMine]);

  const left = Math.max(0, max - mine.length);
  const length = noteLength(cleanNoteBody(text));
  const tooLong = length > NOTE_MAX_CHARS;

  async function post(e: FormEvent) {
    e.preventDefault();
    if (!length || tooLong || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ body: text, color }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMine((m) => [...m, data.id]);
        setText("");
        setPosted(true);
        setTimeout(() => setPosted(false), 2000);
      } else {
        setError(
          {
            note_limit: copy.board.limit(max),
            closed: copy.board.closed,
            too_long: copy.board.tooLong(NOTE_MAX_CHARS),
          }[data.error as string] ?? copy.errors.unknown,
        );
        if (data.error === "note_limit") loadMine();
      }
    } catch {
      setError(copy.errors.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-3xl bg-black/35 p-4 backdrop-blur">
      <h2 className="mb-3 text-center text-lg font-bold text-white">📝 {copy.board.title}</h2>

      {!open ? (
        <p className="mb-3 text-center text-white/80">{copy.board.closed}</p>
      ) : left === 0 ? (
        <p className="mb-3 text-center font-bold text-white/90">{copy.board.limit(max)}</p>
      ) : (
        <form onSubmit={post} className="mb-4 flex flex-col gap-3">
          <div
            className="relative rounded-sm p-3 shadow-lg"
            style={{ background: NOTE_COLORS[color], color: NOTE_INK, rotate: "-1deg" }}
          >
            <textarea
              value={text}
              onChange={(e) => {
                setError(null);
                setText(e.target.value);
              }}
              rows={3}
              placeholder={copy.board.placeholder}
              className="block w-full resize-none bg-transparent text-xl font-bold leading-snug outline-none placeholder:text-black/40"
            />
            <span className={`absolute bottom-1 right-2 text-sm font-bold ${tooLong ? "text-red-600" : "text-black/50"}`}>
              {length}/{NOTE_MAX_CHARS}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-white">{copy.board.color}</span>
            <div className="flex gap-2">
              {NOTE_COLORS.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`${copy.board.color} ${i + 1}`}
                  onClick={() => setColor(i)}
                  className={`h-10 w-10 rounded-md border-4 transition ${color === i ? "scale-110 border-white" : "border-transparent"}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <ErrorText text={tooLong ? copy.board.tooLong(NOTE_MAX_CHARS) : error} />
          <BigButton type="submit" disabled={busy || !length || tooLong}>
            {busy ? copy.board.posting : posted ? `✓ ${copy.board.posted}` : `📌 ${copy.board.post}`}
          </BigButton>
          <p className="text-center text-sm text-white/80">
            {copy.board.left(left)} ・ {copy.board.anonymous}
          </p>
        </form>
      )}

      <Link
        href="/board"
        className="block min-h-14 rounded-2xl bg-[#f5c542] px-5 py-3 text-center text-xl font-black text-black"
      >
        {copy.board.view}
      </Link>
    </section>
  );
}
