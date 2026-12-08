import { requireAdmin } from "@/lib/auth";
import { listVideos } from "@/lib/videos";

export const dynamic = "force-dynamic";

/** Stage screen (admin cookie): every video with a signed URL so /screen can cache them ahead of time. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    return Response.json(await listVideos(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
