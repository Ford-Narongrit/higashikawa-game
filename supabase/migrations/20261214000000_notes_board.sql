-- กระดานโพสต์อิท (メッセージボード) — Ford ขอ 2026-12-11
--   ผู้เล่นเขียนข้อความสั้นๆ แปะบอร์ด ขึ้นทันที ไม่แสดงชื่อคนเขียน แอดมินซ่อนได้
--   แสดงบนมือถือ (ส่วนในหน้าผู้เล่น) และบนจอเวที (screen_view = 'board')
--
-- โครงสร้าง 2 ตาราง:
--   notes       : ตัวจริง มี player_id (ใครเขียน) + hidden — anon อ่าน/เขียนไม่ได้ (ไม่มี policy)
--   board_notes : สำเนาที่ "ไม่มีชื่อคนเขียน" และมีเฉพาะโพสต์ที่ไม่ถูกซ่อน — trigger ดูแลให้ตรงกับ notes เสมอ
--                 anon อ่านได้ (เหมือน score_events) เพื่อรับ realtime ตรงจาก Supabase ไม่ต้องผ่าน Vercel
--                 ซ่อนโพสต์ = ลบแถวออกจาก board_notes → ข้อความที่ถูกซ่อนไม่มีทางอ่านได้จาก anon
--
-- สรุปสิทธิ์:
--   notes       : anon/authenticated อ่าน/เขียนไม่ได้ · เขียนผ่าน POST /api/notes (rpc post_note) และ /api/admin/notes เท่านั้น
--   board_notes : anon อ่านได้ (id, ข้อความ, สี, มุมเอียง, เวลา — ไม่มีข้อมูลผู้เขียน) · ไม่มีใครเขียนตรงได้ (trigger เท่านั้น)
--   settings    : เพิ่ม max_notes_per_player (3)
--   game_state  : เพิ่ม board_open (anon อ่านได้เหมือนคอลัมน์อื่น) และ screen_view 'board'

create table if not exists public.notes (
  id         bigint generated always as identity primary key,
  player_id  uuid not null references public.players(id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 60),
  color      smallint not null default 0 check (color between 0 and 5),
  tilt       smallint not null default 0 check (tilt between -8 and 8),
  hidden     boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notes_player_idx on public.notes (player_id);

create table if not exists public.board_notes (
  id         bigint primary key references public.notes(id) on delete cascade,
  body       text not null,
  color      smallint not null,
  tilt       smallint not null,
  created_at timestamptz not null
);
create index if not exists board_notes_created_idx on public.board_notes (created_at desc);

alter table public.notes       enable row level security;
alter table public.board_notes enable row level security;
revoke all on public.notes from anon, authenticated;
revoke all on public.board_notes from anon, authenticated;
grant select on public.board_notes to anon, authenticated;
drop policy if exists "public read board_notes" on public.board_notes;
create policy "public read board_notes" on public.board_notes for select to anon, authenticated using (true);

-- notes → board_notes (เฉพาะที่ไม่ถูกซ่อน)
create or replace function public.sync_board_note()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if not new.hidden then
      insert into board_notes (id, body, color, tilt, created_at)
      values (new.id, new.body, new.color, new.tilt, new.created_at);
    end if;
  elsif tg_op = 'UPDATE' then
    if new.hidden then
      delete from board_notes where id = new.id;
    else
      insert into board_notes (id, body, color, tilt, created_at)
      values (new.id, new.body, new.color, new.tilt, new.created_at)
      on conflict (id) do update set body = excluded.body, color = excluded.color, tilt = excluded.tilt;
    end if;
  end if;
  return null;
end;
$$;
revoke execute on function public.sync_board_note() from public, anon, authenticated;

drop trigger if exists notes_sync_board on public.notes;
create trigger notes_sync_board after insert or update on public.notes
  for each row execute function public.sync_board_note();

alter table public.settings
  add column if not exists max_notes_per_player integer not null default 3 check (max_notes_per_player >= 0);

alter table public.game_state
  add column if not exists board_open boolean not null default false;

alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'teams', 'rules1', 'game1', 'rules2', 'game2', 'leaderboard', 'tree', 'credits', 'finale', 'video', 'board'));

-- โพสต์แบบ atomic: ล็อกต่อผู้เล่น แล้วนับ (รวมที่ถูกซ่อน — ซ่อนแล้วไม่คืนสิทธิ์) ก่อน insert
create or replace function public.post_note(p_player_id uuid, p_body text, p_color smallint, p_tilt smallint)
returns public.notes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max  integer;
  v_used integer;
  v_row  notes;
begin
  if not (select board_open from game_state where id) then
    raise exception 'closed';
  end if;
  perform pg_advisory_xact_lock(hashtext('note:' || p_player_id::text));
  select max_notes_per_player into v_max from settings where id;
  select count(*) into v_used from notes where player_id = p_player_id;
  if v_used >= v_max then
    raise exception 'note_limit';
  end if;
  insert into notes (player_id, body, color, tilt)
  values (p_player_id, p_body, p_color, p_tilt)
  returning * into v_row;
  return v_row;
end;
$$;
revoke execute on function public.post_note(uuid, text, smallint, smallint) from public, anon, authenticated;
grant execute on function public.post_note(uuid, text, smallint, smallint) to service_role;

-- realtime: มือถือและจอเวทีฟัง board_notes (INSERT = โพสต์ใหม่, DELETE = ถูกซ่อน)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'board_notes'
  ) then
    alter publication supabase_realtime add table public.board_notes;
  end if;
end;
$$;

-- reset_game: ลบโพสต์ทั้งหมดด้วย (players cascade → notes → board_notes) และปิดบอร์ด
create or replace function public.reset_game()
returns void
language plpgsql
set search_path = public
as $$
begin
  truncate score_events, photos, box_codes, notes, board_notes, players cascade;
  update game_state
  set teams_revealed = false, box_open = false, photo_open = false, board_open = false,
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
