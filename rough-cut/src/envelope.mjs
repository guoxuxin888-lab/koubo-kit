// 音量包络：把“按字数比例估出来的下刀点”吸到附近音量最低的地方（两个字之间），不切在一个字中间。
// 读 chunks 抽出来的 edit/voice-src.wav（48 kHz 单声道 16 bit）。
import fs from 'node:fs';

/** 每 5 毫秒一个点的音量（dB，20 毫秒窗） */
export const loadEnvelope = (wav) => {
  const buf = fs.readFileSync(wav);
  let off = 12;
  let rate = 48000;
  let data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') rate = buf.readUInt32LE(off + 12);
    if (id === 'data') {
      data = buf.subarray(off + 8, Math.min(buf.length, off + 8 + size));
      break;
    }
    off += 8 + size + (size % 2);
  }
  if (!data) return null;
  const n = Math.floor(data.length / 2);
  const hop = Math.round(rate * 0.005);
  const win = hop * 4;
  const frames = Math.floor((n - win) / hop);
  const db = new Float32Array(Math.max(0, frames));
  for (let f = 0; f < frames; f++) {
    let s = 0;
    const base = f * hop;
    for (let i = 0; i < win; i += 4) {
      const v = data.readInt16LE((base + i) * 2) / 32768;
      s += v * v;
    }
    db[f] = 10 * Math.log10(s / (win / 4) + 1e-10);
  }
  return {hop: 0.005, half: 0.01, db};
};

/**
 * t 附近（±radius）音量最低的谷：越深越好，离 t 越远扣分（每 0.1 秒扣 6 dB）。找不到比两边低 4 dB 的谷就不动。
 */
export const snapToDip = (env, t, radius = 0.3) => {
  if (!env) return t;
  const at = (x) => Math.max(0, Math.min(env.db.length - 1, Math.round((x - env.half) / env.hop)));
  const [f0, f1] = [at(t - radius), at(t + radius)];
  let best = null;
  for (let f = f0 + 4; f <= f1 - 4; f++) {
    const v = env.db[f];
    // 局部最低：比前后 20 毫秒都低
    let low = true;
    for (let k = -4; k <= 4 && low; k++) if (env.db[f + k] < v) low = false;
    if (!low) continue;
    // 谷要比两边 60 毫秒处低 4 dB 以上才算两个字之间
    const side = Math.min(env.db[Math.max(0, f - 12)], env.db[Math.min(env.db.length - 1, f + 12)]);
    if (side - v < 4) continue;
    const time = f * env.hop + env.half;
    const score = v + 60 * Math.abs(time - t);
    if (!best || score < best.score) best = {time, score};
  }
  return best ? Math.round(best.time * 100) / 100 : t;
};
