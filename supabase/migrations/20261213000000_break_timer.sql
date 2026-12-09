-- ตัวจับเวลาพัก (きゅうけい) บนหน้ากระดานคะแนน — แยกจากตัวจับเวลาเกม 2
--   Ford เปิด/ปิดและตั้งเวลาจาก /admin (ผ่าน /api/admin/timer { timer: 'break' })
--   break_on = true → จอเวทีหน้า leaderboard เปลี่ยนเป็นนาฬิกาพกกระต่ายขาวเต็มจอ + คะแนนแถบล่าง
--
-- สรุปสิทธิ์: เพิ่มคอลัมน์ใน game_state เท่านั้น (anon อ่านได้เหมือนคอลัมน์อื่น เป็นแค่เวลา ไม่มีข้อมูลส่วนตัว · เขียนได้ผ่าน API แอดมินเท่านั้น)

alter table public.game_state
  add column if not exists break_on       boolean not null default false,
  -- เดินอยู่เมื่อ break_ends_at มีค่า · หยุด/ยังไม่เริ่ม → break_left_ms
  add column if not exists break_ends_at  timestamptz,
  add column if not exists break_left_ms  integer not null default 600000 check (break_left_ms >= 0),
  add column if not exists break_total_ms integer not null default 600000 check (break_total_ms > 0);

create or replace function public.reset_game()
returns void
language plpgsql
set search_path = public
as $$
begin
  truncate score_events, photos, box_codes, players cascade;
  update game_state
  set teams_revealed = false, box_open = false, photo_open = false,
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
