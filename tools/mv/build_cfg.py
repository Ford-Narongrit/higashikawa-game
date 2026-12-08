# LRC (lrclib JSON) -> MV config: phrases with start/end and a style per phrase.
import json, re, sys
src, out, offset = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
d = json.load(open(src))
rows = []
for line in (d.get("syncedLyrics") or "").splitlines():
    m = re.match(r"\[(\d+):(\d+\.\d+)\]\s*(.*)", line)
    if m:
        rows.append((int(m[1]) * 60 + float(m[2]) + offset, m[3].strip()))
phrases = []
for i, (t, text) in enumerate(rows):
    if not text:
        continue
    end = rows[i + 1][0] if i + 1 < len(rows) else t + 5
    end = min(end, t + 7)
    parts = [p for p in re.split(r"[ 　]+", text) if p]
    # merge tiny pieces so a phrase is 3..10 chars when possible
    merged = []
    for p in parts:
        if merged and (len(merged[-1]) < 4 or len(p) < 3) and len(merged[-1]) + len(p) <= 11:
            merged[-1] += "　" + p
        else:
            merged.append(p)
    total = sum(len(p) for p in merged) or 1
    span = end - t
    cur = t
    for p in merged:
        dt = span * len(p) / total
        phrases.append({"t": round(cur, 3), "end": round(cur + dt, 3), "text": p})
        cur += dt
# chorus = a run of lines that appear 3 times, up to the next empty line
counts = {}
for _, x in rows: counts[x] = counts.get(x, 0) + 1
chorus, start = [], None
for i, (t, x) in enumerate(rows):
    if x and counts[x] >= 3 and start is None: start = t
    if start is not None and (not x or i == len(rows) - 1):
        chorus.append([round(start, 2), round(t if not x else t + 5, 2)]); start = None
cfg = {"beat0": 0.203, "spb": 0.3802, "chorus": chorus,
       "title": {"t": 0.3, "end": max(1.0, (phrases[0]["t"] if phrases else 5) - 0.4), "main": "恋", "sub": "星野源", "tag": "Performance 1"},
       "lines": phrases}
json.dump(cfg, open(out, "w"), ensure_ascii=False)
print("phrases", len(phrases), "first at", phrases[0]["t"], "longest", max(len(p["text"]) for p in phrases))
