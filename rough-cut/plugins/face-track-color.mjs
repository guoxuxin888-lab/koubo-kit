// 插件：按一块显眼的颜色找脸（头巾、亮色帽子、工牌绳……），给精剪里的推镜、人物框当焦点用。
// 不用模型：每 0.2 秒取一帧缩小，在画面上部找这个颜色的像素重心，脸中心 = 重心往下 offset × 画高，再前后 0.6 秒平均。
// 输出 face-track.json：[{at, x, y}]（at 是成片秒，x/y 是原片像素）。
// 用法：node plugins/face-track-color.mjs --project portrait --slug <片子> [--color red|green|blue|yellow] [--offset 0.16] [--top 0.75]
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {die, parseArgs, probe, tool, workspace} from '../src/lib.mjs';

const COLORS = {
  red: (R, G, B) => R > 140 && G < 80 && B < 80 && R - G > 90,
  green: (R, G, B) => G > 130 && R < 90 && B < 90 && G - R > 70,
  blue: (R, G, B) => B > 140 && R < 80 && G < 110 && B - R > 90,
  yellow: (R, G, B) => R > 170 && G > 150 && B < 90,
};

const o = parseArgs(process.argv.slice(2));
const w = workspace(o);
const test = COLORS[o.color ?? 'red'] ?? die(`不认识的颜色 ${o.color}，可选 ${Object.keys(COLORS).join(' / ')}`);
const offset = Number(o.offset ?? 0.16);
const top = Number(o.top ?? 0.75);
const src = path.join(w.pub, 'aroll.mp4');
if (!fs.existsSync(src)) die(`没有 ${src}（先跑 cut）`);
const info = probe(src);
const FPS = 5;
const W = info.width >= info.height ? 192 : 108;
const H = info.width >= info.height ? 108 : 192;
const r = spawnSync(tool('ffmpeg'), ['-v', 'error', '-i', src, '-vf', `fps=${FPS},scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {maxBuffer: 1 << 30});
const buf = r.stdout;
const n = Math.floor(buf.length / (W * H * 3));
const raw = [];
let last = {x: info.width / 2, y: info.height * 0.55};
for (let i = 0; i < n; i++) {
  let sx = 0, sy = 0, c = 0;
  const base = i * W * H * 3;
  for (let y = 0; y < H * top; y++)
    for (let x = 0; x < W; x++) {
      const p = base + (y * W + x) * 3;
      if (test(buf[p], buf[p + 1], buf[p + 2])) { sx += x; sy += y; c++; }
    }
  if (c >= 15) last = {x: (sx / c / W) * info.width, y: (sy / c / H) * info.height + offset * info.height};
  raw.push({at: i / FPS, ...last, c});
}
const K = 3;
const out = raw.map((p, i) => {
  const win = raw.slice(Math.max(0, i - K), i + K + 1);
  const avg = (k) => win.reduce((s, q) => s + q[k], 0) / win.length;
  return {at: +p.at.toFixed(2), x: Math.round(avg('x')), y: Math.round(avg('y'))};
});
const dir = w.film && fs.existsSync(w.film) ? w.film : w.edit;
fs.writeFileSync(path.join(dir, 'face-track.json'), JSON.stringify(out));
const xs = out.map((p) => p.x), ys = out.map((p) => p.y);
console.log(`${out.length} 帧 → ${path.join(dir, 'face-track.json')}`);
console.log(`x ${Math.min(...xs)}–${Math.max(...xs)}，y ${Math.min(...ys)}–${Math.max(...ys)}，没找到颜色 ${raw.filter((p) => p.c < 15).length} 帧（多的话换 --color 或调 --top）`);
