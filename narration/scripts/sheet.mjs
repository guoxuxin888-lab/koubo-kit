// 片表编译：projects/<slug>/sheet.json + 字幕 SRT → src/films/<slug>/sheet.generated.ts
//   · 时间写台词锚点："L3"（第 3 条字幕开始）、"L3.end"、"L16+0.6"、"L9.end-0.2"，也可以直接写秒
//   · 场景开始时间可吸到配乐拍子上（sheet.snap = {bpm, offset, max}）
//   · 场景里的时间换成“本幕开始 = 0 秒”
//   · 查：字幕编号、场景顺序、事件是否落在本幕里、素材在不在 public
import fs from 'node:fs';
import path from 'node:path';

const ANCHOR = /^L(\d+)(\.end)?(?:([+-])(\d+(?:\.\d+)?))?$/;
const TIME_KEYS = new Set(['at', 'typeAt', 'sendAt', 'dockAt', 'shrinkAt']);
const MEDIA = /\.(jpe?g|png|webp|mp4|mov|webm|wav|mp3)$/i;

export function readSrt(file) {
  const t = (s) => {
    const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(s);
    if (!m) throw new Error(`字幕时间读不懂：${s}`);
    return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000;
  };
  return fs
    .readFileSync(file, 'utf8')
    .replace(/^﻿/, '')
    .replace(/\r/g, '')
    .trim()
    .split(/\n\n+/)
    .map((b) => {
      const l = b.split('\n');
      const i = l.findIndex((x) => x.includes('-->'));
      const [a, z] = l[i].split('-->');
      return {n: Number(l[i - 1]), from: t(a), to: t(z), text: l.slice(i + 1).join('')};
    });
}

export function compileSheet({app, slug}) {
  const dir = path.join(app, 'projects', slug);
  const raw = JSON.parse(fs.readFileSync(path.join(dir, 'sheet.json'), 'utf8'));
  const srt = readSrt(path.join(dir, raw.srt ?? 'source/字幕.srt'));
  const byN = new Map(srt.map((l) => [l.n, l]));
  const errors = [];
  const round = (v) => Math.round(v * 1000) / 1000;
  const resolve = (v, where) => {
    if (typeof v === 'number') return v;
    const m = ANCHOR.exec(String(v));
    if (!m) {
      errors.push(`${where}：时间写法不认识 "${v}"`);
      return 0;
    }
    const line = byN.get(Number(m[1]));
    if (!line) {
      errors.push(`${where}：没有第 ${m[1]} 条字幕`);
      return 0;
    }
    return round((m[2] ? line.to : line.from) + (m[3] ? (m[3] === '-' ? -1 : 1) * Number(m[4]) : 0));
  };
  const snap = (v) => {
    if (!raw.snap) return v;
    const beat = 60 / raw.snap.bpm;
    const k = Math.round((v - raw.snap.offset) / beat);
    const s = raw.snap.offset + k * beat;
    return Math.abs(s - v) <= (raw.snap.max ?? 0.15) && s >= 0 ? round(s) : v;
  };
  const end = resolve(raw.end, 'end');
  const froms = raw.scenes.map((s, i) => (i === 0 ? resolve(s.from, `第 1 幕 from`) : snap(resolve(s.from, `第 ${i + 1} 幕 from`))));
  const walk = (node, from, to, where, key) => {
    if (Array.isArray(node)) {
      if (key === 'drops') return node.map((v, i) => local(resolve(v, `${where}.drops[${i}]`), from, to, `${where}.drops[${i}]`));
      return node.map((v, i) => walk(v, from, to, `${where}[${i}]`, key));
    }
    if (node && typeof node === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(node)) {
        if (TIME_KEYS.has(k) || (k === 'from' && where.includes('panels'))) out[k] = local(resolve(v, `${where}.${k}`), from, to, `${where}.${k}`);
        else out[k] = walk(v, from, to, `${where}.${k}`, k);
      }
      return out;
    }
    if (typeof node === 'string' && MEDIA.test(node) && !fs.existsSync(path.join(app, 'public', node))) errors.push(`${where}：public 里没有 ${node}`);
    return node;
  };
  function local(abs, from, to, where) {
    if (abs < from - 0.2 || abs > to + 0.05) errors.push(`${where}：${abs.toFixed(2)} 秒不在本幕（${from.toFixed(2)}–${to.toFixed(2)}）里`);
    return round(Math.max(0, abs - from));
  }
  const scenes = raw.scenes.map((s, i) => {
    const from = froms[i];
    const to = froms[i + 1] ?? end;
    if (to <= from) errors.push(`第 ${i + 1} 幕（${s.type}）开始 ${from} 不早于下一幕 ${to}`);
    const {from: _f, ...rest} = s;
    return {from, ...walk(rest, from, to, `scenes[${i}]`, 'scene')};
  });
  for (const k of ['voice', 'music']) if (raw[k] && !fs.existsSync(path.join(app, 'public', raw[k].src))) errors.push(`${k}：public 里没有 ${raw[k].src}`);
  const sheet = {slug, title: raw.title, account: raw.account, theme: raw.theme ?? 'dark', voice: raw.voice, ...(raw.music ? {music: {...raw.music, volume: raw.music.volume.map(([t, v]) => [resolve(t, 'music.volume'), v])}} : {}), end, scenes};
  const lines = srt.filter((l) => l.from < end).map((l) => ({from: l.from, to: Math.min(l.to, end), text: l.text}));
  return {sheet, lines, errors};
}

export function buildSheet({app, slug, quiet = false}) {
  const {sheet, lines, errors} = compileSheet({app, slug});
  if (errors.length) throw new Error(`片表有 ${errors.length} 处问题：\n  ${errors.join('\n  ')}`);
  const out = path.join(app, 'src/films', slug, 'sheet.generated.ts');
  fs.writeFileSync(
    out,
    `// 由 npm run film -- build ${slug} 生成，不要手改；改 projects/${slug}/sheet.json\nimport type {Sheet} from '../../engine/types';\nimport type {Line} from '../../kit';\n\nexport const SHEET: Sheet = ${JSON.stringify(sheet, null, 1)};\n\nexport const LINES: Line[] = ${JSON.stringify(lines)};\n`,
  );
  if (!quiet) {
    console.log(`幕  类型      开始–结束（秒）`);
    sheet.scenes.forEach((s, i) => console.log(`${String(i + 1).padStart(2)}  ${s.type.padEnd(8)}  ${s.from.toFixed(2)}–${(sheet.scenes[i + 1]?.from ?? sheet.end).toFixed(2)}`));
    console.log(`总长 ${sheet.end.toFixed(2)} 秒，字幕 ${lines.length} 条 → ${path.relative(app, out)}`);
  }
  return {sheet, lines};
}
