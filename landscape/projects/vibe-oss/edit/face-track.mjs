// 按头巾找脸：每 0.2 秒取一帧（缩到 192×108），在画面上半部分找饱和红色像素的重心，脸中心 = 头巾重心往下 0.09 画高。
// 输出 src/films/vibe-oss/face-track.json：[{at, x, y}]（原片 1920×1080 坐标，已平滑）。node projects/vibe-oss/edit/face-track.mjs
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, '../../../public/projects/vibe-oss/aroll.mp4');
const W = 192, H = 108, FPS = 5;
const r = spawnSync('ffmpeg', ['-v', 'error', '-i', src, '-vf', `fps=${FPS},scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {maxBuffer: 1 << 30});
const buf = r.stdout;
const n = Math.floor(buf.length / (W * H * 3));
const raw = [];
let last = {x: 930, y: 480};
for (let i = 0; i < n; i++) {
  let sx = 0, sy = 0, c = 0;
  const o = i * W * H * 3;
  // 头巾只会在画面上 65%、横向 20%–80% 里（桌上右下角也有红东西，排除）
  for (let y = 0; y < H * 0.65; y++) for (let x = Math.floor(W * 0.2); x < W * 0.8; x++) {
    const p = o + (y * W + x) * 3;
    const R = buf[p], G = buf[p + 1], B = buf[p + 2];
    if (R > 140 && G < 80 && B < 80 && R - G > 90) { sx += x; sy += y; c++; }
  }
  if (c >= 12) last = {x: (sx / c / W) * 1920, y: (sy / c / H) * 1080 + 0.09 * 1080};
  raw.push({at: i / FPS, ...last, c});
}
// 平滑：前后各 0.6 秒的滑动平均，避免小窗里人物抖
const K = 3;
const out = raw.map((p, i) => {
  const win = raw.slice(Math.max(0, i - K), i + K + 1);
  const avg = (k) => win.reduce((s, q) => s + q[k], 0) / win.length;
  return {at: +p.at.toFixed(2), x: Math.round(avg('x')), y: Math.round(avg('y'))};
});
fs.writeFileSync(path.resolve(here, '../../../src/films/vibe-oss/face-track.json'), JSON.stringify(out));
const xs = out.map((p) => p.x), ys = out.map((p) => p.y);
const miss = raw.filter((p) => p.c < 12).length;
console.log(`${out.length} 帧，x ${Math.min(...xs)}–${Math.max(...xs)}，y ${Math.min(...ys)}–${Math.max(...ys)}，没找到头巾 ${miss} 帧`);
