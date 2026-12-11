import { requireAdmin } from "@/lib/auth";
import { signPaths } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * GET → approved photos (oldest first) with 2-hour signed thumbnail URLs, for the 3D tree.
 * `?full=1` also signs the full-size image (`full`) — used by the end credits.
 */
export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { data, error } = await supabaseAdmin()
    .from("photos")
    .select("id, path, thumb_path, team_id, caption, created_at, reviewed_at")
    .eq("status", "approved")
    .order("created_at")
    .limit(1000);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const full = new URL(request.url).searchParams.get("full") === "1";
  const [urls, fulls] = await Promise.all([
    signPaths(data.map((p) => p.thumb_path), 2 * 60 * 60),
    full ? signPaths(data.map((p) => p.path), 2 * 60 * 60) : Promise.resolve({} as Record<string, string>),
  ]);
  return Response.json(
    data.flatMap((p) =>
      urls[p.thumb_path]
        ? [{ id: p.id, url: urls[p.thumb_path], team_id: p.team_id, caption: p.caption, at: p.reviewed_at ?? p.created_at, ...(full ? { full: fulls[p.path] ?? urls[p.thumb_path] } : {}) }]
        : [],
    ),
    { headers: { "Cache-Control": "no-store" } },
  );
}
