// koubo-rough-cut 公共函数：找工具、跑 ffmpeg、量响度、找停顿、本地识别、解析工程目录。
// 只依赖 Node（≥ 20）和 ffmpeg（要带 whisper 滤镜，8.0 以后的 full build）。不联网，不装 npm 包。
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exe = process.platform === 'win32' ? '.exe' : '';

/** 工具：先用本目录 tools/bin 里存的那份（版本固定），没有再用系统 PATH 里的 */
export const tool = (name) => {
  const local = path.join(KIT, 'tools', 'bin', name + exe);
  return fs.existsSync(local) ? local : name;
};

/** 识别模型：tools/models 里的；没有就找上一级 tools/asr（本机历史位置）。whisper.cpp 打不开中文路径，模型只放纯英文路径 */
export const modelPath = () => {
  const cands = [path.join(KIT, 'tools', 'models', 'ggml-small-q5_1.bin'), path.resolve(KIT, '..', 'tools', 'asr', 'ggml-small-q5_1.bin')];
  return cands.find((p) => fs.existsSync(p)) ?? null;
};

export const die = (msg) => {
  console.error('✗ ' + msg);
  process.exit(1);
};

/** 跑 ffmpeg / ffprobe，失败就停；返回 {stdout, stderr} */
export const run = (name, args, {allowFail = false} = {}) => {
  const r = spawnSync(tool(name), args, {encoding: 'utf8', maxBuffer: 1 << 28});
  if (r.error) die(`${name} 跑不起来：${r.error.message}（先跑 node src/cli.mjs setup）`);
  if (r.status !== 0 && !allowFail) die(`${name} 失败：\n${(r.stderr || '').split('\n').slice(-8).join('\n')}`);
  return r;
};
export const ff = (args, o) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], o);
/** 要读 ffmpeg 打在 stderr 里的统计（silencedetect / ebur128 / volumedetect）时用 */
export const ffStat = (args) => run('ffmpeg', ['-hide_banner', ...args]).stderr;

export const probe = (file) => {
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]).stdout);
  const v = j.streams.find((s) => s.codec_type === 'video');
  const a = j.streams.find((s) => s.codec_type === 'audio');
  const rot = Number(v?.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? v?.tags?.rotate ?? 0);
  const [fn, fd] = (v?.r_frame_rate ?? '0/1').split('/').map(Number);
  const swap = Math.abs(rot) === 90 || Math.abs(rot) === 270;
  return {
    duration: Number(j.format.duration),
    vcodec: v?.codec_name,
    acodec: a?.codec_name,
    // 按播放方向算的宽高（手机竖拍是 1920×1080 + 旋转 90）
    width: v ? (swap ? v.height : v.width) : 0,
    height: v ? (swap ? v.width : v.height) : 0,
    rotation: rot,
    fps: fd ? +(fn / fd).toFixed(3) : 0,
    sampleRate: Number(a?.sample_rate ?? 0),
  };
};

/** 响度：整体 LUFS、响度范围、峰值（ebur128） */
export const loudness = (file) => {
  const out = ffStat(['-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const tail = out.slice(out.lastIndexOf('Summary:'));
  const num = (re) => Number((tail.match(re) || [])[1]);
  return {I: num(/I:\s+(-?[\d.]+) LUFS/), LRA: num(/LRA:\s+(-?[\d.]+) LU/), peak: num(/Peak:\s+(-?[\d.]+) dBFS/)};
};

/** 停顿：[[开始, 结束], ...]（silencedetect） */
export const silences = (file, db = -35, minDur = 0.3, map = null) => {
  const out = ffStat(['-i', file, ...(map ? ['-map', map] : []), '-vn', '-af', `silencedetect=noise=${db}dB:d=${minDur}`, '-f', 'null', '-']);
  const res = [];
  let s0 = null;
  for (const l of out.split('\n')) {
    const a = l.match(/silence_start: ([-\d.]+)/);
    const b = l.match(/silence_end: ([-\d.]+)/);
    if (a) s0 = Math.max(0, Number(a[1]));
    if (b && s0 !== null) {
      res.push([s0, Number(b[1])]);
      s0 = null;
    }
  }
  return {list: res, open: s0};
};

/** 说话块 = 两段停顿之间（短于 0.12 秒的不算） */
export const speechChunks = (file, db, minDur) => {
  const dur = probe(file).duration;
  const {list, open} = silences(file, db, minDur);
  const sil = open !== null ? [...list, [open, dur]] : list;
  const chunks = [];
  let cur = 0;
  for (const [a, b] of sil) {
    if (a - cur > 0.12) chunks.push([cur, a]);
    cur = b;
  }
  if (dur - cur > 0.12) chunks.push([cur, dur]);
  return {dur, silences: sil, chunks};
};

// 滤镜参数里的路径：冒号要过两层转义（滤镜图一层、选项一层）
const escFilterPath = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\\\:');

/** 本地识别一个 wav，返回 [{from, to, text}]；模型不在就返回 null */
export const transcribe = (wav, {queue = 10} = {}) => {
  const model = modelPath();
  if (!model) return null;
  const srt = wav.replace(/\.wav$/i, '') + '.asr.srt';
  ff(['-i', wav, '-af', `whisper=model=${escFilterPath(model)}:language=zh:queue=${queue}:destination=${escFilterPath(srt)}:format=srt`, '-f', 'null', '-'], {allowFail: true});
  if (!fs.existsSync(srt)) return [];
  const lines = parseSrt(fs.readFileSync(srt, 'utf8'));
  fs.rmSync(srt, {force: true}); // 识别稿只是过程文件，不留在素材目录里
  return lines;
};

const toSec = (s) => {
  const [h, m, rest] = s.trim().split(':');
  const [sec, ms] = rest.split(',');
  return +h * 3600 + +m * 60 + +sec + +ms / 1000;
};
export const toStamp = (t) => {
  const ms = Math.round(t * 1000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
};
export const parseSrt = (text) =>
  text
    .split(/\r?\n\r?\n/)
    .map((b) => b.split(/\r?\n/))
    .filter((L) => L.length >= 3 && L[1].includes('-->'))
    .map((L) => {
      const [a, b] = L[1].split('-->');
      return {from: toSec(a), to: toSec(b), text: L.slice(2).join('')};
    });
export const writeSrt = (file, lines) => fs.writeFileSync(file, lines.map((l, i) => `${i + 1}\n${toStamp(l.from)} --> ${toStamp(l.to)}\n${l.text}\n`).join('\n'));

export const sha256 = (file) => {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(1 << 22);
  let n;
  while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n));
  fs.closeSync(fd);
  return h.digest('hex');
};

/**
 * 工程目录。两种用法：
 *   --project portrait|landscape --slug <片子>   用 projects.json 里登记的口播工程（竖版 / 横版）
 *   --dir <目录>                                  独立目录：source/ edit/ public/ 都在它下面（开源用户、临时活）
 */
export const workspace = (opts) => {
  if (opts.dir) {
    const root = path.resolve(opts.dir);
    const w = {root, source: path.join(root, 'source'), edit: path.join(root, 'edit'), pub: path.join(root, 'public'), film: null};
    for (const d of [w.source, w.edit, w.pub]) fs.mkdirSync(d, {recursive: true});
    return w;
  }
  if (!opts.project || !opts.slug) die('要给 --project portrait|landscape --slug <片子>，或者 --dir <目录>');
  const cfgFile = [path.join(KIT, 'projects.json'), path.join(KIT, 'projects.example.json')].find((p) => fs.existsSync(p));
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))[opts.project];
  if (!cfg) die(`projects.json 里没有登记 ${opts.project}`);
  const root = path.resolve(KIT, cfg.root);
  const w = {
    root,
    source: path.join(root, cfg.projects, opts.slug, 'source'),
    edit: path.join(root, cfg.projects, opts.slug, 'edit'),
    pub: path.join(root, cfg.public, opts.slug),
    film: path.join(root, cfg.films, opts.slug),
  };
  if (!fs.existsSync(path.dirname(w.source))) die(`片子没建：先在 ${root} 里跑 npm run film -- new ${opts.slug} "<片名>"`);
  for (const d of [w.source, w.edit, w.pub]) fs.mkdirSync(d, {recursive: true});
  return w;
};

/** 很小的参数解析：--key value / --flag，其余是位置参数 */
export const parseArgs = (argv, flags = []) => {
  const o = {_: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      if (flags.includes(k)) o[k] = true;
      else o[k] = argv[++i];
    } else o._.push(a);
  }
  return o;
};

export const round = (x, n = 3) => +x.toFixed(n);
