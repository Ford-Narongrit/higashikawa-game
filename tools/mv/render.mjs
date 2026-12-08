// node mvrender.mjs <render.html> <cfg.json> <audio> <out.mp4> [from] [to] [fps]
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
const [html, cfgPath, audio, out, from = "0", to = "", fpsArg = "30"] = process.argv.slice(2);
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const fps = Number(fpsArg), t0 = Number(from);
const dur = to ? Number(to) - t0 : 999999;
const b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
await page.addInitScript((c) => { window.MV_CFG = c; }, cfg);
await page.goto("file://" + html);
await page.evaluate(() => document.fonts.ready);
const audioDur = Number(await new Promise((r) => {
  const p = spawn("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]);
  let s = ""; p.stdout.on("data", (d) => (s += d)); p.on("close", () => r(s.trim()));
}));
const n = Math.ceil(Math.min(dur, audioDur - t0) * fps);
const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-",
  "-ss", String(t0), "-t", String(n / fps), "-i", audio,
  "-c:v", "libx264", "-preset", "medium", "-crf", process.env.CRF || "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out], { stdio: ["pipe", "inherit", "inherit"] });
const start = Date.now();
for (let i = 0; i < n; i++) {
  const url = await page.evaluate((t) => window.frameJpeg(t, 0.92), t0 + i / fps);
  const buf = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 300 === 0) console.log(`frame ${i}/${n} (${((Date.now() - start) / 1000).toFixed(0)}s)`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await b.close();
console.log("done", out, ((Date.now() - start) / 1000).toFixed(0) + "s");
