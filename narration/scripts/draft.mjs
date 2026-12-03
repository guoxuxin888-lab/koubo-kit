// 稿子 → 片表（自动导演，2026-12-01）。按字幕原话排版式，不加原话里没有的字。
// 每一屏按这个顺序找画面（作者 12-01 定，唯独不要纯文字屏）：
//   ① 视频案例 ② 图片案例 ③ 能演成动画的模板 ④ VI 3D 图标 + 原话排版。
//   说到“N 张 / N 段”且有一批同类素材 → 图片 / 视频墙（wall）；点到素材名字（“暗金物证、红黑舞台……”）→ 点名换片（reel）；
//   为某句找来的作者成片画面 → 证据画面（proof）；有数字 → 数字卡（numbers）；以前 / 现在、只会 / 比的是 → 对照（versus）；
//   “就 N 步 + 第一步…第二步…” → 落槽页签（slots）；一句里列了三样以上 → 链路（flow）；评论区 / 私信 → 结尾（cta）；
//   其余的话 → 图标卡（icon）：一句一个 VI 图标，“没有 / 不会 / 不用”盖红叉，“距离 X 不远了”走刻度尺。不再出大字屏（title）。
// 素材：projects/<slug>/assets.json（scripts/assets.mjs 生成：每个文件的说明、来源、打码情况）。
// 开头不够抓人、后面有证据画面时，先跑 scripts/coldopen.mjs 把证据那几句挪到最前（draft 会提示）。
// 用法：node scripts/draft.mjs <slug> [--force]   → projects/<slug>/sheet.json（已有手改过的不覆盖，--force 才覆盖，旧的备份成 sheet.bak.json）
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {readSrt} from './sheet.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CNUM = {零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9};
export const cnToNum = (s) => {
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  let total = 0;
  let cur = 0;
  for (const c of s) {
    if (c in CNUM) cur = CNUM[c];
    else if (c === '十') total += (cur || 1) * 10, (cur = 0);
    else if (c === '百') total += (cur || 1) * 100, (cur = 0);
    else if (c === '千') total += (cur || 1) * 1000, (cur = 0);
    else if (c === '万') (total = (total + cur) * 10000), (cur = 0);
  }
  return total + cur;
};
const NUM = '(\\d+(?:\\.\\d+)?|[零一二两三四五六七八九十百千万]+)';
const UNIT = '(个小时|小时|分钟|秒|天|个星期|星期|周|个月|月|年|块钱|块|元|万|%|倍|张|套|条|段|种|个|家|次|单|期|人)';
const STRONG = /小时|分钟|秒|天|周|月|年|块|元|万|%|倍/;
const PREFIX = /(不到|超过|至少|只要|大概|将近|差不多|最少|最多)要?$/;

/** 一行里最该放大的数：时间、钱、倍数优先；“一张、一个”这种量词短语有别的数时不要 */
export const pickNumber = (text) => {
  const re = new RegExp(`${NUM}\\s*${UNIT}(左右)?`, 'g');
  const all = [];
  for (const m of text.matchAll(re)) {
    if (text[m.index - 1] === '第') continue;
    const value = cnToNum(m[1]);
    if (!Number.isFinite(value) || value <= 0) continue;
    all.push({value, unit: m[2] + (m[3] ?? ''), index: m.index, len: m[0].length, raw: m[1], strong: STRONG.test(m[2]), digits: /\d/.test(m[1])});
  }
  if (!all.length) return null;
  if (new RegExp(`${NUM}\\s*(${UNIT.slice(1, -1)})?\\s*(到|至|-|~)\\s*${NUM}`).test(text)) return null; // 区间
  if ((all.filter((x) => x.strong).length >= 2 && /小时.{0,2}分|分.{0,2}秒|年.{0,2}月/.test(text)) || /[\d一二两三四五六七八九十]+分[\d一二两三四五六七八九十]+秒/.test(text)) return null; // 复合时长
  const good = all.filter((n) => !(n.value === 1 && !n.digits && all.length > 1));
  good.sort((a, b) => b.strong - a.strong || b.digits - a.digits || b.value - a.value);
  const n = good[0] ?? all[0];
  if (n.value === 1 && !n.digits && !n.strong) return null; // 只有“一张、一个”，不是数字句
  if (!n.strong && n.value < 10 && /^(个|条|段|种|次|家|人|张|套|期|单)$/.test(n.unit)) return null; // “两个 AI 技能”这种小量词，不值得一张数字卡
  const before = text.slice(0, n.index);
  const pm = before.match(PREFIX);
  return {...n, prefix: pm ? pm[1] : '', before: before.replace(PREFIX, ''), after: text.slice(n.index + n.len)};
};

export const clean = (s) => s.replace(/[，。！？、；：,.!?;:…\s]+$/g, '').replace(/^[，。、\s]+/, '');
const T0 = (lines, i) => clean(lines[i].text);
const bigrams = (s) => {
  const a = Array.from(s.replace(/[^一-龥A-Za-z0-9]/g, ''));
  return new Set(a.slice(0, -1).map((c, i) => c + a[i + 1]));
};
const overlap = (a, b) => {
  const B = bigrams(b);
  return [...bigrams(a)].filter((x) => B.has(x)).length;
};

// ---- VI 3D 图标（横版工程 claude-kit 的 vi-icons.ts + cutouts，只复制用到的到 public/vi/） ----
const LONGFORM = path.resolve(APP, '../landscape');
export const VI_SRC = path.join(LONGFORM, 'public/UI/vi-3d-icons/cutouts');
let iconCache = null;
export const loadIcons = () => {
  if (iconCache) return iconCache;
  const f = path.join(LONGFORM, 'src/claude-kit/core/vi-icons.ts');
  const s = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  const all = [...s.matchAll(/'(kit-vi-[\w-]+)':\s*\{\s*"name":\s*"([^"]+)",\s*"category":\s*"([^"]+)",\s*"use":\s*"([^"]*)"/g)].map((m) => ({id: m[1], name: m[2], category: m[3], use: m[4]}));
  iconCache = all.filter((i) => fs.existsSync(path.join(VI_SRC, `${i.id}.png`)));
  return iconCache;
};
/** 口播里的词 → 图标（选的是“这句在说的那个东西”，一句里命中几个取最靠后的，一般是宾语） */
const ICON_WORDS = [
  [/AI|人工智能|模型/, 'ai-model-brain'],
  [/设计图|设计|主图|海报|作图|画图|画师|配色/, 'vi-color-palette'],
  [/剪辑|剪片|时间线/, 'timeline-spool'],
  [/歌曲|音乐|配乐|音效|歌/, 'music-metronome'],
  [/版权|原创/, 'original-provenance-seal'],
  [/代码|编程/, 'code-keyboard'],
  [/视频|做片|出片|成片|片子|动画|样片|全篇/, 'video-clapperboard'],
  [/门槛/, 'permission-barrier'],
  [/开源|免费|拿去/, 'download-tray'],
  [/钱|块|会员|费用|成本|价格/, 'cost-calculator'],
  [/小时|分钟|星期|排期|时间/, 'latency-stopwatch'],
  [/稿子|写稿|文案|脚本/, 'script-fountain-pen'],
  [/配音|口播|声音/, 'audio-microphone'],
  [/技能/, 'skill-manual'],
  [/装好|安装|自己装|能装|读自己装/, 'configuration-screwdriver'],
  [/链接|地址|网址/, 'interface-connector'],
  [/风格|画风|画面/, 'image-crop-viewfinder'],
  [/手机|上架|后台/, 'smartphone'],
  [/照片|图片|截图/, 'image-input-frame'],
  [/资料|素材/, 'material-folder'],
  [/检查|看字|核对/, 'source-magnifier'],
  [/学/, 'learning-graduation-cap'],
  [/电脑/, 'laptop-computer'],
  [/工具/, 'ai-toolbox'],
  [/历史|哲学|心理学|知识/, 'content-storybook'],
  [/时代|改变/, 'knowledge-lightbulb'],
  [/试一下|试试|开做|开始/, 'goal-target-flag'],
  [/失业|淘汰|危险|风险/, 'execution-safety-cone'],
];
const GENERIC_ICONS = ['knowledge-lightbulb', 'task-compass', 'content-idea-seed', 'goal-target-flag'];
/** 给一句话挑图标：词表 → 图标名 / 用途里的字面重合 → 通用（灯泡、指南针……轮着用）。avoid = 同一屏已经用过的。
 *  返回图标 id；word = 词表里命中的那个词（给 keyOf 当关键词） */
export const pickIconWord = (text, avoid = new Set(), k = 0) => {
  const icons = loadIcons();
  const hits = [];
  for (const [re, short] of ICON_WORDS) {
    const all = [...text.matchAll(new RegExp(re.source, 'g'))];
    if (!all.length) continue;
    const base = `kit-vi-${short}`;
    const id = icons.find((i) => i.id === `${base}-v2`)?.id ?? icons.find((i) => i.id === base)?.id;
    hits.push({id: id && !avoid.has(id) ? id : null, at: all.at(-1).index, word: all.at(-1)[0]});
  }
  hits.sort((a, b) => b.at - a.at);
  // 关键词按句子里最靠后的命中词定；图标没有（或同屏用过）就换通用图标，关键词照用
  const word = hits[0]?.word ?? null;
  const withIcon = hits.find((h) => h.id);
  return {id: withIcon?.id ?? pickIcon(text, avoid, k), word};
};

// 屏上只放关键词（作者 2026-12-02 定）：句子里的虚词、代词、连接词去掉，剩下的实词段里挑一段
const STOP = /(一个|一种|一下|一条|什么|怎么|现在|然后|但是|直接|可以|已经|起码|至少|真的|就是|那就|还是|没有|不会|不用|不需要|不要|再也|这个|那个|这套|东西|任何|之后|之前|以前|我们|你们|的|了|是|都|就|把|给|用|在|我|你|他|它|这|那|呢|吗|啊|也|还|再|很|最|被|到|去|来|说|有|让|和|跟|又|每|会|能|要|么|讲|总|怕)/g;
/** 一句话的关键词（≤ 6 个字）：有词表命中的词（两个字以上）就用它；否则取去掉虚词后最长的一段（一样长取后面的，宾语一般在后） */
export const keyOf = (text, word = null) => {
  if (word && Array.from(word).length >= 2) return word;
  const segs = clean(text).replace(/[，。！？、；：,.!?;:…\s]+/g, '|').replace(STOP, '|').split('|').filter((s) => Array.from(s).length >= 2);
  if (!segs.length) return Array.from(clean(text)).slice(0, 6).join('');
  const seg = (word && segs.find((s) => s.includes(word))) || segs.reduce((a, b) => (Array.from(b).length >= Array.from(a).length ? b : a));
  return Array.from(seg).slice(0, 6).join('');
};

export const pickIcon = (text, avoid = new Set(), k = 0) => {
  const icons = loadIcons();
  const has = (short) => {
    const base = `kit-vi-${short}`;
    const v2 = icons.find((i) => i.id === `${base}-v2`);
    return v2?.id ?? icons.find((i) => i.id === base)?.id;
  };
  const hits = [];
  for (const [re, short] of ICON_WORDS) {
    const all = [...text.matchAll(new RegExp(re.source, 'g'))];
    const id = has(short);
    if (all.length && id && !avoid.has(id)) hits.push({id, at: all.at(-1).index});
  }
  if (hits.length) return hits.sort((a, b) => b.at - a.at)[0].id;
  const lit = icons.map((i) => ({id: i.id, s: overlap(text, i.name) * 2 + overlap(text, i.use)})).filter((x) => x.s >= 3 && !avoid.has(x.id)).sort((a, b) => b.s - a.s)[0];
  if (lit) return lit.id;
  for (let q = 0; q < GENERIC_ICONS.length; q++) {
    const id = has(GENERIC_ICONS[(k + q) % GENERIC_ICONS.length]);
    if (id && !avoid.has(id)) return id;
  }
  return icons[0]?.id;
};
export const iconFile = (id) => `vi/${id}.png`;

/** 超过 10 个字的折成两行，折在中间附近的“的 / 、 / 空格 / 了”后面 */
const wrap = (t) => {
  const cs = Array.from(t);
  if (cs.length <= 10) return t;
  const mid = cs.length / 2;
  let best = -1;
  cs.forEach((c, i) => {
    if (i < 3 || i > cs.length - 3) return;
    if (/[的、 了，]/.test(c) && (best < 0 || Math.abs(i + 1 - mid) < Math.abs(best - mid))) best = i + 1;
  });
  if (best < 0) best = Math.round(mid);
  return (cs.slice(0, best).join('').trim() + '\n' + cs.slice(best).join('').trim()).replace(/、\n/, '\n');
};

export const draftSheet = ({slug, title, lines, assets = [], voice, music}) => {
  const n = lines.length;
  const A = (i, plus = 0) => (plus ? `L${i + 1}${plus > 0 ? '+' : '-'}${Math.abs(plus).toFixed(2)}` : `L${i + 1}`);
  const dur = (i) => lines[i].to - lines[i].from;
  /** 一句里第 k 个字大约在几秒（相对这句开头） */
  const charAt = (i, k) => (dur(i) * k) / Math.max(1, Array.from(lines[i].text).length);
  const used = new Array(n).fill(false);
  const blocks = []; // {start, end(含), scene}
  const take = (s, e, scene) => {
    for (let i = s; i <= e; i++) used[i] = true;
    blocks.push({start: s, end: e, scene});
  };
  const T = lines.map((l) => clean(l.text));
  const images = assets.filter((a) => a.kind === 'image');
  const media = assets.filter((a) => a.kind === 'image' || a.kind === 'video');
  const bestAsset = (text, pool = assets, min = 2) => {
    const scored = pool.map((a) => ({a, s: overlap(text, a.desc)})).filter((x) => x.s >= min).sort((p, q) => q.s - p.s);
    return scored[0]?.a;
  };
  const bedPool = images.filter((a) => !a.noBed && !a.line);
  let bedK = 0;
  const nextBed = () => (bedPool.length ? bedPool[bedK++ % bedPool.length].file : undefined);

  // 0. 开头不再单独排大字：和别的句子一样按 ①视频 ②图片 ③动画 ④图标 找画面（2026-12-01 作者：唯独不要纯文字）

  // 1. 结尾：评论区 / 私信 / 关注
  let ctaStart = n;
  for (let i = Math.max(0, n - 4); i < n; i++) {
    if (/评论区|私信|关注我|点个关注|留言/.test(T[i])) {
      ctaStart = i > 0 && !used[i - 1] && T[i - 1].length <= 12 && i - 1 >= n - 5 ? i - 1 : i;
      const key = T[i].match(/[^，。]*(评论区|私信|关注我|点个关注|留言)[^，。]*/)?.[0] ?? T[i];
      const after = T[i + 1];
      take(ctaStart, n - 1, {
        type: 'cta',
        typeAt: A(ctaStart, 0.2),
        text: T[ctaStart],
        sendAt: A(i, Math.min(0.4, dur(i) / 2)),
        big: {at: A(Math.min(n - 1, i + (after ? 1 : 0))), zh: clean(key.replace(/^(可以|就|直接)+/, '')), ...(after ? {sub: T[i + 1]} : {})},
        bed: nextBed(),
      });
      break;
    }
  }

  // 2. 分步：“就是四步 / 一共三步” + “第一步…第二步…”
  for (let s = 0; s < ctaStart; s++) {
    const m = T[s].match(new RegExp(`(?<!第)${NUM}\\s*(个)?步`));
    if (!m || used[s]) continue;
    const N = cnToNum(m[1]);
    if (N < 2 || N > 8) continue;
    const stepAt = [];
    for (let k = 1; k <= N; k++) {
      const cn = '零一二三四五六七八'[k];
      const j = T.findIndex((t, idx) => idx > s && idx < ctaStart && (t.includes(`第${cn}步`) || t.includes(`第${k}步`)));
      if (j > 0) stepAt.push(j);
    }
    if (stepAt.length < 2 || stepAt.some((j, i) => i && j <= stepAt[i - 1])) continue;
    // 步骤名：“就是四步”后面那几句列出来的；不够就从“第 X 步是……”里取
    let names = [];
    const tailOfS = T[s].slice(T[s].indexOf(m[0]) + m[0].length);
    const listLines = [[s, tailOfS], ...[...Array(Math.max(0, stepAt[0] - s - 1)).keys()].map((q) => [s + 1 + q, T[s + 1 + q]])];
    for (const [j, txt] of listLines) txt.replace(/第[一二三四五六七八\d]步.*$/, '').split(/[、，,和\s]/).map((x) => clean(x)).filter(Boolean).forEach((x, q, arr) => names.push({zh: x, line: j, frac: (T[j].indexOf(x) / Math.max(1, T[j].length)) || q / arr.length}));
    const own = (k) => {
      const j = stepAt[k];
      let t = T[j].replace(/^.*?第[一二三四五六七八\d]步(呢)?/, '').replace(/^(就是|是|先|要)/, '');
      if (clean(t).length < 2 && j + 1 < n) t = T[j + 1].replace(/^(就是|是|先|要)/, '');
      return clean(t).replace(/[了的呢]$/, '');
    };
    if (names.length !== stepAt.length) names = stepAt.map((j, k) => ({zh: own(k), line: j, frac: 0}));
    const slots = names.map((x, k) => ({id: `s${k + 1}`, zh: x.zh}));
    const drops = names.map((x) => A(x.line, charAt(x.line, Math.round(x.frac * T[x.line].length)) || 0));
    // 最后一步到哪结束：下一句是“这四步走完”之类的总结就停在它前面，否则按平均每步句数
    const avg = Math.max(2, Math.round((stepAt.at(-1) - stepAt[0]) / (stepAt.length - 1)));
    let end = Math.min(ctaStart - 1, stepAt.at(-1) + avg - 1);
    for (let j = stepAt.at(-1) + 1; j <= end; j++) if (/(这|那)?[一二三四五六七八\d]+步.*(走完|做完|下来)|^最后/.test(T[j])) end = j - 1;
    const start = s > 0 && !used[s - 1] && /怎么|如何/.test(T[s - 1]) && T[s - 1].length <= 10 ? s - 1 : s;
    const panels = [];
    stepAt.forEach((j, k) => {
      const last = k + 1 < stepAt.length ? stepAt[k + 1] - 1 : end;
      const items = [];
      for (let q = j; q <= last; q++) {
        const t = T[q].replace(/^.*?第[一二三四五六七八\d]步(呢)?[，,]?/, '').replace(/^\s*(就是|是|呢)/, '');
        if (clean(t).length >= 3) items.push({at: A(q), zh: clean(t)});
      }
      const text = T.slice(j, last + 1).join('');
      const img = bestAsset(text, images);
      for (let c = 0; c < Math.max(1, items.length); c += 4) {
        const chunk = items.slice(c, c + 4);
        panels.push({id: `p${k + 1}-${c / 4 + 1}`, from: c ? chunk[0].at : A(j, 0.35), kind: 'points', ...(img ? {img: img.file} : {}), items: chunk.length ? chunk : [{at: A(j), zh: slots[k].zh}]});
      }
    });
    take(start, end, {type: 'slots', title: clean(T.slice(start, s).concat(T[s].slice(0, T[s].indexOf(m[0]) + m[0].length)).join('，')), slots, drops, dockAt: A(stepAt[0]), active: stepAt.map((j, k) => ({at: A(j), id: `s${k + 1}`})), panels});
    break;
  }

  // 2.5 点名换片：一连几句点到素材的名字（assets 里带 name / aliases 的，比如画风图鉴“暗金物证、红黑舞台……”），说到哪个放哪段
  {
    const named = media.filter((a) => a.name);
    const hitsOf = (i) => {
      const out = [];
      for (const a of named) {
        for (const nm of [a.name, ...(a.aliases ?? [])]) {
          const idx = T[i].indexOf(nm);
          if (idx >= 0 && !out.some((o) => o.a === a || (idx < o.idx + o.nm.length && o.idx < idx + nm.length))) out.push({a, nm, idx});
        }
      }
      return out.sort((p, q) => p.idx - q.idx);
    };
    for (let i = 0; i < ctaStart; i++) {
      if (used[i] || !hitsOf(i).length) continue;
      let e = i;
      const items = [];
      const seen = new Set();
      for (let j = i; j < ctaStart && !used[j]; j++) {
        const hs = hitsOf(j).filter((h) => !seen.has(h.a));
        if (!hs.length) {
          // 中间夹一句没点名的（“讲心理学”）可以带过，再往后没有就收
          if (j + 1 < ctaStart && !used[j + 1] && hitsOf(j + 1).length) continue;
          break;
        }
        hs.forEach((h) => {
          seen.add(h.a);
          items.push({at: A(j, charAt(j, h.idx)), media: h.a.file, zh: h.nm});
        });
        e = j;
      }
      if (!items.length) continue;
      const first = hitsOf(i)[0];
      if (items.length < 3) {
        // 只点到一两个名字（“我这个三国演义第三集”）：放那段成片当证据画面
        const a = named.find((x) => x.file === items[0].media);
        const e2 = e + 1 < ctaStart && !used[e + 1] && e === i ? e + 1 : e;
        take(i, e2, {type: 'proof', media: a.file, title: {at: A(i), zh: T[i]}, source: a.group});
        i = e2;
        continue;
      }
      const head = clean(T[i].slice(0, first.idx));
      take(i, e, {type: 'reel', ...(head.length >= 2 ? {title: {at: A(i), zh: head}} : {}), items, source: named.find((a) => a.file === items[0].media)?.group});
      i = e;
    }
  }

  // 3. 对照：以前 … 现在 / 只会 … 比的是
  for (let i = 0; i < ctaStart; i++) {
    if (used[i]) continue;
    const a = /以前|之前|原来|过去|以往/.test(T[i]) ? 'past' : /只会|还在用|还是只|光会/.test(T[i]) ? 'only' : null;
    if (!a) continue;
    const want = a === 'past' ? /现在|如今|而今|直接/ : /比的是|拼的是|要的是|关键是|现在/;
    let j = -1;
    for (let k = i + 1; k <= Math.min(ctaStart - 1, i + 4); k++) if (!used[k] && want.test(T[k])) {
      j = k;
      break;
    }
    if (j < 0) continue;
    // 左边：i 到 j-1 里内容最多的一句（“以前想都不敢想”这种虚的跳过）；右边：j 这句，没实词就接下一句
    const leftIdx = [...Array(j - i).keys()].map((k) => i + k).sort((p, q) => (pickNumber(T[q]) ? 1 : 0) - (pickNumber(T[p]) ? 1 : 0) || T[q].length - T[p].length)[0];
    let rightIdx = j;
    let endIdx = j;
    if (/什么|吗|呢$/.test(T[j]) && j + 1 < ctaStart) {
      rightIdx = j + 1;
      endIdx = j + 1;
      if (j + 2 < ctaStart && /^的/.test(T[j + 2])) endIdx = j + 2;
    } else if (j + 1 < ctaStart && !used[j + 1] && a === 'past' && T[j + 1].length <= 12 && !pickNumber(T[j + 1])) endIdx = j + 1;
    const rightText = (a === 'past' ? T[rightIdx].replace(/^(而)?现在/, '') : T.slice(rightIdx, endIdx + 1).join('')).replace(/^(是|就是)/, '');
    const lk = T[leftIdx].match(/^(如果你还是|如果你还|如果你|以前|之前|原来)/)?.[1];
    const leftText = lk ? T[leftIdx].slice(lk.length) : T[leftIdx];
    const kick = a === 'past' ? ['以前', '现在'] : [lk ?? '以前', clean(T[j].replace(/什么(呢|啊)?$|吗$|呢$/, ''))];
    take(i, endIdx, {
      type: 'versus',
      bed: nextBed(),
      left: {at: A(leftIdx), kicker: kick[0], zh: wrap(clean(leftText))},
      right: {at: A(rightIdx), kicker: kick[1], zh: wrap(clean(rightText)), ...(endIdx > rightIdx && a === 'past' ? {sub: {at: A(endIdx), zh: T[endIdx]}} : {})},
    });
  }

  // 4. 数字：连着的两句数字句并成一屏；说的是“N 张 / N 套”而且有一批同类图 → 图片墙
  const groups = new Map();
  media.filter((a) => !a.line).forEach((a) => groups.set(a.group ?? a.desc, [...(groups.get(a.group ?? a.desc) ?? []), a]));
  const bigGroup = [...groups.values()].sort((p, q) => q.length - p.length)[0] ?? [];
  let wallDone = false;
  for (let i = 0; i < ctaStart; i++) {
    if (used[i] || !pickNumber(T[i])) continue;
    let e = i;
    if (i + 1 < ctaStart && !used[i + 1] && pickNumber(T[i + 1])) e = i + 1;
    const nums = [];
    for (let k = i; k <= e; k++) nums.push({k, ...pickNumber(T[k])});
    const piece = nums.find((x) => /张|套|条|个|段/.test(x.unit) && x.value >= 6);
    // 带上前一句（“从第一张图到改完交付” + “不到一个小时”）
    const s0 = i > 0 && !used[i - 1] && !pickNumber(T[i - 1]) && T[i - 1].length <= 14 ? i - 1 : i;
    if (piece && bigGroup.length >= 6 && !wallDone) {
      const other = nums.find((x) => x !== piece);
      // 标签：另一个数字短语（“4套团购主图”）；前一句里有“数量 + 东西”就取那一截
      const nearPhrase = s0 < piece.k ? T[s0].match(new RegExp(`${NUM}\\s*${UNIT}[\\u4e00-\\u9fa5A-Za-z]{0,6}`))?.[0] : null;
      // 数字后面跟着的东西（“23段画面”的“画面”）最像标签
      const after = clean(piece.after);
      const label = other ? clean(T[other.k].slice(other.index, other.index + other.len + 6)) : nearPhrase ? clean(nearPhrase) : after.length >= 2 && after.length <= 8 ? after : clean(piece.before).length >= 3 ? clean(piece.before) : clean(T[s0]);
      take(s0, e, {type: 'wall', images: bigGroup.slice(0, 24).map((a) => a.small ?? a.file), count: {at: A(piece.k), value: piece.value, unit: piece.unit, label}});
      wallDone = true;
      continue;
    }
    let usedS0 = false;
    const items = nums.map((x, q) => {
      let label = clean(x.before.replace(/^(平均|大概|差不多)?/, (m) => m)).replace(/(大概|差不多|将近)$/, '');
      if (clean(label).length < 2) {
        if (q === 0 && s0 < x.k) {
          label = clean(T[s0]);
          usedS0 = true;
        } else label = clean(x.after);
      }
      return {at: A(x.k), ...(x.prefix ? {prefix: `${x.prefix} `} : {}), value: x.value, unit: x.unit, label: label.slice(0, 14)};
    });
    take(usedS0 ? s0 : i, e, {type: 'numbers', bed: nextBed(), items});
  }

  // 5. 一句里列了三样以上（A、B、C）→ 链路
  for (let i = 0; i < ctaStart; i++) {
    if (used[i]) continue;
    const parts = T[i].replace(/^(把|用|拿|将)/, '').split(/[、]|和(?=[^和]{1,6}$)/).map((x) => clean(x)).filter(Boolean);
    if (parts.length < 3 || parts.some((p) => p.length > 8)) continue;
    const head = i > 0 && !used[i - 1] && T[i - 1].length <= 16 ? i - 1 : i;
    let acc = 0;
    const nodes = parts.map((p) => {
      const at = A(i, charAt(i, T[i].indexOf(p, acc)));
      acc = T[i].indexOf(p, acc) + p.length;
      return {at, zh: p.replace(/(交给|发给).*$/, '')};
    });
    const tail = T[i].match(/(交给|发给)[^，。]+$/)?.[0];
    if (tail) nodes.push({at: A(i, dur(i) * 0.85), zh: tail});
    const end = i + 1 < ctaStart && !used[i + 1] && T[i + 1].length <= 12 ? i + 1 : i;
    take(head, end, {type: 'flow', bed: nextBed(), ...(head < i ? {title: T[head]} : {}), nodes});
  }

  // 5.5 证据画面：素材清单里是为某一句找来的（作者成片画面），那一句起放这段画面，接着的一句也算进来
  const proofFor = (i) => assets.find((a) => a.line && clean(a.line) === T[i] && !a.used);
  for (let i = 0; i < n; i++) {
    if (used[i]) continue;
    const a = proofFor(i);
    if (!a) continue;
    a.used = true;
    const e = i + 1 < n && !used[i + 1] && !proofFor(i + 1) ? i + 1 : i;
    take(i, e, {type: 'proof', media: a.file, title: {at: A(i), zh: T[i]}, source: a.desc.split(/[：:]/)[0]});
  }

  // 6. 其余：图标卡。一句一个 VI 图标按口播弹出，一屏最多 3 张（前面都是“没有 / 不会”的一串可以 4 张），不超过 7 秒；
  //    “也没有人” 这种半句接下一句；“距离 X 不远了”不做卡，做刻度尺逼近 X
  const NEG = /没有|不会|不用|不需要|不要|再也不|别再/;
  const NEAR = /(?:距离|离)(.{1,4}?)那?就?(?:不远|很近)/;
  let gk = 0;
  for (let i = 0; i < n; i++) {
    if (used[i]) continue;
    const items = [];
    let near;
    let e = i;
    const t0 = lines[i].from;
    const avoid = new Set();
    for (let k = i; k < n && !used[k]; ) {
      const cap = items.length && items.every((it) => it.neg) ? 4 : 3;
      if (items.length >= cap || (items.length && lines[k].to - t0 > 7)) break;
      const nm = T[k].match(NEAR);
      if (nm && items.length) {
        // 说“距离”就开始走，说完“不远了”正好到
        near = {at: A(k), dur: Number(Math.max(0.6, Math.min(1.5, dur(k) - 0.1)).toFixed(2)), target: nm[1]};
        e = k;
        break;
      }
      let zh = T[k];
      let last = k;
      // 半句接下一句：很短的（“也没有人”），或者下一句是接着说的（“做视频的门槛” + “真的被拉到了最低了”）
      const short = Array.from(zh).length <= 4;
      const goesOn = Array.from(zh).length <= 8 && k + 1 < n && /^(真的|被|就|才|那就)/.test(T[k + 1]) && Array.from(zh + T[k + 1]).length <= 18;
      if ((short || goesOn) && k + 1 < n && !used[k + 1] && !NEG.test(T[k + 1].slice(0, 3))) {
        zh += T[k + 1];
        last = k + 1;
      }
      // 卡上只放关键词（作者 12-02：屏上只放关键词，整句留给字幕）；卡片是金属卡，不用 3D 图标（同日作者定）——词表只用来挑关键词
      const {word} = pickIconWord(zh, avoid, gk++);
      items.push({at: A(k), zh: keyOf(zh, word), ...(NEG.test(zh) ? {neg: true} : {})});
      e = last;
      k = last + 1;
      // 一串“没有……”之后接的那句（“全都是 AI 写代码做出来的”）收在同一屏，作结论
      if (items.length >= 2 && items.slice(0, -1).every((it) => it.neg) && !items.at(-1).neg) break;
    }
    const lastItem = items.at(-1);
    // 这一屏最后那张（不是被划掉的）是要记住的，变金（卡上只放关键词以后不再按字数挑）
    if (lastItem && !lastItem.neg) lastItem.accent = true;
    take(i, e, {type: 'icon', items, ...(near ? {near} : {})});
    i = e;
  }

  blocks.sort((a, b) => a.start - b.start);
  // 不到 1.6 秒的一句单独一屏太闪：前一屏多留一会儿，字幕照常出
  const merged = [];
  for (const b of blocks) {
    const len = lines[b.end].to - lines[b.start].from;
    const prev = merged.at(-1);
    if (b.scene.type === 'icon' && len < 1.6 && prev && prev.scene.type !== 'cta') prev.end = b.end;
    else merged.push(b);
  }
  const scenes = merged.map((b, k) => {
    const sc = {from: k === 0 ? 0 : A(b.start), ...b.scene};
    if (!sc.bed) delete sc.bed;
    return sc;
  });
  return {
    title,
    account: '',
    theme: 'dark',
    voice,
    ...(music ? {music} : {}),
    srt: 'source/字幕.srt',
    end: `L${n}.end`,
    _auto: '由 scripts/draft.mjs 自动排（2026-12-01 版）；手改后再跑 draft 不会覆盖，要重排加 --force',
    scenes,
  };
};

export const range = (a, b) => (b < a ? [] : [...Array(b - a + 1).keys()].map((k) => a + k));

/** 冷开场方案（scripts/coldopen.mjs 用它来挪）：开头两句没有证据画面，而前三分之一里有能出图片 / 视频墙的“N 张 / N 段”
 *  或者有作者成片画面的那句 → 把那句（连同前面引出它的短句）挪到最前。返回 {move:[起, 止], why, order} 或 null */
export const planColdOpen = (lines, assets = []) => {
  const n = lines.length;
  if (n < 6) return null;
  const T = lines.map((l) => clean(l.text));
  const groups = new Map();
  assets.filter((a) => (a.kind === 'image' || a.kind === 'video') && !a.line).forEach((a) => groups.set(a.group, (groups.get(a.group) ?? 0) + 1));
  const big = Math.max(0, ...groups.values());
  const evidence = (i) => {
    const p = pickNumber(T[i]);
    if (p && /张|套|条|个|段/.test(p.unit) && p.value >= 6 && big >= 6) return `第 ${i + 1} 句“${T[i]}”能出图片墙（${big} 个同类素材）`;
    if (assets.some((a) => a.line && clean(a.line) === T[i])) return `第 ${i + 1} 句“${T[i]}”有作者成片画面`;
    return null;
  };
  if (evidence(0) || evidence(1)) return null; // 开头已经有证据画面
  const limit = lines[n - 1].to / 3;
  for (let i = 2; i < n && lines[i].from < limit; i++) {
    const why = evidence(i);
    if (!why) continue;
    const s = i - 1 >= 2 && !pickNumber(T[i - 1]) && T[i - 1].length <= 14 ? i - 1 : i;
    return {move: [s, i], why, order: [...range(s, i), ...range(0, s - 1), ...range(i + 1, n - 1)]};
  }
  return null;
};

/** 片表上的字是不是都出自原话（不许出现原话里没有的词）。返回原话里找不到的字串 */
export const inventedText = (sheet, lines) => {
  const all = lines.map((l) => l.text).join('').replace(/[\s，。、！？,.!?：:；;]/g, '');
  const FIXED = new Set(['以前', '现在', '如果还是', '现在比的是', '已发送', '发送']);
  const bad = [];
  const walk = (o, key) => {
    if (typeof o === 'string') {
      if (!['zh', 'text', 'title', 'kicker', 'label', 'target'].includes(key) || FIXED.has(o)) return;
      const t = o.replace(/[\s，。、！？,.!?：:；;·…\n]/g, '');
      if (t && !all.includes(t)) bad.push(o);
    } else if (Array.isArray(o)) o.forEach((v) => walk(v, key));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k !== '_auto') walk(v, k);
  };
  walk(sheet.scenes, '');
  return bad;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const slug = process.argv[2];
  if (!slug) {
    console.error('用法：node scripts/draft.mjs <slug> [--force] [--title 片名]');
    process.exit(1);
  }
  const dir = path.join(APP, 'projects', slug);
  const lines = readSrt(path.join(dir, 'source', '字幕.srt'));
  const af = path.join(dir, 'assets.json');
  const assets = fs.existsSync(af) ? JSON.parse(fs.readFileSync(af, 'utf8')).items ?? [] : [];
  const out = path.join(dir, 'sheet.json');
  const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null;
  if (old && !old._auto && !process.argv.includes('--force')) {
    console.error(`${out} 是手写的，不覆盖（要重排加 --force，旧的会备份）`);
    process.exit(1);
  }
  if (old) fs.copyFileSync(out, path.join(dir, 'sheet.bak.json'));
  const ti = process.argv.indexOf('--title');
  const sheet = draftSheet({
    slug,
    title: ti > 0 ? process.argv[ti + 1] : old?.title ?? slug,
    lines,
    assets,
    voice: old?.voice ?? {src: `projects/${slug}/voice.wav`, gain: 0.5},
    music: old?.music,
  });
  const bad = inventedText(sheet, lines);
  fs.writeFileSync(out, JSON.stringify(sheet, null, 2));
  const types = sheet.scenes.map((s) => s.type);
  console.log(`片表 → ${path.relative(APP, out)}：${sheet.scenes.length} 屏（${types.join(' / ')}）`);
  console.log(`画面：视频 / 图片案例 ${types.filter((t) => ['wall', 'reel', 'proof'].includes(t)).length} 屏，动画模板 ${types.filter((t) => ['numbers', 'versus', 'slots', 'flow', 'cta'].includes(t)).length} 屏，金属卡关键词 ${types.filter((t) => t === 'icon').length} 屏，纯文字 ${types.filter((t) => t === 'title').length} 屏`);
  console.log(bad.length ? `⚠ 片表上有 ${bad.length} 处字不在原话里：${bad.join('｜')}` : '片表上的字都出自原话');
  const plan =fs.existsSync(path.join(dir, 'source', '原始')) ? null : planColdOpen(lines, assets);
  if (plan) console.log(`建议冷开场：开头“${T0(lines, 0)}”是观点句，${plan.why}。把第 ${plan.move[0] + 1}–${plan.move[1] + 1} 句挪到最前：node scripts/coldopen.mjs ${slug} --apply，再重跑 draft --force`);
}
