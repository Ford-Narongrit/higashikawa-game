-- วิดีโอบนจอเวที (เช่น MV ตอนการแสดง 1 / 2)
--   Ford อัปโหลดใน /admin → กด ▶ → จอเวทีเปลี่ยนเป็น screen_view 'video' แล้วเล่นเต็มจอ (เสียงออกจากหน้าต่าง /screen)
--
-- สรุปสิทธิ์:
--   stage_videos : anon/authenticated อ่าน/เขียนไม่ได้ (ไม่มี policy) — ใช้ผ่าน /api/admin/videos และ /api/screen/videos (ต้องล็อกอินแอดมิน)
--   bucket videos: private ไม่มี policy → เข้าถึงได้ด้วย signed URL จาก API เท่านั้น
--   game_state   : เพิ่มคอลัมน์สถานะการเล่นวิดีโอ (anon อ่านได้เหมือนคอลัมน์อื่น เป็นแค่ id/เวลา ไม่มีข้อมูลส่วนตัว)

create table if not exists public.stage_videos (
  id          uuid primary key default gen_random_uuid(),
  slot        text not null check (slot in ('show1', 'show2', 'other')),
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  path        text not null unique,
  size_bytes  integer,
  duration_ms integer,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.stage_videos enable row level security;
revoke all on public.stage_videos from anon, authenticated;

alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'teams', 'rules1', 'game1', 'rules2', 'game2', 'leaderboard', 'tree', 'credits', 'finale', 'video'));

alter table public.game_state
  add column if not exists video_id         uuid references public.stage_videos(id) on delete set null,
  -- 'playing': ตำแหน่ง = now() − video_started_at · 'paused'/'stopped': ตำแหน่ง = video_pos_ms
  add column if not exists video_state      text not null default 'stopped' check (video_state in ('stopped', 'playing', 'paused')),
  add column if not exists video_started_at timestamptz,
  add column if not exists video_pos_ms     integer not null default 0 check (video_pos_ms >= 0);

-- reset_game: เก็บวิดีโอไว้ (เหมือนเพลง) แค่หยุดเล่น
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
      updated_at = now()
  where id;
end;
$$;

revoke execute on function public.reset_game() from public, anon, authenticated;
grant execute on function public.reset_game() to service_role;

-- bucket private สำหรับวิดีโอ (ไฟล์ละไม่เกิน 50MB = เพดานของแพ็กเกจฟรี)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;

notify pgrst, 'reload schema';
