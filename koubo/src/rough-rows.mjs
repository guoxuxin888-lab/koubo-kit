// 粗剪卡上的一行行话（从 rounds.mjs 挪出来，2026-11-15）：
//   1. 原片细档的小块（1–3 秒）一块一行，字取粗档识别稿（准），照识别纠错表换字；
//   2. 可疑处检测（rough-cut/src/suspects.mjs）指出来的一段并成一行、打 ★（hint 写原因）——
//      半中间重说、半句、卡住、想词的垫话、列举重来；程序的数量改口疑点也打 ★；
//   3. “很短的一块、后面换了说法”这类疑点不再打 ★：两条样本上 7 处只对 3 处，弱模型见 ★ 就删，会删坏好话（“得心应手”）。
import fs from 'node:fs';
import path from 'node:path';
import {toSimplified} from '../../rough-cut/src/t2s.mjs';
import {loadEnvelope} from '../../rough-cut/src/envelope.mjs';
import {refineBoundary, refineRepeat} from '../../rough-cut/src/refine.mjs';
import {findSuspects, fixTerms} from '../../rough-cut/src/suspects.mjs';

const clean = (s) => String(s ?? '').replace(/[\s，。！？、；：,.!?;:…—“”"'（）()·]/g, '');
const OK = (c) => !/短块，字不可信/.test(c.text) && clean(c.text.replace(/\([^)]*\)/g, ''));
const r2 = (x) => Math.round(x * 100) / 100;
export const overlapLen = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
const droppedBy = (plan, r) => plan.drop.reduce((s, d) => s + overlapLen(r.a, r.b, d.src[0], d.src[1]), 0) >= 0.6 * (r.b - r.a);

/** 第一步：细档小块一块一行（字从粗档里对位置取） */
const baseRows = ({chunks, plan, doubts}) => {
  const fine = chunks.fine.chunks.filter(OK);
  // 一定要切开的地方：程序删的边界、数量改口疑点（score 3）的边界
  const cuts = [...doubts.filter((d) => d.score >= 3).flatMap((d) => d.src), ...plan.drop.flatMap((d) => d.src)];
  const out = [];
  for (const c of chunks.coarse.chunks.filter(OK)) {
    const ct = clean(fixTerms(clean(c.text.replace(/\([^)]*\)/g, '').replace(/⟨[^⟩]*⟩/g, ''))));
    const own = [];
    const fc = chunks.fine.chunks.filter((x) => x.a >= c.a - 0.05 && x.b <= c.b + 0.05);
    let start = c.a;
    for (let i = 0; i + 1 < fc.length; i++) {
      const g = (fc[i].b + fc[i + 1].a) / 2;
      if (g - start >= 0.8 && c.b - g >= 0.8) own.push((start = g));
    }
    const must = cuts.filter((t) => t > c.a + 0.15 && t < c.b - 0.15);
    const pts = [...new Set([...must, ...own.filter((g) => !must.some((t) => Math.abs(t - g) < 0.8))].map(r2))].sort((x, y) => x - y);
    if (!pts.length) {
      out.push({a: c.a, b: c.b, text: ct});
      continue;
    }
    const edges = [c.a, ...pts, c.b];
    const parts = [];
    for (let i = 0; i + 1 < edges.length; i++) {
      const [a, b] = [edges[i], edges[i + 1]];
      parts.push({a, b, t: clean(fixTerms(toSimplified(fine.filter((x) => (x.a + x.b) / 2 >= a && (x.a + x.b) / 2 < b).map((x) => clean(x.text)).join(''))))});
    }
    // 细档认出字的段先在粗档那一块的字里找到位置；找不到位置的连着几段，取前后两段之间的粗档字，按时间长短分
    let pos = 0;
    for (const p of parts) {
      const k = p.t ? ct.indexOf(p.t, pos) : -1;
      if (k >= 0) [p.k0, p.k1, pos] = [k, k + p.t.length, k + p.t.length];
    }
    for (let i = 0; i < parts.length; ) {
      if (parts[i].k0 !== undefined) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < parts.length && parts[j + 1].k0 === undefined) j++;
      const lo = i === 0 ? 0 : parts[i - 1].k1;
      const hi = j === parts.length - 1 ? ct.length : parts[j + 1].k0;
      if (hi > lo) {
        const seg = Array.from(ct.slice(lo, hi));
        const T = parts[j].b - parts[i].a;
        let c0 = 0;
        for (let k = i; k <= j; k++) {
          const c1 = k === j ? seg.length : Math.round(((parts[k].b - parts[i].a) / T) * seg.length);
          parts[k].t = seg.slice(c0, c1).join('') || parts[k].t;
          c0 = c1;
        }
      }
      i = j + 1;
    }
    for (const p of parts) if (clean(p.t)) out.push({a: r2(p.a), b: r2(p.b), text: p.t});
  }
  return out;
};

/** 在时间 t 把一行切成两行（字按时间比例分） */
const splitAt = (rows, t) => {
  const i = rows.findIndex((r) => t > r.a + 0.06 && t < r.b - 0.06);
  if (i < 0) return false;
  const r = rows[i];
  const cs = Array.from(r.text);
  const k = Math.round((cs.length * (t - r.a)) / (r.b - r.a));
  if (k <= 0 || k >= cs.length) return false;
  rows.splice(i, 1, {...r, b: r2(t), text: cs.slice(0, k).join('')}, {...r, a: r2(t), text: cs.slice(k).join('')});
  return true; // 真切开了：这一刀在一句话中间（不在停顿上），时间要再定准
};

export const roughList = ({chunks, plan, doubts}) => {
  const rows = baseRows({chunks, plan, doubts});
  // 可疑处只在程序没删的行里找
  const kept = rows.filter((r) => !droppedBy(plan, r));
  const spans = findSuspects(kept);
  // 卡住再在细档识别稿里找一遍：粗档识别会把连说两遍的词吃掉一遍（细档“去搞各种什么什么节点啊”，粗档只剩一个“什么”）
  const fineRows = chunks.fine.chunks.filter(OK).map((c) => ({a: c.a, b: c.b, text: clean(fixTerms(c.text))})).filter((r) => !droppedBy(plan, r));
  for (const s of findSuspects(fineRows).filter((x) => x.kind === 'stuck')) if (!spans.some((x) => overlapLen(x.a, x.b, s.a, s.b) > 0)) spans.push({...s, show: s.form === 'xx' ? s.unit + s.unit : s.text});
  spans.sort((x, y) => x.a - y.a);
  for (const s of spans) {
    const midA = splitAt(rows, s.a);
    const midB = splitAt(rows, s.b);
    const inside = rows.map((r, i) => ({r, i})).filter(({r}) => (r.a + r.b) / 2 >= s.a && (r.a + r.b) / 2 < s.b && !droppedBy(plan, r));
    if (!inside.length) continue;
    const first = inside[0].i;
    const last = inside.at(-1).i;
    // 中间夹着程序已经删的行就不并（各管各的）
    if (rows.slice(first, last + 1).some((r) => droppedBy(plan, r))) {
      for (const {r} of inside) r.hint = s.why;
      continue;
    }
    // 连说两遍的词（“什么什么”）：这一行就是多出来的那一遍，字写那个词；按时间比例分到这一行的别的字还给下一行
    const joined = rows.slice(first, last + 1).map((r) => r.text).join('');
    const xx = s.form === 'xx';
    const lost = xx ? (joined.includes(s.unit) ? joined.replace(s.unit, '') : joined) : '';
    const after = rows[last + 1];
    if (lost && after && !droppedBy(plan, after) && Math.abs(after.a - rows[last].b) < 0.01) after.text = lost + after.text;
    rows.splice(first, last - first + 1, {a: rows[first].a, b: rows[last].b, text: xx ? s.unit : (s.show ?? joined), hint: s.why, kind: s.kind, ...(midA ? {midA: true} : {}), ...(midB ? {midB: true} : {}), ...(s.unit ? {unit: s.unit, form: s.form} : {})});
  }
  // 数量改口（程序的 score 3 疑点）：这一行打 ★
  for (const d of doubts.filter((x) => x.score >= 3)) {
    const r = rows.find((x) => !x.hint && overlapLen(x.a, x.b, d.src[0], d.src[1]) >= 0.5 * Math.min(x.b - x.a, d.src[1] - d.src[0]));
    if (r) [r.hint, r.kind] = [d.why, 'number'];
  }
  return rows;
};

/**
 * ★ 的行落在一句话中间的那几刀，时间定准（rough-cut/src/refine.mjs：两头识别夹出分界，再吸到音量谷）。
 * 一刀大约 20 秒（十次小识别）。wav 是 chunks 抽出来的 edit/voice-src.wav。
 */
export const refineRows = (rows, wav, {dir, log = () => {}} = {}) => {
  const env = loadEnvelope(wav);
  rows.forEach((r, i) => {
    if (!r.hint || (!r.midA && !r.midB)) return;
    const prev = rows[i - 1];
    const next = rows[i + 1];
    log(`  ★ ${r.text}`);
    // “什么什么”这种连说两遍：删第二遍（两遍之间有个小谷，比从头找第一遍的开头准）
    if (r.form === 'xx' && r.midA && r.midB) {
      const x = refineRepeat(wav, env, r.a, r.unit, {dir, log});
      if (x) {
        if (prev && Math.abs(prev.b - r.a) < 0.01) prev.b = x.a;
        if (next && Math.abs(next.a - r.b) < 0.01) next.a = x.b;
        [r.a, r.b] = [x.a, x.b];
      }
      return;
    }
    if (r.midA && prev) {
      const t = refineBoundary(wav, env, r.a, prev.text, r.text, {dir, log});
      if (t !== null && t < r.b - 0.15) {
        if (Math.abs(prev.b - r.a) < 0.01) prev.b = t;
        r.a = t;
      }
    }
    if (r.midB && next) {
      const t = refineBoundary(wav, env, r.b, r.text, next.text, {dir, log});
      if (t !== null && t > r.a + 0.15) {
        if (Math.abs(next.a - r.b) < 0.01) next.a = t;
        r.b = t;
      }
    }
  });
  return rows;
};

/** 删一行时实际删的区间：话中间的刀要把 cut 自动留的字头字尾余量（前 0.05、后 0.07 秒）扣回去，不然会带出半个字 */
export const dropSpan = (r) => ({a: r2(r.a - (r.midA ? 0.07 : 0)), b: r2(r.b + (r.midB ? 0.05 : 0))});

/** 这条片的粗剪卡行：存在 edit/rough-rows.json（跟着剪辑单的删法走，删法变了重排）；koubo start 会先排好 */
export const loadRows = (w, {log = () => {}} = {}) => {
  const read = (n) => JSON.parse(fs.readFileSync(path.join(w.edit, n), 'utf8'));
  const chunks = read('chunks.json');
  const plan = read('rough-cut.json');
  const doubts = fs.existsSync(path.join(w.edit, 'rough-doubts.json')) ? read('rough-doubts.json') : [];
  const sig = 'v3:' + JSON.stringify(plan.drop.map((d) => d.src));
  const file = path.join(w.edit, 'rough-rows.json');
  if (fs.existsSync(file)) {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (saved.sig === sig) return saved.rows;
  }
  const rows = roughList({chunks, plan, doubts});
  const wav = path.join(w.edit, 'voice-src.wav');
  if (fs.existsSync(wav) && rows.some((r) => r.midA || r.midB)) {
    log('把话中间的下刀点定准（每处约 20 秒）…');
    refineRows(rows, wav, {dir: path.join(w.edit, '_probe'), log});
    fs.rmSync(path.join(w.edit, '_probe'), {recursive: true, force: true});
  }
  fs.writeFileSync(file, JSON.stringify({sig, rows}, null, 1));
  return rows;
};
