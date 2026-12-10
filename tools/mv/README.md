# MV สำหรับการแสดง (canvas → ffmpeg)

สร้างวิดีโอ MV แบบ Alice in Wonderland พาสเทลให้เพลงการแสดง 1 (恋 / 星野源) แล้วอัปโหลดใน `/admin` → "วิดีโอบนจอเวที"
ตัวละคร (อลิซ, กระต่ายขาว, ทหารไพ่) ออกแบบเองทั้งหมด ไม่ใช้ของ Disney

**ไฟล์เพลงและเนื้อเพลงไม่เก็บใน repo** (ลิขสิทธิ์) ใส่ไว้ใน `tools/mv/private/` (ถูก gitignore):
- `private/song.mp3` — ดาวน์โหลดจาก bucket `music` ช่อง show1
- `private/lrc.json` — `curl https://lrclib.net/api/get/39040501 -o tools/mv/private/lrc.json`

```bash
# 1) เนื้อเพลง + เวลา → config (ท่อนฮุกหาเองจากบรรทัดที่ซ้ำ 3 ครั้ง)
python3 tools/mv/build_cfg.py tools/mv/private/lrc.json tools/mv/private/cfg.json
# 2) วาดทีละเฟรมใน Chromium (playwright) แล้วต่อเป็นวิดีโอ ~4 นาที
CRF=14 node tools/mv/render.mjs "$PWD/tools/mv/render.html" tools/mv/private/cfg.json tools/mv/private/song.mp3 tools/mv/private/master.mp4
# 3) บีบให้ต่ำกว่า 50MB (เพดาน Supabase ฟรี) — H.264 2-pass เล่นได้ทุกเบราว์เซอร์
cd tools/mv/private
ffmpeg -i master.mp4 -c:v libx264 -preset slow -b:v 1300k -maxrate 2600k -bufsize 5200k -pass 1 -an -f mp4 /dev/null
ffmpeg -i master.mp4 -c:v libx264 -preset slow -b:v 1300k -maxrate 2600k -bufsize 5200k -pass 2 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart koi-mv.mp4
```

- ดูสดในเบราว์เซอร์: เปิด `render.html?play` (ไม่มีเสียง ไม่มีเนื้อเพลง)
- ท่าเต้นอยู่ที่ `dancePose()` ใน `render.html` (เปลี่ยนท่าทุก 8 จังหวะ, ท่อนฮุกใช้ชุดท่าแยก)
- จังหวะ: `beat0` / `spb` ใน `build_cfg.py` (เพลงนี้ ~158 BPM)
- `render.mjs` ต้องมี `playwright` (`npm i -D playwright` แล้ว `npx playwright install chromium`)

---

## MV เพลง 結び (musubi / Ayumu Imazu) — การแสดง 2 (`musubi/`)
ธีม Wonderland × คริสต์มาสกลางคืน: ด้ายแดง (赤い糸) = ริบบิ้นคริสต์มาสที่ผูก 4 ทีม ♠♥♦♣ เข้าด้วยกัน
ตัวละครใหม่ออกแบบเอง: คุกกี้ขิง 2 ตัว + ลูกบอลประดับ 4 สีทีม · ตรงกลางจอโล่งไว้ให้คนเต้นท่า TikTok
ฉาก (เวลาใน `build_cfg.py` → `SCENES`): title → walk → chorus (โบว์ใหญ่) → dip (ด้ายขาด) → line (โพลารอยด์กิจกรรมวันนี้) → chorus → bridge (นาฬิกาพก) → final (ต้นคริสต์มาส + โบว์บนยอด) → outro

```bash
mkdir -p tools/mv/private/musubi
# เพลง: ดาวน์โหลดจาก bucket music ช่อง show2 → tools/mv/private/musubi/song.mp3
curl https://lrclib.net/api/get/39025462 -o tools/mv/private/musubi/lrc.json
python3 tools/mv/musubi/build_cfg.py tools/mv/private/musubi/lrc.json tools/mv/private/musubi/cfg.json   # ~106 BPM, beat0 0.53
CRF=14 node tools/mv/render.mjs "$PWD/tools/mv/musubi/render.html" tools/mv/private/musubi/cfg.json tools/mv/private/musubi/song.mp3 tools/mv/private/musubi/master.mp4
# แล้วบีบแบบ 2-pass เหมือนด้านบน (1500k) → ~42MB
```
- ภาพนิ่ง: เปิด `musubi/render.html?t=47` · ดูสด: `?play`
