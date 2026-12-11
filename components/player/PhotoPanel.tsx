"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { copy } from "@/lib/copy";

type ServerPhoto = { id: string; status: "pending" | "approved" | "rejected"; thumb_url: string | null };

const STATUS_STYLE = {
  pending: "bg-zinc-700 text-white",
  approved: "bg-green-500 text-white",
  rejected: "bg-red-600 text-white",
} as const;

/** Home page: the photobooth entry + the pictures this player sent to the board (and how many are left). */
export function PhotoPanel({ token, sendOpen, boothOpen }: { token: string; sendOpen: boolean; boothOpen: boolean }) {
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
  const open = sendOpen || boothOpen;

  return (
    <section className="rounded-3xl bg-black/35 p-4 backdrop-blur">
      <h2 className="mb-1 text-center text-lg font-bold text-white">📸 {copy.booth.title}</h2>
      {open ? (
        <>
          <p className="mb-3 text-center text-white/85">{copy.booth.cardSub}</p>
          <Link href="/booth" className="block min-h-14 rounded-2xl bg-white px-5 py-3 text-center text-xl font-bold text-black">
            {copy.booth.enter}
          </Link>
          {sendOpen && <p className="mt-2 text-center text-sm font-bold text-white/85">{copy.photo.left(left, max)}</p>}
        </>
      ) : (
        <p className="text-center text-white/80">{copy.booth.closed}</p>
      )}

      {photos.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 text-center text-sm font-bold text-white/80">{copy.photo.sent}</h3>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <figure key={p.id} className="relative aspect-[89/127] overflow-hidden rounded-xl bg-black/40">
                {p.thumb_url && (
                  // eslint-disable-next-line @next/next/no-img-element -- signed private URL, no optimisation wanted
                  <img src={p.thumb_url} alt="" className={`h-full w-full object-cover ${p.status === "rejected" ? "opacity-40" : ""}`} />
                )}
                <figcaption className={`absolute inset-x-0 bottom-0 py-0.5 text-center text-xs font-bold ${STATUS_STYLE[p.status]}`}>
                  {copy.photo.status[p.status]}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
