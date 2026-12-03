// 量脸：成片画面里脸在哪、多大。精剪的人物框靠它自动取景——不再有人手填“原片宽高、脸的位置、放大倍数”。
//   检测：Windows 自带的人脸检测（Windows.Media.FaceAnalysis，离线、不用下载模型），每 0.5 秒看一帧；
//         不是 Windows 或检测不出来：--marker red 按显眼的颜色（头巾、帽子）估；再不行 --face x,y,w,h 手动给。
//   输出：public/…/media.json 的 face（中位的脸框：中心 x y、宽 w、高 h，h = 额头到下巴，成片像素）和 faceTrack（脸中心轨迹，已平滑）；
//         edit/face-check.jpg 四帧画了框的对照图，拿不准就看它。
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ff, probe, round, tool} from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EVERY = 0.5;
const SMALL = 540; // 检测用的缩小宽度（竖片）；横片按同样的短边

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

/** 读写 media.json：每一步只改自己那几项 */
export const readMedia = (w) => {
  const f = path.join(w.pub, 'media.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
};
export const writeMedia = (w, patch) => {
  const f = path.join(w.pub, 'media.json');
  const next = {...readMedia(w), ...patch};
  fs.writeFileSync(f, JSON.stringify(next, null, 1));
  return next;
};

const rmQuiet = (p) => {
  // 有的 Agent 环境会拦批量删除：删不掉就留着，不让它打断流程
  try {
    fs.rmSync(p, {recursive: true, force: true});
  } catch {
    console.log(`  （临时目录没删掉，可以手动删：${p}）`);
  }
};

const winFaces = (dir, files) => {
  if (process.platform !== 'win32') return null;
  const list = path.join(dir, 'list.txt');
  fs.writeFileSync(list, files.join('\n'));
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(HERE, 'winface.ps1'), list], {encoding: 'utf8', maxBuffer: 1 << 26});
  if (r.error || r.status !== 0) return null;
  const rows = r.stdout.split(/\r?\n/).filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
  return rows.length === files.length && !rows[0].error ? rows : null;
};

const MARKERS = {
  red: (R, G, B) => R > 140 && G < 80 && B < 80 && R - G > 90,
  green: (R, G, B) => G > 130 && R < 90 && B < 90 && G - R > 70,
  blue: (R, G, B) => B > 140 && R < 80 && G < 110 && B - R > 90,
  yellow: (R, G, B) => R > 170 && G > 150 && B < 90,
};
/** 按头巾这类色块估脸：色块宽 ≈ 脸宽，脸从色块上沿往下约 1.35 个脸宽 */
const markerFaces = (video, info, color, times) => {
  const test = MARKERS[color];
  if (!test) return null;
  const W = info.width >= info.height ? 192 : 108;
  const H = Math.round((W * info.height) / info.width);
  const r = spawnSync(tool('ffmpeg'), ['-v', 'error', '-i', video, '-vf', `fps=${1 / EVERY},scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {maxBuffer: 1 << 30});
  const buf = r.stdout;
  const n = Math.min(times.length, Math.floor(buf.length / (W * H * 3)));
  const k = info.width / W;
  return Array.from({length: n}, (_, i) => {
    let x0 = W, x1 = 0, y0 = H, y1 = 0, c = 0;
    const base = i * W * H * 3;
    for (let y = 0; y < H * 0.8; y++)
      for (let x = 0; x < W; x++) {
        const p = base + (y * W + x) * 3;
        if (test(buf[p], buf[p + 1], buf[p + 2])) { c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
    if (c < 15) return null;
    const fw = (x1 - x0 + 1) * k;
    return {x: x0 * k, y: y0 * k, w: fw, h: fw * 1.35};
  });
};

/**
 * @returns {{face:{x,y,w,h}, faceTrack:{at,x,y}[], hit:number, mode:string}|null}
 */
export const detectFace = (video, {marker, manual} = {}) => {
  const info = probe(video);
  if (manual) {
    const [x, y, w, h] = manual.split(',').map(Number);
    if (![x, y, w, h].every(Number.isFinite)) throw new Error('--face 要写成 中心x,中心y,宽,高（成片像素）');
    return {face: {x, y, w, h}, faceTrack: [], hit: 1, mode: 'manual', info};
  }
  const times = Array.from({length: Math.max(1, Math.floor(info.duration / EVERY))}, (_, i) => i * EVERY);
  let boxes = null; // 每帧一个 {x,y,w,h}（左上角 + 宽高，成片像素）或 null
  let mode = '';
  if (!marker) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'koubo-face-'));
    const sw = info.width >= info.height ? Math.round((SMALL * info.width) / info.height / 2) * 2 : SMALL;
    ff(['-i', video, '-vf', `fps=${1 / EVERY},scale=${sw}:-2`, '-q:v', '4', path.join(dir, 'f%05d.jpg')]);
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(dir, f).replace(/\\/g, '/'));
    const rows = winFaces(dir, files);
    if (rows) {
      mode = 'windows';
      const k = info.width / sw;
      // 一帧里有几张脸时取最大的（口播的人离镜头最近）
      boxes = rows.map((r) => {
        const f = (r.faces ?? []).sort((a, b) => b.w * b.h - a.w * a.h)[0];
        return f ? {x: f.x * k, y: f.y * k, w: f.w * k, h: f.h * k} : null;
      });
    }
    rmQuiet(dir);
  }
  if (!boxes) {
    boxes = markerFaces(video, info, marker ?? 'red', times);
    mode = `marker-${marker ?? 'red'}`;
  }
  if (!boxes) return null;
  // 第 i 帧在 i × 0.5 秒（ffmpeg 抽出的帧数可能比按时长算的多一帧）
  const got = boxes.map((b, i) => (b ? {at: i * EVERY, cx: b.x + b.w / 2, cy: b.y + b.h / 2, w: b.w, h: b.h} : null)).filter(Boolean);
  const hit = got.length / boxes.length;
  if (got.length < 3) return {face: null, faceTrack: [], hit, mode, info};
  // 中心轨迹：前后各 1 秒平均（手持会晃，但不要跟着每一下点头抖）
  const track = got.map((p, i) => {
    const win = got.filter((q) => Math.abs(q.at - p.at) <= 1.0);
    return {at: round(p.at, 2), x: Math.round(win.reduce((s, q) => s + q.cx, 0) / win.length), y: Math.round(win.reduce((s, q) => s + q.cy, 0) / win.length)};
  });
  const face = {x: Math.round(median(got.map((p) => p.cx))), y: Math.round(median(got.map((p) => p.cy))), w: Math.round(median(got.map((p) => p.w))), h: Math.round(median(got.map((p) => p.h)))};
  return {face, faceTrack: track, hit: round(hit, 2), mode, info};
};

/** 四帧画了框的对照图 */
export const faceCheckImage = (video, res, out) => {
  const {face, faceTrack, info} = res;
  if (!face) return null;
  const at = (t) => {
    if (!faceTrack.length) return face;
    const p = faceTrack.reduce((a, b) => (Math.abs(b.at - t) < Math.abs(a.at - t) ? b : a));
    return {...face, x: p.x, y: p.y};
  };
  const ts = [0.1, 0.35, 0.65, 0.9].map((k) => round(info.duration * k, 2));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'koubo-facecheck-'));
  const parts = ts.map((t, i) => {
    const f = at(t);
    const o = path.join(dir, `c${i}.jpg`);
    ff(['-ss', String(t), '-i', video, '-frames:v', '1', '-vf', `drawbox=x=${Math.round(f.x - f.w / 2)}:y=${Math.round(f.y - f.h / 2)}:w=${f.w}:h=${f.h}:color=lime:t=8,scale=-2:640`, o]);
    return o;
  });
  ff([...parts.flatMap((p) => ['-i', p]), '-filter_complex', `${parts.map((_, i) => `[${i}]`).join('')}hstack=inputs=${parts.length}`, out]);
  rmQuiet(dir);
  return out;
};

/** 量脸并写进 media.json；返回一句话结果 */
export const faceStep = (w, {marker, manual, log = console.log} = {}) => {
  const video = path.join(w.pub, 'aroll.mp4');
  if (!fs.existsSync(video)) throw new Error(`没有 ${video}（先跑 cut）`);
  const res = detectFace(video, {marker, manual});
  if (!res || !res.face) {
    log(`✗ 没找到脸${res ? `（检出率 ${Math.round(res.hit * 100)}%）` : ''}。可以：--marker red|green|blue|yellow 按头巾 / 帽子的颜色估，或 --face 中心x,中心y,宽,高 手动给（成片像素）`);
    return null;
  }
  const {face, faceTrack, hit, mode, info} = res;
  if (hit < 0.3 && mode !== 'manual') {
    // 只有零星几帧“检出”多半是误检（对着屏幕、物件拍的片子没有脸）：按没有脸处理，精剪会把它当画面片
    writeMedia(w, {face: null, faceTrack: []});
    log(`脸：没有（只有 ${Math.round(hit * 100)}% 的帧像是有脸，按没有处理——这条片按“画面片”做，不缩人物框）。画面里确实有人的话：--marker 颜色 或 --face 中心x,中心y,宽,高`);
    return null;
  }
  writeMedia(w, {face: {...face, mode, hit}, faceTrack});
  const img = faceCheckImage(video, res, path.join(w.edit, 'face-check.jpg'));
  const share = Math.round((face.h / info.height) * 100);
  log(`脸：中心 (${face.x}, ${face.y})，宽 ${face.w} 高 ${face.h}（占画面高 ${share}%${share >= 28 ? '，近景' : share <= 14 ? '，半身 / 全身' : ''}），检出率 ${Math.round(hit * 100)}%，方式 ${mode}`);
  if (hit < 0.6) log('  ⚠ 检出率偏低：看一眼对照图，不对就用 --marker 或 --face');
  if (img) log(`  对照图 ${img}`);
  return res;
};
