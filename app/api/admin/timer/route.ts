import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_MS = 7_200_000;
const clamp = (ms: number, min = 0) => Math.max(min, Math.min(MAX_MS, Math.round(ms)));

/**
 * Countdowns on the stage screen. The end time is set from the server clock.
 * POST { timer?: "game" | "break", action: "start" | "pause" | "reset" | "add" | "show" | "hide", ms? }
 *   timer: "game" (default) = game2 view · "break" = the きゅうけい clock over the leaderboard
 *   reset: stop and set the full time to `ms` (default: the current full time)
 *   add:   add `ms` (negative to take away), running or not
 *   show / hide: break only — turn the break clock on the leaderboard on or off (hide also pauses it)
 */
export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json().catch(() => ({}));
  const isBreak = body.timer === "break";
  const col = isBreak
    ? { ends: "break_ends_at", left: "break_left_ms", total: "break_total_ms" }
    : { ends: "timer_ends_at", left: "timer_left_ms", total: "timer_total_ms" };
  const db = supabaseAdmin();
  const { data, error } = await db.from("game_state").select(`${col.ends}, ${col.left}, ${col.total}`).single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const cur = data as unknown as Record<string, string | number | null>;
  const endsAt = cur[col.ends] as string | null;
  const total = cur[col.total] as number;

  const now = Date.now();
  const running = endsAt !== null;
  const left = running ? Math.max(0, Date.parse(endsAt) - now) : (cur[col.left] as number);
  const ms = Number(body.ms);
  let patch: Record<string, unknown>;

  switch (body.action) {
    case "start":
      if (running || left <= 0) return Response.json({ error: "nothing to start" }, { status: 400 });
      patch = { [col.ends]: new Date(now + left).toISOString(), [col.left]: left };
      break;
    case "pause":
      patch = { [col.ends]: null, [col.left]: clamp(left) };
      break;
    case "reset": {
      const full = Number.isFinite(ms) && ms > 0 ? clamp(ms, 1000) : total;
      patch = { [col.ends]: null, [col.left]: full, [col.total]: full };
      break;
    }
    case "add": {
      if (!Number.isFinite(ms)) return Response.json({ error: "ms required" }, { status: 400 });
      const next = clamp(left + ms);
      patch = running ? { [col.ends]: new Date(now + next).toISOString(), [col.left]: next } : { [col.left]: next };
      if (next > total) patch[col.total] = next;
      break;
    }
    case "show":
    case "hide":
      if (!isBreak) return Response.json({ error: "show/hide is for the break timer" }, { status: 400 });
      patch = body.action === "show" ? { break_on: true } : { break_on: false, [col.ends]: null, [col.left]: clamp(left) };
      break;
    default:
      return Response.json({ error: "unknown action" }, { status: 400 });
  }

  const { data: next, error: upErr } = await db
    .from("game_state")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select()
    .single();
  if (upErr) return Response.json({ error: upErr.message }, { status: 500 });
  return Response.json(next);
}
