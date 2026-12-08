-- จอเวทีระหว่างเล่นเกม
--   game1 : ภาพคนเต้นรอบเก้าอี้ เต้นเมื่อเพลงเล่น และหยุดทันทีเมื่อแอดมินกด ⏸ หยุด
--   game2 : ตัวจับเวลาถอยหลังของ ジェスチャー天才 (รอบละ 10 นาที)
--
-- สรุปสิทธิ์: เพิ่มแค่คอลัมน์ใน game_state (anon อ่านได้เหมือนเดิม, เขียนได้เฉพาะ API ฝั่งเซิร์ฟเวอร์)
-- ไม่มีตารางใหม่ ไม่มี policy ใหม่

alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'teams', 'rules1', 'game1', 'rules2', 'game2', 'leaderboard', 'tree'));

alter table public.game_state
  -- เพลงกำลังเล่นอยู่ไหม (สำรองไว้ถ้าจอเวทีเปิดคนละเบราว์เซอร์ ปกติจอเวทีรู้ทันทีผ่าน BroadcastChannel)
  add column if not exists music_playing  boolean     not null default false,
  add column if not exists music_at       timestamptz not null default now(),
  -- รอบที่แสดงบนจอ (เกม 1: 1–7, เกม 2: 1–2)
  add column if not exists game_round     smallint    not null default 1 check (game_round between 1 and 10),
  -- ตัวจับเวลา: กำลังเดิน = timer_ends_at มีค่า / หยุดอยู่ = null แล้วเหลือ timer_left_ms
  add column if not exists timer_ends_at  timestamptz,
  add column if not exists timer_left_ms  integer     not null default 600000 check (timer_left_ms between 0 and 7200000),
  add column if not exists timer_total_ms integer     not null default 600000 check (timer_total_ms between 1000 and 7200000);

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
      updated_at = now()
  where id;
end;
$$;

revoke execute on function public.reset_game() from public, anon, authenticated;
grant execute on function public.reset_game() to service_role;

notify pgrst, 'reload schema';
