-- Ford 2026-12-11: รวมโพสต์อิทเข้ากับการส่งรูป → รูปมีข้อความใต้รูป (ไม่บังคับ) แสดงบน memory board
-- ข้อความตรวจพร้อมรูป (approve/reject ทั้งคู่) · ไม่แสดงชื่อคนส่ง
-- ตาราง notes / board_notes ไม่ได้ใช้แล้ว แต่ยังเก็บไว้ (ว่างเปล่า) — reset_game ยังล้างให้เหมือนเดิม

alter table public.photos
  add column if not exists caption text check (caption is null or char_length(caption) between 1 and 60);
