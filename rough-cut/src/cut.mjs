// 第 3 步：照剪辑单 edit/rough-cut.json 出粗剪。
//   · 只留 keep 里的块；块里 ≥ minPause 秒的停顿再切开，缩到约 0.12 秒（去气口）
//   · 每块前后留一点边（不吃字头字尾），接缝 12 毫秒淡入淡出（不咔哒）
//   · 去噪：低切 + 可选窄陷波（电流啸叫）+ FFT 降噪
//   · 人声定响度（默认 −13.5 LUFS / 峰值 −1.5 dB，压缩 + 限幅，不是硬加 dB）
//   · 默认 1.1 倍变速（speed 1.1：画面 setpts、人声 atempo 不变调；设 1 则不变速）
// 产出：source/rough-cut.mp4（1 倍速，带声，用来审剪法）、source/rough-cut-<倍速>x.mp4（有变速时）、
//       public/aroll.mp4（无声画面）+ voice.wav（定好响度的人声）+ voice-raw.wav（只去噪）、edit/rough-map.json（原片秒 ↔ 成片秒）
import fs from 'node:fs';
import path from 'node:path';
import {die, ff, loudness, probe, round, silences} from './lib.mjs';
import {describe, masterVoice, VOICE_TARGET} from './voice.mjs';
import {faceStep, writeMedia} from './face.mjs';

const PAD_IN = 0.05;
const PAD_OUT = 0.07;
const FADE = 0.012;

export const denoiseChain = (d = {}) => {
  const parts = [`highpass=f=${d.highpass ?? 80}`];
  for (const f of d.notch ?? []) parts.push(`equalizer=f=${f}:width_type=q:w=12:g=-24`);
  if ((d.nr ?? 12) > 0) parts.push(`afftdn=nr=${d.nr ?? 12}:nf=${d.nf ?? -50}:tn=1`);
  return parts.join(',');
};

export const buildCut = (w, {log = console.log} = {}) => {
  const planFile = path.join(w.edit, 'rough-cut.json');
  if (!fs.existsSync(planFile)) die(`没有剪辑单：${planFile}（先跑 chunks，再写 keep / drop）`);
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  const src = plan.source;
  if (!fs.existsSync(src)) die(`原片找不到：${src}`);
  const info = probe(src);
  const fps = plan.fps ?? 30;
  const speed = plan.speed ?? 1;
  const ps = plan.pauseSplit ?? {silenceDb: -35, minPause: 0.28};

  // 留下的块里再按停顿切开
  // 找停顿用切块时抽的那条人声（edit/voice-src.wav，单声道）：和 chunks 看到的停顿一致。
  // 直接量原片（双声道）会漏掉一些停顿，chunks 说是停顿、cut 却留着（2026-11-15，3630 的 34.68–35.10）
  const vs = path.join(w.edit, 'voice-src.wav');
  const sameLen = fs.existsSync(vs) && Math.abs(probe(vs).duration - info.duration) < 0.2;
  const sils = (sameLen ? silences(vs, ps.silenceDb, ps.minPause) : silences(src, ps.silenceDb, ps.minPause, '0:a:0')).list;
  const pieces = [];
  const first = plan.keep[0];
  const last = plan.keep.at(-1);
  for (const k of plan.keep) {
    let [a, b] = k.src;
    // 段头、段尾压着停顿的也让出去（2026-11-15）：删掉一段话以后，它前后的停顿就落在相邻两段的头尾上，
    // 原来只切“整个落在段里面”的停顿，这种会原样留下（3630 留过 1.4 秒空白）。整条片的开头和结尾不动。
    // 只让出够长（> 0.35 秒）的：短的“停顿”里常压着轻声的字尾——3630“能正常的去使用”的“用”落在 6.39–6.63 这段“停顿”里，
    // 段尾一让就没了，作者听出来少了“用”（2026-11-16）。短停顿留着也不显空，后面切块内的停顿照常去
    const EDGE_MIN = 0.35;
    for (const [s, e] of sils) {
      if (!(k === first && a < 0.01) && s <= a + 0.05 && e > a + 0.05 && e < b - 0.05 && e - a > EDGE_MIN) a = e;
      if (!(k === last && b > info.duration - 0.01) && e >= b - 0.05 && s < b - 0.05 && s > a + 0.05 && b - s > EDGE_MIN) b = s;
    }
    for (const [s, e] of sils.filter(([s, e]) => s > a + 0.05 && e < b - 0.05)) {
      pieces.push({text: k.text, src: [a, s]});
      a = e;
    }
    pieces.push({text: k.text, src: [a, b]});
  }
  const keep = pieces.map((k) => ({...k, a: Math.max(0, k.src[0] - PAD_IN), b: Math.min(info.duration, k.src[1] + PAD_OUT)}));
  for (let i = 1; i < keep.length; i++) if (keep[i].a < keep[i - 1].b) keep[i].a = keep[i - 1].b;

  const fc = [];
  keep.forEach((k, i) => {
    fc.push(`[0:v]trim=start=${k.a.toFixed(3)}:end=${k.b.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
    fc.push(`[0:a]atrim=start=${k.a.toFixed(3)}:end=${k.b.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=${FADE},afade=t=out:st=${(k.b - k.a - FADE).toFixed(3)}:d=${FADE}[a${i}]`);
  });
  fc.push(`${keep.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${keep.length}:v=1:a=1[vc][ac]`);
  fc.push(`[ac]aformat=channel_layouts=mono,${denoiseChain(plan.denoise)}[ad]`);

  const tmpV = path.join(w.source, '_cut-video.mp4');
  const raw1 = path.join(w.source, '_voice-raw-1x.wav');
  const x264 = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p'];
  ff(['-i', src, '-filter_complex', fc.join(';'), '-map', '[vc]', '-r', String(fps), ...x264, '-an', tmpV, '-map', '[ad]', '-ar', '48000', '-c:a', 'pcm_s16le', raw1]);

  // 人声定响度（1 倍速那份，粗剪审片用）
  const vt = {...VOICE_TARGET, ...(plan.voice ?? {})};
  const voice1 = path.join(w.source, '_voice-1x.wav');
  const m1 = masterVoice(raw1, voice1, vt);
  const rough = path.join(w.source, 'rough-cut.mp4');
  ff(['-i', tmpV, '-i', voice1, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', rough]);

  // 给 Remotion 的那份：有变速就变速
  fs.mkdirSync(w.pub, {recursive: true});
  const aroll = path.join(w.pub, 'aroll.mp4');
  const voiceRaw = path.join(w.pub, 'voice-raw.wav');
  const voice = path.join(w.pub, 'voice.wav');
  let final = rough;
  let m = m1;
  if (speed !== 1) {
    ff(['-i', tmpV, '-vf', `setpts=PTS/${speed},fps=${fps}`, ...x264, '-an', aroll]);
    ff(['-i', raw1, '-af', `atempo=${speed}`, '-ar', '48000', '-c:a', 'pcm_s16le', voiceRaw]);
    m = masterVoice(voiceRaw, voice, vt);
    final = path.join(w.source, `rough-cut-${speed}x.mp4`);
    ff(['-i', aroll, '-i', voice, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final]);
  } else {
    fs.copyFileSync(tmpV, aroll);
    fs.copyFileSync(raw1, voiceRaw);
    fs.copyFileSync(voice1, voice);
  }
  for (const f of [tmpV, raw1, voice1]) fs.rmSync(f, {force: true});

  // 原片秒 ↔ 成片秒
  let t = 0;
  const map = keep.map((k) => {
    const row = {out1x: [round(t), round(t + k.b - k.a)], out: [round(t / speed), round((t + k.b - k.a) / speed)], src: [round(k.a), round(k.b)], text: k.text};
    t += k.b - k.a;
    return row;
  });
  const total = round(t / speed);
  fs.writeFileSync(path.join(w.edit, 'rough-map.json'), JSON.stringify({source: src, speed, fps, total1x: round(t), total, voice: {target: vt, before: m.before, after: m.after}, map}, null, 1));
  log(`粗剪 ${keep.length} 段：原片 ${info.duration.toFixed(2)} 秒 → ${t.toFixed(2)} 秒${speed !== 1 ? ` → ${speed} 倍速 ${total} 秒` : ''}`);
  log(describe(m));
  log(`审片看 ${path.relative(w.root, final)}；精剪用 ${path.relative(w.root, aroll)} + voice.wav；时间对照 ${path.relative(w.root, path.join(w.edit, 'rough-map.json'))}`);
  // media.json：精剪直接读它，不用人再填画面尺寸、时长、脸在哪
  const out = probe(aroll);
  writeMedia(w, {
    aroll: {file: 'aroll.mp4', w: out.width, h: out.height, fps: out.fps, dur: round(out.duration)},
    voice: {file: 'voice.wav', lufs: m.after.I, peak: m.after.peak},
    source: {file: src, w: info.width, h: info.height, rotation: info.rotation, speed},
  });
  try {
    faceStep(w, {marker: plan.face?.marker, manual: plan.face?.manual, log});
  } catch (e) {
    log(`  ⚠ 量脸没跑成：${String(e.message || e).split('\n')[0]}（不影响粗剪；之后单独跑 face）`);
  }
  return {final, aroll, voice, total, loud: loudness(final)};
};
