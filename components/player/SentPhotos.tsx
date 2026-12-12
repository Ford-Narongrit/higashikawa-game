"use client";
import { useCallback, useEffect, useState } from "react";
import { useT } from "@/lib/i18n/useLang";

type ServerPhoto = { id: string; status: "pending" | "approved" | "rejected"; thumb_url: string | null };

const STATUS_STYLE = {
  pending: "bg-zinc-700 text-white",
  approved: "bg-green-500 text-white",
  rejected: "bg-red-600 text-white",
} as const;

/** Pictures this player sent to the board, with their review status and how many are left. */
export function SentPhotos({ token, sendOpen }: { token: string; sendOpen: boolean }) {
  const t = useT();
  const [photos, setPhotos] = useState<ServerPhoto[]>([]);
  const [max, setMax] = useState(2);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/photos", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setPhotos(data.photos);
      setMax(data.max);
    } catch {}
  }, [token]);

  const hasPending = photos.some((p) => p.status === "pending");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount; state is set after the await
    load();
    const id = setInterval(load, hasPending ? 15_000 : 60_000);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, hasPending]);

  const left = Math.max(0, max - photos.filter((p) => p.status !== "rejected").length);
  if (!photos.length && !sendOpen) return null;

  return (
    <section className="rounded-2xl bg-black/30 p-3">
      {sendOpen && <p className="text-center text-sm font-bold text-white/85">{t.photo.left(left, max)}</p>}
      {photos.length > 0 && (
        <>
          <h3 className="mb-2 mt-2 text-center text-xs font-bold text-white/70">{t.photo.sent}</h3>
          <div className="grid grid-cols-4 gap-2">
            {photos.map((p) => (
              <figure key={p.id} className="relative aspect-[89/127] overflow-hidden rounded-lg bg-black/40">
                {p.thumb_url && (
                  // eslint-disable-next-line @next/next/no-img-element -- signed private URL, no optimisation wanted
                  <img src={p.thumb_url} alt="" className={`h-full w-full object-cover ${p.status === "rejected" ? "opacity-40" : ""}`} />
                )}
                <figcaption className={`absolute inset-x-0 bottom-0 py-0.5 text-center text-[0.65rem] font-bold ${STATUS_STYLE[p.status]}`}>
                  {t.photo.status[p.status]}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
