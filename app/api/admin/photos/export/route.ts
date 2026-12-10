import { requireAdmin } from "@/lib/auth";
import { signPaths } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";
import { teamById } from "@/lib/teams";

export const dynamic = "force-dynamic";

const STATUSES = ["approved", "pending", "rejected"] as const;
const safe = (s: string) => s.replace(/[\\/:*?"<>|\x00-\x1f]+/g, "_").trim().slice(0, 40) || "noname";

/**
 * GET ?status=approved|all → [{ name, url }] for the zip download (signed URLs, 30 min).
 * File names are built here: "<status>/<team>_<room>_<player>_<n>.jpg".
 */
export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const want = new URL(request.url).searchParams.get("status") ?? "approved";
  if (want !== "all" && !STATUSES.includes(want as (typeof STATUSES)[number])) {
    return Response.json({ error: "status" }, { status: 400 });
  }
  const db = supabaseAdmin();
  const rows: { id: string; status: string; path: string; team_id: number | null; created_at: string; player: { name: string; room: string } | null }[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db
      .from("photos")
      .select("id, status, path, team_id, created_at, player:players(name, room)")
      .order("created_at")
      .range(from, from + 999);
    if (want !== "all") q = q.eq("status", want);
    const { data, error } = await q.returns<typeof rows>();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const urls: Record<string, string> = {};
  for (let i = 0; i < rows.length; i += 500) Object.assign(urls, await signPaths(rows.slice(i, i + 500).map((r) => r.path), 30 * 60));
  const seen = new Map<string, number>();
  const files = rows
    .filter((r) => urls[r.path])
    .map((r) => {
      const team = teamById(r.team_id)?.key ?? "noteam";
      const base = `${r.status}/${team}_${r.player?.room ?? "-"}_${safe(r.player?.name ?? "")}`;
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return { name: `${base}_${n}.jpg`, url: urls[r.path] };
    });
  return Response.json(files);
}
