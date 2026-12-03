// 第 2 步：按停顿把人声切成说话块，每块单独识别。粗细两档各出一份：
//   粗档（−35 dB / 0.30 秒）看整句——读得通不通、哪句重说了；
//   细档（−30 dB / 0.12 秒）看细处——结巴、说岔的半个词，给出能下刀的边界。
// 整段识别的时间只准到 2 秒左右，不能拿来下刀；块边界是按波形量的，准到 0.01 秒。
import fs from 'node:fs';
import path from 'node:path';
import {ff, round, speechChunks, transcribe} from './lib.mjs';

export const LEVELS = {coarse: {db: -35, minDur: 0.3}, fine: {db: -30, minDur: 0.12}};

/** 从原片抽 48k 单声道人声（识别和找停顿都用它） */
export const extractVoice = (src, wav) => {
  fs.mkdirSync(path.dirname(wav), {recursive: true});
  ff(['-i', src, '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', wav]);
  return wav;
};

export const chunkFile = (wav, level, {asr = true, log = console.log} = {}) => {
  const {db, minDur} = LEVELS[level];
  const {dur, silences, chunks} = speechChunks(wav, db, minDur);
  const dir = wav.replace(/\.wav$/i, '') + `-${level}`;
  fs.mkdirSync(dir, {recursive: true});
  const res = chunks.map(([a, b], i) => {
    let text = '';
    if (asr) {
      const cw = path.join(dir, `c${String(i).padStart(3, '0')}.wav`);
      // 前后各留 0.08 秒，识别不吃字头字尾
      ff(['-ss', String(Math.max(0, a - 0.08)), '-to', String(Math.min(dur, b + 0.08)), '-i', wav, '-c', 'copy', cw]);
      const lines = transcribe(cw, {queue: 30});
      text = lines === null ? '(没有识别模型)' : lines.map((l) => l.text).join('');
      // 不到半秒的块，识别常常乱编（“谢谢收看”之类）：只用它的时间边界
      if (lines !== null && b - a < 0.5) text += '  ⟨短块，字不可信⟩';
    }
    log(`${String(i).padStart(3)}  ${a.toFixed(2).padStart(7)}–${b.toFixed(2).padEnd(7)} ${(b - a).toFixed(2).padStart(5)}s  ${text}`);
    return {i, a: round(a), b: round(b), text};
  });
  fs.rmSync(dir, {recursive: true, force: true});
  return {level, db, minDur, dur: round(dur), silences: silences.map(([a, b]) => [round(a), round(b)]), chunks: res};
};
