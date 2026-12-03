// 自动配乐（第 2 期）：按片表的镜头排出乐谱，用 vibe-studio 的作曲引擎合成（无采样、无版权问题）。
// 规则：开头两小节满编制抓人 → 讲话稳、内容镜头稍亮 → 全片唯一的大音效前抽空一小节、落点那两小节全部进来 → 结尾收。
// 104 拍，一小节 2.308 秒。乐谱存一份在 projects/<片子>/edit/music/score.auto.json，想手调就改它再跑 koubo music。
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

import {MUSIC_ENGINE} from './config.mjs';
const ENGINE = MUSIC_ENGINE;
const ROLES = {
  hook: {tension: 0.86, harmony: ['i', 'VI'], motif: true, zh: '开头抓人'},
  talk: {tension: 0.56, harmony: ['i', 'VI', 'III', 'VII'], zh: '讲话：稳'},
  show: {tension: 0.64, harmony: ['VI', 'III', 'VII', 'i'], motif: true, zh: '内容镜头：转亮'},
  scene: {tension: 0.7, harmony: ['i', 'VII', 'VI', 'VII'], zh: '场景：往上走'},
  quiet: {tension: 0.14, harmony: ['iv'], zh: '落点前抽空'},
  fire: {tension: 0.9, harmony: ['i', 'VII'], motif: true, motifOctave: 5, zh: '全片唯一的大起'},
  tail: {tension: 0.5, harmony: ['iv', 'Vsus4', 'i'], zh: '收'},
};
const hash = (s) => Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);

export const autoScore = (plan, slug) => {
  const bar = (4 * 60) / plan.bpm;
  const bars = Math.ceil(plan.dur / bar) + 1;
  const roleAt = (t) => {
    const b = [...plan.blocks].reverse().find((x) => x.t0 <= t + 0.01) ?? plan.blocks[0];
    return b.type === 'talk' ? 'talk' : b.type === 'scene' ? 'scene' : b.type === 'crowd' ? 'tail' : 'show';
  };
  const per = Array.from({length: bars}, (_, i) => roleAt(i * bar + bar * 0.5));
  per[0] = 'hook';
  if (bars > 6) per[1] = 'hook';
  for (let i = Math.max(2, bars - 2); i < bars; i++) per[i] = 'tail';
  if (plan.big !== null) {
    const k = Math.round(plan.big / bar);
    if (k >= 3 && k < bars - 2) {
      per[k] = 'fire';
      if (k + 1 < bars - 2) per[k + 1] = 'fire';
      per[k - 1] = 'quiet';
    }
  }
  const sections = [];
  for (let i = 0; i < per.length; ) {
    let j = i;
    while (j + 1 < per.length && per[j + 1] === per[i] && j + 1 - i < 6) j++;
    const r = ROLES[per[i]];
    const n = j - i + 1;
    sections.push({id: `${per[i]}${sections.length + 1}`, role: r.zh, bars: n, tension: r.tension, harmony: r.harmony.slice(0, Math.max(1, Math.min(r.harmony.length, n))), ...(r.motif ? {motif: true} : {}), ...(r.motifOctave ? {motifOctave: r.motifOctave} : {}), _bar: i + 1});
    i = j + 1;
  }
  const cues = Object.fromEntries(sections.slice(1).map((s) => [s.id, {bar: s._bar, beat: 1}]));
  return {
    title: slug,
    bpm: plan.bpm,
    meter: 4,
    key: 'D',
    mode: 'aeolian',
    palette: 'glass-pulse',
    seed: hash(slug),
    motif: {name: 'spark', notes: [[0, 1, 0.5, 0.7], [0.5, 5, 0.5, 0.62], [1, 4, 1, 0.72], [2, 3, 1, 0.64], [3, 5, 1, 0.6]]},
    sections: sections.map(({_bar, ...s}) => s),
    cues,
  };
};

export const makeMusic = async ({score, pubDir, editDir, log = console.log}) => {
  if (!fs.existsSync(path.join(ENGINE, 'compose.mjs'))) {
    log(`  ⚠ 没找到作曲引擎（${ENGINE}），这次不配乐；片子照样能出。装好引擎或设 KOUBO_MUSIC_ENGINE 后再跑 koubo music`);
    return null;
  }
  const {compose, renderAudio, writeWav} = await import(pathToFileURL(path.join(ENGINE, 'compose.mjs')).href);
  const {normalize} = await import(pathToFileURL(path.join(ENGINE, 'loudness.mjs')).href);
  fs.mkdirSync(path.join(editDir, 'music'), {recursive: true});
  fs.writeFileSync(path.join(editDir, 'music', 'score.auto.json'), JSON.stringify(score, null, 1));
  const plan = compose(score);
  const [L, R] = renderAudio(plan);
  const wav = path.join(pubDir, 'music.wav');
  writeWav(wav, L, R, fs);
  const loud = normalize(wav);
  const beat = 60 / plan.bpm;
  fs.writeFileSync(path.join(pubDir, 'music.timeline.json'), JSON.stringify({bpm: plan.bpm, beat, bar: beat * 4, duration: plan.duration, cues: plan.cues}, null, 1));
  log(`  配乐 ${plan.duration.toFixed(1)} 秒，${plan.bpm} 拍，${score.sections.length} 段（${score.sections.map((s) => `${s.role.split('：')[0]}×${s.bars}`).join(' → ')}）${typeof loud === 'string' ? '' : ''}`);
  return {file: 'music.wav', bpm: plan.bpm};
};
