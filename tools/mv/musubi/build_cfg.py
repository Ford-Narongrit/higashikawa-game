# 結び (musubi) — LRC (lrclib JSON) -> MV config: lines + scene windows + beat grid.
# usage: python3 build_cfg.py private/musubi/lrc.json private/musubi/cfg.json
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
rows = []
for line in (d.get("syncedLyrics") or "").splitlines():
    m = re.match(r"\[(\d+):(\d+\.\d+)\]\s*(.*)", line)
    if m:
        rows.append((int(m[1]) * 60 + float(m[2]), m[3].strip()))

# scene windows (seconds), from the lyric structure + loudness of this recording (3:28, ~106 BPM)
SCENES = {
    "title":  [[0, 9.9]],
    "walk":   [[9.9, 44.2]],
    "chorus": [[44.2, 78.8], [103.1, 136.5]],
    "dip":    [[78.8, 87.0]],
    "line":   [[87.0, 103.1]],
    "bridge": [[136.5, 152.9]],
    "final":  [[152.9, 190.5]],
    "outro":  [[190.5, 210]],
}
def scene_at(t):
    for k, ws in SCENES.items():
        for a, b in ws:
            if a <= t < b: return k
    return "outro"

# lrclib 40035555 timestamps as-is, shown a touch early (lyric videos lead the voice slightly).
# A +0.3 s delay was tried and felt late (Ford, 2026-12-10).
OFFSET = -0.1
# Ford: leave out the hummed "Mm, ..." line
SKIP = lambda text: text.startswith("Mm")
rows = [(t + OFFSET, x) for t, x in rows]
lines, side = [], 0
for i, (t, text) in enumerate(rows):
    if not text or SKIP(text): continue
    nxt = rows[i + 1][0] if i + 1 < len(rows) else t + 5
    sc = scene_at(t)
    kind = "chorus" if sc in ("chorus", "final") else "verse"
    lines.append({"t": round(t, 3), "end": round(min(nxt, t + 8), 3), "text": text, "kind": kind,
                  "side": side % 2, "final": sc == "final"})
    if kind == "verse": side += 1
cfg = {"beat0": 0.53, "spb": 0.56604, "scenes": SCENES,
       "title": {"main": "結び", "sub": "musubi"}, "lines": lines}
json.dump(cfg, open(out, "w"), ensure_ascii=False)
print("lines", len(lines), "verse", sum(l["kind"] == "verse" for l in lines), "chorus", sum(l["kind"] == "chorus" for l in lines))
