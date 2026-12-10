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
สไตล์กระดาษตัด (ref ที่ Ford เลือก: lyric video แบบ silhouette 2–3 สี, ตัวพิมพ์ดีด, แถบดำบนล่าง, ปัดสีเปลี่ยนฉาก)
สี: พลัม / แอปริคอต / ดำ + ด้ายแดง (赤い糸) เป็นสีเน้นสีเดียว · ด้ายแดงผูก 4 ทีม ♠♥♦♣ (เจาะรูดอกไพ่ในลูกบอลประดับ)
ตัวละคร: คนกระดาษ 2 คน (ไม่มีหน้า) · ตรงกลางจอโล่งไว้ให้คนเต้นท่า TikTok · เนื้อเพลงพิมพ์ทีละตัวข้างภาพ (`LYRIC_Y`)
ฉาก (เวลาใน `build_cfg.py` → `SCENES`): title → walk → chorus (โบว์ใหญ่) → dip (ด้ายขาด) → line (โพลารอยด์กิจกรรมวันนี้) → chorus → bridge (นาฬิกาพก) → final (ต้นคริสต์มาส + โบว์บนยอด) → outro

```bash
mkdir -p tools/mv/private/musubi
# เพลง: ดาวน์โหลดจาก bucket music ช่อง show2 → tools/mv/private/musubi/song.mp3
curl https://lrclib.net/api/get/40035555 -o tools/mv/private/musubi/lrc.json
python3 tools/mv/musubi/build_cfg.py tools/mv/private/musubi/lrc.json tools/mv/private/musubi/cfg.json   # ~106 BPM, beat0 0.53
CRF=14 node tools/mv/render.mjs "$PWD/tools/mv/musubi/render.html" tools/mv/private/musubi/cfg.json tools/mv/private/musubi/song.mp3 tools/mv/private/musubi/master.mp4
# แล้วบีบแบบ 2-pass เหมือนด้านบน (1500k) → ~42MB
```
- ภาพนิ่ง: เปิด `musubi/render.html?t=47` · ดูสด: `?play`

---

## MV เพลง 恋 แบบกระดาษตัดสีสด (`koi/`) — การแสดง 1 (เปิดงาน)
กฎเดียวกับ 結び: ชื่อเพลงเล็กสะอาด (ไม่มี Performance) · เนื้อเพลงตามเวลา lrclib นำเสียงร้อง 0.1 วิ พิมพ์เร็วแล้วค้าง 1.2 วิ สลับซ้าย/ขวา ไม่ทับกัน ไม่ตัดคำ (ยาวเกิน → ย่อขนาดตัวอักษร) · แถบดำบนล่าง · ปัดสีเปลี่ยนฉาก · ตรงกลางโล่งให้คนเต้น
ต่างกัน: สีลูกกวาด (ชมพู/ส้ม/เหลือง/มิ้นต์/ฟ้า/ม่วง) เพราะเป็นเพลงเปิดงาน · ธีม Alice กระดาษตัด (ตัวละครออกแบบเอง) + คริสต์มาสนิดๆ
ฉาก: title → fall (ตกหลุม) → chorus (ทหารไพ่เต้น) → flash (ดอกไพ่เด้งตามจังหวะ) → tea (งานเลี้ยงน้ำชา) → roses (ระบายกุหลาบแดง) → doors (ประตูเปิดทีละห้อง) → night (พระจันทร์ยิ้ม) → final (หัวใจใหญ่) → outro (ทุกคนเต้น + 「ようこそ 不思議の国へ」)
ตัวละครเป็นหุ่นเงา (shadow puppet ตาม ref ของ Ford): เงาดำมีลายฉลุ ถือด้วยไม้ ขยับเป็นข้อต่อแข็งๆ ยกตามจังหวะ (`girl()` / `soldier()` / `puppetMove()`)

```bash
mkdir -p tools/mv/private/koi   # song.mp3 = bucket music ช่อง show1
curl https://lrclib.net/api/get/39040501 -o tools/mv/private/koi/lrc.json
python3 tools/mv/koi/build_cfg.py tools/mv/private/koi/lrc.json tools/mv/private/koi/cfg.json
CRF=14 node tools/mv/render.mjs "$PWD/tools/mv/koi/render.html" tools/mv/private/koi/cfg.json tools/mv/private/koi/song.mp3 tools/mv/private/koi/master.mp4
# 2-pass ที่ 1250k (เพลงยาว 4:12) → ~44MB
```
