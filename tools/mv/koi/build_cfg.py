# 恋 (koi) — LRC (lrclib 39040501) -> MV config for the cut-paper renderer in this folder.
# usage: python3 build_cfg.py private/koi/lrc.json private/koi/cfg.json
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
rows = []
for line in (d.get("syncedLyrics") or "").splitlines():
    m = re.match(r"\[(\d+):(\d+\.\d+)\]\s*(.*)", line)
    if m:
        rows.append((int(m[1]) * 60 + float(m[2]), m[3].strip()))

# same rules as 結び: lrclib timing as-is, shown a touch early; hummed lines left out
OFFSET = -0.1
SKIP = lambda text: text.startswith("Mm")
rows = [(t + OFFSET, x) for t, x in rows]

# scene windows (s) from the lyric structure of this recording (4:12, ~158 BPM)
SCENES = {
    "title":     [[0, 12.9]],
    "fall":      [[12.9, 49.0]],     # verse 1: down the rabbit hole
    "chorus":    [[49.0, 77.9]],     # chorus 1: card soldiers dance
    "flash":     [[77.9, 88.9]],     # instrumental: suits pop on the beat
    "tea":       [[88.9, 112.8]],    # verse 2: tea party
    "roses":     [[112.8, 141.5]],   # chorus 2: painting the roses
    "doors":     [[141.5, 165.4]],   # instrumental: doors open bar by bar
    "night":     [[165.4, 179.6]],   # bridge: grinning moon, snow
    "final":     [[179.6, 212.2]],   # final chorus: the big heart
    "outro":     [[212.2, 260]],     # instrumental outro: everyone dances
}
def scene_at(t):
    for k, ws in SCENES.items():
        for a, b in ws:
            if a <= t < b: return k
    return "outro"

lines = []
for i, (t, text) in enumerate(rows):
    if not text or SKIP(text): continue
    nxt = rows[i + 1][0] if i + 1 < len(rows) else t + 5
    sc = scene_at(t)
    lines.append({"t": round(t, 3), "end": round(min(nxt, t + 8), 3), "text": text,
                  "kind": "chorus" if sc in ("chorus", "roses", "final") else "verse", "final": sc == "final"})
cfg = {"beat0": 0.203, "spb": 0.3802, "scenes": SCENES, "title": {"main": "恋", "sub": "koi"}, "lines": lines}
json.dump(cfg, open(out, "w"), ensure_ascii=False)
print("lines", len(lines), {k: sum(scene_at(l["t"]) == k for l in lines) for k in SCENES})
