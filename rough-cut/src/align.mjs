// 两份识别稿对字（2026-11-15）。
// 粗剪以后对着剪好的人声重新识别，会漏字（3630 漏过“得心应手的”，一句话只剩“所以呢我使用起来是”）：
//   · 复查的人 / 模型会把剩下的半句当成读不通删掉；
//   · 字幕草稿缺字。
// 留下来的话在原片里也识别过一遍（剪辑单 keep 的 asr / text），两份对一下：
// 重新识别稿里前后都对得上、中间整段没有的字，从原片识别稿补回来。
const PUNCT = new Set(Array.from('，。！？、；：,.!?;:…—“”（）()·' + "'" + '"'));
const keepChar = (c) => c.trim() !== '' && !PUNCT.has(c);

/** 去掉标点空白、小写以后的一个个字 */
export const chars = (s) => Array.from(String(s ?? '').toLowerCase()).filter(keepChar);

/** 两串字对齐（编辑距离）：返回 L 的每个字对到 S 的第几个字（没对上 −1）。
 *  sub = 两个不一样的字硬对上的代价：1 是普通编辑距离（同音错字也对上）；3 比“各漏一个”还贵，等于只认一模一样的字 */
export const align = (S, L, sub = 1) => {
  const [n, m] = [S.length, L.length];
  const W = m + 1;
  const D = new Uint16Array((n + 1) * W);
  for (let j = 0; j <= m; j++) D[j] = j;
  for (let i = 1; i <= n; i++) {
    D[i * W] = i;
    for (let j = 1; j <= m; j++) D[i * W + j] = Math.min(D[(i - 1) * W + j - 1] + (S[i - 1] === L[j - 1] ? 0 : sub), D[(i - 1) * W + j] + 1, D[i * W + j - 1] + 1);
  }
  const map = new Int32Array(m).fill(-1);
  let [i, j] = [n, m];
  while (i > 0 && j > 0) {
    const cur = D[i * W + j];
    if (cur === D[(i - 1) * W + j - 1] + (S[i - 1] === L[j - 1] ? 0 : sub)) {
      map[j - 1] = i - 1;
      i--;
      j--;
    } else if (cur === D[(i - 1) * W + j] + 1) i--;
    else j--;
  }
  return map;
};

/** 把重新识别漏掉的字补回来。
 *  lines: [{text, …}]（重新识别稿，一行一句）；ref：留下来的话在原片里识别出的字，[{text, ok}]（ok = 字可靠、可以拿来补；见 judge.mjs keptRef）
 *  只补“夹在中间”的：漏的那段前后两个字都原样对得上，旁边还有第三个字也对得上；一处 3–20 个字。
 *  返回 {lines（text 补过的新数组）, filled: [{line, text}]} */
export const fillOmissions = (lines, ref, {min = 3, max = 20} = {}) => {
  const S = [];
  for (const seg of ref ?? []) for (const raw of Array.from(String(seg.text ?? ''))) if (keepChar(raw)) S.push({ch: raw.toLowerCase(), raw, ok: !!seg.ok});
  const L = [];
  lines.forEach((l, li) => Array.from(l.text).forEach((raw, pos) => keepChar(raw) && L.push({ch: raw.toLowerCase(), li, pos})));
  if (S.length < 4 || L.length < 4 || S.length * L.length > 6e7) return {lines, filled: []};
  // 只认一模一样的字：原片识别稿不全（被切开的块没有），普通编辑距离会把漏掉的字和后面不相干的字硬对上
  const map = align(S.map((x) => x.ch), L.map((x) => x.ch), 3);
  const solid = (q) => q >= 0 && q < L.length && map[q] >= 0 && S[map[q]].ch === L[q].ch;
  const ins = [];
  for (let p = 0; p + 1 < L.length; p++) {
    const [i, j] = [map[p], map[p + 1]];
    if (i < 0 || j < 0) continue;
    const gap = j - i - 1;
    if (gap < min || gap > max) continue;
    if (!(solid(p) && solid(p + 1) && (solid(p - 1) || solid(p + 2)))) continue;
    if (!S.slice(i + 1, j).every((x) => x.ok)) continue;
    ins.push({li: L[p].li, pos: L[p].pos + 1, text: S.slice(i + 1, j).map((x) => x.raw).join('')});
  }
  if (!ins.length) return {lines, filled: []};
  const out = lines.map((l) => ({...l}));
  for (const x of [...ins].sort((a, b) => b.li - a.li || b.pos - a.pos)) {
    const cs = Array.from(out[x.li].text);
    cs.splice(x.pos, 0, x.text);
    out[x.li].text = cs.join('');
  }
  return {lines: out, filled: ins.map((x) => ({line: x.li + 1, text: x.text}))};
};
