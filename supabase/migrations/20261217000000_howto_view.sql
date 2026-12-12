-- Ford 2026-12-12: จอเวทีหน้า "howto" = สอนผู้เข้าร่วมใช้แอป (MC อธิบายทีละขั้นแบบหน้ากติกา, ใช้ rules_step)
alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'howto', 'teams', 'rules1', 'game1', 'rules2', 'game2', 'leaderboard', 'tree', 'credits', 'finale', 'video', 'board'));
