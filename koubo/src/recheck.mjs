// 剪后复查卡（2026-11-15）：粗剪卡答完、剪好以后，把重新识别的逐句稿再给模型看一遍。
//   · 程序在逐句稿里又找到的可疑处（rough-cut verify 的清单）打 ★，必须表态；
//   · “同一件事说了两遍”（字不一样、意思一样）程序认不出，只能靠读：这一项必须回答（没有就写空）；
//   · 要删的行换回原片时间加进剪辑单，重新剪、重新 verify；★ 答“留”的记进剪辑单的 checked。
// 清单清完（verify 没有没清的可疑处）才往下出字幕。
//
// 行 → 原片时间怎么换：重新识别给的每行起止时间不准（常常是整秒整秒地排），不能直接用。
// 用字对：把粗剪卡上留下来的块（原片时间准）的字连成一串，和逐句稿的字做对齐，行的头尾落在哪一块的第几个字就知道了；
// 落在块的头尾（那里是停顿）直接用块的时间，落在块中间的再用识别两头夹定准。
import fs from 'node:fs';
import path from 'node:path';
import {loadEnvelope} from '../../rough-cut/src/envelope.mjs';
import {refineBoundary} from '../../rough-cut/src/refine.mjs';
import {planFrom} from '../../rough-cut/src/judge.mjs';

const r2 = (x) => Math.round(x * 100) / 100;
// 复查卡上没带 ★ 的行，模型直接写“删”最多删这么长（多出来的半句、卡住的词）；更长的要么是“重复”的前一遍，要么不删
const SHORT = 8;
const over = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
const read = (w, n) => JSON.parse(fs.readFileSync(path.join(w.edit, n), 'utf8'));
const PUNCT = new Set(Array.from('，。！？、；：,.!?;:…—“”（）()·' + "'" + '"'));
const chars = (s) => Array.from(String(s ?? '').toLowerCase()).filter((c) => c.trim() !== '' && !PUNCT.has(c));
const bigrams = (cs) => {
  const o = new Set();
  for (let i = 0; i + 1 < cs.length; i++) o.add(cs[i] + cs[i + 1]);
  return o;
};

/** 逐句稿 + 每行有没有 ★（verify.json） */
export const recheckRows = (w) => {
  const v = read(w, 'verify.json');
  return v.lines.map((l, i) => {
    const s = (v.open ?? []).find((x) => over(l.from, l.to, x.a, x.b) >= 0.5 * Math.min(l.to - l.from, x.b - x.a));
    return {n: i + 1, from: l.from, to: l.to, text: l.text, ...(s ? {star: s} : {})};
  });
};

export const renderRecheck = (rows, round) => {
  const stars = rows.filter((r) => r.star).map((r) => r.n);
  const L = [];
  L.push(`要做的事：片子已经照前面的回答剪好了，下面是剪完以后重新识别的全文（第 ${round} 遍复查）。从头到尾连着读一遍，回答：`);
  L.push('① 有没有同一件事说了两遍：前面说过一遍、后面又完整说了一遍（字不一样、意思一样也算，比如前面邀请了一次、后面又邀请一次；前面列了一串、后面又列一串）→ 写进“重复”：{"前": [前面那遍的行号], "后": [后面那遍的行号]}，程序删前面那遍、留后面那遍。这一项必须写；读完确实没有，写 "重复": []');
  L.push(`② 读着不通的地方：缺了半句、多出半句、一个词连说两遍 → 把多出来的那一行写进“删”（只能是 ${SHORT} 个字以内的短行）。识别稿有错字很正常（“赋能”认成“不能”），看意思，整句话不能因为有错字就删`);
  L.push('别的都留：观点、数字、案例哪怕啰嗦也留；两句话只是开头几个字一样、说的不是一回事，不算重复；只删不改，不调换顺序。');
  if (stars.length) L.push(`· 带 ★ 的行（第 ${stars.join('、')} 行）程序拿不准，每一行都要表态：写进“删”或者“留”。`);
  for (const r of rows) L.push(`${r.n}｜${r.star ? '★' : ''}${r.text}${r.star ? `（拿不准：“${r.star.text}”——${r.star.why}）` : ''}`);
  L.push(stars.length ? '程序建议：★ 的行没有建议，要你自己判断；别的行程序没发现问题' : '程序建议：{"重复": []}（程序没发现问题；意思重复要你读了才知道）');
  L.push('例题（都是编的例句，不是这条片）：［编］“3｜有问题可以来找我 … 12｜大家有什么问题都可以来问我” → {"重复": [{"前": [3], "后": [12]}]}（同一件事说了两遍，留后面完整的那遍）；［编］“5｜如果你是新手，先装软件 … 9｜如果你已经会了，直接看第三步” → {"重复": []}（开头一样，说的不是一回事）');
  L.push(stars.length ? `回法：{"重复": [...], "删": [要删的行号], "留": [要留的行号]}——“重复”必须写（没有写 []）；★ 的第 ${stars.join('、')} 行每行都要写进“删”或“留”；别的行只写要删的。` : '回法：{"重复": [{"前": [行号], "后": [行号]}], "删": [要删的行号]}——“重复”必须写（没有写 []）；“删”没有可以不写。');
  return L;
};

const asList = (v) => (Array.isArray(v) ? v : [v]).map(Number);
/** “重复”的几种写法都认：[]、"没有"、[{"前": [3], "后": [12]}]、[[3, 12]]、[[[3, 4], [12]]]；没写返回 null */
const parsePairs = (v) => {
  if (v === undefined) return null;
  if (v === null || v === false || (typeof v === 'string' && ['', '没有', '无', '没', '没有重复'].includes(v.trim()))) return [];
  let list = Array.isArray(v) ? v : [v];
  if (list.length === 2 && list.every((x) => typeof x === 'number')) list = [list];
  return list.map((p) => (Array.isArray(p) ? {前: asList(p[0] ?? []), 后: asList(p[1] ?? [])} : {前: asList(p?.['前'] ?? []), 后: asList(p?.['后'] ?? [])}));
};

/** 两串字对齐（编辑距离）：返回 L 的每个字对到 S 的第几个字（没对上 −1） */
const align = (S, L) => {
  const [n, m] = [S.length, L.length];
  const W = m + 1;
  const D = new Uint16Array((n + 1) * W);
  for (let j = 0; j <= m; j++) D[j] = j;
  for (let i = 1; i <= n; i++) {
    D[i * W] = i;
    for (let j = 1; j <= m; j++) D[i * W + j] = Math.min(D[(i - 1) * W + j - 1] + (S[i - 1] === L[j - 1] ? 0 : 1), D[(i - 1) * W + j] + 1, D[i * W + j - 1] + 1);
  }
  const map = new Int32Array(m).fill(-1);
  let [i, j] = [n, m];
  while (i > 0 && j > 0) {
    const cur = D[i * W + j];
    if (cur === D[(i - 1) * W + j - 1] + (S[i - 1] === L[j - 1] ? 0 : 1)) {
      map[j - 1] = i - 1;
      i--;
      j--;
    } else if (cur === D[(i - 1) * W + j] + 1) i--;
    else j--;
  }
  return map;
};

/** 逐句稿的字串 L（span：每行从第几个字到第几个字）对上留下来的块的字串 S（每个字：第几块、块里第几个字） */
const layout = (rows, rough, plan) => {
  const L = [];
  const span = new Map();
  for (const r of rows) {
    const cs = chars(r.text);
    span.set(r.n, [L.length, L.length + cs.length - 1]);
    L.push(...cs);
  }
  const S = [];
  rough.forEach((r, k) => {
    const cov = plan.drop.reduce((s, d) => s + over(r.a, r.b, d.src[0], d.src[1]), 0);
    if (cov >= 0.5 * (r.b - r.a)) return;
    const cs = chars(r.text);
    cs.forEach((ch, j) => S.push({ch, k, j, n: cs.length}));
  });
  const map = S.length && L.length ? align(S.map((x) => x.ch), L) : null;
  return {L, S, span, map};
};

/** 返回 {error} 或 {apply}；apply 返回 {note, recut}。rough = 粗剪卡上的块（原片时间） */
export const checkRecheck = (w, rows, ans, {rough = [], fallback = false, log = () => {}} = {}) => {
  // 键名写成英文或近义的也认（11-15 豆包把“重复”写成 repeat 被打回过一次）
  const ALIAS = {repeat: '重复', repeats: '重复', duplicate: '重复', duplicates: '重复', 重复项: '重复', 重复的: '重复', delete: '删', del: '删', 删除: '删', keep: '留', 保留: '留'};
  ans = Object.fromEntries(Object.entries(ans).map(([k, v]) => [ALIAS[k.trim().toLowerCase()] ?? ALIAS[k.trim()] ?? k, v]));
  const extra = Object.keys(ans).filter((k) => !['删', '留', '重复', '__fallback'].includes(k));
  if (extra.length) return {error: `只认“重复”“删”“留”三样，多写了：${extra.join('、')}`};
  const has = (x) => rows.some((r) => r.n === x);
  const pick = {};
  for (const k of ['删', '留']) {
    const v = ans[k] ?? [];
    if (!Array.isArray(v)) return {error: `“${k}”要写成行号的列表，比如 {"${k}": [3]}`};
    pick[k] = v.map(Number);
    const bad = pick[k].filter((x) => !has(x));
    if (bad.length) return {error: `没有第 ${bad.join('、')} 行（这张卡是第 1–${rows.length} 行）`};
  }
  // 重复：必须回答
  let pairs = parsePairs(ans['重复']);
  if (fallback) pairs = pairs ?? [];
  if (pairs === null) return {error: '还没回答“重复”：从头到尾读一遍，有没有同一件事说了两遍？有就写 "重复": [{"前": [前面那遍的行号], "后": [后面那遍的行号]}]，确实没有写 "重复": []'};
  const textOf = (ns) => chars(ns.map((x) => rows.find((r) => r.n === x)?.text ?? '').join(''));
  for (const p of pairs) {
    const all = [...p['前'], ...p['后']];
    if (!p['前'].length || !p['后'].length) return {error: '“重复”的每一对都要写两边：{"前": [前面那遍的行号], "后": [后面那遍的行号]}'};
    const bad = all.filter((x) => !has(x));
    if (bad.length) return {error: `“重复”里写的第 ${bad.join('、')} 行不存在（这张卡是第 1–${rows.length} 行）`};
    if (Math.max(...p['前']) >= Math.min(...p['后'])) return {error: `“重复”里“前”要排在“后”的前面（你写的是前 ${p['前'].join('、')}、后 ${p['后'].join('、')}）：删的是前面那遍`};
    const [A, B] = [bigrams(textOf(p['前'])), bigrams(textOf(p['后']))];
    if (![...A].some((k) => B.has(k))) return {error: `第 ${p['前'].join('、')} 行和第 ${p['后'].join('、')} 行没有一个词是一样的，不像是同一件事说了两遍：再对一遍行号，不是就从“重复”里去掉`};
  }
  const dup = new Map(); // 行号 → 和哪几行重复
  for (const p of pairs) for (const x of p['前']) dup.set(x, p['后']);
  // “前一遍”得是自己成句的一段：头尾落在块边上（块是按停顿切的）。和上一行 / 下一行是一口气说下来的，删了就剩半句——
  // 那是同一个观点先说、最后再收一次（论点和结论），不是说了两遍
  // （2026-11-15 新原片：豆包把“硬式教育的这种知识框架 / 理论知识在普通人这里已经没有任何价值了”的后半句当成前一遍）
  if (pairs.length && rough.length && !fallback && fs.existsSync(path.join(w.edit, 'rough-cut.json'))) {
    const {S, span, map} = layout(rows, rough, read(w, 'rough-cut.json'));
    const gone = new Set([...pick['删'], ...dup.keys()]);
    for (const p of pairs) {
      if (!map) break;
      const ns = [...p['前']].sort((a, b) => a - b);
      const [p0, p1] = [span.get(ns[0])[0], span.get(ns.at(-1))[1]];
      let q = p0;
      while (q <= p1 && map[q] < 0) q++;
      let q1 = p1;
      while (q1 >= p0 && map[q1] < 0) q1--;
      if (q > p1) continue;
      const [s0, s1] = [S[map[q]], S[map[q1]]];
      const midHead = s0.j - (q - p0) > 1 && ns[0] > 1 && !gone.has(ns[0] - 1);
      const midTail = s1.n - 1 - s1.j - (p1 - q1) > 1 && ns.at(-1) < rows.length && !gone.has(ns.at(-1) + 1);
      if (midHead || midTail) {
        const nb = midHead ? ns[0] - 1 : ns.at(-1) + 1;
        return {error: `第 ${ns.join('、')} 行和第 ${nb} 行是一口气说下来的一句话（中间没有停顿），把第 ${ns.join('、')} 行当“前一遍”删掉，第 ${nb} 行就剩半句了。同一个观点先说一次、最后再收一次不算说了两遍；“重复”只写重新起头、整句又说一遍的`};
      }
    }
  }
  // 没带 ★、也不是“重复”的前一遍：只许删短行（多出来的半句）。整句话删不得——识别有错字的好话读着也像“不通”
  // （2026-11-15 豆包把“赋能自动化的剪辑工作……上万条视频”认成的“不能自动化……”整句删了，结尾 9 秒没了）
  const longDel = pick['删'].filter((x) => {
    const r = rows.find((y) => y.n === x);
    return !r.star && !dup.has(x) && chars(r.text).length > SHORT;
  });
  if (longDel.length && !fallback) return {error: `第 ${longDel.join('、')} 行是一整句话（超过 ${SHORT} 个字），不能直接删：识别有错字很正常，看意思。真是说了两遍，写进“重复”（前面那遍的行号、后面那遍的行号）；读不通的只删多出来的短行`};
  if (fallback) pick['删'] = pick['删'].filter((x) => !longDel.includes(x));
  const both = [...new Set([...pick['删'], ...dup.keys()])].filter((x) => pick['留'].includes(x));
  if (both.length) return {error: `第 ${both.join('、')} 行又要删又写了留，只能写一边`};
  const stars = rows.filter((r) => r.star);
  // 三次没答对：★ 的行按留处理（程序定不了，不替模型删）
  // 模型自己写了“留”的 ★ 才记进 checked；三次没答对的 ★ 不删也不算清掉——清单留着，下一遍复查再问，三遍还没清就停下等人看（作者 11-15：清单没清完不许交）
  const keptByModel = stars.filter((r) => pick['留'].includes(r.n));
  if (fallback) pick['留'] = [...new Set([...pick['留'], ...stars.map((r) => r.n)])];
  const del = [...new Set([...pick['删'], ...dup.keys()])].sort((a, b) => a - b);
  const miss = stars.filter((r) => !del.includes(r.n) && !pick['留'].includes(r.n)).map((r) => r.n);
  if (miss.length) return {error: `★ 的第 ${miss.join('、')} 行还没表态：每一行都要写进“删”或者“留”`};
  const total = rows.reduce((s, r) => s + chars(r.text).length, 0);
  const gone = rows.filter((r) => del.includes(r.n)).reduce((s, r) => s + chars(r.text).length, 0);
  if (gone > total * 0.3) return {error: `这样又删掉 ${Math.round((gone / total) * 100)}% 的话，太多了：只删说了两遍的前一遍和读不通的半句`};
  return {
    apply: () => {
      const plan = read(w, 'rough-cut.json');
      const chunks = read(w, 'chunks.json');
      const checked = [...(plan.checked ?? [])];
      for (const r of keptByModel) if (!checked.some((k) => k.text === r.star.text)) checked.push({text: r.star.text, keep: true, why: '复查卡上判断留'});
      const {L, S, span, map} = layout(rows, rough, plan);
      const wav = path.join(w.edit, 'voice-src.wav');
      const env = fs.existsSync(wav) ? loadEnvelope(wav) : null;
      const dir = path.join(w.edit, '_probe');
      const sText = (i0, i1) => S.slice(Math.max(0, i0), Math.max(0, i1)).map((x) => x.ch).join('');
      // 要删的字段：★ 的行（不是“重复”带出来的）只删程序圈的那几个字，别的删整行；挨着的并成一段
      const cuts = [];
      for (const n of del) {
        let [p0, p1] = span.get(n);
        const r = rows.find((x) => x.n === n);
        if (r.star && !dup.has(n)) {
          const t = chars(r.star.text).join('');
          const at = L.join('').indexOf(t, Math.max(0, p0 - 30));
          if (t && at >= 0 && at <= p1) [p0, p1] = [at, at + t.length - 1];
        }
        const why = dup.has(n) ? `和第 ${dup.get(n).join('、')} 行说的是同一件事，留后面那遍（模型通读后判断）` : r.star ? r.star.why.split('？')[0] : '模型通读后判断：读不通或多出来的半句';
        const prev = cuts.at(-1);
        if (prev && p0 <= prev.p1 + 1) [prev.p1, prev.ns] = [Math.max(prev.p1, p1), [...prev.ns, n]];
        else cuts.push({p0, p1, ns: [n], why});
      }
      const ds = plan.drop.map((d) => ({a: d.src[0], b: d.src[1], why: d.why}));
      const done = [];
      for (const c of cuts) {
        if (!map || c.p1 < c.p0) continue;
        // 删的范围 = 前后两边留下来的字中间的全部：重新识别会漏字（“可以来咨询”只认出“可以来”），
        // 只按认出来的字删会剩下半个词（3630 剩过“来咨询”）
        let pa = c.p0 - 1;
        while (pa >= 0 && map[pa] < 0) pa--;
        let pb = c.p1 + 1;
        while (pb < L.length && map[pb] < 0) pb++;
        const i0 = pa >= 0 ? map[pa] + 1 : 0;
        const i1 = pb < L.length ? map[pb] - 1 : S.length - 1;
        // 对出来的范围比要删的字多出一大截：没对准，不删
        if (i1 < i0 || i1 - i0 + 1 > 2 * (c.p1 - c.p0 + 1) + 6) continue;
        const exactA = pa >= 0 && S[map[pa]].ch === L[pa];
        const exactB = pb < L.length && S[map[pb]].ch === L[pb];
        // 头：正好是块的第一个字 → 块头（那里是停顿）；在块中间的，用识别两头夹定准
        let [a, midA] = [0, false];
        {
          const {k, j, n} = S[i0];
          const r = rough[k];
          if (j === 0 || (j === 1 && !exactA)) a = r.a;
          else {
            const est = r.a + ((r.b - r.a) * j) / n;
            [a, midA] = [(env && refineBoundary(wav, env, est, sText(i0 - 8, i0), sText(i0, i0 + 8), {dir, log})) ?? est, true];
          }
        }
        // 尾：正好是块的最后一个字 → 块尾；在块中间的夹定准
        let [b, midB] = [0, false];
        {
          const {k, j, n} = S[i1];
          const r = rough[k];
          if (j === n - 1 || (j === n - 2 && !exactB)) b = r.b;
          else {
            const est = r.a + ((r.b - r.a) * (j + 1)) / n;
            [b, midB] = [(env && refineBoundary(wav, env, est, sText(i1 - 7, i1 + 1), sText(i1 + 1, i1 + 9), {dir, log})) ?? est, true];
          }
        }
        if (b - a <= 0.1) continue;
        const text = rows.filter((x) => c.ns.includes(x.n)).map((x) => x.text).join('');
        ds.push({a: r2(a - (midA ? 0.07 : 0)), b: r2(b + (midB ? 0.05 : 0)), why: `复查第 ${c.ns.join('、')} 行“${text.slice(0, 16)}”删掉（${c.why}）`});
        done.push(...c.ns);
      }
      fs.rmSync(dir, {recursive: true, force: true});
      const p = planFrom(chunks, ds, plan.srcDur);
      fs.writeFileSync(path.join(w.edit, 'rough-cut.json'), JSON.stringify({...plan, keep: p.keep, drop: p.drop, ...(checked.length ? {checked} : {})}, null, 1));
      const lost = del.filter((x) => !done.includes(x));
      const nk = keptByModel.length;
      const open = stars.filter((x) => !del.includes(x.n) && !keptByModel.includes(x)).length;
      const bits = [done.length ? `又删了第 ${done.join('、')} 行` : '', lost.length ? `第 ${lost.join('、')} 行没对上原片的位置，没删` : '', nk ? `★ 留了 ${nk} 行` : '', open ? `★ 还有 ${open} 行没表态，先不动，下一遍复查再问` : ''].filter(Boolean);
      return {note: bits.length ? bits.join('，') : '读完没有要再删的', recut: done.length > 0};
    },
  };
};
