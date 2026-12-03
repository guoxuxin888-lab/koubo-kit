// 粗剪可疑处检测（2026-11-15，作者看 3630 样片指出“重复、卡顿没删干净”后加）。
// 输入一串按时间排好的话 rows = [{a, b, text}]（原片的细档小块，或者粗剪后重新识别的逐句），
// 输出可疑的时间段 [{a, b, kind, text, why}]。三处共用：
//   · verify：粗剪后的逐句稿过一遍，列“可疑处清单”，清单没清完不许出字幕；
//   · koubo 粗剪卡：原片的小块过一遍，可疑的并成一行打 ★，模型必须表态；
//   · 回归样本：拿作者确认过的剪辑单量查到几处、有没有指错。
// 只认字面认得出、而且指得准的几类（弱模型见 ★ 就删，指错一处就删坏一句好话）：
//   restart   半中间重说：后面一句的开头几个字，在前面不远处出现过，前面那遍没说完（开头 5 个字以上一样，或者那一段里有垫话）
//   dangling  半句：一句话结尾是“因为 / 如果 / 但是……”加一两个字，后面停了一下重新起头
//   stuck     卡住：一个词连说两遍（“自己是自己”“直接直接”）
//   filler    想词的垫话：“什么…什么”“那个那个”
//   list      列举重来：同一个词开头的一串列到一半，隔了一下又从头列一遍
// 认不出的：换了说法说同一件事（要通读判断）、比识别稿还细的卡住（识别把重复的字吃掉了）。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {toSimplified} from './t2s.mjs';

const TABLE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', '识别纠错表.json');
let TABLE = null;
export const loadTable = () => {
  if (TABLE) return TABLE;
  const j = fs.existsSync(TABLE_FILE) ? JSON.parse(fs.readFileSync(TABLE_FILE, 'utf8')) : {};
  TABLE = {swap: j['换'] ?? [], terms: j['整词'] ?? []};
  return TABLE;
};
/** 识别稿先照纠错表换字（繁体先换简体；表里的错字带不带空格都认） */
export const fixTerms = (s) => {
  let t = toSimplified(String(s ?? ''));
  for (const [from, to] of loadTable().swap) {
    t = t.split(from).join(to);
    const tight = from.replace(/\s+/g, '');
    if (tight !== from) t = t.split(tight).join(to);
  }
  return t;
};

const PUNCT = /[\s，。！？、；：,.!?;:…—“”"'（）()·]/g;
const norm = (s) => toSimplified(String(s ?? '')).replace(PUNCT, '').toLowerCase();
const LATIN = /[a-z0-9]/;
const FILLER = /什么.{0,4}什么|(那个|这个|就是)\1|嗯|呃/;
const r2 = (x) => Math.round(x * 100) / 100;

/** rows 拼成一条长字符串，记住每个字属于哪一行、在行里第几个字（用来把“第几个字”换回时间） */
const flatten = (rows) => {
  const cs = [];
  rows.forEach((r, i) => {
    const t = Array.from(norm(r.text));
    t.forEach((c, k) => cs.push({c, i, k, n: t.length}));
  });
  return cs;
};
const timeOf = (rows, x, end = false) => {
  // 一个字的开始（end = false）或结束（end = true）时间：按字数比例在这一行里摊
  const r = rows[x.i];
  return r2(r.a + ((r.b - r.a) * (x.k + (end ? 1 : 0))) / x.n);
};

/**
 * @param rows [{a, b, text}]，时间升序
 * @param opts.gap 两行之间隔多久算“停了一下”（半句用），默认 0.3 秒；粗剪后的逐句稿停顿已经剪掉，传 0
 */
export const findSuspects = (rows, {gap = 0.3} = {}) => {
  const out = [];
  const cs = flatten(rows);
  const S = cs.map((x) => x.c).join('');
  const startOf = rows.map((_, i) => cs.findIndex((x) => x.i === i)); // 每行第一个字在 S 里的位置（空行 -1）
  const terms = loadTable().terms.map(norm);
  // 一段字是不是切在“整词”中间（得心应手、Claude Code）：是就不指
  const cutsTerm = (p0, p1) => terms.some((t) => {
    for (let at = S.indexOf(t); at >= 0; at = S.indexOf(t, at + 1)) {
      const e = at + t.length;
      if ((p0 > at && p0 < e) || (p1 > at && p1 < e)) return true;
    }
    return false;
  });
  const push = (kind, p0, p1, why, extra = {}) => {
    if (p1 <= p0 || cutsTerm(p0, p1)) return;
    out.push({kind, a: timeOf(rows, cs[p0]), b: timeOf(rows, cs[p1 - 1], true), text: S.slice(p0, p1), why, p0, p1, ...extra});
  };

  // ── 半中间重说：第 j 行开头 3 个字，在它前面 18 个字以内出现过 ──
  for (let j = 1; j < rows.length; j++) {
    const pj = startOf[j];
    if (pj < 3) continue;
    const head = S.slice(pj, pj + 3);
    if (head.length < 3 || LATIN.test(head)) continue;
    const from = Math.max(0, pj - 18);
    const at = S.lastIndexOf(head, pj - 3);
    if (at < from) continue;
    const span = S.slice(at, pj);
    // 前面那遍和后面这遍开头一样的字数
    let same = 0;
    while (at + same < pj && pj + same < S.length && S[at + same] === S[pj + same]) same++;
    // 排比（“不需要买卡，不需要搞节点”）不算：要么开头 5 个字以上一样，要么前面那遍里有垫话、读不成一句
    // rep：说了两遍的那几个字（verify 拿它去原片识别稿里数：原片里只说了一遍，就是重新识别自己多认出来的）
    if (same >= 5 || (same >= 3 && FILLER.test(span))) push('restart', at, pj, `后面从“${head}”重新说了一遍，这一段是没说完的前一遍？是就删`, {rep: S.slice(pj, pj + same)});
  }

  // ── 半句：一行的结尾是“因为 / 如果 / 但是……”加一到三个字，后面停了一下 ──
  rows.forEach((r, i) => {
    const p = startOf[i];
    if (p < 0) return;
    const n = cs[p].n;
    const t = S.slice(p, p + n);
    const m = t.match(/(因为|如果|但是|而且|并且|所以)[^呢啊吧嘛的]{1,3}$/);
    const next = rows[i + 1];
    if (!m || !next || next.a - r.b < gap || m.index === 0) return;
    push('dangling', p + m.index, p + n, `“${m[0]}”话说到一半，后面重新起头了？是就删`);
  });

  // ── 卡住：X是X、XX（两三个字的词连说两遍）──
  rows.forEach((r, i) => {
    const p = startOf[i];
    if (p < 0) return;
    const t = S.slice(p, p + cs[p].n);
    const m1 = t.match(/(.{2,3})是\1/);
    const m2 = t.match(/(.{2,4})\1/);
    if (m1) push('stuck', p + m1.index + m1[1].length, p + m1.index + m1[0].length, `卡住：“${m1[1]}”说了两遍，这一块是多出来的那遍？是就删`, {unit: m1[1], form: 'x是x'});
    else if (m2 && !/^(.)\1+$/.test(m2[1]) && !LATIN.test(m2[1])) push('stuck', p + m2.index, p + m2.index + m2[1].length, `卡住：“${m2[1]}”说了两遍，这一块是多出来的那遍？是就删`, {unit: m2[1], form: 'xx'});
  });

  // ── 想词的垫话：一行里“什么…什么”“那个那个”，整行没有内容 ──
  rows.forEach((r, i) => {
    const p = startOf[i];
    if (p < 0) return;
    const n = cs[p].n;
    const t = S.slice(p, p + n);
    if (/什么.{0,4}什么|(那个|这个|就是)\1/.test(t) && n <= 12) push('filler', p, p + n, '像是想词时的垫话（“什么…什么”“那个那个”）：没有内容就删');
  });

  // ── 列举重来：同一个两字词 3 秒内连着出现两次以上（一串），隔了一下又来一串，后一串不比前一串短 ──
  const seenW = new Set();
  for (let p = 0; p + 1 < S.length; p++) {
    const w = S.slice(p, p + 2);
    // 列举的是东西（“自动 / 服务 / 出图”），不是“自己 / 我们 / 一个”这种口头词（11-16 3632：“自己用AI自己的月……自己自我生长……服务自己”
    // 被标成列举重来，复查卡上 7 行 ★、100 多个字好话，弱模型见 ★ 就删）
    if (seenW.has(w) || LATIN.test(w) || /^(自己|我们|你们|大家|一个|这个|那个|就是|然后|可以|还有|如果|因为|所以|我的|你的|的话|一下|现在|已经|这些|那些)$/.test(w)) continue;
    seenW.add(w);
    const occ = [];
    for (let at = S.indexOf(w); at >= 0; at = S.indexOf(w, at + 2)) occ.push({p: at, t: timeOf(rows, cs[at])});
    if (occ.length < 4) continue;
    const runs = [];
    for (const o of occ) {
      const last = runs.at(-1);
      if (last && o.t - last.at(-1).t <= 3) last.push(o);
      else runs.push([o]);
    }
    for (let k = 0; k + 1 < runs.length; k++) {
      const [r1, r2x] = [runs[k], runs[k + 1]];
      // 没列完的那串不会很长：3630 “包括自动写脚本、自动出图、自动设计 / 需要这种设计……设计图”约 35 个字；超过 45 个字的不是列举重来
      if (r1.length >= 2 && r2x.length >= Math.max(3, r1.length) && r2x[0].t - r1.at(-1).t <= 10 && r2x[0].p - r1[0].p <= 45) {
        // 这个词前面连着的字（“包括自动”的“包括”）不算进去
        push('list', r1[0].p, r2x[0].p, `后面又从头列了一遍（“${S.slice(r2x[0].p, r2x[0].p + 6)}…”），前面这串是没列完的？是就删`);
      }
    }
  }

  // 重叠的并成一段：理由用排在前面的那类（重说 > 列举 > 半句 > 卡住 > 垫话）
  const rank = {restart: 0, list: 1, dangling: 2, stuck: 3, filler: 4};
  out.sort((x, y) => x.p0 - y.p0 || rank[x.kind] - rank[y.kind]);
  const merged = [];
  for (const s of out) {
    const m = merged.at(-1);
    if (m && s.p0 < m.p1) {
      if (rank[s.kind] < rank[m.kind]) [m.kind, m.why, m.unit, m.form] = [s.kind, s.why, s.unit, s.form];
      if (s.p1 > m.p1) [m.p1, m.b] = [s.p1, s.b];
      m.text = S.slice(m.p0, m.p1);
    } else merged.push({...s});
  }
  return merged.map(({p0, p1, ...s}) => s);
};
