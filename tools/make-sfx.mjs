#!/usr/bin/env node
// 动效库音效全部用代码合成（无采样、无版权问题）：node tools/make-sfx.mjs <输出目录>
// 输出 <名字>.mp3（峰值统一 -6 dBFS）和 peaks.json（每个声音最响的那一刻，SfxTrack 用它把声音的峰值对准画面动作帧）。
// 名字和用途与 src/claude-kit/core/sfx.tsx 的 KIT_SFX 一一对应。需要本机有 ffmpeg（转 mp3）。
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const out = path.resolve(process.argv[2] ?? 'sfx-out');
fs.mkdirSync(out, {recursive: true});
const SR = 48000;
const TAU = Math.PI * 2;
let seed = 12345;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const buf = (sec) => new Float32Array(Math.floor(sec * SR));
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const mix = (dst, src, at = 0, g = 1) => { const o = Math.floor(at * SR); for (let i = 0; i < src.length && i + o < dst.length; i++) dst[i + o] += src[i] * g; return dst; };

/** 扫频带通噪声：from→to 赫兹，peak 是包络最高点（0–1） */
const noise = (sec, {from = 500, to = 3000, peak = 0.4, q = 0.7, gain = 0.5, curve = 1.6} = {}) => {
  const a = buf(sec);
  let lo = 0, bd = 0;
  for (let i = 0; i < a.length; i++) {
    const p = i / a.length, c = from * (to / from) ** p;
    const f = Math.min(0.9, 2 * Math.sin((Math.PI * c) / SR));
    const hi = rand() * 2 - 1 - lo - q * bd;
    bd += f * hi; lo += f * bd;
    const env = p < peak ? p / peak : ((1 - p) / (1 - peak)) ** curve;
    a[i] = bd * env * gain;
  }
  return a;
};
/** 正弦音：频率可随时间变（f0→f1，指数），decay 秒衰减，attack 秒起音，partials 泛音 [倍数, 音量] */
const tone = (sec, {f0 = 440, f1 = f0, decay = 0.3, attack = 0.002, partials = [[1, 1]], gain = 0.5, glide = sec} = {}) => {
  const a = buf(sec);
  const ph = partials.map(() => 0);
  for (let i = 0; i < a.length; i++) {
    const t = i / SR, f = f0 * (f1 / f0) ** Math.min(1, t / glide);
    let v = 0;
    partials.forEach(([m, g], k) => { ph[k] += (TAU * f * m) / SR; v += Math.sin(ph[k]) * g; });
    a[i] = v * Math.exp(-t / decay) * Math.min(1, t / attack) * gain;
  }
  return a;
};
const bell = (midi, sec = 1, gain = 0.5) => tone(sec, {f0: hz(midi), decay: sec * 0.35, partials: [[1, 1], [2.76, 0.35], [5.4, 0.15]], gain});
const click = (f = 2600, gain = 0.6) => mix(tone(0.05, {f0: f, decay: 0.006, gain}), noise(0.03, {from: 3000, to: 6000, peak: 0.05, gain: gain * 0.6}));
const thud = (midi = 40, gain = 0.8, sec = 0.45) => tone(sec, {f0: hz(midi) * 2.2, f1: hz(midi), glide: 0.04, decay: 0.09, attack: 0.001, partials: [[1, 1], [2, 0.2]], gain});
const seq = (sec, items) => { const a = buf(sec); for (const [at, s, g] of items) mix(a, s, at, g ?? 1); return a; };

const S = {
  'whoosh-soft': () => noise(0.55, {from: 400, to: 2600, peak: 0.35, gain: 0.55}),
  'whoosh-fast': () => noise(0.3, {from: 700, to: 4200, peak: 0.33, gain: 0.6}),
  'whoosh-cine': () => mix(noise(1.1, {from: 250, to: 3200, peak: 0.42, q: 0.6, gain: 0.55}), tone(1.1, {f0: 70, f1: 120, decay: 0.6, attack: 0.3, gain: 0.25})),
  'impact-deep': () => seq(1.4, [[0, tone(1.4, {f0: 120, f1: 42, glide: 0.09, decay: 0.45, attack: 0.001, partials: [[1, 1], [2, 0.25]], gain: 0.9})], [0, noise(0.5, {from: 3800, to: 400, peak: 0.02, gain: 0.35})], [0, click(1800, 0.5)]]),
  'impact-big': () => seq(2.6, [[0, noise(1.18, {from: 220, to: 5200, peak: 0.98, q: 0.5, gain: 0.45})], [1.18, S['impact-deep']()]]),
  riser: () => mix(noise(1.75, {from: 240, to: 5200, peak: 0.97, q: 0.5, gain: 0.5}), tone(1.75, {f0: 110, f1: 440, decay: 9, attack: 1.5, gain: 0.12})),
  subdrop: () => tone(0.9, {f0: 110, f1: 32, glide: 0.5, decay: 0.35, attack: 0.004, gain: 0.9}),
  page: () => noise(0.62, {from: 1400, to: 5200, peak: 0.37, q: 1.1, gain: 0.45}),
  page2: () => noise(0.4, {from: 1800, to: 6000, peak: 0.28, q: 1.1, gain: 0.45}),
  pen: () => { const a = buf(0.4); for (let k = 0; k < 7; k++) mix(a, noise(0.05, {from: 2500 + rand() * 2000, to: 4000, peak: 0.3, q: 1.4, gain: 0.5}), k * 0.045 + rand() * 0.01); return a; },
  marker: () => noise(0.7, {from: 2200, to: 3200, peak: 0.5, q: 0.9, gain: 0.35, curve: 1}),
  land: () => mix(thud(43, 0.9, 0.4), noise(0.08, {from: 2000, to: 800, peak: 0.05, gain: 0.25})),
  stamp: () => mix(thud(41, 1, 0.45), noise(0.12, {from: 1800, to: 700, peak: 0.03, q: 0.9, gain: 0.6})),
  touch: () => tone(0.1, {f0: 1250, decay: 0.02, gain: 0.45}),
  click: () => click(2600),
  click2: () => click(3300, 0.55),
  mouse: () => seq(0.2, [[0, click(2900, 0.5)], [0.07, click(2400, 0.4)]]),
  typing: () => { const a = buf(1.3); for (let k = 0; k < 11; k++) mix(a, click(2000 + rand() * 1500, 0.35 + rand() * 0.2), 0.02 + k * 0.11 + rand() * 0.03); return a; },
  pop: () => tone(0.14, {f0: 520, f1: 1180, glide: 0.05, decay: 0.05, gain: 0.6}),
  ding: () => bell(91, 1.2, 0.55),
  tick: () => { const a = buf(0.7); for (let k = 0; k < 10; k++) mix(a, tone(0.04, {f0: hz(98), decay: 0.008, gain: 0.4}), k * 0.065); return a; },
  success: () => seq(1.1, [[0, bell(72, 0.8, 0.35)], [0.08, bell(76, 0.8, 0.35)], [0.16, bell(79, 0.9, 0.4)], [0.24, bell(84, 1, 0.45)]]),
  glitch: () => { const a = buf(0.6); for (let k = 0; k < 9; k++) { const s = noise(0.03 + rand() * 0.05, {from: 300 + rand() * 4000, to: 600 + rand() * 6000, peak: 0.1, q: 0.3, gain: 0.6}); for (let i = 0; i < s.length; i++) s[i] = Math.round(s[i] * 6) / 6; mix(a, s, k * 0.06); } return a; },
  snap: () => mix(noise(0.12, {from: 4000, to: 1500, peak: 0.05, q: 0.6, gain: 0.7}), tone(0.12, {f0: 2100, decay: 0.02, gain: 0.3})),
  swell: () => mix(noise(2.3, {from: 150, to: 3000, peak: 0.95, q: 0.5, gain: 0.4}), tone(2.3, {f0: hz(50), decay: 20, attack: 2.1, partials: [[1, 1], [1.5, 0.5], [2, 0.4]], gain: 0.25})),
  drone: () => tone(4, {f0: hz(38), decay: 30, attack: 1.0, partials: [[1, 1], [1.5, 0.4], [2, 0.3], [3, 0.1]], gain: 0.4}),
  zap: () => tone(0.5, {f0: 2400, f1: 180, glide: 0.4, decay: 0.2, attack: 0.002, partials: [[1, 1], [1.01, 0.8], [3, 0.2]], gain: 0.45}),
  stinger: () => seq(1, [[0, tone(1, {f0: hz(62), decay: 0.35, attack: 0.01, partials: [[1, 1], [2, 0.5], [3, 0.35], [4, 0.2]], gain: 0.25})], [0, tone(1, {f0: hz(69), decay: 0.35, attack: 0.01, partials: [[1, 1], [2, 0.5], [3, 0.3]], gain: 0.2})], [0, noise(0.2, {from: 3000, to: 1200, peak: 0.05, gain: 0.25})]]),
  bassdrop: () => tone(0.9, {f0: 90, f1: 28, glide: 0.7, decay: 0.4, attack: 0.001, gain: 0.95}),
  ding3: () => seq(0.9, [[0, bell(88, 0.5, 0.45)], [0.14, bell(88, 0.5, 0.45)], [0.28, bell(93, 0.6, 0.5)]]),
  idea: () => seq(1, [[0, bell(84, 0.6, 0.4)], [0.12, bell(91, 0.9, 0.5)]]),
  squash: () => tone(0.5, {f0: 520, f1: 140, glide: 0.35, decay: 0.2, attack: 0.005, partials: [[1, 1], [2, 0.3]], gain: 0.5}),
  maraca: () => { const a = buf(0.8); for (let k = 0; k < 6; k++) mix(a, noise(0.09, {from: 5000, to: 8000, peak: 0.3, q: 1.2, gain: 0.5}), k * 0.12); return a; },
  knock: () => seq(0.5, [[0, tone(0.15, {f0: 820, decay: 0.03, partials: [[1, 1], [2.3, 0.4]], gain: 0.6})], [0.16, tone(0.15, {f0: 900, decay: 0.03, partials: [[1, 1], [2.3, 0.4]], gain: 0.6})]]),
  zipper: () => { const a = buf(0.55); for (let k = 0; k < 16; k++) mix(a, noise(0.02, {from: 2000 + k * 200, to: 4000 + k * 200, peak: 0.2, q: 1.3, gain: 0.45}), k * 0.03); return a; },
  tear: () => { const a = buf(0.6); for (let k = 0; k < 22; k++) mix(a, noise(0.03, {from: 900 + k * 120, to: 3000 + k * 150, peak: 0.2, q: 0.9, gain: 0.5 * (1 - k / 26)}), k * 0.022 + rand() * 0.006); return a; },
  coins: () => { const a = buf(0.9); for (let k = 0; k < 9; k++) mix(a, tone(0.4, {f0: hz(93 + Math.floor(rand() * 8)), decay: 0.08, partials: [[1, 1], [2.4, 0.3]], gain: 0.25}), 0.02 + k * 0.06 + rand() * 0.03); return a; },
  sparkle: () => { const a = buf(0.9); [96, 100, 103, 108].forEach((m, k) => mix(a, tone(0.6, {f0: hz(m), decay: 0.12, gain: 0.18}), k * 0.05)); return a; },
  gear: () => { const a = buf(1.2); for (let k = 0; k < 14; k++) mix(a, click(1400 + (k % 2) * 300, 0.4), k * 0.075); return a; },
  fail: () => seq(0.8, [[0, tone(0.3, {f0: hz(67), decay: 0.12, partials: [[1, 1], [3, 0.2]], gain: 0.4})], [0.18, tone(0.5, {f0: hz(62), f1: hz(58), decay: 0.2, partials: [[1, 1], [3, 0.2]], gain: 0.4})]]),
  'toy-drop': () => seq(0.8, [[0.5, thud(48, 0.9, 0.3)], [0.5, noise(0.1, {from: 2500, to: 1200, peak: 0.05, gain: 0.3})], [0.63, thud(52, 0.4, 0.15)]]),
  'toy-pop': () => tone(0.12, {f0: 700, f1: 1500, glide: 0.04, decay: 0.04, gain: 0.55}),
  // 2026-11-28 补：CK89 对决场景用的三个（放在最后，前面各个声音的随机数序列不变）
  // 刀光：往上扫的高频气声 + 金属不协和泛音的“噌”
  blade: () => mix(noise(0.5, {from: 2500, to: 9000, peak: 0.18, q: 1.6, gain: 0.5}), tone(0.9, {f0: 2350, decay: 0.28, attack: 0.012, partials: [[1, 1], [1.47, 0.6], [2.71, 0.35], [4.13, 0.2]], gain: 0.22})),
  // 拉栓：往后拉一声、推回去一声，两下金属咔嗒，中间一点摩擦
  'gun-cock': () => seq(0.5, [[0, click(1700, 0.7)], [0.02, noise(0.12, {from: 1200, to: 3800, peak: 0.4, q: 1.2, gain: 0.3})], [0.2, click(2200, 0.75)], [0.21, thud(64, 0.35, 0.12)]]),
  // 枪声：很短的宽频爆裂 + 低频一闷 + 短尾（卡通感，不做写实）
  gunshot: () => seq(0.7, [[0, noise(0.09, {from: 6000, to: 900, peak: 0.02, q: 0.4, gain: 0.9})], [0, thud(36, 0.9, 0.35)], [0.03, noise(0.6, {from: 900, to: 250, peak: 0.03, q: 0.5, gain: 0.25, curve: 2.2})]]),
};

const peaks = {};
for (const [name, make] of Object.entries(S)) {
  const a = make();
  let mx = 0, at = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > mx) { mx = Math.abs(a[i]); at = i; }
  const g = mx > 0 ? 0.5 / mx : 1; // 峰值 -6 dBFS
  const pcm = Buffer.alloc(a.length * 2);
  for (let i = 0; i < a.length; i++) pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(a[i] * g * 32767))), i * 2);
  const wav = path.join(out, `${name}.wav`);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVE', 8); head.write('fmt ', 12);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(SR, 24); head.writeUInt32LE(SR * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(wav, Buffer.concat([head, pcm]));
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '160k', path.join(out, `${name}.mp3`)]);
  if (r.status !== 0) throw new Error(`ffmpeg 失败：${name}`);
  fs.rmSync(wav);
  peaks[name] = +(at / SR).toFixed(3);
}
fs.writeFileSync(path.join(out, 'peaks.json'), JSON.stringify(peaks, null, 1));
console.log(`${Object.keys(S).length} 个音效 → ${out}`);
