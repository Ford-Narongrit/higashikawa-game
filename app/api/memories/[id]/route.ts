import { playerFromRequest } from "@/lib/auth";
import { signPaths, UUID_RE } from "@/lib/photos";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** GET (Bearer, participants only) → { url } a 10-minute signed URL of one approved photo at full size. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const player = await playerFromRequest(request);
  if (!player) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!UUID_RE.test(id)) return Response.json({ error: "id" }, { status: 400 });
  const { data } = await supabaseAdmin().from("photos").select("path").eq("id", id).eq("status", "approved").maybeSingle();
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });
  const urls = await signPaths([data.path], 10 * 60);
  if (!urls[data.path]) return Response.json({ error: "server" }, { status: 500 });
  return Response.json({ url: urls[data.path] }, { headers: { "Cache-Control": "no-store" } });
}
