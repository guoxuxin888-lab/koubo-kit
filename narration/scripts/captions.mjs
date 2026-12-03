// 配音 + 原稿 → 字幕（2026-12-01）。字一律用原稿（作者确认过的字），识别只用来定时间：
//   1. 原稿按标点和长度断成字幕行（一行 ≤16 字；原稿里手动换行的地方一定断开）；
//   2. 按停顿把配音切成小段逐段识别（whisper，本机），识别字落在本段的说话时间上；
//   3. 原稿的字和识别的字对齐（同音错字也能对上），算出每行起止，再吸到停顿边上。
// 用法：node scripts/captions.mjs <配音.wav> <原稿.txt> <输出.srt> [--keep-lines]（--keep-lines：原稿每行就是一条字幕，不再断）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {ff, silences, speechChunks, transcribe, writeSrt} from '../../rough-cut/src/lib.mjs';
import {align, chars} from '../../rough-cut/src/align.mjs';
import {toSimplified} from '../../rough-cut/src/t2s.mjs';

export const MAX_UNITS = 16;
const unit = (s) => Array.from(s).reduce((n, c) => n + (/[\x00-\x7f]/.test(c) ? 0.55 : 1), 0);

/** 原稿 → 字幕行。标点处优先断，太长的在连接词前断，太短的并到下一句。 */
export const splitScript = (text) => {
  const out = [];
  for (const para of text.replace(/\r/g, '').split('\n').map((s) => s.trim()).filter(Boolean)) {
    const clauses = para.split(/(?<=[，。！？；：,!?;…])/).map((s) => s.trim()).filter(Boolean);
    let cur = '';
    const push = () => {
      if (cur) out.push(cur);
      cur = '';
    };
    for (let c of clauses) {
      const hard = /[。！？!?…]$/.test(c);
      c = c.replace(/[，。！？；：,!?;…]+$/, '');
      while (unit(c) > MAX_UNITS) {
        const cs = Array.from(c);
        let cut = -1;
        for (let i = 4; i < cs.length - 3 && unit(cs.slice(0, i).join('')) <= MAX_UNITS; i++) {
          const rest = cs.slice(i).join('');
          if (/^(然后|但是|可是|所以|因为|如果|就是|再|把|让|和|跟|或者|还有|也|才|都|比如)/.test(rest) || cs[i - 1] === '、' || cs[i - 1] === '的') cut = i;
        }
        if (cut < 0) {
          cut = Math.max(4, Math.min(cs.length - 3, Math.round(cs.length / Math.ceil(unit(c) / MAX_UNITS))));
          // 不从英文词中间切
          while (cut > 4 && /[A-Za-z0-9]/.test(cs[cut]) && /[A-Za-z0-9]/.test(cs[cut - 1])) cut--;
        }
        push();
        out.push(cs.slice(0, cut).join('').replace(/、$/, ''));
        c = cs.slice(cut).join('');
      }
      // 两小句并成一行的条件：加起来不长，而且不跨“第几步 / 然后 / 但是”这种换段的地方
      const opens = /^(第[一二三四五六七八九十\d]+|然后|接着|最后|首先|其次|但是|可是|所以|如果|其实)/.test(c);
      const closes = /[一二三四五六七八九十\d]+个?步$|呢$|吗$/.test(cur);
      const lead = /^(然后|接着|首先|其次|最后|但是|可是|所以|其实)(呢|啊)?$/.test(cur); // 光一个连接词：和后面的话并成一行
      if (cur && ((lead && unit(cur) + unit(c) <= MAX_UNITS) || (unit(cur) + unit(c) <= 11 && !opens && !closes))) cur = `${cur} ${c}`;
      else {
        push();
        cur = c;
      }
      if (hard && !/^(然后|接着|首先|其次|最后|但是|可是|所以|其实)(呢|啊)?$/.test(cur)) push();
    }
    push();
  }
  return out;
};

const speechTime = (a, b, sils) => {
  const parts = [];
  let x = a;
  for (const [s, e] of sils) {
    if (e <= x || s >= b) continue;
    if (s > x) parts.push([x, Math.min(s, b)]);
    x = Math.max(x, e);
  }
  if (x < b) parts.push([x, b]);
  return parts.length ? parts : [[a, b]];
};
const at = (parts, frac) => {
  const total = parts.reduce((n, [a, b]) => n + (b - a), 0);
  let left = frac * total;
  for (const [a, b] of parts) {
    if (left <= b - a) return a + left;
    left -= b - a;
  }
  return parts.at(-1)[1];
};

export const timeLines = (wav, lines, {log = () => {}} = {}) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cap-'));
  try {
    const {dur, chunks} = speechChunks(wav, -34, 0.18);
    // 太短的块并起来识别（单独识别一两个字容易认错）
    const groups = [];
    for (const [a, b] of chunks) {
      const g = groups.at(-1);
      if (g && (b - g[0] <= 6 || b - a < 0.6) && a - g[1] < 0.6) g[1] = b;
      else groups.push([a, b]);
    }
    const fine = silences(wav, -34, 0.08).list;
    const A = []; // 识别出的字：{c, t0, t1}
    // 整条识别：whisper 自己断的句子（2–4 秒一句）起止很准；句内的字按说话时间（去掉停顿）平均分
    const w = path.join(tmp, 'all.wav');
    ff(['-i', wav, '-ac', '1', '-ar', '16000', w]);
    for (const seg of transcribe(w, {queue: 30}) ?? []) {
      const cs = chars(toSimplified(seg.text));
      if (!cs.length) continue;
      const parts = speechTime(seg.from, Math.min(dur, seg.to), fine);
      cs.forEach((c, k) => A.push({c, t0: at(parts, k / cs.length), t1: at(parts, (k + 1) / cs.length)}));
    }
    void groups;
    if (A.length < 4) throw new Error('识别不出内容：检查配音文件和识别模型');
    const S = []; // 原稿的字：{c, line}
    lines.forEach((l, li) => chars(toSimplified(l)).forEach((c) => S.push({c, line: li})));
    const map = align(A.map((x) => x.c), S.map((x) => x.c), 1);
    // 每个原稿字的时间：对上的用识别时间，没对上的在前后两个对上的字之间插值
    const T = S.map((_, i) => (map[i] >= 0 ? {t0: A[map[i]].t0, t1: A[map[i]].t1, hit: A[map[i]].c === S[i].c} : null));
    for (let i = 0; i < T.length; i++) {
      if (T[i]) continue;
      let j = i;
      while (j < T.length && !T[j]) j++;
      const a = i ? T[i - 1].t1 : 0;
      const b = j < T.length ? T[j].t0 : dur;
      for (let k = i; k < j; k++) T[k] = {t0: a + ((b - a) * (k - i)) / (j - i), t1: a + ((b - a) * (k - i + 1)) / (j - i), hit: false};
    }
    const out = lines.map((text, li) => {
      const idx = S.map((s, i) => (s.line === li ? i : -1)).filter((i) => i >= 0);
      const matched = idx.filter((i) => T[i].hit).length / Math.max(1, idx.length);
      return {text, from: T[idx[0]]?.t0 ?? 0, to: T[idx.at(-1)]?.t1 ?? 0, matched};
    });
    // 吸到停顿：行首附近 0.35 秒内有停顿结束（开口那一下）就用它
    const onsets = fine.map(([, e]) => e).concat(chunks.map(([a]) => a));
    for (let i = 0; i < out.length; i++) {
      const hit = onsets.filter((o) => Math.abs(o - out[i].from) <= 0.35 && (!i || o > out[i - 1].from + 0.25)).sort((p, q) => Math.abs(p - out[i].from) - Math.abs(q - out[i].from))[0];
      if (hit !== undefined) out[i].from = hit;
    }
    for (let i = 0; i < out.length; i++) {
      const next = out[i + 1];
      if (next) {
        if (next.from <= out[i].from) next.from = out[i].from + 0.3;
        out[i].to = next.from - out[i].to < 0.6 ? next.from : out[i].to + 0.15;
      } else out[i].to = Math.min(dur, out[i].to + 0.25);
    }
    const weak = out.map((l, i) => ({i: i + 1, ...l})).filter((l) => l.matched < 0.4);
    log(`识别 ${A.length} 字，原稿 ${S.length} 字；${out.length} 条字幕；对得上不足四成的 ${weak.length} 条${weak.length ? '（要听一下：' + weak.map((l) => `第${l.i}条“${l.text}”`).join('、') + '）' : ''}`);
    return out.map((l) => ({from: +l.from.toFixed(3), to: +l.to.toFixed(3), text: l.text, matched: +l.matched.toFixed(2)}));
  } finally {
    for (const f of fs.readdirSync(tmp)) fs.unlinkSync(path.join(tmp, f));
    fs.rmdirSync(tmp);
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [wav, script, out] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!wav || !script || !out) {
    console.error('用法：node scripts/captions.mjs <配音.wav> <原稿.txt> <输出.srt> [--keep-lines]');
    process.exit(1);
  }
  const raw = fs.readFileSync(script, 'utf8').replace(/^﻿/, '');
  const lines = process.argv.includes('--keep-lines') ? raw.replace(/\r/g, '').split('\n').map((s) => s.trim()).filter(Boolean) : splitScript(raw);
  writeSrt(out, timeLines(path.resolve(wav), lines, {log: console.log}));
  console.log(`字幕 → ${out}`);
}
