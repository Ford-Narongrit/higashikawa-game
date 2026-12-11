"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "./supabase/client";
import type { BoardNote } from "./types";

/**
 * The message board, newest first, read straight from Supabase (board_notes is anon-readable and has
 * no authors). Realtime INSERT adds a note and DELETE (= hidden by the admin) removes it, without a
 * refetch, so 150 phones don't all hit the database for each note. A full reload happens on connect,
 * when the tab comes back, when the network returns, and on a poll (5s while realtime is down).
 */
export function useBoardNotes({ limit = 200, enabled = true }: { limit?: number; enabled?: boolean } = {}) {
  const [notes, setNotes] = useState<BoardNote[] | null>(null);
  const [total, setTotal] = useState(0);
  const [connected, setConnected] = useState(false);
  const busy = useRef(false);

  const reload = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const { data, count, error } = await supabaseBrowser()
        .from("board_notes")
        .select("id, body, color, tilt, created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(limit);
      if (!error && data) {
        setNotes(data);
        setTotal(count ?? data.length);
      }
    } finally {
      busy.current = false;
    }
  }, [limit]);

  useEffect(() => {
    if (!enabled) return;
    const supabase = supabaseBrowser();
    const channel = supabase
      .channel(`board-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "board_notes" }, (payload) => {
        const note = payload.new as BoardNote;
        setNotes((ns) => (ns && !ns.some((n) => n.id === note.id) ? [note, ...ns].slice(0, limit) : ns));
        setTotal((t) => t + 1);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "board_notes" }, (payload) => {
        const id = (payload.old as { id?: number }).id;
        setNotes((ns) => ns?.filter((n) => n.id !== id) ?? ns);
        setTotal((t) => Math.max(0, t - 1));
      })
      .subscribe((status) => {
        const ok = status === "SUBSCRIBED";
        setConnected(ok);
        if (ok) reload(); // catch up on anything missed while disconnected
      });

    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", reload);
    window.addEventListener("pageshow", reload);
    reload();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", reload);
      window.removeEventListener("pageshow", reload);
      supabase.removeChannel(channel);
    };
  }, [enabled, limit, reload]);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => document.visibilityState === "visible" && reload(), connected ? 30_000 : 5_000);
    return () => clearInterval(id);
  }, [enabled, connected, reload]);

  return { notes, total, connected, reload };
}
