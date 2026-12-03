// 改错字卡的“原片识别”（2026-11-15，作者定补字规矩）。
// 字幕是粗剪后对着剪好的人声重新识别的，会漏一两个字（3632：“关注一下（我）”“扣（个）666”）。
// 漏 3 个字以上的 rough-cut 出字幕时已经自动补了；一两个字的程序不自己补——原片识别也常多出“的、了”，
// 拿不准，交给答卡的人读着判断。所以：
//   · 卡上每行字幕后面附原片那一遍识别（只附和字幕不一样的行），字幕里没有的字用【】标出来；
//   · 补字只能补原片识别里有的字：答案里某个字比字幕原来多出来的个数，不能超过这一行原片识别里这个字的个数。
// 原片识别 = 剪辑单 keep 的那些话在原片切块里识别出的字（rough-cut judge.mjs keptRef，和 verify 补漏字同一份）。
import fs from 'node:fs';
import path from 'node:path';
import {chars, align} from '../../rough-cut/src/align.mjs';
import {keptRef} from '../../rough-cut/src/judge.mjs';
import {fixTerms} from '../../rough-cut/src/suspects.mjs';

const PUNCT = /[\s，。！？、；：,.!?;:…—“”（）()·'"]/u;
const NOISE = /内容不明|不明|字幕由.*?提供|字幕|谢谢收看|谢谢观看|请订阅|点赞订阅/gu;
const lev = (a, b) => {
  let prev = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), prev[j] + 1, cur[j - 1] + 1);
    prev = cur;
  }
  return prev[b.length];
};

/** 每行字幕对应的原片识别：Map(行号 → {show: 带【】的原片识别, pool: 这一行（连同两头夹缝）原片识别的字}) */
export const typoRefs = (w, caps) => {
  const out = new Map();
  try {
    const cf = path.join(w.edit, 'chunks.json');
    const pf = path.join(w.edit, 'rough-cut.json');
    if (!fs.existsSync(cf) || !fs.existsSync(pf)) return out;
    const plan = JSON.parse(fs.readFileSync(pf, 'utf8'));
    const ref = keptRef(JSON.parse(fs.readFileSync(cf, 'utf8')), plan.keep);
    const S = [];
    for (const seg of ref) for (const raw of Array.from(fixTerms(seg.text ?? ''))) if (!PUNCT.test(raw)) S.push(raw);
    const L = [];
    caps.forEach((c, li) => Array.from(String(c.text ?? '')).forEach((raw) => !PUNCT.test(raw) && L.push({ch: raw.toLowerCase(), li})));
    if (S.length < 4 || L.length < 4 || S.length * L.length > 6e7) return out;
    const map = align(S.map((x) => x.toLowerCase()), L.map((x) => x.ch), 1);
    // 每行在原片识别里的起止（对上的第一个字 → 最后一个字）
    const span = caps.map(() => ({lo: Infinity, hi: -1}));
    L.forEach((x, q) => {
      if (map[q] < 0) return;
      span[x.li].lo = Math.min(span[x.li].lo, map[q]);
      span[x.li].hi = Math.max(span[x.li].hi, map[q]);
    });
    const hit = new Set(Array.from(map).filter((i) => i >= 0));
    // 行和行之间的夹缝（原片识别有、字幕没有的字）：判给哪一行？
    // 夹缝的字和下一行开头的字一样（“我｜我最近”）→ 给上一行，免得补成“我我”；和上一行结尾一样 → 给下一行；别的给上一行（句尾的“我、了、吧”多）
    const own = caps.map((_, li) => ({lo: span[li].lo, hi: span[li].hi, poolLo: span[li].lo, poolHi: span[li].hi}));
    let prev = -1;
    for (let li = 0; li < caps.length; li++) {
      if (span[li].hi < 0) continue;
      if (prev >= 0) {
        const [g0, g1] = [own[prev].hi + 1, own[li].lo - 1];
        if (g1 >= g0 && g1 - g0 < 6) {
          own[prev].poolHi = g1;
          own[li].poolLo = g0;
          const gap = S.slice(g0, g1 + 1).join('');
          const nextHead = S[own[li].lo];
          const prevTail = S[own[prev].hi];
          // 句首的连接词（“如果大家……”“然后……”）是下一行的开头（11-16：“得心应手的【如果】/ 大家想要使用上 Codex”标错了行）
          const opener = /^(如果|然后|所以|但是|因为|而且|并且|那么|其实|我们|大家|就是|包括)/.test(gap);
          if (opener || (gap.at(-1) !== nextHead && gap[0] === prevTail)) own[li].lo = g0;
          else own[prev].hi = g1;
        }
      }
      prev = li;
    }
    caps.forEach((c, li) => {
      const {lo, hi, poolLo, poolHi} = own[li];
      if (hi < 0) return;
      // 识别在噪音上常编的套话（“内容不明”“字幕由…”）：没对上字幕的那几个字，不算原片多出来的字
      const raw = S.slice(lo, hi + 1).join('');
      const noise = new Set();
      for (const m of raw.matchAll(NOISE)) for (let k = m.index; k < m.index + m[0].length; k++) if (!hit.has(lo + k)) noise.add(k);
      const seg = S.slice(lo, hi + 1).map((ch, k) => ({ch, k})).filter((x) => !noise.has(x.k));
      const [cs, ss] = [chars(c.text), chars(seg.map((x) => x.ch).join(''))];
      const pool = S.slice(poolLo, poolHi + 1).join('').replace(NOISE, '');
      // 和字幕一样的行不附“原片”，但补字的依据（这一行连同两头夹缝）照样记下：夹缝判给了上一行时，下一行也要能补
      // （11-16：“如果”判给了上一行，补到下一行开头被打回）
      if (ss.join('') === cs.join('')) return out.set(li + 1, {show: null, pool});
      // 原片那一遍对不上（被切开的块只剩细档识别，常常乱编：“服务图片”认成“姿势酷”）：不附，免得把字幕带歪
      // 补字的依据照样记（“如果大家想要使用散口袋”英文词认歪了整行对不上，开头的“如果”还是真有的；一行最多补两个字兜底）
      if (ss.length < cs.length * 0.7 || lev(ss, cs) > Math.max(2, Math.ceil(cs.length * 0.4))) return out.set(li + 1, {show: null, pool});
      let show = '';
      let open = false;
      seg.forEach(({ch, k}) => {
        const miss = !hit.has(lo + k);
        if (miss && !open) (show += '【'), (open = true);
        if (!miss && open) (show += '】'), (open = false);
        show += ch;
      });
      if (open) show += '】';
      // 一处多出三个字以上的不标【】（一行最多补两个字，标了只会引人去补、再被打回）
      show = show.replace(/【([^】]{3,})】/gu, '$1');
      out.set(li + 1, {show, pool});
    });
  } catch {}
  return out;
};

/** 答案里“补进去”的字（不是把错字换掉，是平白多出来的汉字），原片识别里没有的那些。返回字的数组，空 = 都有依据。
 *  换字（资讯 → 资料、Coco → 扣个）不管：那是改错字，照原来的改动量规矩 */
export const unsupportedAdds = (before, after, ref) => {
  const [A, B] = [chars(before), chars(after)];
  const map = align(A, B, 1);
  const count = (arr) => arr.reduce((m, ch) => m.set(ch, (m.get(ch) ?? 0) + 1), new Map());
  const [a, b, pool] = [count(A), count(B), count(chars(ref?.pool ?? ''))];
  const extra = [];
  let n = 0;
  B.forEach((ch, q) => {
    if (map[q] >= 0 || !/\p{Script=Han}/u.test(ch)) return;
    n += B.length > A.length ? 1 : 0;
    if (extra.includes(ch)) return;
    if ((b.get(ch) ?? 0) > Math.max(a.get(ch) ?? 0, pool.get(ch) ?? 0)) extra.push(ch);
  });
  // n：补进去的汉字个数（一行最多两个；漏三个字以上的 rough-cut 出字幕时已经自动补了，剩下的多半是原片识别多编的）
  return {extra, n: Math.min(n, B.length - A.length)};
};
