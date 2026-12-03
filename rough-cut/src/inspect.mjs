// 拿不准的地方用这两个看，不靠猜：
//   try：同一句话试几个下刀点，每个切出来单独识别 + 留 wav 可听。结巴、“对/对于”这种半个词用它定切点。
//   spec：画一段频谱图（PNG）。电流啸叫是一条横线，结巴是重复的竖条，气口是一团低频雾。
import fs from 'node:fs';
import path from 'node:path';
import {die, ff, transcribe} from './lib.mjs';

const srcOf = (w) => {
  const planFile = path.join(w.edit, 'rough-cut.json');
  if (fs.existsSync(planFile)) return JSON.parse(fs.readFileSync(planFile, 'utf8')).source;
  const wav = path.join(w.edit, 'voice-src.wav');
  if (fs.existsSync(wav)) return wav;
  die('没有剪辑单也没有 edit/voice-src.wav（先跑 chunks）');
};

/** starts / ends 都是原片秒；出 starts × ends 个小样 */
export const tryCuts = (w, starts, ends, {log = console.log} = {}) => {
  const src = srcOf(w);
  const dir = path.join(w.edit, 'try');
  fs.mkdirSync(dir, {recursive: true});
  for (const a of starts)
    for (const b of ends) {
      const out = path.join(dir, `${a.toFixed(2)}-${b.toFixed(2)}.wav`);
      ff(['-ss', String(a), '-to', String(b), '-i', src, '-vn', '-ac', '1', '-ar', '48000', '-af', 'afade=t=in:d=0.012', '-c:a', 'pcm_s16le', out]);
      const text = (transcribe(out, {queue: 30}) ?? []).map((l) => l.text).join('');
      log(`${a.toFixed(2)} → ${b.toFixed(2)}  ${text || '(没识别出字)'}`);
    }
  log(`小样在 ${dir}，可以直接听`);
};

export const spectrogram = (w, a, b, {log = console.log} = {}) => {
  const src = srcOf(w);
  const dir = path.join(w.edit, 'spec');
  fs.mkdirSync(dir, {recursive: true});
  const out = path.join(dir, `${a.toFixed(2)}-${b.toFixed(2)}.png`);
  ff(['-ss', String(a), '-to', String(b), '-i', src, '-vn', '-lavfi', 'aformat=channel_layouts=mono,showspectrumpic=s=1600x640:legend=1:scale=log:fscale=lin:stop=12000', out]);
  log(`频谱图 ${out}`);
  return out;
};
