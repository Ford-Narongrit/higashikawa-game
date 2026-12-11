"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { copy } from "@/lib/copy";
import { cleanNoteBody, NOTE_COLORS, NOTE_INK, NOTE_MAX_CHARS, noteLength } from "@/lib/notes";
import type { BoardNote } from "@/lib/types";
import { useBoardNotes } from "@/lib/useBoardNotes";
import { BigButton, ErrorText } from "./ui";

const PAGE = 30;

/** メッセージボード: write an anonymous sticky note and see everyone's notes live. */
export function BoardPanel({ token, open }: { token: string; open: boolean }) {
  const { notes } = useBoardNotes();
  const [mine, setMine] = useState<number[]>([]);
  const [max, setMax] = useState(3);
  const [text, setText] = useState("");
  const [color, setColor] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [posted, setPosted] = useState(false);
  const [shown, setShown] = useState(PAGE);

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

      {notes && notes.length === 0 && <p className="py-4 text-center text-white/70">{copy.board.empty}</p>}
      {notes && notes.length > 0 && (
        <div className="rounded-2xl bg-[#b8875a] p-3 shadow-inner [background-image:radial-gradient(#0000001f_1px,transparent_1.5px)] [background-size:9px_9px]">
          <ul className="grid grid-cols-2 gap-3">
            <AnimatePresence initial={false}>
              {notes.slice(0, shown).map((n) => (
                <Note key={n.id} note={n} mine={mine.includes(n.id)} />
              ))}
            </AnimatePresence>
          </ul>
          {notes.length > shown && (
            <button
              onClick={() => setShown((s) => s + PAGE)}
              className="mt-3 w-full rounded-xl bg-black/30 py-3 font-bold text-white"
            >
              {copy.board.more}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function Note({ note, mine }: { note: BoardNote; mine: boolean }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.5, y: -20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="relative flex min-h-24 items-center justify-center p-3 pt-4 text-center shadow-md"
      style={{ background: NOTE_COLORS[note.color] ?? NOTE_COLORS[0], color: NOTE_INK, rotate: `${note.tilt}deg` }}
    >
      <span className="absolute left-1/2 top-1 h-3 w-3 -translate-x-1/2 rounded-full bg-red-600 shadow" />
      <p className="whitespace-pre-line text-base font-bold leading-snug [overflow-wrap:anywhere] [text-wrap:balance] [word-break:keep-all]">
        {note.body}
      </p>
      {mine && (
        <span className="absolute -right-1 -top-2 rounded-full bg-black px-2 text-xs font-bold text-white">
          {copy.board.mine}
        </span>
      )}
    </motion.li>
  );
}
