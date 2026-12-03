// 话中间的下刀点定准（2026-11-15）：按字数比例估的时间能差 0.2 秒（一个字），会切掉半个字或者多留一个字。
// 做法和人手用 try 试切一样，自动从两头夹：
//   P：从前面截到候选时间去识别，“这一刀前面该留到的最后两个字”刚出齐的最早时间（二分 5 次）；
//   L：从候选时间往后截去识别，开头还是“这一刀后面第一个要删的两个字”的最晚时间（二分 5 次）；
//   两个字的分界就在 P 前后到 L 之间：取这一段里第一个明显的音量谷；连着说、没有谷，就取 P 和 L 的中间。
// 在 3630 上对过人手定的点：23.33（人手 23.28–23.35）、12.96（12.98）、33.82（33.71–33.78 的空里）、13.62（13.64）。
// 两头都识别不出要找的字就返回 null，调用的人用原来估的时间。
import fs from 'node:fs';
import path from 'node:path';
import {ff, transcribe} from './lib.mjs';
import {fixTerms} from './suspects.mjs';

const norm = (s) => fixTerms(String(s ?? '')).replace(/[\s，。！？、；：,.!?;:…—“”"'（）()·]/g, '').toLowerCase();
const two = (s, end) => {
  const a = Array.from(norm(s));
  return (end ? a.slice(-2) : a.slice(0, 2)).join('');
};
const r2 = (x) => Math.round(x * 100) / 100;

/** [t0, t1] 里第一个明显的音量谷（比前后 20 毫秒都低、比两边 60 毫秒处低 4 dB 以上） */
export const firstDip = (env, t0, t1) => {
  if (!env) return null;
  const at = (x) => Math.round((x - env.half) / env.hop);
  for (let f = Math.max(12, at(t0)); f <= Math.min(env.db.length - 13, at(t1)); f++) {
    const v = env.db[f];
    let low = true;
    for (let k = -4; k <= 4 && low; k++) if (env.db[f + k] < v) low = false;
    if (low && Math.min(env.db[f - 12], env.db[f + 12]) - v >= 4) return r2(f * env.hop + env.half);
  }
  return null;
};

const prober = (wav, dir) => {
  fs.mkdirSync(dir, {recursive: true});
  const tmp = path.join(dir, 'probe.wav');
  return (a, b) => {
    ff(['-ss', String(Math.max(0, a)), '-to', String(b), '-i', wav, '-c:a', 'pcm_s16le', tmp]);
    const t = norm((transcribe(tmp, {queue: 30}) ?? []).map((l) => l.text).join(''));
    fs.rmSync(tmp, {force: true});
    return t;
  };
};

/** 前面留到 tail（最后两个字）、后面从 head（头两个字）开始删，分界在哪 */
export const refineBoundary = (wav, env, est, tail, head, {dir, radius = 0.35, log = () => {}} = {}) => {
  const probe = prober(wav, dir);
  const [t2, h2] = [two(tail, true), two(head, false)];
  let P = null;
  if (t2.length === 2) {
    let [lo, hi] = [est - radius, est + radius];
    for (let k = 0; k < 5; k++) {
      const mid = (lo + hi) / 2;
      if (probe(est - 1.4, mid).slice(-4).includes(t2)) [P, hi] = [mid, mid];
      else lo = mid;
    }
  }
  let L = null;
  if (h2.length === 2) {
    let [lo, hi] = [est - radius, est + radius];
    for (let k = 0; k < 5; k++) {
      const mid = (lo + hi) / 2;
      const idx = probe(mid, mid + 2.5).indexOf(h2);
      if (idx === 0) [L, lo] = [mid, mid];
      else if (idx > 0 && idx <= 4) lo = mid;
      else hi = mid;
    }
  }
  let at = null;
  if (P !== null && L !== null) at = firstDip(env, P - 0.06, Math.max(P, L)) ?? (P + L) / 2;
  else if (P !== null) at = firstDip(env, P - 0.06, P + 0.25) ?? P;
  else if (L !== null) at = firstDip(env, L - 0.3, L) ?? L - 0.08;
  log(`    估 ${est.toFixed(2)}：“${t2}”出齐 ${P?.toFixed(2) ?? '—'}，“${h2}”最晚 ${L?.toFixed(2) ?? '—'} → ${at === null ? '定不出来' : r2(at)}`);
  return at === null ? null : r2(at);
};

/** 一个词连说两遍（“什么什么”）：找到第二遍的开头（两遍之间的谷），删第二遍——从这个谷到下一个谷 */
export const refineRepeat = (wav, env, est, unit, {dir, radius = 0.35, log = () => {}} = {}) => {
  const probe = prober(wav, dir);
  const h2 = two(unit, false);
  let [lo, hi] = [est - radius, est + radius + 0.2];
  let L = null;
  for (let k = 0; k < 5; k++) {
    const mid = (lo + hi) / 2;
    const idx = probe(mid, mid + 2.5).indexOf(h2);
    if (idx === 0) [L, lo] = [mid, mid];
    else if (idx > 0 && idx <= 4) lo = mid;
    else hi = mid;
  }
  if (L === null) return null;
  const a = firstDip(env, L - 0.06, L + 0.15) ?? L;
  const b = firstDip(env, a + 0.08, a + 0.45);
  log(`    “${unit}${unit}”：第二遍从 ${r2(a)} 起${b === null ? '，后面的谷没找到' : `，到 ${b}`}`);
  return b === null ? null : {a: r2(a), b};
};
