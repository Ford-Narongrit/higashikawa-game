-- จอเวที "เครดิตตอนจบ" (credits): รายชื่อทุกคนเลื่อนขึ้นพร้อมรูป แล้วจบด้วยกำแพงรูป + メリークリスマス
-- ใช้ rules_step เป็นตัวนับ "เล่นใหม่" (กดปุ่มเล่นใหม่ใน /admin → ค่าเปลี่ยน → จอเริ่มเครดิตตั้งแต่ต้น)
-- สรุปสิทธิ์: ไม่มีตาราง/คอลัมน์/policy ใหม่ เปลี่ยนแค่ค่าที่ screen_view รับได้

alter table public.game_state drop constraint if exists game_state_screen_view_check;
alter table public.game_state add constraint game_state_screen_view_check
  check (screen_view in ('join', 'teams', 'rules1', 'game1', 'rules2', 'game2', 'leaderboard', 'tree', 'credits'));

notify pgrst, 'reload schema';
