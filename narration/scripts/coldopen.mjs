// 冷开场（2026-12-01 作者看《AI做团购主图》自动测试片：“把后面的 4 套团购图的动画放到开头，这个开头口播切到后面”）。
// 开头是观点句（没数字、没证据画面），而前三分之一里有能出证据画面的句子——“N 张 / N 段”而且有一批同类素材（出图片 / 视频墙），
// 或者有为它找来的作者成片画面——就把那一两句（连同前面引出它的短句）挪到最前，原来的开头接在后面。
// 配音在句间停顿最低点剪开重拼（各段之间留 0.15 秒），字幕时间跟着平移，字一个不改。
// 用法：node scripts/coldopen.mjs <slug>            → 只看方案
//       node scripts/coldopen.mjs <slug> --apply    → 改 public/projects/<slug>/voice.wav、source/字幕.srt、source/原稿.txt，原件备份进 source/原始/
//       然后 node scripts/draft.mjs <slug> --force 重排片表。已经挪过（有 source/原始/）的不再挪，要重来先把原件拷回去。
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {clean, planColdOpen, range} from './draft.mjs';
import {readSrt} from './sheet.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAP = 0.15;
export {planColdOpen};

/** 单声道 16k 的音量包络（10 毫秒一格） */
const envelope = (wav) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', wav, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], {maxBuffer: 1 << 30});
  if (r.status !== 0) throw new Error(`读不了配音：${r.stderr}`);
  const b = Buffer.from(r.stdout);
  const pcm = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const env = [];
  for (let i = 0; i + 160 <= pcm.length; i += 160) {
    let s = 0;
    for (let k = i; k < i + 160; k++) s += pcm[k] * pcm[k];
    env.push(Math.sqrt(s / 160));
  }
  return env;
};

/** 在 t 附近（往前 0.35 秒、往后 0.15 秒）找最安静的那一刻下刀 */
const cutNear = (env, t) => {
  let best = t;
  let low = Infinity;
  for (let x = Math.max(0, t - 0.35); x <= t + 0.15; x += 0.01) {
    const i = Math.round(x * 100);
    const v = (env[i - 1] ?? 1) + (env[i] ?? 1) + (env[i + 1] ?? 1);
    if (v < low) (low = v), (best = x);
  }
  return Math.round(best * 1000) / 1000;
};

const ts = (s) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (v, w = 2) => String(v).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

export const applyColdOpen = (slug, plan, log = console.log) => {
  const dir = path.join(APP, 'projects', slug, 'source');
  const voice = path.join(APP, 'public', 'projects', slug, 'voice.wav');
  const bak = path.join(dir, '原始');
  if (fs.existsSync(bak)) throw new Error(`${bak} 已经有了：这条挪过一次，不再挪`);
  const lines = readSrt(path.join(dir, '字幕.srt'));
  const env = envelope(voice);
  const end = env.length / 100;
  const [s, e] = plan.move;
  const cs = cutNear(env, lines[s].from);
  const ce = e + 1 < lines.length ? cutNear(env, lines[e + 1].from) : end;
  // 新顺序：证据段 [cs, ce] → 原开头 [0, cs] → 其余 [ce, end]
  const segs = [
    {a: cs, b: ce, idx: [s, e]},
    {a: 0, b: cs, idx: [0, s - 1]},
    {a: ce, b: end, idx: [e + 1, lines.length - 1]},
  ].filter((g) => g.b - g.a > 0.05);
  let off = 0;
  const out = [];
  for (const g of segs) {
    for (const i of range(g.idx[0], g.idx[1])) {
      const l = lines[i];
      const from = Math.max(g.a, Math.min(g.b, l.from));
      const to = Math.max(from + 0.2, Math.min(g.b, l.to));
      out.push({from: off + from - g.a, to: off + to - g.a, text: l.text});
    }
    g.off = off;
    off += g.b - g.a + GAP;
  }
  fs.mkdirSync(bak, {recursive: true});
  for (const f of ['字幕.srt', '原稿.txt']) if (fs.existsSync(path.join(dir, f))) fs.copyFileSync(path.join(dir, f), path.join(bak, f));
  fs.copyFileSync(voice, path.join(bak, 'voice.wav'));
  // 拼配音：每段两头 8 毫秒淡入淡出防爆音，段间 0.15 秒静音（取一小段原声压成 0 音量，格式一致）
  const parts = [];
  const labels = [];
  segs.forEach((g, k) => {
    const d = g.b - g.a;
    parts.push(`[0:a]atrim=${g.a}:${g.b},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st=${Math.max(0, d - 0.008).toFixed(3)}:d=0.008[s${k}]`);
    labels.push(`[s${k}]`);
    if (k < segs.length - 1) {
      parts.push(`[0:a]atrim=0:${GAP},asetpts=PTS-STARTPTS,volume=0[g${k}]`);
      labels.push(`[g${k}]`);
    }
  });
  const tmp = voice.replace(/\.wav$/, '.coldopen.wav');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(bak, 'voice.wav'), '-filter_complex', `${parts.join(';')};${labels.join('')}concat=n=${labels.length}:v=0:a=1[out]`, '-map', '[out]', '-c:a', 'pcm_s16le', tmp], {encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`拼配音失败：${r.stderr}`);
  fs.renameSync(tmp, voice);
  fs.writeFileSync(path.join(dir, '字幕.srt'), out.map((l, i) => `${i + 1}\n${ts(l.from)} --> ${ts(l.to)}\n${l.text}\n`).join('\n'));
  fs.writeFileSync(path.join(dir, '原稿.txt'), out.map((l) => clean(l.text)).join('\n') + '\n');
  fs.writeFileSync(path.join(bak, 'coldopen.json'), JSON.stringify({at: new Date().toISOString(), ...plan, cuts: {cs, ce}, segs: segs.map(({a, b, off: o}) => ({from: a, to: b, newAt: o}))}, null, 1));
  log(`冷开场：第 ${s + 1}–${e + 1} 句挪到最前（配音在 ${cs.toFixed(2)} / ${ce.toFixed(2)} 秒处剪开），原件在 ${path.relative(APP, bak)}`);
  log('原稿.txt 改成按新顺序一行一句；以后重做字幕用 captions.mjs 加 --keep-lines');
  return out;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const slug = process.argv[2];
  if (!slug) {
    console.error('用法：node scripts/coldopen.mjs <slug> [--apply]');
    process.exit(1);
  }
  const dir = path.join(APP, 'projects', slug);
  const lines = readSrt(path.join(dir, 'source', '字幕.srt'));
  const af = path.join(dir, 'assets.json');
  const assets = fs.existsSync(af) ? JSON.parse(fs.readFileSync(af, 'utf8')).items ?? [] : [];
  const plan = planColdOpen(lines, assets);
  if (!plan) {
    console.log('开头已经有证据画面，或者前三分之一里没有能挪的证据句：不用冷开场');
    process.exit(0);
  }
  console.log(`方案：${plan.why}；新顺序 ${plan.order.slice(0, 8).map((i) => i + 1).join(' ')} …`);
  console.log(plan.order.slice(0, 6).map((i) => `  ${i + 1}. ${clean(lines[i].text)}`).join('\n'));
  if (process.argv.includes('--apply')) applyColdOpen(slug, plan);
  else console.log('确认后加 --apply');
}
