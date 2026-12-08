-- เพลงประกอบงาน + หน้าอธิบายกติกาเกม (椅子取りゲーム / ジェスチャー天才)
--
-- สรุปสิทธิ์ที่เพิ่ม:
--   music_tracks  : anon/authenticated อ่าน/เขียนไม่ได้ (ไม่มี policy) — ใช้ผ่าน /api/admin/music เท่านั้น
--   bucket music  : private, ไม่มี policy → client เข้าถึงตรงไม่ได้ ต้องใช้ signed URL จาก API
--   game_state    : เพิ่มคอลัมน์ rules_step (anon อ่านได้เหมือนคอลัมน์อื่นของ game_state)

-- ---------------------------------------------------------------------------
-- game_state: มุมมองอธิบายกติกา + ขั้นที่กำลังแสดง
-- ---------------------------------------------------------------------------
alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'teams', 'rules1', 'rules2', 'leaderboard', 'tree'));

alter table public.game_state
  add column if not exists rules_step smallint not null default 0 check (rules_step between 0 and 30);

-- ---------------------------------------------------------------------------
-- music_tracks: เพลงที่แอดมินอัปโหลด แบ่งตามช่วงของงาน (slot)
-- ---------------------------------------------------------------------------
create table if not exists public.music_tracks (
  id         uuid primary key default gen_random_uuid(),
  slot       text not null
             check (slot in ('opening', 'show1', 'game1', 'break', 'game2', 'show2', 'closing', 'other')),
  title      text not null check (char_length(btrim(title)) between 1 and 120),
  path       text not null unique,
  size_bytes integer,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists music_tracks_slot_idx on public.music_tracks (slot, position, created_at);

alter table public.music_tracks enable row level security;
revoke all on public.music_tracks from anon, authenticated;

-- ---------------------------------------------------------------------------
-- reset_game: เก็บเพลงไว้ (เหมือน settings) แค่รีเซ็ตขั้นของกติกา
-- ---------------------------------------------------------------------------
create or replace function public.reset_game()
returns void
language plpgsql
set search_path = public
as $$
begin
  truncate score_events, photos, box_codes, players cascade;
  update game_state
  set teams_revealed = false, box_open = false, photo_open = false,
      screen_view = 'join', rules_step = 0, updated_at = now()
  where id;
end;
$$;

revoke execute on function public.reset_game() from public, anon, authenticated;
grant execute on function public.reset_game() to service_role;

-- ---------------------------------------------------------------------------
-- Storage: bucket private สำหรับเพลง (ไฟล์ละไม่เกิน 50MB = เพดานของแพ็กเกจฟรี)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('music', 'music', false, 52428800, array['audio/*'])
on conflict (id) do nothing;

notify pgrst, 'reload schema';
