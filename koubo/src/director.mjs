// 导演（第 2 期）：不接任何模型，只靠规则从字幕排出一张完整片表——“保底片”。
// 模型以后的活是在这张片表上改得更好，不是从白纸开始；模型全答错，结果也不会比这一版差。
// 规则能定的：分段、人物框轮换、连着几句同一个开头 → 并列几样、结尾讲竞争 / 别人 → 很多人、
//             每句的口播信号 → 字幕动效（版式不重复、间隔够、够密）、全片唯一的大音效、音乐加强段。
// 规则定不了、留给判断层（notes）：这句是不是比喻该用哪个场景、哪段该放哪条真实画面。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const seg = new Intl.Segmenter('zh', {granularity: 'word'});
// 分词词典没有的行话（2026-11-15 新原片验收：“剪辑”切成“剪|辑”、“成片”切成“成|片”、“操盘手”切成“操|盘手”，
// 真画面搜不到“剪辑”、重点词标成“盘手”）：先按这张表整词认出来，剩下的再交给分词。表 = 识别纠错表的“整词” + 本号常说的行话
const TERMS = (() => {
  const own = ['剪辑师', '剪辑软件', '剪辑', '初剪', '粗剪', '精剪', '成片', '操盘手', '封面', '标签', '字幕', '配音', '配乐', '音效', '动效', '文案', '脚本', '选题', '口播', '短视频', '分镜', '素材', '拉片', '爆款', '投流', '获客', '工作流', '工作台', '提示词', '智能体', '互联网', '新媒体', '天差地别', '应试教育', '普通人'];
  let fixed = [];
  try {
    const f = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'rough-cut', 'docs', '识别纠错表.json');
    fixed = (JSON.parse(fs.readFileSync(f, 'utf8'))['整词'] ?? []).filter((w) => /\p{Script=Han}/u.test(w) && !/[A-Za-z]/.test(w));
  } catch {}
  return [...new Set([...own, ...fixed])].sort((a, b) => b.length - a.length);
})();
const icu = (s) => Array.from(seg.segment(s)).map((x) => x.segment).filter((w) => w.trim());
const words = (s) => {
  const out = [];
  let rest = '';
  for (let i = 0; i < s.length; ) {
    const t = TERMS.find((w) => s.startsWith(w, i));
    if (!t) {
      rest += s[i++];
      continue;
    }
    if (rest) out.push(...icu(rest)), (rest = '');
    out.push(t);
    i += t.length;
  }
  if (rest) out.push(...icu(rest));
  return out;
};
const len = (s) => Array.from(s).length;
const clean = (s) => s.replace(/[\s，。！？、；：,.!?;:…—“”"']/g, '');

/** 在词边界上把一句话切成两半，前半 ≤ a 个字、后半 ≤ b 个字；切不出来返回 null */
const split2 = (text, a, b, minA = 2, minB = 2) => {
  const ws = words(clean(text));
  let best = null;
  for (let i = 1; i < ws.length; i++) {
    const l = ws.slice(0, i).join('');
    const r = ws.slice(i).join('');
    if (len(l) < minA || len(r) < minB || len(l) > a || len(r) > b) continue;
    const bal = Math.abs(len(l) - len(r));
    if (!best || bal < best.bal) best = {l, r, bal};
  }
  return best;
};
const lastWord = (text, min = 2, max = 5) => {
  const ws = words(clean(text));
  for (let n = 1; n <= 3 && n < ws.length; n++) {
    const k = ws.slice(-n).join('');
    if (len(k) >= min && len(k) <= max) return {key: k, rest: ws.slice(0, -n).join('')};
  }
  return null;
};

export const RE = {
  // “怎么用 / 怎么去 / 怎么做……”是在讲做法，不是问（11-16 新原片结尾“和怎么用AI去做我们的产品”被当问句排成“用AI去做？”）
  question: /什么|怎么(?!去|用|做|把|让|来|在|跟|和|开始)|为什么|为啥|是不是|能不能|多少|哪个|哪里|吗$|呢$/,
  number: /(\d+(?:\.\d+)?\s?(?:%|个月|个|条|单|倍|年|天|块|万|分|折|次|家|步|秒|分钟|小时)?|[几一二两三四五六七八九十百千万]+(?:个月|个|条|单|倍|年|天|块|万|折|次|家|步))/,
  emotion: /(想都不敢想|越来越[一-龥]|太[一-龥]{1,3}了|不敢想|崩溃|离谱|绝了|完蛋|后悔|得心应手|轻轻松松)/,
  cta: /点赞|关注|收藏|评论区|扣个?\d|私信|一定要|记住|赶紧|来听|感兴趣/,
  metaphor: /相当于|就像|好比|等于是|就好像/,
  strong: /^(真的|记住|所以|一定要)|一定要|最重要|关键是/,
  crowd: /(竞争|同行|别人都|大家都|口碑|市场)/,
  joiner: /^(而且|然后|那|所以|但是|可是|如果|真的|并且|另外|其实|因为)/,
};

/** 这一行的重点词和作用（只用原话里连着的字）。认不出返回 null；sure = 规则有把握（数字、情绪词、对比句式、专有名词），否则是猜的 */
const STOP = /^(你们|我们|他们|自己|可以|这个|那个|就是|什么|怎么|然后|因为|所以|如果|还是|已经|现在|以前|大家|一个|没有|真的|东西|事情|时候|直接|而且|这么|那么|一下|一样|情况|的话|它会|给你|帮你|你的|我的|不是|还有|所有|一定|这些|那些|觉得|知道|需要|能够|应该|会有|里面|情况下|出来|这样|那样|方面|地方|部分|任何|所有|一切|效果|方面|一些|很多)$/;
/** 全片反复出现的词（话题词）：至少两行都说到、2–4 个字、至少有一次是句尾的东西（工作台、视频、文案），边上不是虚词。
 *  分词会把“工作台”切成“工作 + 台”，所以按字串找，同样次数的取最长的。 */
const EDGE = /^[的了吗呢吧去于是在把被和与跟给还就也都要会对我你他它这那个让用]|[的了吗呢吧去于是在把被和与跟给还就也都要会对我你他它这那个让用]$/;
const topicsOf = (caps) => {
  const ts = caps.map((c) => clean(c.text));
  const seen = new Map();
  ts.forEach((t, li) => {
    const cs = Array.from(t);
    for (let n = 2; n <= 4; n++) for (let i = 0; i + n <= cs.length; i++) {
      const g = cs.slice(i, i + n).join('');
      if (EDGE.test(g) || STOP.test(g) || /^[A-Za-z0-9]+$/.test(g)) continue;
      if (!seen.has(g)) seen.set(g, new Set());
      seen.get(g).add(li);
    }
  });
  const ok = [...seen].filter(([g, ls]) => ls.size >= 2 && ts.some((t) => t.endsWith(g) || t.endsWith(g + '出来')));
  return ok.filter(([g, ls]) => !ok.some(([h, ms]) => h !== g && h.includes(g) && ms.size >= ls.size)).sort((x, y) => y[1].size - x[1].size || len(y[0]) - len(x[0])).map(([g]) => g);
};
const markOf = (caps, i, keep, topics = []) => {
  const t = clean(caps[i].text);
  const flip = t.match(/从(.{2,6}?)到(.{2,6})$/) ?? t.match(/不是(.{2,6}?)而?是(.{2,6})$/) ?? t.match(/^(.{2,6}?)变成了?(.{2,6})$/);
  if (flip) return {role: 'contrast', key: flip[2], from: flip[1], sure: true};
  const num = t.match(RE.number);
  // “第二个”是排第几，不是数量（11-15 新原片标成了“二个”）
  if (num && len(num[1]) >= 2 && len(num[1]) <= 6 && !/^一[个下点些种样直起定次条天步家]$/.test(num[1]) && t[num.index - 1] !== '第') return {role: 'number', key: clean(num[1]), sure: true};
  const emo = t.match(RE.emotion);
  if (emo && len(emo[1]) <= 6) return {role: 'emotion', key: emo[1], sure: true};
  const cta = t.match(/点赞|关注|收藏|评论区?|私信/);
  if (cta) return {role: 'cta', key: cta[0], sure: true};
  if (RE.question.test(t) && len(t) <= 14) {
    const w = lastWord(t);
    // 半截话的尾巴（“怎么去更好的去和”→“去和”）不是东西，不标
    if (w && !/^[的了地得去和与跟把被在]|[去和与跟把被在的]$/.test(w.key) && !STOP.test(w.key)) return {role: 'question', key: w.key, sure: false};
  }
  const term = keep.find((k) => t.includes(k.replace(/s+/g, '')) || caps[i].text.includes(k));
  if (term && len(term) <= 8) return {role: 'term', key: caps[i].text.includes(term) ? term : term.replace(/s+/g, ''), sure: true};
  const topic = topics.find((k) => t.includes(k));
  if (topic) return {role: 'term', key: topic, sure: true};
  const claim = t.match(/(?:就是|才是|一定要|最重要的是|关键是|记住)(.{2,5})/);
  if (claim) {
    const ws = words(claim[1]);
    const k = ws.length > 1 && len(ws.slice(0, -1).join('')) >= 2 ? ws.slice(0, -1).join('') : claim[1];
    return {role: 'claim', key: k, sure: false};
  }
  // 句尾的名词多半是这句说的东西（补齐自己的短板 → 短板）；虚词收尾的半句话不标
  if (len(t) >= 5 && !/[的了吗呢吧去于是在把被和与跟给还就也都要会]$/.test(t)) {
    const w = lastWord(t, 2, 4);
    // “的人”“的话”这种虚字打头的不是东西（“做产品的人”标成“的人”，11-15 新原片验收）
    if (w && !STOP.test(w.key) && !/^[的了地得]/.test(w.key)) return {role: 'plain', key: w.key, sure: false};
  }
  return null;
};

/** 每行能做哪些字幕动效（都只用原话里的字） */
const fxCandidates = (caps, i) => {
  const l = caps[i];
  const t = clean(l.text);
  const n = len(t);
  const out = [];
  const nxt = caps[i + 1] ? clean(caps[i + 1].text) : '';
  if (RE.question.test(t) && n <= 14) {
    const s = split2(t, 8, 8);
    if (s) out.push({layout: 'punct', pri: 9, p: {lead: s.l, key: s.r, mark: '？'}});
  }
  const flip = t.match(/从(.{2,6}?)到(.{2,6})$/) ?? t.match(/不是(.{2,6}?)[，,]?而?是(.{2,6})$/) ?? t.match(/^(.{2,6}?)变成了?(.{2,6})$/);
  if (flip) out.push({layout: 'flipSwap', pri: 10, p: {from: flip[1], to: flip[2]}});
  const num = t.match(RE.number);
  if (num && len(num[1]) >= 2 && len(num[1]) <= 6) {
    const before = t.slice(0, num.index);
    const ws = words(before);
    let lead = '';
    for (let k = ws.length - 1; k >= 0 && len(ws[k] + lead) <= 10; k--) lead = ws[k] + lead;
    if (len(lead) >= 2) out.push({layout: 'typeGrow', pri: 9, p: {lead, key: clean(num[1])}});
    else out.push({layout: 'echo', pri: 7, p: {key: clean(num[1])}});
  }
  const emo = t.match(RE.emotion);
  if (emo && len(emo[1]) <= 7) {
    const before = t.slice(0, emo.index);
    out.push({layout: 'echo', pri: 8, p: {...(len(before) >= 2 && len(before) <= 8 ? {lead: before} : {}), key: emo[1]}});
  }
  if (RE.cta.test(t) && n <= 12) {
    const s = split2(t, 6, 6);
    if (s) out.push({layout: 'cta', pri: 8, p: {words: [s.l, s.r]}, late: true});
  }
  if (nxt && n >= 4 && n <= 12 && len(nxt) >= 3 && len(nxt) <= 8 && caps[i + 1].from - l.to < 0.4) out.push({layout: 'stackCollapse', pri: /^(都|就|才|全|直接|其实|才是|就是)/.test(nxt) ? 6 : 4, toLine: i + 2, p: {lead: t, key: nxt}});
  if (n >= 5 && n <= 13) {
    const w = lastWord(t);
    if (w && len(w.rest) >= 2 && len(w.rest) <= 8) out.push({layout: 'block', pri: 3, p: {text: w.rest, key: w.key}});
    const s = split2(t, 10, 6, 3, 2);
    if (s) out.push({layout: 'leadKey', pri: 2, p: {lead: s.l, key: s.r}});
  }
  return out.map((c) => ({...c, line: i + 1, at: l.from, end: (c.toLine ? caps[c.toLine - 1] : l).to}));
};

/** 连着几行同一个开头（≥ 3 个字）→ 并列几样 */
const listRuns = (caps) => {
  const runs = [];
  let i = 0;
  while (i < caps.length) {
    let j = i;
    let head = clean(caps[i].text);
    if (RE.question.test(head)) {
      i++;
      continue;
    }
    while (j + 1 < caps.length) {
      const b = clean(caps[j + 1].text);
      if (RE.question.test(b)) break;
      let k = 0;
      while (k < head.length && k < b.length && head[k] === b[k]) k++;
      if (len(head.slice(0, k)) < 3) break;
      // 开头由前两行定下来；第三行起必须以它开头
      if (j > i && k < head.length) break;
      head = head.slice(0, k);
      j++;
    }
    if (j > i) {
      const items = [];
      for (let n = i; n <= j && items.length < 4; n++) {
        const tail = clean(caps[n].text).slice(head.length);
        if (len(tail) >= 2 && len(tail) <= 6) items.push({line: n + 1, text: tail});
      }
      if (items.length >= 2) {
        const lastLine = items.at(-1).line;
        if (caps[lastLine - 1].to - caps[i].from >= 2) runs.push({l0: i + 1, l1: lastLine, items});
      }
      i = j + 1;
    } else i++;
  }
  return runs;
};

/** 一句里用“、”列了几样（“服务图片、服务视频、服务内容”“出图、出脚本、剪视频”）→ 并列几样，每样说到时亮出来
 *  （2026-11-14 抽帧对比：Claude 手做版这种地方是一排图标词签，程序只排字）。每样 2–6 个字，2–4 样，有一样太长就不排 */
const LEAD_STOP = /^(去|像|一样|用|想要|如果|大家|这些|那些|我们|你|我|他|它|就是|还有|以及|和|把|自己)$/;
const inlineLists = (caps) => {
  const out = [];
  caps.forEach((c, i) => {
    if (c.from < 3 || !c.text.includes('、')) return;
    const raw = c.text.split('、');
    const last = raw.pop().split(/还有|以及|和/);
    const parts = [...raw, ...last].map((s) => s.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) return; // 两样的（“经营、运营”）多半是动词连用，排成词签反而单薄，留给字幕排版
    // 第一样只留“东西”那截：从后往前收词，碰到“去 / 像 / 一样 / 如果……”就停
    const ws = words(clean(parts[0]));
    let first = '';
    for (let k = ws.length - 1; k >= 0 && !LEAD_STOP.test(ws[k]) && !FUNC.test(ws[k]) && len(ws[k] + first) <= 6; k--) first = ws[k] + first;
    const items = [first, ...parts.slice(1)].map((s) => clean(s).replace(/^(去|还有|以及|和)/, '').replace(/(的话|的|了|呢)$/, ''));
    if (items.some((t) => len(t) < 2 || len(t) > 6) || new Set(items).size < items.length) return;
    out.push({line: i + 1, items});
  });
  return out;
};

/** 章节签：以重点词为中心，往后补到名词收尾、往前补修饰词，最多 6 个字（“你可以自己自动剪视频”→ 自动剪视频，“一套完整知识库的沉淀”→ 完整知识库） */
const FUNC = /^[的了和与跟给把被在是也都就还]$/;
const tagOf = (text, key) => {
  const ws = words(clean(text));
  const i = ws.findIndex((w) => w.includes(key) || key.includes(w));
  if (i < 0) return Array.from(key).slice(0, 6).join('');
  let a = i;
  let b = i;
  let t = ws[i];
  while (b + 1 < ws.length && !FUNC.test(ws[b + 1]) && !STOP.test(ws[b + 1]) && !/[你我它他她地去]/.test(ws[b + 1]) && !/^(以及|还有|并且|而且|或者|然后)$/.test(ws[b + 1]) && len(t + ws[b + 1]) <= 6 && len(ws[b + 1]) <= 2) t += ws[++b];
  // 往前补修饰词：分词会把“你要”“它会”切成一个词，带人称、能愿词的都不要（不然拼成“需求你要解决”）
  while (a - 1 >= 0 && !FUNC.test(ws[a - 1]) && !STOP.test(ws[a - 1]) && !/[你我它他她]|^(可以|会|能|让|帮|去|要|想)$/.test(ws[a - 1]) && len(ws[a - 1] + t) <= 6) t = ws[--a] + t;
  // 开头的连接词不进章节签（“包括复刻爆款” → “复刻爆款”）
  return t.replace(/^(包括|包含|还有|以及|并且|另外|然后|和|再)/, '') || t;
};
/** 这一句在讲“我做了 / 它能做”什么（才配真画面；情绪、问句、号召不配） */
const DOES = /可以|能|会|帮|自动|做|写|剪|设计|生成|搭建|出图|出脚本|用它|让它|给你|给它|拿来|建|创作|打造|开发|整理|分析|提需求/;
export const draftSheet = ({caps, media, title, cases = null, findCases = null, caseFile = null}) => {
  const dur = media.aroll.dur;
  const hasFace = !!media.face;
  const closeUp = hasFace && media.face.h / media.aroll.h >= 0.24;
  const notes = [];
  const L = caps.length;

  // ── 内容镜头：先占位 ──
  const taken = new Array(L + 2).fill(null); // 行号 → 镜头
  const content = [];
  const cuts = []; // 要从案例画面库截出来的片段
  const missing = []; // 讲到“做了 / 能做”什么，库里却没有这件事的画面（第 4 期：记进 library/缺素材.json，提醒作者补）
  // ── 放真画面（2026-11-14 案例画面库）：讲到“做了 / 能做”什么、案例库里搜得到这件事的真画面，就放真画面，不只排字 ──
  if (hasFace && cases && findCases) {
    const keep0 = [...new Set(caps.flatMap((c) => c.text.match(/[A-Za-z][A-Za-z0-9]*(?: [A-Za-z][A-Za-z0-9]*)*/g) ?? []))];
    const topics0 = topicsOf(caps);
    const used = new Set();
    // 列举里的句子（2026-11-14 抽帧对比：3629“我做了几件事情 / 第一个是skill / 包括复刻爆款……”这几句没有“做 / 写 / 剪”，
    // 程序就不去找真画面，Claude 手做版这里放了 8 段）：一句“几件事 / 包含 / 包括 / 这些……”之后的 8 行里，逐条列出来的也算“做了什么”
    const ANNOUNCE = /几件事|几样|几个方面|这么几|以下|学到的|做了这些|有这些/;
    const ITEM = /^(第[一二三四五六]|首先|其次|还有|另外|以及|包括|包含|并且|搞|怎么去?)/;
    const inEnum = new Set();
    caps.forEach((c, i) => {
      if (!ANNOUNCE.test(clean(c.text))) return;
      for (let k = i + 1; k <= Math.min(L - 1, i + 8); k++) if (k === i + 1 || ITEM.test(clean(caps[k].text))) inEnum.add(k);
    });
    // 泛词（形容词、副词）单独不拿去搜真画面：“免费的线上课”搜“免费”撞上 GitHub“免费开源”页面（2026-11-14 抽帧对比）
    // “内容 / Codex / Claude / AI”在这个号几乎句句都有，单拿出来搜会配到不相干的截图（3629“学到的内容”配了换背景截图、“用Codex做设计”配了引擎设置）
    const GENERIC = /^(免费|自动|自动化|简单|方便|快速|全部|所有|整个|一下|直接|正常|稳定|完整|专业|高效|内容|东西|工具|方法|使用|Codex|Claude|Claude Code|ClaudeCode|AI)$/i;
    const hit = caps.map((c, i) => {
      // 开头 3 秒原来一律留给人和钩子。可开头就在说做出来的东西（3632“这些自动写脚本 / 自动做视频 / 自动生成图片”），
      // 只露人就看不到“这些”是什么——作者 11-15 指出。现在开头也配真画面（真画面这一段右上角一直有人物圆窗）
      let m = markOf(caps, i, keep0, topics0);
      // 列举里的短句（“搞知识库”“分项目去管理”）规则认不出重点：拿这一句最后一个像名词的词去搜
      if (inEnum.has(i) && (!m || !['term', 'plain', 'claim'].includes(m.role))) {
        const noun = words(clean(c.text)).filter((w) => len(w) >= 2 && !STOP.test(w) && !FUNC.test(w) && !GENERIC.test(w) && !/[你我它他她]/.test(w)).at(-1);
        if (noun) m = {key: noun, role: 'term'};
      }
      if (!(DOES.test(clean(c.text)) || inEnum.has(i))) return null;
      // 讲“做了什么”的句子，重点词认不出、或者只认出泛词（“AI 帮我自动剪辑的”→“AI”）、或者是“从初剪到精剪”这种对比，
      // 也拿句子里别的词去精选里搜（2026-11-15 新原片验收：整条讲“AI 帮我剪了这条片”，一段真画面都没配）
      if (m && !['term', 'plain', 'claim', 'contrast'].includes(m.role)) return null;
      // 候选：重点词搜到的 + 这一句里别的名词在精选里搜到的（分数略低）。重点词的精选画面被前面的句子用掉时，
      // 还能用别的名词的精选画面（“你给它提需求 你要解决的问题”：“解决”的那段被第 12 行用了 → 用“需求”的提需求截图），不掉到全量
      const cands = !m || GENERIC.test(m.key) ? [] : findCases(cases, m.key, c.text, 4).map((x) => ({...x, word: m.key}));
      for (const w of words(clean(c.text))) {
        if (w === m?.key || len(w) < 2 || STOP.test(w) || FUNC.test(w) || GENERIC.test(w) || /[你我它他她]/.test(w) || /^(快速|一起|进行|使用|用到|包含|做出|相应|然后)$/.test(w)) continue;
        for (const x of findCases(cases, w, c.text, 3)) if (x.layer === '精选' && !cands.some((y) => y.id === x.id)) cands.push({...x, word: w, score: x.score - 5});
      }
      // 词搭配撞了（口播“知识分享”、说明“知识库”）原来只是往后排，没有别的候选时还是会被选上：直接不要
      for (let k = cands.length - 1; k >= 0; k--) if (cands[k].clash) cands.splice(k, 1);
      cands.sort((a, b) => b.score - a.score);
      const key = m?.key ?? cands[0]?.word ?? words(clean(c.text)).filter((w) => len(w) >= 2 && !STOP.test(w) && !FUNC.test(w) && !GENERIC.test(w)).at(-1);
      if (!key) return null;
      if (!cands.length) missing.push({line: i + 1, key, text: c.text});
      return cands.length ? {line: i + 1, key, cands: cands.slice(0, 5)} : null;
    });
    // 连着（中间最多隔一句）的几句并成一段；一段至少两样、或者一样但够 2.5 秒；全片最多 dur/20 段
    const runs = [];
    for (let i = 0; i < L; i++) {
      if (!hit[i]) continue;
      const last = runs.at(-1);
      if (last && i + 1 - last.at(-1).line <= 2 && last.length < 6) last.push(hit[i]);
      else runs.push([hit[i]]);
    }
    const maxRuns = Math.max(1, Math.ceil(dur / 20));
    const scoreRun = (r) => r.reduce((a, h) => a + h.cands[0].score, 0);
    if (process.env.KOUBO_DEBUG_PROOF) for (const r of runs) console.error(`[真画面] 第 ${r.map((h) => `${h.line}(${h.key}→${h.cands[0].label.slice(0, 16)}…${h.cands[0].score})`).join('、')} 行，分 ${scoreRun(r)}`);
    const okRuns = runs.filter((r) => {
      const t0 = caps[r[0].line - 1].from;
      const t1 = r.at(-1).line < L ? caps[r.at(-1).line].from : dur;
      return r.length >= 2 || t1 - t0 >= 2.5;
    });
    // 开头 5 秒里就说到做出来的东西：这一段一定配（观众划不划走看开头），剩下的名额按分数排
    const opening = okRuns.find((r) => caps[r[0].line - 1].from < 5);
    const chosen = [...(opening ? [opening] : []), ...okRuns.filter((r) => r !== opening).sort((a, b) => scoreRun(b) - scoreRun(a))].slice(0, maxRuns);
    for (const r of chosen.sort((a, b) => a[0].line - b[0].line)) {
      const items = [];
      let prevGroup = '';
      for (const h of r) {
        // 工作台截图彼此长得像：上一样已经是工作台截图，这一样的候选里有分数差不多的别的画面，就换那个，画面别重样
        // （同一条成片里截的不同片段看着不一样，不算重样）
        const group = (x) => (x.from === '片场·剪辑工作台截图' ? 'shots' : x.id);
        const free = h.cands.filter((x) => !used.has(x.id));
        const c = (prevGroup === 'shots' && group(free[0] ?? {}) === 'shots' ? free.find((x) => group(x) !== 'shots' && x.score >= free[0].score - 12) : null) ?? free[0];
        if (!c) continue;
        prevGroup = group(c);
        used.add(c.id);
        const file = caseFile(c);
        // 章节签最多 6 个字（片表契约）：英文词拼起来超了（ClaudeCode）就用这一句的重点词
        let tag = tagOf(caps[h.line - 1].text, c.word ?? h.key);
        if (len(tag) > 6) tag = tagOf(caps[h.line - 1].text, h.key);
        if (len(tag) > 6) tag = Array.from(tag).slice(0, 6).join('');
        const item = {at: String(h.line), clip: file, tag, ...(c.kind === 'image' ? {pos: '50% 30%'} : {})};
        // 候选留着：截出来发现是“人在讲话”的镜头（不是做出来的东西），换下一个
        cuts.push({c, file, item, alts: h.cands.filter((x) => x !== c && !used.has(x.id))});
        items.push(item);
        notes.push(`第 ${h.line} 行“${caps[h.line - 1].text}”配了真画面：${c.layer}·${c.label}${c.masked ? `（${c.masked}）` : ''}。${h.cands.length > 1 ? `换一个的话还有：${h.cands.filter((x) => x !== c).map((x) => x.label).join('；')}` : ''} 配得不对就换掉这一条的 clip，或者把这一段改回讲话。`);
      }
      if (!items.length) continue;
      const l0 = r[0].line;
      const l1 = Math.min(L, r.at(-1).line);
      // 开头这段（5 秒内起）人物全屏不缩，真画面放在脸上面或下面空出来的地方，不挡脸（作者 2026-11-15：开头人物要全屏）
      const b = {type: 'proof', l0, l1, items, ...(caps[l0 - 1].from < 5 ? {layout: 'face'} : {})};
      content.push(b);
      for (let k = l0; k <= l1; k++) taken[k] = b;
    }
  }
  if (hasFace) {
    for (const r of listRuns(caps)) {
      if (Array.from({length: r.l1 - r.l0 + 1}, (_, k) => taken[r.l0 + k]).some(Boolean)) continue; // 已经放真画面了
      const b = {type: 'list', l0: r.l0, l1: r.l1, items: r.items.map((it) => ({at: String(it.line), text: it.text}))};
      content.push(b);
      for (let n = r.l0; n <= r.l1; n++) taken[n] = b;
    }
    // 一句里“、”列出来的几样：说到哪样亮哪样；这一句太短（不到 2 秒）就带上下一句
    for (const r of inlineLists(caps)) {
      const l1 = caps[r.line - 1].to - caps[r.line - 1].from >= 2 || r.line >= L ? r.line : r.line + 1;
      // 紧挨着别的“并列几样”就不排（连着两个画面单调，检查报 S16）
      if ([r.line, l1].some((n) => taken[n]) || [r.line - 1, l1 + 1].some((n) => taken[n]?.type === 'list')) continue;
      const b = {type: 'list', l0: r.line, l1, items: r.items.map((t) => ({at: `${r.line}:${t}`, text: t}))};
      content.push(b);
      for (let n = r.line; n <= l1; n++) taken[n] = b;
    }
    // 片尾“评论区扣 / 打 X”（2026-12-01 CK38b 评论区输入框接片表）：从这一行排到片尾，关键词就是原话里扣的那个词。
    // 只认带“评论区”和“扣 / 打 / 留言 / 回复”的句子；新模板里只有这一种规则有把握自动排，别的（数字卡、对比、时间线）发卡问
    const CMT = /评论区[^，。！？]{0,4}?(扣|打|留言|回复|发)个?\s*([A-Za-z0-9]{1,12}|[一-龥]{1,6})/;
    for (let n = L; n >= 1 && caps[n - 1].from > dur * 0.6; n--) {
      const m = caps[n - 1].text.match(CMT);
      if (!m) continue;
      const left = dur - caps[n - 1].from;
      const kw = m[2].replace(/[的了吧呀啊哦]+$/, '');
      if (left >= 2.5 && left <= 10 && len(kw) >= 1 && len(kw) <= 8 && !taken.slice(n).some(Boolean)) {
        const b = {type: 'comment', l0: n, l1: L, keyword: kw};
        content.push(b);
        for (let k = n; k <= L; k++) taken[k] = b;
        notes.push(`第 ${n} 行“${caps[n - 1].text}”排成了评论区输入框（关键词“${kw}”）。产品和 CTA 没定的片子，确认这句是真实互动、不是领资料再用。`);
      }
      break;
    }
    // 结尾讲竞争 / 别人 / 口碑：最后一段换成“很多人”
    for (let n = L; n >= 1 && caps[n - 1].from > dur * 0.6; n--) {
      const m = clean(caps[n - 1].text).match(RE.crowd);
      if (!m) continue;
      const left = dur - caps[n - 1].from;
      if (left >= 2.5 && left <= 12 && !taken.slice(n).some(Boolean)) {
        const b = {type: 'crowd', l0: n, l1: L, beam: m[1]};
        content.push(b);
        for (let k = n; k <= L; k++) taken[k] = b;
      }
      break;
    }
  } else notes.push('画面里没有检出人脸：按“画面片”处理，全程全屏，不缩人物框；内容镜头（并列几样、清单卡等）不自动用。');

  // ── 讲话镜头：把没被占的行切成 5–9 秒一段，形状轮换 ──
  const blocks = [];
  let n = 1;
  // 讲话默认人物全屏，大卡片穿插（2026-11-23 作者：开头都是人物缩在大卡片里，要人物全屏；重点处突然拉近 / 缩小）。
  // 从全屏开始；推近不再用 push 形状（全片两次、0.3 秒变形），改由片表内核在重点词那一帧跳切推镜（plan.punches）
  let shapeIx = 0;
  const shapes = hasFace ? ['full', 'card'] : ['full'];
  let pushes = 2;
  while (n <= L) {
    if (taken[n]) {
      const b = taken[n];
      blocks.push(b);
      n = b.l1 + 1;
      continue;
    }
    let m = n;
    const t0 = caps[n - 1].from;
    while (m + 1 <= L && !taken[m + 1]) {
      const d = caps[m].to - t0; // 加上下一行以后的长度
      const cur = caps[m - 1].to - t0;
      const gap = caps[m].from - caps[m - 1].to;
      const natural = gap >= 0.2 || RE.joiner.test(clean(caps[m].text));
      if (!hasFace) {
        m++;
        continue;
      }
      if (cur >= 9 || (cur >= 5 && natural && d > 6.5)) break;
      m++;
    }
    // 段尾不够 2 秒就并进这一段
    while (m + 1 <= L && !taken[m + 1] && caps[L - 1].to - caps[m].from < 2.2) m++;
    const shape = shapes[shapeIx % shapes.length];
    shapeIx++;
    // 重点一句推近：段里有一行“一定要 / 记住 / 真的…”且时长合适，单独拎出来
    let pushed = false;
    if (hasFace && pushes < 2) {
      for (let k = n + 1; k <= m; k++) {
        const d = caps[k - 1].to - caps[k - 1].from;
        const nextStart = k < L ? caps[k].from : dur;
        if (RE.strong.test(clean(caps[k - 1].text)) && nextStart - caps[k - 1].from >= 1.0 && d <= 3.2 && caps[k - 1].from - t0 >= 1.2) {
          blocks.push({type: 'talk', shape, l0: n, l1: k - 1});
          blocks.push({type: 'talk', shape: 'push', l0: k, l1: k});
          pushes++;
          if (k < m) {
            blocks.push({type: 'talk', shape: shapes[shapeIx % shapes.length], l0: k + 1, l1: m});
            shapeIx++;
          }
          pushed = true;
          break;
        }
      }
    }
    if (!pushed) blocks.push({type: 'talk', shape, l0: n, l1: m});
    n = m + 1;
  }
  // 太短的讲话段并到前一个讲话段；相邻讲话同形状的换一个
  for (let i = blocks.length - 1; i > 0; i--) {
    const b = blocks[i];
    const end = b.l1 < L ? caps[b.l1].from : dur;
    const prev = blocks[i - 1];
    if (b.type !== 'talk' || b.shape === 'push' || prev.type !== 'talk') continue;
    const len = end - caps[b.l0 - 1].from;
    // 推近后面只剩不到 2 秒的讲话：不为它再换一次框（一秒不到的全屏只是闪一下），让推近多留一句，但推近总长不超过 4.5 秒
    const merge = prev.shape !== 'push' ? len < 1.5 : len < 2 && end - caps[prev.l0 - 1].from <= 4.5;
    if (merge) {
      prev.l1 = b.l1;
      blocks.splice(i, 1);
    }
  }
  for (let i = 1; i < blocks.length; i++) {
    const a = blocks[i - 1];
    const b = blocks[i];
    if (!(a.type === 'talk' && b.type === 'talk' && a.shape === b.shape && hasFace)) continue;
    // 两段都是全屏、加起来不长：并成一段（里面有推镜在动，不用为了“换一下”硬塞大卡片）
    const end = b.l1 < L ? caps[b.l1].from : dur;
    if (a.shape === 'full' && end - caps[a.l0 - 1].from <= 14) {
      a.l1 = b.l1;
      blocks.splice(i--, 1);
      continue;
    }
    b.shape = b.shape === 'card' ? 'full' : 'card';
  }
  // 开头那一段人物全屏（钩子要看清人）；大卡片不超过讲话的三分之一，多的从短的开始改回全屏
  const firstTalk = blocks.find((b) => b.type === 'talk');
  if (hasFace && firstTalk && caps[firstTalk.l0 - 1].from < 1) firstTalk.shape = 'full';
  if (hasFace) {
    const span = (b) => (b.l1 < L ? caps[b.l1].from : dur) - caps[b.l0 - 1].from;
    const talkSec = blocks.filter((b) => b.type === 'talk').reduce((s, b) => s + span(b), 0);
    let cardSec = blocks.filter((b) => b.type === 'talk' && b.shape === 'card').reduce((s, b) => s + span(b), 0);
    for (const b of blocks.filter((x) => x.type === 'talk' && x.shape === 'card').sort((x, y) => span(x) - span(y))) {
      if (cardSec <= talkSec / 3) break;
      b.shape = 'full';
      cardSec -= span(b);
    }
  }
  // 近景：内容镜头前后的讲话优先用大卡片（字幕动效有地方放）
  if (closeUp) blocks.forEach((b, i) => {
    if (b.type === 'talk' && b.shape === 'full' && blocks[i - 1]?.type !== 'talk' && blocks[i + 1]?.type !== 'talk' && blocks[i - 1] && blocks[i + 1]) b.shape = 'card';
  });
  // 挨着的两段讲话形状一样：分界在画面上看不出来（检查报“等于没换”），并成一段——推镜在里面动（2026-11-23）
  for (let i = blocks.length - 1; i > 0; i--) {
    const a = blocks[i - 1];
    const b = blocks[i];
    if (a.type === 'talk' && b.type === 'talk' && a.shape === b.shape) {
      a.l1 = b.l1;
      blocks.splice(i, 1);
    }
  }

  // ── 标重点（2026-11-14 字幕排版系统）：导演只标“这一行的重点词 + 作用”，版式、拆字、节奏交给片表内核（core.ts 的自动排版）──
  const keep = [...new Set(caps.flatMap((c) => c.text.match(/[A-Za-z][A-Za-z0-9]*(?: [A-Za-z][A-Za-z0-9]*)*/g) ?? []))];
  const hostOf = (line) => blocks.find((b) => line >= b.l0 && line <= b.l1);
  const topics = topicsOf(caps);
  const marks = [];
  for (let i = 0; i < L; i++) {
    const m = markOf(caps, i, keep, topics);
    if (!m) continue;
    if (i < 2 && ['term', 'plain'].includes(m.role)) m.role = 'hook';
    if (m.role === 'cta' && caps[i].from < dur * 0.6) continue; // 号召只在后面
    // 同一个词最多强调两次：回回都亮就等于没亮
    if (marks.filter((x) => x.key === m.key).length >= 2) continue;
    marks.push({...m, line: i + 1});
  }
  // 开头两行一个都没标：给第一句标个钩子（猜的）
  if (!marks.some((m) => m.line <= 2) && L) {
    const w = lastWord(caps[0].text);
    if (w) marks.unshift({line: 1, key: w.key, role: 'hook', sure: false});
  }
  // 重点不超过五成五：多了先去掉猜的、分量轻的
  const cap = Math.max(3, Math.floor(L * 0.55));
  const PRI = {hook: 10, question: 9, contrast: 9, number: 8, emotion: 8, cta: 8, claim: 6, quote: 5, term: 4, plain: 3};
  while (marks.length > cap) {
    const worst = [...marks].sort((x, y) => Number(x.sure) - Number(y.sure) || PRI[x.role] - PRI[y.role])[0];
    marks.splice(marks.indexOf(worst), 1);
  }
  // 留给判断层：猜的重点词、长时间没有重点的空档、比喻、没有内容镜头
  for (const m of marks) if (!m.sure) notes.push(`第 ${m.line} 行重点词猜的是“${m.key}”（作用：${m.role}）：这一行是“${caps[m.line - 1].text}”。不对就改成这句真正的重点（连着的原字），或者删掉这一条。`);
  let prevAt = 0;
  for (const t of [...marks.map((m) => caps[m.line - 1].from), dur]) {
    if (t - prevAt > 12 && hostOf(L)?.type !== undefined) notes.push(`${prevAt.toFixed(0)}–${t.toFixed(0)} 秒一句重点都没标（规则没认出来）：挑一两句真正的重点标上。`);
    prevAt = t;
  }
  caps.forEach((c, i) => {
    if (RE.metaphor.test(clean(c.text))) notes.push(`第 ${i + 1} 行“${c.text}”像是比喻：库里有“对决”场景（旧办法打不过新办法），要不要用、两头各叫什么，需要判断。`);
  });
  if (hasFace && !content.some((b) => b.type !== 'crowd')) notes.push('没有排出内容镜头（放真画面要有素材，清单卡要人判断）：全片以讲话 + 字幕排版为主。');

  // 全片唯一的大音效：后六成里分量最重、而且是认出来（不是猜）的那个重点
  const heavy = marks.filter((m) => m.sure && caps[m.line - 1].from > dur * 0.4 && ['number', 'emotion', 'contrast', 'question'].includes(m.role)).sort((x, y) => PRI[y.role] - PRI[x.role])[0];
  const sheet = {
    schema: 'koubo.sheet/1',
    title,
    music: {bpm: 104, ...(heavy ? {lift: [{from: `${heavy.line}-0.75~`, to: `${Math.min(L, heavy.line + 2)}$`}]} : {})},
    captions: {
      keep: [...new Set([...keep, ...marks.map((m) => m.key)])],
      marks: marks.map((m) => ({line: m.line, key: m.key, role: m.role, ...(m.from ? {from: m.from} : {})})),
    },
    blocks: blocks.map((b, i) => {
      const from = i === 0 ? {} : {from: String(b.l0)};
      if (b.type === 'talk') return {type: 'talk', shape: b.shape, ...from};
      if (b.type === 'list') return {type: 'list', ...from, items: b.items};
      if (b.type === 'proof') return {type: 'proof', ...from, ...(b.layout ? {layout: b.layout} : {}), items: b.items};
      if (b.type === 'comment') return {type: 'comment', ...from, keyword: b.keyword};
      return {type: 'crowd', ...from, beam: b.beam};
    }),
    ...(heavy ? {big: {at: `${heavy.line}:${Array.from(heavy.key).slice(0, 2).join('')}!`}} : {}),
  };
  // 像比喻的句子（第 4 期：记进 library/缺场景.json；库里只有“对决”，别的比喻以后做片时顺手补场景）
  const metaphors = caps.map((c, i) => (RE.metaphor.test(clean(c.text)) ? {line: i + 1, text: c.text, next: caps[i + 1]?.text ?? ''} : null)).filter(Boolean);
  return {sheet, notes, cuts, missing, metaphors};
};

/** 片表校验后还有错：把出错的那处字幕动效拿掉、太短的镜头并掉，直到干净（保底片不能带错） */
export const repair = (sheet, check) => {
  for (let round = 0; round < 12; round++) {
    const {findings, plan} = check(sheet);
    const errs = findings.filter((f) => f.level === 'error');
    if (!errs.length) return {sheet, plan, findings};
    const e = errs[0];
    const fxM = e.where.match(/第 (\d+) 处字幕动效/);
    const blM = e.where.match(/第 (\d+) 个镜头/);
    if (e.id === 'S04' && e.where === 'big.at') delete sheet.big;
    else if (e.where.startsWith('music.lift')) delete sheet.music.lift;
    else if (fxM) sheet.fx.splice(Number(fxM[1]) - 1, 1);
    else if (blM && sheet.blocks.length > 1) {
      const i = Number(blM[1]) - 1;
      if (i === 0) {
        sheet.blocks.splice(1, 1); // 第一个镜头太短：吃掉第二个
      } else sheet.blocks.splice(i, 1);
      if (sheet.blocks[0].from) delete sheet.blocks[0].from;
    } else return {sheet, plan: null, findings};
  }
  const r = check(sheet);
  return {sheet, plan: r.plan, findings: r.findings};
};

/** 导演分：给片表打分，指出最弱的几处（以后“改进回合”就对着它发卡） */
// 第 4 期“画面空”：大卡片（card）把人缩到上半屏，下面那块只有字幕时就是空着的（作者看保底片说过“大卡片下面一大块空着”）。
// 有字幕动效 / 排版句占着（at 到 until）才算有东西。返回每段空着的时间，按长短排。
export const EMPTY_MAX = 3.5;
export const emptyRuns = (plan) => {
  const out = [];
  for (const b of plan.blocks) {
    if (b.type !== 'talk' || b.p.shape !== 'card') continue;
    const busy = plan.fx.filter((f) => f.until > b.t0 && f.at < b.t1).map((f) => [Math.max(b.t0, f.at), Math.min(b.t1, f.until + 0.35)]).sort((x, y) => x[0] - y[0]);
    let t = b.t0 + 0.45; // 人物框变形那 0.45 秒不算
    for (const [a, z] of busy) {
      if (a - t > 0.3) out.push({a: t, b: a, d: a - t, block: b});
      t = Math.max(t, z);
    }
    if (b.t1 - t > 0.3) out.push({a: t, b: b.t1, d: b.t1 - t, block: b});
  }
  return out.sort((x, y) => y.d - x.d);
};

// 大卡片下面空着超过 EMPTY_MAX 秒的：那一段改成全屏（人铺满就不空了），等下一处字幕动效开始再缩回大卡片。
// 一整段大卡片几乎都空着（有东西的不到三成五），整段改全屏。返回改过的片表和改了几处；没得改返回 null。
// 只改 talk 镜头的形状和分界，不动字幕动效、重点词、真画面；改完要重新校验，分数掉了不用（koubo.mjs draft 里比）。
export const fillEmpty = (sheet, plan, caps) => {
  const runs = emptyRuns(plan);
  const long = runs.filter((r) => r.d >= EMPTY_MAX);
  if (!long.length) return null;
  const s = JSON.parse(JSON.stringify(sheet));
  const lineFrom = (t, lo, hi) => {
    for (let n = lo; n <= hi; n++) if (caps[n - 1].from >= t - 0.05) return n;
    return 0;
  };
  // 从后往前改，前面镜头的下标不乱
  const byBlock = [...new Set(long.map((r) => r.block))].sort((a, b) => b.i - a.i);
  let n = 0;
  for (const B of byBlock) {
    const all = runs.filter((r) => r.block === B);
    const empty = all.reduce((x, r) => x + r.d, 0);
    const blk = s.blocks[B.i];
    if (!blk || blk.type !== 'talk') continue;
    if (1 - empty / (B.t1 - B.t0) < 0.35) {
      blk.shape = 'full';
      n++;
      continue;
    }
    const add = [];
    for (const r of all.filter((x) => x.d >= EMPTY_MAX).sort((a, b) => a.a - b.a)) {
      const L1 = r.a <= B.t0 + 0.5 ? B.l0 : lineFrom(r.a, B.l0 + 1, B.l1);
      const L2 = lineFrom(r.b - 0.05, (L1 || B.l0) + 1, B.l1);
      if (!L1) continue;
      const fullEnd = L2 ? caps[L2 - 1].from : B.t1;
      if (fullEnd - caps[L1 - 1].from < 2.5) continue; // 改出来的全屏太短，来回变形反而乱
      if (L2 && B.t1 - caps[L2 - 1].from < 2) continue; // 缩回去的那段太短
      if (L1 === B.l0) blk.shape = 'full';
      else add.push({type: 'talk', shape: 'full', from: String(L1)});
      if (L2) add.push({type: 'talk', shape: 'card', from: String(L2)});
      n++;
    }
    s.blocks.splice(B.i + 1, 0, ...add);
  }
  // 改完前后两个讲话镜头一样形状（全屏接全屏）就并成一个：等于没换，检查会报 S16
  for (let i = s.blocks.length - 1; i > 0; i--) {
    const a = s.blocks[i - 1];
    const b = s.blocks[i];
    if (a.type === 'talk' && b.type === 'talk' && a.shape === b.shape) s.blocks.splice(i, 1);
  }
  if (s.blocks[0]?.from) delete s.blocks[0].from;
  return n ? {sheet: s, n} : null;
};

// 画面最久多少秒没变化（镜头分界、真画面换样、字幕动效出来 / 重点词落下都算变化）
export const longestGap = (plan) => {
  // 讲话接讲话、形状一样（全屏接全屏）不算变化：画面上看不出来（第 4 期修：之前这种分界也算，分数虚高）
  const starts = plan.blocks.filter((b, k) => !(k && b.type === 'talk' && plan.blocks[k - 1].type === 'talk' && plan.blocks[k - 1].p.shape === b.p.shape)).map((b) => b.t0);
  const events = [0, ...starts, ...plan.blocks.flatMap((b) => (b.p.items ?? []).map((it) => it.at)), ...plan.fx.flatMap((f) => [f.at, f.t2])].sort((a, b) => a - b);
  let gap = {d: 0, a: 0, b: 0};
  for (let i = 1; i <= events.length; i++) {
    const a = events[i - 1];
    const b = i < events.length ? events[i] : plan.dur;
    if (b - a > gap.d) gap = {d: b - a, a, b};
  }
  return gap;
};

// 在一段时间窗里补一处字幕动效：那段里标了重点、却因为“作用”能用的版式都用掉了 / 字数不合适没排上的行，换一个版式多的作用再排
// （主张 → 金句 → 普通）；没标的行用导演自己的猜法补一个重点。better(新 plan) 说好了才留，一次补一处。
const fillWindow = (cur, caps, check, win, better) => {
  const placed = new Set(cur.plan.fx.flatMap((f) => f.lines.map((l) => l + 1)));
  const mid = (win.a + win.b) / 2;
  const cands = caps
    .map((c, i) => ({c, n: i + 1}))
    .filter((x) => x.c.from < win.b - 0.3 && x.c.to > win.a + 0.3 && !placed.has(x.n)) // 和这段有重叠就算（镜头开头那句会被 0.45 秒变形时间切掉一点）
    .sort((x, y) => Math.abs(x.c.from - mid) - Math.abs(y.c.from - mid));
  for (const x of cands) {
    const had = (cur.sheet.captions?.marks ?? []).find((y) => y.line === x.n);
    const guess = had ? null : markOf(caps, x.n - 1, [], []);
    if (!had && !guess?.key) continue;
    for (const role of [...new Set([...(guess && guess.role !== 'plain' ? [guess.role] : []), 'claim', 'quote', 'plain'])]) {
      const s2 = JSON.parse(JSON.stringify(cur.sheet));
      s2.captions = s2.captions ?? {};
      const ms = (s2.captions.marks = s2.captions.marks ?? []);
      const m = ms.find((y) => y.line === x.n);
      if (m) m.role = role;
      else {
        ms.push({line: x.n, key: guess.key, role});
        ms.sort((a, b) => a.line - b.line);
      }
      const r = check(s2);
      if (!r.plan || r.findings.some((f) => f.level === 'error')) continue;
      if (better(r.plan)) return {sheet: s2, plan: r.plan};
    }
  }
  return null;
};

// 超过 8 秒画面没变化（3628 那种没有人脸、全程全屏的片子最明显）：在那段里补一处字幕动效，画面变化的间隔缩短了才留
export const GAP_MAX = 8;
export const fillGap = (sheet, plan, caps, check) => {
  let cur = {sheet, plan};
  let n = 0;
  for (let round = 0; round < 4; round++) {
    const g = longestGap(cur.plan);
    if (g.d <= GAP_MAX) break;
    const next = fillWindow(cur, caps, check, g, (p) => longestGap(p).d < g.d - 1);
    if (!next) break;
    cur = next;
    n++;
  }
  return n ? {...cur, n} : null;
};

// 大卡片下面空太久：先在那段里补一处字幕动效（人物框不动，3630 的“我们这个是比较简单的”Claude 手做版就排了“简单”），
// 那一段空着的时间短了才留；补不上的再交给 fillEmpty 改全屏
export const fillEmptyMarks = (sheet, plan, caps, check) => {
  let cur = {sheet, plan};
  let n = 0;
  const total = (p) => emptyRuns(p).filter((r) => r.d >= 2).reduce((x, r) => x + r.d, 0);
  for (let round = 0; round < 6; round++) {
    const run = emptyRuns(cur.plan).find((r) => r.d >= EMPTY_MAX && !cur.tried?.has(Math.round(r.a * 10)));
    if (!run) break;
    const before = total(cur.plan);
    const longest = (p) => emptyRuns(p)[0]?.d ?? 0;
    const L0 = longest(cur.plan);
    // 空着的合计少了 1 秒以上，或者最长那段明显变短（6 秒拆成 2.9 + 1.8）都算变好；画面变化的最长间隔不能变差
    const next = fillWindow(cur, caps, check, run, (p) => (total(p) < before - 1 || longest(p) < L0 - 1) && longestGap(p).d <= Math.max(GAP_MAX, longestGap(cur.plan).d));
    if (next) {
      cur = {...next, tried: cur.tried};
      n++;
    } else cur = {...cur, tried: new Set([...(cur.tried ?? []), Math.round(run.a * 10)])};
  }
  return n ? {sheet: cur.sheet, plan: cur.plan, n} : null;
};

// 第 4 期“画面空”三步，draft 和回合协议共用：① 大卡片下面空着的地方补字幕动效 ② 还空着的改全屏 ③ 8 秒以上没变化的补一处。
// 每一步排得通、导演分不掉、确实变好了才留。返回 {sheet, plan, notes}，一步都没用上返回 null。
export const fillAll = (sheet, plan, caps, check) => {
  let cur = {sheet, plan};
  const notes = [];
  const score = (p) => scoreSheet(p, caps).total;
  const longest = (p) => emptyRuns(p)[0]?.d ?? 0;
  const fm = fillEmptyMarks(cur.sheet, cur.plan, caps, check);
  if (fm && score(fm.plan) >= score(cur.plan)) {
    cur = {sheet: fm.sheet, plan: fm.plan};
    notes.push(`大卡片下面空着的地方补了 ${fm.n} 处字幕动效`);
  }
  const fe = fillEmpty(cur.sheet, cur.plan, caps);
  if (fe) {
    const f2 = repair(fe.sheet, check);
    if (f2.plan && score(f2.plan) >= score(cur.plan) && longest(f2.plan) < longest(cur.plan)) {
      cur = {sheet: f2.sheet, plan: f2.plan};
      notes.push(`还空着的 ${fe.n} 段大卡片改成全屏`);
    }
  }
  const fg = fillGap(cur.sheet, cur.plan, caps, check);
  if (fg && score(fg.plan) >= score(cur.plan)) {
    cur = {sheet: fg.sheet, plan: fg.plan};
    notes.push(`画面久不变化的地方补了 ${fg.n} 处字幕动效`);
  }
  return notes.length ? {...cur, notes} : null;
};

export const scoreSheet = (plan, caps) => {
  const dur = plan.dur;
  // 最长“画面没变化”
  const gap = longestGap(plan);
  const talk = plan.blocks.filter((b) => b.type === 'talk');
  const talkSec = talk.reduce((s, b) => s + (b.t1 - b.t0), 0);
  const contentSec = dur - talkSec;
  const types = new Set(plan.blocks.map((b) => b.type));
  const hook = plan.fx.some((f) => f.at <= 3) || plan.blocks.some((b) => b.t0 > 0.2 && b.t0 <= 3) || plan.blocks[0].type !== 'talk';
  const parts = [
    ['字幕动效够不够密', 20, Math.min(1, plan.fx.length / Math.max(1, Math.ceil(talkSec / 8))), `${plan.fx.length} 处 / 讲话 ${Math.round(talkSec)} 秒`],
    ['画面多久变一次', 20, Math.max(0, Math.min(1, (16 - gap.d) / 8)), `最长 ${gap.d.toFixed(1)} 秒没变化（${gap.a.toFixed(0)}–${gap.b.toFixed(0)} 秒）`],
    // 第 4 期：大卡片下面空着的最长一段，3.5 秒以内满分，7 秒以上 0 分
    ...(() => {
      const runs = emptyRuns(plan);
      const L = runs[0]?.d ?? 0;
      const sum = runs.reduce((s, r) => s + r.d, 0);
      return [['画面空不空', 10, Math.max(0, Math.min(1, (7 - L) / (7 - EMPTY_MAX))), L ? `大卡片下面最长空 ${L.toFixed(1)} 秒（${runs[0].a.toFixed(0)}–${runs[0].b.toFixed(0)} 秒），合计 ${sum.toFixed(0)} 秒` : '大卡片下面一直有东西']];
    })(),
    ['有没有内容镜头', 20, Math.min(1, contentSec / (dur * 0.3)), `${Math.round(contentSec)} 秒 / 全片 ${Math.round(dur)} 秒；镜头种类 ${types.size} 种`],
    ['开头 3 秒有没有动作', 10, hook ? 1 : 0, hook ? '有' : '没有'],
    ['比喻有没有演出来', 10, plan.blocks.some((b) => b.type === 'scene') ? 1 : caps.some((c) => RE.metaphor.test(clean(c.text))) ? 0 : 0.7, plan.blocks.some((b) => b.type === 'scene') ? '有场景' : caps.some((c) => RE.metaphor.test(clean(c.text))) ? '口播里有比喻，没演' : '口播里没有比喻'],
    ['版式重不重复', 10, new Set(plan.fx.map((f) => f.layout)).size / Math.max(1, plan.fx.length), `${new Set(plan.fx.map((f) => f.layout)).size} 种版式 / ${plan.fx.length} 处`],
  ];
  const total = Math.round(parts.reduce((s, [, w, v]) => s + w * v, 0));
  const weak = parts.map(([name, w, v, why]) => ({name, lost: Math.round(w * (1 - v)), why})).filter((x) => x.lost >= 3).sort((a, b) => b.lost - a.lost).slice(0, 3);
  return {total, parts: parts.map(([name, w, v, why]) => ({name, got: Math.round(w * v), of: w, why})), weak};
};
