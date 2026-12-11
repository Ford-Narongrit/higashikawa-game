import { playerFromRequest } from "@/lib/auth";
import { signPaths } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * GET (Bearer, participants only) → approved photos for the memory board, oldest first, with
 * 2-hour signed thumbnail URLs. The full-size image is signed one at a time via /api/memories/[id].
 */
export async function GET(request: Request) {
  const player = await playerFromRequest(request);
  if (!player) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await supabaseAdmin()
    .from("photos")
    .select("id, thumb_path, caption, created_at, reviewed_at")
    .eq("status", "approved")
    .order("reviewed_at", { nullsFirst: true })
    .limit(1000);
  if (error) return Response.json({ error: "server" }, { status: 500 });
  const urls = await signPaths(data.map((p) => p.thumb_path), 2 * 60 * 60);
  return Response.json(
    data.flatMap((p) =>
      urls[p.thumb_path] ? [{ id: p.id, url: urls[p.thumb_path], caption: p.caption, at: p.reviewed_at ?? p.created_at }] : [],
    ),
    { headers: { "Cache-Control": "no-store" } },
  );
}
