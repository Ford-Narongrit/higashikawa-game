-- フォトブース — Ford ขอ 2026-12-11
--   ผู้เล่นถ่าย 4 ช็อต → ได้ไฟล์ JPEG ขนาด L (89×127 มม.) แถบคู่ ไปพิมพ์ที่เซเว่นด้วยแอป マルチコピー
--   ทำงานในเครื่องผู้เล่นทั้งหมด: ไม่มีตารางใหม่ ไม่อัปโหลดรูป ไม่มี storage
--
-- สรุปสิทธิ์: เพิ่มคอลัมน์ booth_open ใน game_state เท่านั้น (anon อ่านได้เหมือนคอลัมน์อื่น · เขียนผ่าน API แอดมินเท่านั้น)

alter table public.game_state
  add column if not exists booth_open boolean not null default false;

create or replace function public.reset_game()
returns void
language plpgsql
set search_path = public
as $$
begin
  truncate score_events, photos, box_codes, notes, board_notes, players cascade;
  update game_state
  set teams_revealed = false, box_open = false, photo_open = false, board_open = false, booth_open = false,
      screen_view = 'join', rules_step = 0,
      music_playing = false, music_at = now(), game_round = 1,
      timer_ends_at = null, timer_left_ms = 600000, timer_total_ms = 600000,
      video_id = null, video_state = 'stopped', video_started_at = null, video_pos_ms = 0,
      break_on = false, break_ends_at = null, break_left_ms = 600000, break_total_ms = 600000,
      updated_at = now()
  where id;
end;
$$;

revoke execute on function public.reset_game() from public, anon, authenticated;
grant execute on function public.reset_game() to service_role;

notify pgrst, 'reload schema';
