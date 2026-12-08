import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_MS = 7_200_000;
const clamp = (ms: number, min = 0) => Math.max(min, Math.min(MAX_MS, Math.round(ms)));

/**
 * Countdown on the stage screen (game2). The end time is set from the server clock.
 * POST { action: "start" | "pause" | "reset" | "add", ms? }
 *   reset: stop and set the full time to `ms` (default: the current full time)
 *   add:   add `ms` (negative to take away), running or not
 */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const db = supabaseAdmin();
  const { data: cur, error } = await db
    .from("game_state")
    .select("timer_ends_at, timer_left_ms, timer_total_ms")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const now = Date.now();
  const running = cur.timer_ends_at !== null;
  const left = running ? Math.max(0, Date.parse(cur.timer_ends_at) - now) : cur.timer_left_ms;
  const ms = Number(body.ms);
  let patch: Record<string, unknown>;

  switch (body.action) {
    case "start":
      if (running || left <= 0) return Response.json({ error: "nothing to start" }, { status: 400 });
      patch = { timer_ends_at: new Date(now + left).toISOString(), timer_left_ms: left };
      break;
    case "pause":
      patch = { timer_ends_at: null, timer_left_ms: clamp(left) };
      break;
    case "reset": {
      const total = Number.isFinite(ms) && ms > 0 ? clamp(ms, 1000) : cur.timer_total_ms;
      patch = { timer_ends_at: null, timer_left_ms: total, timer_total_ms: total };
      break;
    }
    case "add": {
      if (!Number.isFinite(ms)) return Response.json({ error: "ms required" }, { status: 400 });
      const next = clamp(left + ms);
      patch = running
        ? { timer_ends_at: new Date(now + next).toISOString(), timer_left_ms: next }
        : { timer_left_ms: next };
      if (next > cur.timer_total_ms) patch.timer_total_ms = next;
      break;
    }
    default:
      return Response.json({ error: "unknown action" }, { status: 400 });
  }

  const { data, error: upErr } = await db
    .from("game_state")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select()
    .single();
  if (upErr) return Response.json({ error: upErr.message }, { status: 500 });
  return Response.json(data);
}
