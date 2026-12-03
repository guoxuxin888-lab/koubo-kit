// 素材自动打码（2026-12-01）：Windows 自带中文 OCR 找字 → 命中打码规则的整行糊掉 → 再识别一遍确认看不到了。
//   规则在 library/mask-rules.json：terms（品牌名、门店名、人名，客户要求打码的）+ patterns（电话、门店数、服务人次这类能认出是谁家的）。
//   --peer：同行素材，额外把“能认出是哪家”的背书数字糊掉（门店数、服务人次、年份、地址）。
//   图片直接处理；视频每秒抽一帧识别，所有帧里找到的位置合起来整段糊。
// 用法：node scripts/mask.mjs <输入> <输出> [--peer] [--term 词 ...]
// 返回 {found:[{text, box}], verified, out}。认不出的字（艺术字、斜体英文、Logo 图形）不保证能找到——人看一眼才算数。
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(here, '..');
const RULES = path.join(APP, 'library', 'mask-rules.json');

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 1 << 26});
  if (r.status !== 0) throw new Error(`${cmd} 失败：${(r.stderr || r.stdout || '').slice(0, 400)}`);
  return r.stdout;
};
const winPath = (p) => path.resolve(p).replace(/\//g, '\\');

/** OCR：返回按行合并的 [{text, x, y, w, h}] */
export const ocrLines = (img) => {
  const raw = run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', winPath(path.join(here, 'ocr.ps1')), winPath(img)]).trim();
  const words = raw ? JSON.parse(raw) : [];
  const lines = new Map();
  words.forEach((w, i) => {
    // 同一行文字可能在图上出现两次，用“文字 + 大致行高位置”区分
    const key = `${w.line}@${Math.round(w.y / Math.max(8, w.h))}`;
    const b = lines.get(key) ?? {text: w.line.replace(/\s+/g, ''), x: 1e9, y: 1e9, X: 0, Y: 0, h: 0, i};
    b.x = Math.min(b.x, w.x);
    b.y = Math.min(b.y, w.y);
    b.X = Math.max(b.X, w.x + w.w);
    b.Y = Math.max(b.Y, w.y + w.h);
    b.h = Math.max(b.h, w.h);
    lines.set(key, b);
  });
  return [...lines.values()].map((b) => ({text: b.text, x: b.x, y: b.y, w: b.X - b.x, h: b.Y - b.y}));
};

// 能认出“是哪一家”的字：规模背书、电话、地址、社交号。普通服务说明（“请到附近门店预约”）不算，糊了反而丢内容
// 2026-12-01 验证：“①肩颈放松”的圈码会被认成“@”，社交号只认 @ 后面跟英文数字
const PEER = [
  /\d+\s*余?家(门店|店|分店)?$|全国.*(门店|连锁)|连锁门店|分店\d+/,
  /万.*人次|\d+\s*万?余?人次/,
  /\d{3,4}[-\s]?\d{7,8}|1[3-9]\d{9}/, // 电话
  /路\d+号|街\d+号|大厦|广场.*层|地址[:：]/,
  /微信[号:：]|VX[:：]|公众号|小红书号|抖音号|@[A-Za-z0-9_]{3,}/i,
  /成立于|始于\d{4}|\d{4}年创立/,
];

export const loadRules = (extra = []) => {
  const cfg = fs.existsSync(RULES) ? JSON.parse(fs.readFileSync(RULES, 'utf8')) : {terms: [], patterns: []};
  return {terms: [...(cfg.terms ?? []), ...extra].map((t) => t.replace(/\s+/g, '').toLowerCase()), patterns: (cfg.patterns ?? []).map((p) => new RegExp(p, 'i'))};
};

const hits = (lines, rules, peer, subs = null) =>
  lines.filter((l) => {
    if (subs && l.y > subs.H * 0.62 && Math.abs(l.x + l.w / 2 - subs.W / 2) < subs.W * 0.12 && l.w < subs.W * 0.8) return true;
    const t = l.text.toLowerCase();
    return rules.terms.some((k) => k && t.includes(k)) || rules.patterns.some((re) => re.test(l.text)) || (peer && PEER.some((re) => re.test(l.text)));
  });

/** 打码框：比字大一圈，下面多留一点（Logo 下常有一行英文小字，OCR 认不出） */
const pad = (b, W, H) => {
  const x = Math.max(0, Math.round(b.x - 1.1 * b.h));
  const y = Math.max(0, Math.round(b.y - 0.4 * b.h));
  const X = Math.min(W, Math.round(b.x + b.w + 1.1 * b.h));
  const Y = Math.min(H, Math.round(b.y + b.h + 1.0 * b.h));
  return {x, y, w: X - x, h: Y - y};
};

const size = (file) => {
  const [w, h] = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).trim().split(',').map(Number);
  const d = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim()) || 0;
  return {W: w, H: h, dur: d};
};

const blurGraph = (boxes) => {
  if (!boxes.length) return 'null';
  const parts = [`[0:v]split=${boxes.length + 1}[base]${boxes.map((_, i) => `[s${i}]`).join('')}`];
  // 模糊半径不能超过框短边的一半（色度通道再减半）；框太小时先缩小再放大，糊得一样彻底
  boxes.forEach((b, i) => {
    const r = Math.max(2, Math.min(Math.floor(Math.min(b.w, b.h) / 4) - 1, Math.round(b.h / 3)));
    parts.push(`[s${i}]crop=${b.w}:${b.h}:${b.x}:${b.y},scale=${Math.max(2, Math.round(b.w / 6))}:${Math.max(2, Math.round(b.h / 6))},scale=${b.w}:${b.h}:flags=bilinear,boxblur=${r}:2[b${i}]`);
  });
  let cur = 'base';
  boxes.forEach((b, i) => {
    const nx = i === boxes.length - 1 ? 'out' : `o${i}`;
    parts.push(`[${cur}][b${i}]overlay=${b.x}:${b.y}[${nx}]`);
    cur = nx;
  });
  return parts.join(';');
};

const isVideo = (f) => /\.(mp4|mov|webm|mkv)$/i.test(f);

export const maskFile = (src, out, {peer = false, terms = [], subtitles = false} = {}) => {
  const rules = loadRules(terms);
  const {W, H, dur} = size(src);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mask-'));
  try {
    const frames = [];
    if (isVideo(src)) {
      const n = Math.max(1, Math.min(20, Math.floor(dur)));
      for (let i = 0; i < n; i++) {
        const f = path.join(tmp, `f${i}.png`);
        run('ffmpeg', ['-v', 'error', '-y', '-ss', String(((i + 0.5) * dur) / n), '-i', src, '-frames:v', '1', f]);
        frames.push(f);
      }
    } else {
      const f = path.join(tmp, 'f0.png');
      run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-frames:v', '1', f]);
      frames.push(f);
    }
    const found = [];
    for (const f of frames) for (const l of hits(ocrLines(f), rules, peer, subtitles ? {W, H} : null)) {
      const b = pad(l, W, H);
      // 和已有的框差不多就并起来
      const same = found.find((o) => Math.abs(o.box.x - b.x) < b.h && Math.abs(o.box.y - b.y) < b.h);
      if (same) {
        const X = Math.max(same.box.x + same.box.w, b.x + b.w);
        const Y = Math.max(same.box.y + same.box.h, b.y + b.h);
        same.box.x = Math.min(same.box.x, b.x);
        same.box.y = Math.min(same.box.y, b.y);
        same.box.w = X - same.box.x;
        same.box.h = Y - same.box.y;
      } else found.push({text: l.text, box: b});
    }
    fs.mkdirSync(path.dirname(out), {recursive: true});
    const g = blurGraph(found.map((f) => f.box));
    const fc = g === 'null' ? ['-vf', 'null'] : ['-filter_complex', g, '-map', '[out]'];
    if (isVideo(src)) run('ffmpeg', ['-v', 'error', '-y', '-i', src, ...fc, ...(g === 'null' ? [] : ['-map', '0:a?']), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'copy', out]);
    else run('ffmpeg', ['-v', 'error', '-y', '-i', src, ...fc, ...(/\.jpe?g$/i.test(out) ? ['-q:v', '2'] : []), out]);
    // 复查：打完码再识别一遍，命中的字不应再出现
    const check = path.join(tmp, 'check.png');
    run('ffmpeg', ['-v', 'error', '-y', ...(isVideo(out) ? ['-ss', String(dur / 2)] : []), '-i', out, '-frames:v', '1', check]);
    const left = hits(ocrLines(check), rules, peer, subtitles ? {W, H} : null).map((l) => l.text);
    return {src, out, found, verified: left.length === 0, left};
  } finally {
    for (const f of fs.readdirSync(tmp)) fs.unlinkSync(path.join(tmp, f));
    fs.rmdirSync(tmp);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const terms = [];
  args.forEach((a, i) => a === '--term' && terms.push(args[i + 1]));
  const [src, out] = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--term');
  if (!src || !out) {
    console.error('用法：node scripts/mask.mjs <输入> <输出> [--peer] [--term 词 ...]');
    process.exit(1);
  }
  const r = maskFile(src, out, {peer: args.includes('--peer'), terms});
  console.log(JSON.stringify(r, null, 1));
}
