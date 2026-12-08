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
