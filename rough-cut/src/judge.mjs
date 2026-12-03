// 粗剪预判（2026-11-14）：照 docs/取舍规则.md 里规则能定的那几条，从 chunks.json 先排一份剪辑单，why 都写“（程序猜）”。
// 规则定得了的：
//   · 开头 / 片尾听不出字的块（识别乱编“谢谢大家收看”的那种）
//   · 重说的前一遍：一块开头几个字和后面两三块里的某一块一样，后面那块不比它短 → 前面这几块删掉（“没说完，后面重说”）
//   · 同一句里的重说 / 结巴：细档里相邻两块开头一样（“我最近会 / 我最近正在……”），或者一个字单独成块、下一块以它开头
// 规则定不了、要人或模型判断的（写进 doubts）：说法改口（“一次性出 1000 条 / 上万条视频”）、半句话、跑题。
// 不调换顺序、不拼接，只删。
import {toSimplified} from './t2s.mjs';
// 繁体先换简体：识别稿同一句前一遍繁体、后一遍简体（“一起來 / 一起来”）也要认得出是重说
const clean = (s) => toSimplified(String(s ?? '').replace(/⟨[^⟩]*⟩/g, '').replace(/\([^)]*\)/g, '').replace(/[\s，。！？、；：,.!?;:…—“”"'（）·]/g, ''));
const len = (s) => Array.from(clean(s)).length;
const prefix = (a, b) => {
  const A = Array.from(clean(a));
  const B = Array.from(clean(b));
  let k = 0;
  while (k < A.length && k < B.length && A[k] === B[k]) k++;
  return k;
};
const garbage = (c) => /短块，字不可信/.test(c.text) || len(c.text) === 0;
const r2 = (x) => Math.round(x * 100) / 100;

export const judge = (chunks, {srcDur} = {}) => {
  const coarse = chunks.coarse.chunks;
  const fine = chunks.fine.chunks;
  const dur = srcDur ?? chunks.coarse.dur;
  const drops = []; // {a, b, why}
  // 开头 / 片尾：第一块、最后一块读得出 3 个字以上的之外的
  const real = coarse.filter((c) => !garbage(c) && len(c.text) >= 3);
  if (!real.length) return {keep: [], drop: [{src: [0, dur], why: '整段听不出话（程序猜）'}], doubts: []};
  const first = real[0];
  const last = real.at(-1);
  if (first.a > 0.05) drops.push({a: 0, b: first.a, why: '开头空（程序猜）'});
  if (dur - last.b > 0.05) drops.push({a: last.b, b: dur, why: '片尾空（程序猜）'});
  // 粗档：重说的前一遍
  const body = coarse.filter((c) => c.a >= first.a && c.b <= last.b && !garbage(c));
  for (let i = 0; i < body.length; i++) {
    for (let j = i + 1; j <= Math.min(body.length - 1, i + 3); j++) {
      const p = prefix(body[i].text, body[j].text);
      if (p >= 3 && len(body[j].text) >= len(body[i].text)) {
        drops.push({a: body[i].a, b: body[j].a, why: `“${clean(body[i].text).slice(0, 16)}”没说完 / 说了一遍，后面重说“${clean(body[j].text).slice(0, 12)}…”——留后面那遍（程序猜）`});
        i = j - 1;
        break;
      }
    }
  }
  // 细档：同一句里的重说、结巴（只在粗档没删的地方找）
  const dropped = (t) => drops.some((d) => t >= d.a - 0.01 && t <= d.b + 0.01);
  const fb = fine.filter((c) => !garbage(c) && c.a >= first.a && c.b <= last.b + 0.01 && !dropped((c.a + c.b) / 2));
  for (let i = 0; i + 1 < fb.length; i++) {
    const a = fb[i];
    const b = fb[i + 1];
    const p = prefix(a.text, b.text);
    if (len(a.text) === 1 && p === 1) drops.push({a: a.a, b: b.a, why: `结巴“${clean(a.text)}”（程序猜）`});
    else if (p >= 3 && len(b.text) >= len(a.text) && b.a - a.b < 1.5) drops.push({a: a.a, b: b.a, why: `“${clean(a.text).slice(0, 12)}”说了一遍，后面接着重说“${clean(b.text).slice(0, 12)}…”——留后面那遍（程序猜）`});
    // 重说从半中间起：前一块的结尾就是后一块的开头（“并且呢我最近会 / 我最近正在筹备……”），前一块不长（≤ 8 个字）就整块删
    else if (len(a.text) <= 8 && len(b.text) > len(a.text)) {
      const A = clean(a.text);
      const B = clean(b.text);
      const k = [5, 4, 3].find((n) => Array.from(B).length >= n && A.includes(Array.from(B).slice(0, n).join('')) && A.indexOf(Array.from(B).slice(0, n).join('')) > 0);
      if (k && b.a - a.b < 1.5) drops.push({a: a.a, b: b.a, why: `“${A}”没说完，后面从“${Array.from(B).slice(0, k).join('')}”重说——留后面那遍（程序猜）`});
    }
  }
  // 要人判断的：很短的一块话（3–5 个字），下一块换了说法——可能是说岔的半句，也可能是该留的短句
  const doubts = [];
  // 识别稿有时出繁体（“上萬條視頻”），繁简都认
  // 改口多半是阿拉伯数字或“十 / 百 / 千 / 万 / 亿”这类大数（“一个”“几个月”不算）
  const QTY = /\d+|[十百千万萬亿億]/;
  const live = (c) => !drops.some((d) => (c.a + c.b) / 2 >= d.a - 0.01 && (c.a + c.b) / 2 <= d.b + 0.01);
  for (let i = 0; i + 1 < fb.length; i++) {
    const t = clean(fb[i].text);
    const u = clean(fb[i + 1].text);
    if (!live(fb[i]) || !live(fb[i + 1])) continue;
    // 数量改口：相邻两块都说了个数（“一次性出 1000 条 / 上万条视频”）——可能是改口，留哪个要判断
    if (QTY.test(t) && QTY.test(u) && fb[i + 1].a - fb[i].b < 1.2) doubts.push({src: [fb[i].a, fb[i].b], text: t, next: u.slice(0, 14), why: '相邻两块都说了数量：可能是改口，前一个删掉？', score: 3});
    // 很短的一块（2–4 个字），停了一下，后面换了说法：可能是说岔的半句
    else if (len(t) >= 2 && len(t) <= 4 && prefix(t, u) === 0 && fb[i + 1].a - fb[i].b > 0.6) doubts.push({src: [fb[i].a, fb[i].b], text: t, next: u.slice(0, 14), why: '很短的一块，停了一下后面换了说法：可能是说岔的半句', score: 1});
  }
  // 粗档也看一遍数量改口（细档有时把后一块切碎成认不出字的小块）
  for (let i = 0; i + 1 < body.length; i++) {
    const t = clean(body[i].text);
    const u = clean(body[i + 1].text);
    if (!live(body[i]) || !live(body[i + 1]) || !QTY.test(t) || !QTY.test(u) || body[i + 1].a - body[i].b > 1.2) continue;
    if (doubts.some((d) => d.src[0] >= body[i].a - 0.01 && d.src[1] <= body[i].b + 0.01 && d.score === 3)) continue;
    // 拿不准的只圈到说数的那一小段（细档里带数的最后一块到这块结尾）：“可以一次性 / 出1000条”只删后半（11-14 Claude 的剪法）
    const qf = fine.filter((f) => !garbage(f) && f.a >= body[i].a - 0.05 && f.b <= body[i].b + 0.05 && QTY.test(clean(f.text))).at(-1);
    const src = qf && qf.a - body[i].a > 0.3 ? [qf.a, body[i].b] : [body[i].a, body[i].b];
    doubts.push({src, text: (qf && src[0] === qf.a ? clean(qf.text) : t).slice(-14), next: u.slice(0, 14), why: '相邻两块都说了数量：可能是改口，前一个删掉？', score: 3});
  }
  doubts.sort((x, y) => y.score - x.score || len(x.text) - len(y.text)).splice(4);
  return {...planFrom(chunks, drops, dur), doubts};
};

/** 删的区间 → 剪辑单的 keep / drop：区间合并；keep = 整段里除掉删的部分（keep 里的停顿 cut 会再按停顿切掉）。
 *  drops: [{a, b, why}]（原片秒）
 *  keep 里的字写在 asr（识别稿，给人看），不写 text：text 是“人对着原话改过的字”，字幕草稿会照它按字数分时间；
 *  程序猜的剪辑单没人改过字，字幕草稿要对着剪好的人声重新识别（剪辑单上标 captionsFrom: 'whisper'） */
/** 留下来的话在原片里识别出的字，一段一段给：[{text, ok}]。给“重新识别漏字补回”用（align.mjs）。
 *  整块都留下的粗档块 ok = true（整句识别，字可靠，可以拿来补字）；
 *  被切开的粗档块用里面完整的细档块，ok = false（细档一块只有几个字，块头常识别出多余的字：只用来对位置，不拿来补） */
export const keptRef = (chunks, keep) => {
  const out = [];
  for (const k of keep ?? []) {
    const [a, b] = k.src;
    for (const c of chunks?.coarse?.chunks ?? []) {
      if (garbage(c) || c.b <= a + 0.05 || c.a >= b - 0.05) continue;
      if (c.a >= a - 0.05 && c.b <= b + 0.05) out.push({text: clean(c.text), ok: true});
      else for (const f of chunks.fine.chunks) if (!garbage(f) && f.a >= Math.max(a, c.a) - 0.05 && f.b <= Math.min(b, c.b) + 0.05) out.push({text: clean(f.text), ok: false});
    }
  }
  return out;
};

export const planFrom = (chunks, drops, dur) => {
  const fine = chunks.fine.chunks;
  const coarse = chunks.coarse.chunks;
  const ds = [...drops].sort((x, y) => x.a - y.a).reduce((out, d) => {
    const prev = out.at(-1);
    if (prev && d.a <= prev.b + 0.02) {
      prev.b = Math.max(prev.b, d.b);
      if (!prev.why.includes(d.why)) prev.why += `；${d.why}`;
    } else out.push({...d});
    return out;
  }, []);
  // 删的区间正好从一块话的开头起（或在一块话的结尾止），前后隔着一小段停顿（< 0.6 秒）又接着留下的话：
  // 把刀挪到停顿靠删的这一头的外侧——贴着留下那句话的尾巴（头）。切块的边界是按 −30 dB 量的，轻声起音（“并”）
  // 会比边界早一点；刀落在边界上，cut 再给留下的话加 0.07 秒余量，就会带出半个字（2026-11-15，3632 剩过“并我最近”）
  // why 里带【手定】的是人按细档时间试过、手定的刀，不挪（2026-11-16 3630：6.66 手定留“使用”的“用”，
  // 复查卡一重算又被挪回 6.43 停顿边上，“用”又没了。剪辑单好几处只按 src / why 重建删的区间，所以标记写在 why 里）
  for (const d of ds) {
    if (/【手定】/.test(d.why ?? '')) continue;
    const startOf = fine.find((c) => Math.abs(c.a - d.a) <= 0.05);
    const before = startOf && fine.filter((c) => c.b <= d.a + 0.01 && c.b > d.a - 0.6).at(-1);
    if (before && d.a - before.b > 0.08) d.a = before.b + 0.03;
    const endOf = fine.find((c) => Math.abs(c.b - d.b) <= 0.05);
    const after = endOf && fine.find((c) => c.a >= d.b - 0.01 && c.a < d.b + 0.6);
    if (after && after.a - d.b > 0.08) d.b = after.a - 0.03;
  }
  const keep = [];
  let t = 0;
  for (const d of ds) {
    if (d.a - t > 0.15) keep.push([t, d.a]);
    t = Math.max(t, d.b);
  }
  if (dur - t > 0.15) keep.push([t, dur]);
  // 下刀的地方紧挨着认不出字的小声响（≤ 0.3 秒，前后都是停顿：咂嘴、吸气、半个音）：一起删掉，
  // 不然它会孤零零留在两句话中间（2026-11-15，3630 的 26.76–26.95）
  const blip = (c) => garbage(c) && c.b - c.a <= 0.3;
  for (const k of keep) {
    for (;;) {
      const c = coarse.find((x) => x.b > k[0] + 0.05);
      if (!(k[0] > 0.01 && c && blip(c) && c.a >= k[0] - 0.05 && c.b < k[1] - 0.3)) break;
      const d = ds.find((x) => Math.abs(x.b - k[0]) < 0.001);
      k[0] = c.b + 0.02;
      if (d) d.b = k[0];
    }
    for (;;) {
      const c = coarse.findLast((x) => x.a < k[1] - 0.05);
      if (!(k[1] < dur - 0.01 && c && blip(c) && c.b <= k[1] + 0.05 && c.a > k[0] + 0.3)) break;
      const d = ds.find((x) => Math.abs(x.a - k[1]) < 0.001);
      k[1] = c.a - 0.02;
      if (d) d.a = k[1];
    }
  }
  // 给人看的字：整块在里面的粗档块用粗档的字（识别得准），粗档块被切开的那部分用细档的字
  const textOf = ([a, b]) => {
    const out = [];
    for (const c of coarse) {
      if (garbage(c) || c.b <= a + 0.05 || c.a >= b - 0.05) continue;
      if (c.a >= a - 0.05 && c.b <= b + 0.05) out.push(clean(c.text));
      else out.push(...fine.filter((f) => !garbage(f) && f.a >= Math.max(a, c.a) - 0.05 && f.b <= Math.min(b, c.b) + 0.05).map((f) => clean(f.text)));
    }
    return out.filter(Boolean).join(' ');
  };
  // 留下的段里一个字都没有（只有认不出字的短块）就不留
  const hasWords = ([a, b]) => [...coarse, ...fine].some((c) => !garbage(c) && c.b > a + 0.05 && c.a < b - 0.05);
  return {
    keep: keep.filter(hasWords).map((k) => ({src: k.map(r2), asr: textOf(k)})),
    drop: ds.map((d) => ({src: [r2(d.a), r2(d.b)], why: d.why})),
  };
};
