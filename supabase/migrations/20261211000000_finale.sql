-- จอเวที "หน้าสุดท้ายเครดิต" (finale): ข้ามไปกำแพงรูป + Merry Christmas ทันที (ใช้แทนต้นไม้ 3D เป็นฉากถ่ายรูปรวม)
-- สรุปสิทธิ์: ไม่มีตาราง/คอลัมน์/policy ใหม่ เปลี่ยนแค่ค่าที่ screen_view รับได้ ('tree' ยังใช้ได้แต่ไม่มีในเมนูแล้ว)

alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'teams', 'rules1', 'game1', 'rules2', 'game2', 'leaderboard', 'tree', 'credits', 'finale'));

notify pgrst, 'reload schema';
