// 人声定响度：把口播人声做到统一响度（默认 −13.5 LUFS、峰值 ≤ −1.5 dB），不靠“直接加多少 dB”。
//
// 手机录的口播常见情况：整体只有 −24 ~ −27 LUFS，但拍手、爆破音的峰值已经顶到 −1 ~ −4 dBFS。
//   · 直接加 15 dB → 峰值超出 14 dB，整段削波失真；
//   · 只用重压缩把它顶上去 → 字响了 11 dB，字和字之间的气口、房间声却响了 22 dB，听着“呼呼”的。
// 这里的链：轻扩展（把字缝里的气口压下去约 10 dB）→ 压缩 3:1（把轻的句子托起来）→ 限幅（挡住峰值），
// 自动试增益直到响度落在目标 ±0.3。实测（−24.2 LUFS / 峰值 −0.5 的原声）：人声 +10.6 dB，底噪只 +6 dB，响度范围 10 → 4 LU。
// 门限跟着原声响度走（扩展门限 = 原声响度 −14 dB，压缩门限 = 原声响度 +6 dB），录得轻、录得响都适用。
import fs from 'node:fs';
import {ff, ffStat, loudness, round} from './lib.mjs';

export const VOICE_TARGET = {lufs: -13.5, peak: -1.5};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const chain = (srcLufs, makeup, limit) => {
  const gate = clamp(10 ** ((srcLufs - 14) / 20), 0.003, 0.03);
  const comp = clamp(10 ** ((srcLufs + 6) / 20), 0.05, 0.25);
  return [
    `agate=threshold=${gate.toFixed(4)}:ratio=1.6:range=0.3:attack=4:release=90:knee=6`,
    // 压缩器的 makeup 是倍数（1–64），不是 dB
    `acompressor=threshold=${comp.toFixed(4)}:ratio=3:attack=5:release=120:knee=4:makeup=${makeup.toFixed(3)}`,
    `alimiter=limit=${limit.toFixed(3)}:attack=2:release=60:level=disabled`,
  ].join(',');
};

/** 底噪（最安静的那些小段的电平）。用来看“气口有没有被一起放大” */
export const noiseFloor = (file) => Number((ffStat(['-i', file, '-vn', '-af', 'astats=measure_overall=Noise_floor:measure_perchannel=none', '-f', 'null', '-']).match(/Noise floor dB: (-?[\d.]+)/) || [])[1]);

/**
 * @param {string} input  输入 wav / 任何带声音的文件
 * @param {string} output 输出 wav（48k 单声道 16bit）
 * @returns {{before, after, makeup, gainDb, floorUp, reached}} 前后响度、增益、底噪抬了多少、有没有到目标
 */
export const masterVoice = (input, output, {lufs = VOICE_TARGET.lufs, peak = VOICE_TARGET.peak, pre = ''} = {}) => {
  const before = {...loudness(input), floor: round(noiseFloor(input), 1)};
  // 限幅器按采样峰值挡，采样点之间的真峰值会冒出来：原声本来就削波（峰值 0 dB 以上）时能高出 1 dB 多
  // （2026-11-15 新原片：采样峰值 −1.5、真峰值 −0.3，检查报“人声峰值高于 −1 dB”）。量出来真峰值超了，就把限幅门限压低重做
  let limit = 10 ** (peak / 20);
  let makeup = clamp(10 ** ((lufs - before.I) / 20) * 1.7, 1, 64);
  let after = before;
  let reached = false;
  const tmp = output + '.tmp.wav';
  for (let i = 0; i < 12; i++) {
    ff(['-i', input, '-vn', '-ac', '1', '-af', `${pre ? pre + ',' : ''}${chain(before.I, makeup, limit)}`, '-ar', '48000', '-c:a', 'pcm_s16le', tmp]);
    after = loudness(tmp);
    const diff = lufs - after.I;
    const over = after.peak - peak;
    if (over > 0.05 && limit > 0.3) {
      limit *= 10 ** (-(over + 0.1) / 20);
      continue;
    }
    if (Math.abs(diff) <= 0.3) {
      reached = true;
      break;
    }
    // 限幅器会吃掉一部分增益，差多少就多推 1.3 倍的量
    const next = clamp(makeup * 10 ** ((diff * 1.3) / 20), 1, 64);
    if (Math.abs(next - makeup) < 0.01) break;
    makeup = next;
  }
  after = {...after, floor: round(noiseFloor(tmp), 1)};
  fs.rmSync(output, {force: true});
  fs.renameSync(tmp, output);
  return {before, after, makeup: round(makeup, 2), gainDb: round(20 * Math.log10(makeup), 1), floorUp: round(after.floor - before.floor, 1), reached};
};

/**
 * 成片母带：整条片的声音推到目标响度并限幅（画面原样复制）。精剪混音时留 3 dB 余量，渲染完跑这一步。
 * 只做线性增益 + 限幅，不做动态响度归一（那个会把说话段和音乐段的轻重关系抹平）。
 */
export const masterMix = (input, output, {lufs = -13, peak = -1.5} = {}) => {
  const before = loudness(input);
  // 限幅器按采样峰值算，编码成 AAC 后真峰值会再高一点，所以多留 0.5 dB
  const limit = 10 ** ((peak - 0.5) / 20);
  let gain = lufs - before.I;
  let after = before;
  for (let i = 0; i < 5; i++) {
    ff(['-i', input, '-map', '0:v:0', '-map', '0:a:0', '-c:v', 'copy', '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=${limit.toFixed(3)}:attack=5:release=50:level=disabled`, '-ar', '48000', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', output]);
    after = loudness(output);
    const diff = lufs - after.I;
    if (Math.abs(diff) <= 0.3) break;
    gain += diff * 1.2;
  }
  return {before, after, gainDb: round(gain, 1)};
};

export const describe = (r) => {
  const up = round(r.after.I - r.before.I, 1);
  return (
    `人声 ${r.before.I} LUFS（峰值 ${r.before.peak} dB）→ ${r.after.I} LUFS（峰值 ${r.after.peak} dB，响度范围 ${r.after.LRA} LU）：字响了 ${up} dB，字缝底噪 ${r.floorUp >= 0 ? '+' : ''}${r.floorUp} dB` +
    (r.floorUp > up + 3 ? '  ⚠ 底噪抬得比人声多，气口会变明显：先加强去噪（denoise.nr）再定响度' : '') +
    (r.reached ? '' : '  ⚠ 没到目标：原声峰值太密，再推会发闷，先这样')
  );
};
