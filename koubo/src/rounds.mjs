// 回合协议（第 3 期，2026-11-14）：程序一次只发一张卡，模型只回一行 JSON。
//   卡的种类：改错字（字幕识别错的字）→ 标重点（圈每行的重点词）→ 选真画面（每样配哪段）→ 比喻场景（用不用对决、两头是谁）→ 改进回合（按导演分补最弱的一两处）
//   每张卡带程序的建议（模型不确定就照建议，结果不会比保底片差）和例题（Claude 在作者片子上做过的真实选择）。
//   当场验：格式不对、词不在原话里、选项越界 → 把原因写在卡的开头重发；同一张卡三次不过就用建议，记一笔，接着下一张。
//   改进回合：答完按导演分挑最弱的地方再发一两张；答完重新打分，分数掉了就撤回。
// 状态存在 projects/<片>/edit/rounds.json；片表、字幕都是边答边改（答一张写一次），中途断了接着 next 就行。
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {loadSheet} from './sheet-cmd.mjs';
import {RE, fillAll, scoreSheet} from './director.mjs';
import {caseFile, cutCase, describeClip, findCases, loadCases, buildCases} from './cases.mjs';
import {planFrom} from '../../rough-cut/src/judge.mjs';
import {dropSpan, loadRows, overlapLen} from './rough-rows.mjs';
import {checkRecheck, recheckRows, renderRecheck} from './recheck.mjs';
import {typoRefs, unsupportedAdds} from './typo-ref.mjs';
import {RC, projects} from './config.mjs';

const KOUBO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLES = JSON.parse(fs.readFileSync(path.join(KOUBO, 'library', '例题.json'), 'utf8'));
const GOLD_FILE = path.join(KOUBO, 'eval', 'marks', 'gold.json');
const STUDIO = path.resolve(KOUBO, '..');

const clean = (s) => String(s ?? '').replace(/[\s，。！？、；：,.!?;:…—“”"'（）()·]/g, '');
const WORDSEG = new Intl.Segmenter('zh', {granularity: 'word'});
const len = (s) => Array.from(clean(s)).length;
const overlap = (a, b) => {
  const B = new Set(Array.from(clean(b)));
  return [...new Set(Array.from(clean(a)))].filter((c) => B.has(c)).length;
};
const lev = (a, b) => {
  const A = Array.from(a);
  const B = Array.from(b);
  const d = Array.from({length: A.length + 1}, (_, i) => [i]);
  for (let j = 1; j <= B.length; j++) d[0][j] = j;
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
  return d[A.length][B.length];
};

// ── 状态 ──
const stateFile = (w) => path.join(w.edit, 'rounds.json');
const loadState = (w) => (fs.existsSync(stateFile(w)) ? JSON.parse(fs.readFileSync(stateFile(w), 'utf8')) : null);
const saveState = (w, st) => {
  fs.mkdirSync(w.edit, {recursive: true});
  fs.writeFileSync(stateFile(w), JSON.stringify(st, null, 1));
};
const sheetFile = (w) => path.join(w.film, 'film.json');
const capFile = (w) => path.join(w.film, 'captions.json');
const readSheet = (w) => JSON.parse(fs.readFileSync(sheetFile(w), 'utf8'));
const writeSheet = (w, s) => fs.writeFileSync(sheetFile(w), JSON.stringify(s, null, 1));
const readCaps = (w) => {
  const c = JSON.parse(fs.readFileSync(capFile(w), 'utf8'));
  return c.lines ?? c;
};

/** 片表现在的样子：校验结果 + 导演分 */
const look = async (o) => {
  const r = await loadSheet({w: o.w, app: o.app, slug: o.slug});
  if (!r || r.error) return {ok: false, why: r?.error ?? '没有片表'};
  const errs = (r.findings ?? []).filter((f) => f.level === 'error');
  return {ok: !!r.plan && !errs.length, errs, plan: r.plan, caps: r.caps, core: r.core, score: r.plan ? scoreSheet(r.plan, r.caps) : null, findings: r.findings ?? []};
};

/** 片表还是 koubo new 的骨架（或者没有）：先让程序排一版保底片 */
const ensureDraft = (o) => {
  let untouched = !fs.existsSync(sheetFile(o.w));
  if (!untouched) {
    const s = readSheet(o.w);
    untouched = (s.blocks ?? []).every((b) => b.type === 'talk') && !(s.fx ?? []).length && !(s.captions?.marks ?? []).length && (s.blocks ?? []).length <= 2;
  }
  if (!untouched) return null;
  return redraft(o, false);
};
const redraft = (o, keepMusic) => {
  const before = fs.existsSync(sheetFile(o.w)) ? readSheet(o.w) : null;
  const r = spawnSync(process.execPath, [path.join(KOUBO, 'koubo.mjs'), 'draft', '--project', o.project, '--slug', o.slug, '--force', ...(keepMusic ? ['--no-music'] : [])], {encoding: 'utf8'});
  if (r.status !== 0) return `保底片表没排出来：${(r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | ')}`;
  if (keepMusic && before?.music?.file) {
    const s = readSheet(o.w);
    s.music = {...s.music, file: before.music.file};
    writeSheet(o.w, s);
  }
  return null;
};

// 这几个字是不是按顺序取自原话（可以省字，不能添字、换顺序）——和内核 S07 同一条规矩
const inOrder = (t, text) => {
  const a = Array.from(clean(t));
  const b = Array.from(clean(text));
  let j = 0;
  for (const ch of b) if (ch === a[j]) j++;
  return a.length > 0 && j === a.length;
};

// 在第 startLine–endLine 行插一个镜头（比喻场景、清单卡），盖住的镜头让开：
// 整个被盖住的拿掉；开头被盖住的往后挪；讲话镜头把它包在中间的，后面接着讲、换个形状；
// 放真画面压到这一段的，这一段里的几样拿掉，前后的留着（后面的另起一段）
const lineNo = (at) => Number(String(at).match(/^\d+/)?.[0]);
const insertSpan = (s, plan, caps, startLine, endLine, block) => {
  const nb = [];
  for (const [bi, b] of s.blocks.entries()) {
    const pb = plan.blocks.find((x) => x.i === bi);
    if (!pb) continue;
    if (b.type === 'proof') {
      const before = (b.items ?? []).filter((it) => lineNo(it.at) < startLine);
      const after = (b.items ?? []).filter((it) => lineNo(it.at) > endLine);
      if (pb.l1 < startLine || pb.l0 > endLine) nb.push(b);
      else {
        if (before.length && pb.l0 < startLine) nb.push({...b, items: before});
        else if (pb.l0 < startLine) nb.push({type: 'talk', shape: 'card', ...(b.from ? {from: b.from} : {})});
        if (after.length) nb.push({...b, from: after[0].at, items: after});
      }
      continue;
    }
    if (pb.l0 >= startLine && pb.l1 <= endLine) continue; // 整个被盖住
    if (pb.l0 >= startLine && pb.l0 <= endLine) nb.push({...b, from: String(endLine + 1)}); // 开头被盖住：往后挪
    else {
      nb.push(b);
      if (pb.l0 < startLine && pb.l1 > endLine && b.type === 'talk') nb.push({type: 'talk', shape: b.shape === 'card' ? 'full' : 'card', from: String(endLine + 1)});
    }
  }
  const at = nb.findIndex((b, k) => k > 0 && lineNo(b.from) > startLine);
  nb.splice(at < 0 ? nb.length : at, 0, block);
  if (nb[0] && nb[0].from) delete nb[0].from;
  // 这一段里的行不要再挂手写字幕动效
  s.fx = (s.fx ?? []).filter((f) => f.line < startLine || f.line > endLine);
  const kept = nb.filter((b, k) => !(k > 0 && b.from && lineNo(b.from) > caps.length));
  // 往后挪的镜头和本来就从那一行开始的镜头撞在同一行：两个镜头同一刻开始，片表报错整张撤回（11-16 新原片“两大类人”清单卡）。
  // 留本来就在那儿的（后一个），挪过来的那个不要
  s.blocks = kept.filter((b, k) => !(k > 0 && b !== block && kept[k + 1] && b.from && kept[k + 1].from && lineNo(b.from) === lineNo(kept[k + 1].from)));
};

// 全片最多标几行重点：和内核的 X06 提醒（TYPESET.maxMarkShare = 0.66）用同一条线，卡上允许的检查就不报
const markCap = (n) => Math.max(3, Math.floor(n * 0.66));

// ── 粗剪卡（2026-11-14 一步出片）：还没剪的片（有 chunks.json + rough-cut.json、没有 aroll.mp4）先答这几张 ──
// 原片按停顿切开的一块块话列出来，程序先猜了删哪些（rough-cut judge），模型只改猜错的；答完程序自己剪、出字幕、排保底片
const ROUGH_CLI = path.resolve(KOUBO, '..', 'rough-cut', 'src', 'cli.mjs');
const ROUGH_RULES = JSON.parse(fs.readFileSync(path.resolve(KOUBO, '..', 'rough-cut', 'docs', '粗剪五类.json'), 'utf8'));
const roughFiles = (w) => ({chunks: path.join(w.edit, 'chunks.json'), plan: path.join(w.edit, 'rough-cut.json'), doubts: path.join(w.edit, 'rough-doubts.json')});
export const inRough = (w) => !fs.existsSync(path.join(w.pub, 'aroll.mp4')) && fs.existsSync(roughFiles(w).chunks) && fs.existsSync(roughFiles(w).plan);
const roughCtx = (w) => {
  const f = roughFiles(w);
  const chunks = JSON.parse(fs.readFileSync(f.chunks, 'utf8'));
  const plan = JSON.parse(fs.readFileSync(f.plan, 'utf8'));
  const doubts = fs.existsSync(f.doubts) ? JSON.parse(fs.readFileSync(f.doubts, 'utf8')) : [];
  return {chunks, plan, doubts};
};
// 列给模型看的块怎么排、哪些打 ★：src/rough-rows.mjs（开始答粗剪卡时排一次、存进 rounds.json，后面几张卡的块号不变）
// 每张最多 18 块，几张卡平均分（不出只有一两块的尾卡）
const makeRoughCards = (list) => {
  const out = [];
  const per = Math.ceil(list.length / Math.ceil(list.length / 18));
  for (let i = 0; i < list.length; i += per) out.push({kind: 'rough', nums: list.slice(i, i + per).map((_, k) => i + k + 1)});
  return out;
};
// 粗剪卡上的每一块：程序现在猜的删留（st）、为什么删（d0）、拿不准的原因（dz，有就打 ★）
// 程序判成“前一遍 / 没说完”的删法：定了，模型不能放回来
const lockedDrop = (d) => !!d && /留后面那遍/.test(d.why ?? '') && /程序猜/.test(d.why ?? '');
const roughRows = (card, list, plan, doubts) =>
  card.nums.map((n) => {
    const c = list[n - 1];
    const len0 = c.b - c.a;
    const cut = plan.drop.reduce((s, d) => s + overlapLen(c.a, c.b, d.src[0], d.src[1]), 0);
    return {
      n,
      c,
      st: cut >= len0 * 0.6 ? '删' : '留',
      d0: plan.drop.find((d) => overlapLen(c.a, c.b, d.src[0], d.src[1]) > 0.1),
      dz: c.hint ? {why: c.hint} : undefined,
    };
  });
// 例题：Claude 在别的片子上判过的剪辑单里“重说 / 没说完”的删法（同一条原片的不拿）
const roughExamples = (w, source) => {
  const root = path.resolve(w.edit, '..', '..'); // projects/
  const out = [];
  if (!fs.existsSync(root)) return out;
  for (const p of fs.readdirSync(root)) {
    const f = path.join(root, p, 'edit', 'rough-cut.json');
    if (!fs.existsSync(f) || p.startsWith('zz-')) continue;
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (!j.source || j.source === source) continue;
      for (const d of j.drop ?? []) if (/重说|没说完|未完成|留后面|保留后面/.test(d.why ?? '') && !/程序猜/.test(d.why) && !out.some((x) => x === d.why)) out.push(d.why);
    } catch {}
  }
  return out.slice(0, 3);
};
// 粗剪完：剪、出字幕（识别草稿直接当字幕，错字后面“改错字”卡会改）、片表骨架
const roughRun = (o, args) => spawnSync(process.execPath, [ROUGH_CLI, ...args, '--project', o.project, '--slug', o.slug], {encoding: 'utf8'});
const tail3 = (r) => (r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | ');
// 剪（可选）+ 重新识别、列可疑处清单
const cutAndVerify = (o, cut) => {
  for (const step of [...(cut ? [['cut']] : []), ['verify']]) {
    const r = roughRun(o, step);
    if (r.status !== 0) return `粗剪没跑完（${step.join(' ')}）：${tail3(r)}`;
  }
  return null;
};
// 可疑处清完以后：出字幕（rough-cut captions 自己还会再查一遍清单）
const finishRough = (o) => {
  const run = (args) => roughRun(o, args);
  {
    const r = run(['captions', '--draft']);
    if (r.status !== 0) return `字幕草稿没出来：${tail3(r)}`;
  }
  // 识别草稿直接当字幕（错字后面“改错字”卡改）；原来有 字幕.srt 的先留一份 .bak
  const src = path.join(o.w.source, '字幕-草稿.srt');
  const dst = path.join(o.w.source, '字幕.srt');
  if (!fs.existsSync(src)) return '字幕草稿没出来（source/字幕-草稿.srt）';
  if (fs.existsSync(dst)) fs.copyFileSync(dst, `${dst}.bak`);
  fs.copyFileSync(src, dst);
  const r = run(['captions']);
  if (r.status !== 0) return `字幕没出来：${(r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | ')}`;
  spawnSync(process.execPath, [path.join(KOUBO, 'koubo.mjs'), 'new', '--project', o.project, '--slug', o.slug], {encoding: 'utf8'});
  return null;
};

// ── 例题 ──
// 例题的原句出现在这条片里（就是这条片或它的拷贝）就不拿出来：不然模型照抄例题就答对了，测不出判断（11-14 验收时比喻卡就这样漏了答案）
// 原样出现算；识别稿和 Claude 当时的字幕差几个字（“我自己是自己配的一个模法” / “我自己配的一个魔法”）也算——
// 例句的两字词有七成半以上在这条片的字幕里出现过，就当是这条片（11-14 豆包验收时这样漏了两条；
// 六成会把同一个人别的片子里相近的句子也拦掉，例题就少了）
const bigrams = (s) => {
  const a = Array.from(clean(s).toLowerCase());
  const out = [];
  for (let i = 0; i + 1 < a.length; i++) out.push(a[i] + a[i + 1]);
  return out;
};
const notThisFilm = (caps, list, textOf) => {
  const all = clean(caps.map((c) => c.text).join('')).toLowerCase();
  const have = new Set(bigrams(all));
  const mine = (t) => {
    const c = clean(t).toLowerCase();
    if (c.length < 4) return false;
    if (all.includes(c)) return true;
    const bs = bigrams(c);
    return c.length >= 6 && bs.filter((b) => have.has(b)).length >= bs.length * 0.75;
  };
  return list.filter((e) => !String(textOf(e)).split(' / ').some(mine));
};
const exampleLine = (caps, kind, fmt) => {
  const ex = notThisFilm(caps, EXAMPLES[kind] ?? [], (e) => e.line ?? e.lines);
  if (!ex.length) return null;
  const made = ex.some((e) => e.made);
  return `例题${made ? '（带“编”的是编的例句，不是这条片）' : ''}：` + ex.map((e) => `${e.made ? '［编］' : ''}${fmt(e)}`).join('；');
};
// Claude 手做片里的真实选择（第 4 期，tools/harvest.mjs 生成）：标重点 + 选真画面
const HARVEST_FILE = path.join(KOUBO, 'library', '例题-Claude.json');
const harvest = () => (fs.existsSync(HARVEST_FILE) ? JSON.parse(fs.readFileSync(HARVEST_FILE, 'utf8')) : {marks: [], proof: []});
// 例题和卡上这几行像不像：和其中最像的一行比，按例题自己的长度折算（不然长句子总是赢）
const nearest = (pool, caps, lines, n) => {
  const rows = lines.map((k) => caps[k - 1]?.text ?? '').filter(Boolean);
  const sim = (e) => Math.max(0, ...rows.map((t) => overlap(e.text, t) / Math.max(4, len(e.text))));
  // 同一句、同一个答案（三条都标“Codex”）只留一条，例题要看出分寸，不是重复
  const seen = new Set();
  const fresh = (e) => {
    const ks = [`t:${clean(e.text)}`, `a:${clean(e.key ?? e.pick ?? '')}`];
    if (ks.some((k) => seen.has(k))) return false;
    ks.forEach((k) => seen.add(k));
    return true;
  };
  return pool
    .map((e) => ({...e, s: sim(e)}))
    .sort((a, b) => b.s - a.s)
    .filter(fresh)
    .slice(0, n);
};
// 和这条片出自同一条原片的片子（Claude 手剪的 ai-3630-finish 和答卡的 zz-db-3630 都是 IMG_3630.MOV）：它们的例题整片不发。
// 只看字幕像不像拦不干净——这条片的识别字幕和 Claude 当时改过的字幕能差好几个字（11-14 豆包重验时又漏了两条）
const rawOf = (root, slug) => {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(root, slug, 'edit', 'rough-cut.json'), 'utf8'));
    return path.basename(String(p.source ?? '')).toLowerCase() || null;
  } catch {
    return null;
  }
};
const sameRaw = (w) => {
  const out = new Set();
  if (!w?.edit) return out;
  const root = path.resolve(w.edit, '..', '..');
  const mine = rawOf(root, path.basename(path.dirname(w.edit)));
  if (!mine || !fs.existsSync(root)) return out;
  for (const d of fs.readdirSync(root)) if (rawOf(root, d) === mine) out.add(d);
  return out;
};
const goldExamples = (caps, lines, w) => {
  const gold = fs.existsSync(GOLD_FILE) ? JSON.parse(fs.readFileSync(GOLD_FILE, 'utf8')) : {};
  const skip = sameRaw(w);
  const pool = [];
  for (const [id, g] of Object.entries(gold)) {
    if (id.startsWith('_') || (!g.captions && !g.lines) || skip.has(id) || [...skip].some((s) => g.captions?.includes(`/${s}/`))) continue;
    // 字幕可以直接写在标准答案里（g.lines，开源版这样带），否则读那条片的 captions.json；片子不在了就跳过（2026-12-03）
    const capFile = g.captions ? path.join(STUDIO, g.captions) : null;
    if (!g.lines && !fs.existsSync(capFile)) continue;
    const gc = g.lines ?? JSON.parse(fs.readFileSync(capFile, 'utf8'));
    const gl = gc.lines ?? gc;
    if (clean(gl[0]?.text) === clean(caps[0]?.text)) continue; // 就是这条片（或它的拷贝）：不拿它自己的答案当例题
    for (const m of g.gold ?? []) if (gl[m.line - 1]) pool.push({text: gl[m.line - 1].text, key: m.keys?.[0] ?? '-'});
  }
  for (const m of harvest().marks ?? []) if (!skip.has(m.film)) pool.push({text: m.text, key: m.key});
  // 和这一批句子最像的三句；原句出现在本片里的不发（免得把答案直接给出去）
  return nearest(notThisFilm(caps, pool, (e) => e.text), caps, lines, 3);
};
// 选真画面的例题：Claude 在手做片里“这一句放了什么”挑最像的两条，再加上例题库里的“不配”和编的例句
const proofExamples = (caps, lines, w) => {
  const skip = sameRaw(w);
  const real = nearest(notThisFilm(caps, (harvest().proof ?? []).filter((p) => !skip.has(p.film)).map((p) => ({...p, line: p.text})), (e) => e.text), caps, lines, 2);
  const lib = notThisFilm(caps, EXAMPLES.proof ?? [], (e) => e.line).filter((e) => e.pick === '不配' || e.made);
  const all = [...real.map((e) => ({line: e.text, pick: e.pick, why: 'Claude 做片时的选择'})), ...lib];
  if (!all.length) return null;
  return `例题${all.some((e) => e.made) ? '（带“编”的是编的例句）' : ''}：` + all.map((e) => `${e.made ? '［编］' : ''}“${e.line}” → ${e.pick === '不配' ? '不配' : `“${e.pick}”`}（${e.why}）`).join('；');
};

// ── 出卡 ──
const MUST = (t) => RE.number.test(t) || RE.question.test(t) || RE.emotion.test(t) || /不是.+是|从.{1,6}到|变成/.test(t);

// 行号 1..n 平均分成每张最多 size 行的几张卡（不剩一张只有一两行的尾巴卡：49 行按 16 切会剩 1 行，11-15 新原片发了两张单行卡）
const evenSplit = (n, size) => {
  const k = Math.max(1, Math.ceil(n / size));
  return Array.from({length: k}, (_, c) => {
    const [a, b] = [Math.round((c * n) / k), Math.round(((c + 1) * n) / k)];
    return Array.from({length: b - a}, (_, j) => a + j + 1);
  }).filter((x) => x.length);
};
const makeTypoCards = (caps) => evenSplit(caps.length, 16).map((lines) => ({kind: 'typo', lines}));
const makeMainCards = (sheet, caps, plan) => {
  const out = evenSplit(caps.length, 12).map((lines) => ({kind: 'marks', lines}));
  (sheet.blocks ?? []).forEach((b, bi) => {
    if (b.type === 'proof' && (b.items ?? []).length) out.push({kind: 'proof', block: bi});
  });
  // 比喻：像比喻的句子，而且这一段现在还是讲话（已经有场景的不再问）；全片最多问两处
  const hasScene = (sheet.blocks ?? []).some((b) => b.type === 'scene');
  if (!hasScene) {
    caps.forEach((c, i) => {
      if (out.filter((x) => x.kind === 'scene').length >= 2 || !RE.metaphor.test(clean(c.text))) return;
      const host = plan?.blocks.find((b) => i + 1 >= b.l0 && i + 1 <= b.l1);
      if (host && host.type !== 'talk') return;
      out.push({kind: 'scene', line: i + 1});
    });
  }
  // 清单：“几件事 / 几样 / 学到的 / 有这些”这句之后逐条列的（下一句、以“第一 / 还有 / 以及 / 包括……”开头的），
  // 问要不要排成清单卡（2026-11-14 抽帧对比：Claude 手做版这种地方做清单卡，程序只排字）。全片最多问两处；这段里已经有场景、并列几样的不问
  // “两大类人 / 三种 / 几点 / 三个原因”也是要逐条讲的预告（11-15 新原片“两大类人：第一个… 第二个…”没问）
  const ANNOUNCE = /几件事|几样|几个方面|这么几|以下|学到的|做了这些|有这些|[两三四五六几]大?类|[两三四五六几]种[人方东事]|[两三四五六几]个(?:方面|原因|关键|坑|步骤|阶段|要点)|[两三四五六几]点(?!钟|半|多)/;
  const ITEMS = /^(第[一二三四五六]|首先|其次|还有|另外|以及|包括|包含|并且|搞|怎么去?)/;
  caps.forEach((c, i) => {
    if (out.filter((x) => x.kind === 'slots').length >= 2 || !ANNOUNCE.test(clean(c.text)) || c.from < 2) return;
    let end = i;
    for (let k = i + 1; k <= Math.min(caps.length - 1, i + 7); k++) {
      if (k === i + 1 || ITEMS.test(clean(caps[k].text))) end = k;
      else if (k - end > 2) break; // 两条之间可以夹两句补充（“第一个是skill / 写脚本的skill / 我全都有整套的 / 包括复刻爆款”）
    }
    if (end - i < 2 || caps[end].to - c.from < 3) return;
    const hosts = (plan?.blocks ?? []).filter((b) => b.l1 >= i + 1 && b.l0 <= end + 1);
    if (hosts.some((b) => b.type !== 'talk' && b.type !== 'proof')) return;
    const proofTags = hosts.filter((b) => b.type === 'proof').flatMap((b) => (b.p.items ?? []).filter((it) => lineNo(it.at) >= i + 1 && lineNo(it.at) <= end + 1).map((it) => it.tag));
    out.push({kind: 'slots', from: i + 1, to: end + 1, proof: proofTags});
  });
  // 2026-12-01 竖版新模板接片表：一口气几个数（CK08b 数字卡叠）、两个数一比（CK06c 上下对比巨数）、一段有起伏的经过（CK98 事件时间线卡）。
  // 都要判断（数配哪个名字、谁跟谁比、好事坏事），程序不自动排、发卡问；每种全片最多问一处，这段已经是内容镜头（放真画面除外）的不问，几种卡不问同一段
  // 保留原画（录屏 / 拍屏）的片子只能 talk/full，内容镜头插不进去（内核 S29），不问
  if (sheet.media?.preserveSource) return out;
  const asked = [];
  const freeSpan = (a, z) => !asked.some(([x, y]) => x <= z && a <= y) && !(plan?.blocks ?? []).some((b) => b.l1 >= a && b.l0 <= z && b.type !== 'talk' && b.type !== 'proof');
  const dig = (t) => (clean(t).match(DIG_ALL) ?? []).length;
  // 两个数一比：以前 / 现在、上一代 / 新版、砍到、是……的几倍；往前 4 行、往后 2 行里至少两个阿拉伯数字
  // （“是他的 20 倍”这种结论句常在最后，比的两头在前面几行：“对手一天只发一条 / 我们一天做 10 个号 / … / 20 条视频”）
  for (let i = 0; i < caps.length; i++) {
    if (!VS_RE.test(clean(caps[i].text)) || caps[i].from < 2) continue;
    const a = Math.max(0, i - 4);
    const z = Math.min(caps.length - 1, i + 2);
    let n = 0;
    for (let k = a; k <= z; k++) n += dig(caps[k].text);
    if (n < 2 || !freeSpan(a + 1, z + 1)) continue;
    out.push({kind: 'versus', from: a + 1, to: z + 1});
    asked.push([a + 1, z + 1]);
    break;
  }
  // 一口气几个数：连着 4 行里至少两行带“数字 + 单位”
  for (let i = 0; i < caps.length; i++) {
    if (!dig(caps[i].text) || caps[i].from < 2) continue;
    const hits = [i];
    for (let k = i + 1; k <= Math.min(caps.length - 1, i + 3); k++) if (dig(caps[k].text)) hits.push(k);
    const z = hits[hits.length - 1];
    if (hits.length < 2 || caps[z].to - caps[i].from < 2 || !freeSpan(i + 1, z + 1)) continue;
    out.push({kind: 'stats', from: i + 1, to: z + 1});
    asked.push([i + 1, z + 1]);
    break;
  }
  // 一段有起伏的经过：8 行里至少两行以“本来 / 后来 / 最后 / 结果 / 几号”开头
  for (let i = 0; i < caps.length; i++) {
    if (!STAGE_RE.test(clean(caps[i].text)) || caps[i].from < 2) continue;
    const hits = [i];
    for (let k = i + 1; k <= Math.min(caps.length - 1, i + 7) && hits.length < 3; k++) if (STAGE_RE.test(clean(caps[k].text))) hits.push(k);
    const z = Math.min(caps.length - 1, hits[hits.length - 1] + 1);
    if (hits.length < 2 || caps[z].to - caps[i].from < 3.5 || !freeSpan(i + 1, z + 1)) continue;
    out.push({kind: 'timeline', from: i + 1, to: z + 1});
    asked.push([i + 1, z + 1]);
    break;
  }
  return out;
};
// 日子（几月几号）不算“数”，那是时间线的事
const DIG_ALL = /\d+(?:\.\d+)?(?:%|个月|个|条|单|倍|年|天|块|元|美元|美金|万亿|万|亿|w|W|分钟|分|折|次|家|步|人|岁|公里|秒|小时)/g;
const VS_RE = /以前|原来|之前|过去|上一代|老版|砍到|降到|涨到|翻了|是.{0,6}的.{0,4}倍/;
const STAGE_RE = /^(?:在|到了|从|等到)?(本来|原来|一开始|刚开始|后来|接着|最后|结果|到最后|当时|那天|第二天|第二年|\d{2,4}年|\d{1,2}月|\d{1,2}[日号])/;
/** 模型爱在英文词两边加空格（“统筹 AI 做产品”），原话里没有：汉字挨着的空格去掉 */
const tightText = (x) => String(x ?? '').trim().replace(/(?<=\p{Script=Han})\s+|\s+(?=\p{Script=Han})/gu, '');
/** 这一行里说到这个词的时刻：词在这一行里连着就对到这个词，不连着就对到这一行开头 */
const anchorIn = (caps, k, t) => (clean(caps[k - 1].text).includes(clean(t)) && clean(t) ? `${k}:${clean(t)}` : String(k));
/** 镜头至少 minSec 秒：从 endLine 往后吃到够长 */
const stretch = (caps, startLine, endLine, minSec) => {
  let e = endLine;
  while (e < caps.length && caps[e].from - caps[startLine - 1].from < minSec) e++;
  return e;
};
/** 卡里的“数”：数字原样；“7–9”这种写成字符串（≤6 个字）。返回 {value} / {show} / null */
const numOf = (v) => (typeof v === 'number' && Number.isFinite(v) ? {value: v} : typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? {value: Number(v.trim())} : typeof v === 'string' && v.trim() && len(v) <= 6 ? {show: v.trim()} : null);
const makeImproveCards = (look0) => {
  const out = [];
  const {plan, caps, score} = look0;
  if (!plan || !score) return out;
  const weak = new Set(score.weak.map((x) => x.name));
  const marked = new Set((plan.marks ?? []).map((m) => m.line + 1));
  const fxLines = new Set(plan.fx.flatMap((f) => f.lines.map((n) => n + 1)));
  if (weak.has('画面多久变一次') || weak.has('字幕动效够不够密')) {
    // 最长一段没有任何变化的讲话
    const events = [0, ...plan.blocks.map((b) => b.t0), ...plan.blocks.flatMap((b) => (b.p.items ?? []).map((it) => it.at)), ...plan.fx.flatMap((f) => [f.at, f.t2])].sort((a, b) => a - b);
    let gap = {d: 0, a: 0, b: 0};
    for (let i = 1; i <= events.length; i++) {
      const a = events[i - 1];
      const b = i < events.length ? events[i] : plan.dur;
      if (b - a > gap.d) gap = {d: b - a, a, b};
    }
    const lines = caps.map((c, i) => ({c, n: i + 1})).filter(({c, n}) => c.from >= gap.a - 0.1 && c.from < gap.b && !fxLines.has(n)).map(({n}) => n);
    if (gap.d >= 8 && lines.length) out.push({kind: 'improve', why: `${gap.a.toFixed(0)}–${gap.b.toFixed(0)} 秒画面一直没变（${gap.d.toFixed(0)} 秒）`, lines: lines.slice(0, 8)});
  }
  if (weak.has('开头 3 秒有没有动作') && !marked.has(1)) out.push({kind: 'improve', why: '开头 3 秒没有动作，第一句要有一个重点词', lines: [1, 2].filter((n) => caps[n - 1])});
  return out.slice(0, 2);
};

// ── 画卡 ──
const head = (st, card, kindName) => `【第 ${st.done + 1} 张 / 共约 ${st.total} 张 · ${kindName}】`;
const tail = (via, o) =>
  via === 'mcp'
    ? '只回一行 JSON，用 koubo_answer 交（answer 填这行 JSON）。'
    : via === 'page'
      ? '只回卡上要的那一行 JSON，前后不要写解释。'
      : `只回一行 JSON。交答案：node ${path.join(KOUBO, 'koubo.mjs').replace(/\\/g, '/')} answer --project ${o.project} --slug ${o.slug} '<这行 JSON>'`;

const proofCands = (lib, caps, it) => {
  const n = Number(String(it.at).match(/^\d+/)?.[0]);
  const text = caps[n - 1]?.text ?? '';
  const cands = findCases(lib, it.tag, text, 4);
  const cur = cands.find((c) => caseFile(c) === it.clip) ?? {label: describeClip(lib, it.clip) ?? `现在配的这段（${it.tag}）`, id: '__cur'};
  return {n, text, opts: [cur, ...cands.filter((c) => c !== cur && c.id !== cur.id)].slice(0, 3)};
};

const render = (st, o, ctx) => {
  const card = st.cards[st.i];
  const {caps, sheet, lib} = ctx;
  const L = [];
  const kindName = {rough: '粗剪：删哪几块', recheck: '剪后复查：还有没有重复', typo: '改错字', marks: '标重点', proof: '选真画面', scene: '比喻要不要演出来', slots: '要不要排成清单卡', stats: '要不要排成数字卡', versus: '要不要排成上下对比', timeline: '要不要排成时间线', improve: '补一处'}[card.kind];
  L.push(head(st, card, kindName));
  if (st.lastError) L.push(`上次的回答不行：${st.lastError}（第 ${st.strikes} 次，三次不过就用程序建议）`);
  if (card.kind === 'typo') {
    const refs = typoRefs(ctx.w, caps);
    L.push('要做的事：下面是这条片的字幕（语音识别出来的）。只找“识别错的字”和“识别漏掉的字”：英文词听成了中文、同音字写错、句子里明显少了一两个字；说法口语、啰嗦都不改。');
    if (card.lines.some((n) => refs.get(n)?.show)) L.push('有的行后面附了“原片：……”，是原片那一遍识别（只附和字幕不一样的行），【】里是字幕里没有的字。字幕读着少了这个字（比如“大家可以关注一下”少了“我”）就补上；原片多出来的“的、了、啊”、字幕已经读得通的，不补。原片识别也会错，两边对着看，哪边对用哪边。没附“原片”的行（原片那一遍也没认清）一样要逐行读、照样找错字。');
    for (const n of card.lines) L.push(`${n}｜${caps[n - 1].text}${refs.get(n)?.show ? `　← 原片：${refs.get(n).show}` : ''}`);
    L.push('程序建议：{}（都不改）');
    const exT = exampleLine(caps, 'typo', (e) => `“${e.line}” → ${e.answer === '不改' ? '不改' : `“${e.answer}”`}（${e.why}）`);
    if (exT) L.push(exT);
    L.push('回法：要改的行写 {"行号": "改好的整行"}，比如 {"12": "我用Codex写脚本"}；都不用改回 {}。一行最多改几个字，不能改说法；补字只能补“原片”里有的字。');
  } else if (card.kind === 'marks') {
    const marks = new Map((sheet.captions?.marks ?? []).map((m) => [m.line, m]));
    L.push('要做的事：给每行字幕挑“重点词”——观众听完这一句要记住的那几个字（东西的名字、数字、结论）。程序会把重点词放大、换颜色、配动画。');
    L.push(`★ 是程序觉得一定要标的（数字、问句、对比、情绪）。全片现在标了 ${marks.size} / ${caps.length} 行，最多 ${markCap(caps.length)} 行。`);
    // 推镜（11-23）：程序按重点词挑句子，在重点词那一帧人物突然拉近、说完拉回，带音效
    const punched = new Set((ctx.plan?.punches ?? []).map((p) => p.line + 1));
    if (card.lines.some((n) => punched.has(n))) L.push('带 🎯 的行会在重点词说出口那一帧推近镜头（人物突然拉近 + 音效，说完拉回）：重点词标得准，推近就落得准；改了重点词，推近跟着挪。');
    for (const n of card.lines) {
      const m = marks.get(n);
      L.push(`${MUST(clean(caps[n - 1].text)) ? '★' : ' '}${n}｜${caps[n - 1].text}　→ 程序标的：${m ? `“${m.key}”` : '无'}${punched.has(n) ? '　🎯' : ''}`);
    }
    L.push('程序建议：{}（都照程序标的）');
    const ex = goldExamples(caps, card.lines, o.w);
    if (ex.length) L.push('例题（Claude 在别的片子上标的）：' + ex.map((e) => `“${e.text}” → ${e.key === '-' ? '不标' : `“${e.key}”`}`).join('；'));
    L.push('回法：只写要改的行：{"行号": "重点词"}；不要标的写 "-"。比如 {"25": "80分", "26": "-"}。重点词必须是这一行里连着的原字，2–5 个字最好，不要标“可以、就是、这个”。全片标一半左右的行。');
  } else if (card.kind === 'proof') {
    const b = sheet.blocks[card.block];
    L.push('要做的事：口播讲到“做了什么 / 能做什么”，程序从你做过的成片和截图里配了真画面。看每一样配得对不对。');
    L.push('按意思配，不按字面：画面要演的是这句话说的那件事；候选只是和这句话沾了同一个词（比如都有“电脑”），说的不是一回事，就不要换过去。拿不准就用现在的。');
    for (const it of b.items) {
      const {n, text, opts} = proofCands(lib, caps, it);
      L.push(`第 ${n} 行“${text}”（章节签：${it.tag}）`);
      opts.forEach((c, k) => L.push(`   ${k + 1}. ${k === 0 ? '［现在］' : ''}${c.label}`));
      L.push('   0. 不配画面（这一句不配真画面）');
    }
    L.push('程序建议：{}（都用现在的）');
    const exP = proofExamples(caps, b.items.map((it) => proofCands(lib, caps, it).n), o.w);
    if (exP) L.push(exP);
    L.push('回法：只写要换的行：{"行号": 选项号}，比如 {"9": 2, "26": 0}；都对就回 {}。');
  } else if (card.kind === 'scene') {
    const n = card.line;
    const span = [n, n + 1, n + 2].filter((k) => caps[k - 1]);
    L.push('要做的事：这几句像在打比方。库里有一个现成的动画场景“对决”：左边的人拿冷兵器冲上去，被右边拿枪的打倒，两人头上各有一个词签——讲“旧办法打不过新办法”时用，词签写这几句原话里的旧办法和新办法。');
    for (const k of span) L.push(`${k}｜${caps[k - 1].text}`);
    L.push('程序建议：{"用": false}');
    const exS = exampleLine(caps, 'scene', (e) => `“${e.lines}” → ${JSON.stringify(e.answer)}（${e.why}）`);
    if (exS) L.push(exS);
    L.push('回法：不用回 {"用": false}；用的话回 {"用": true, "左": "旧办法那个词", "右": "新办法那个词"}，两个词都要从上面几句原话里原样抄。');
  } else if (card.kind === 'recheck') {
    L.push(...renderRecheck(st.recheck, card.round));
  } else if (card.kind === 'rough') {
    const {plan, doubts} = roughCtx(o.w);
    const rows = roughRows(card, st.rough, plan, doubts);
    const stars = rows.filter((r) => r.dz).map((r) => r.n);
    L.push('要做的事：下面是原片按停顿切开的一块块话（语音识别的字可能有错，看意思就行）。程序先猜了哪些删，你只改它猜错的。从头到尾连着读一遍，这几种要删（和 Claude 剪作者片子的规矩一样）：');
    // 删哪五类、留什么：唯一出处 rough-cut/docs/粗剪五类.json（取舍规则.md 里的表也从它生成）；例句是编的
    ROUGH_RULES['五类'].forEach((r, k) => L.push(`${'①②③④⑤⑥⑦⑧'[k]} ${r['名']}：${r['怎么认']}${r['例'] ? `（［编］${r['例']}）` : ''} → ${r['怎么办']}`));
    L.push(`留：${ROUGH_RULES['留']}${stars.length ? '' : '带 ★ 的是程序拿不准的，重点看。'}`);
    // 11-14 豆包验收：“拿不准就照建议”时弱模型整张卡回 {}，粗剪停在程序猜的水平——★ 的块不给建议，必须表态
    if (stars.length) L.push(`· 带 ★ 的块（第 ${stars.join('、')} 块）程序拿不准，每一块都要你表态：写进“删”或者“留”。把它和前后几块连起来读：连起来是一句通顺的话就留；说了一半就换了说法、或者后面又重说了一遍，就删。`);
    const fixed = rows.filter((r) => r.st === '删' && lockedDrop(r.d0)).map((r) => r.n);
    if (fixed.length) L.push(`· 第 ${fixed.join('、')} 块是程序判的“前一遍 / 没说完”（后面完整说过了），已经定了删，不要写进“留”，写了也不算。`);
    for (const r of rows) {
      // 程序为什么删：只留“——”前面那半句，太长截断
      const why = r.d0 ? r.d0.why.replace(/（程序猜）/g, '').split('；')[0].split('——')[0] : '';
      L.push(`${r.n}｜［${r.st}］${r.dz ? '★' : ''}${r.c.text}${r.st === '删' && why ? `（${Array.from(why).length > 36 ? `${Array.from(why).slice(0, 36).join('')}…` : why}）` : ''}${r.dz ? `（拿不准：${r.dz.why}）` : ''}`);
    }
    L.push(stars.length ? '程序建议：★ 的块没有建议，要你自己判断；没带 ★ 的块照程序猜的' : '程序建议：{}（照程序猜的）');
    const ex = roughExamples(o.w, plan.source);
    if (ex.length) L.push('例题（Claude 在别的片子上删的）：' + ex.map((x) => `“${x}”`).join('；'));
    if (stars.length) L.push('★ 的例题（都是编的例句，不是这条片）：［编］“3｜我们去 / 4｜★买了 / 5｜我们去超市买了牛奶” → 第 4 块删（说了一半，第 5 块完整重说了）；［编］“7｜这个效果是 / 8｜★非常 / 9｜好的” → 第 8 块留（7、8、9 连起来是一句话）');
    L.push(
      stars.length
        ? `回法：{"删": [要删的块号], "留": [要留的块号]}——★ 的第 ${stars.join('、')} 块每块都要写进其中一边；没带 ★ 的块只写程序猜错的（“删”是程序留着、你觉得该删的，“留”是程序删了、你觉得该留的）。`
        : '回法：只写要改的块号：{"删": [5, 6], "留": [12]}——“删”是程序留着、你觉得该删的；“留”是程序删了、你觉得该留的。都同意回 {}。',
    );
  } else if (card.kind === 'slots') {
    L.push('要做的事：这几句像是在一条条列东西。可以排成“清单卡”：一张竖卡，标题在上，说到哪条亮哪条，观众一眼看清一共几样。');
    if (card.proof?.length) L.push(`注意：这几句现在放的是真画面（${card.proof.join(' / ')}）。改成清单卡，这几句的真画面就不放了。每样都有做出来的东西可看时真画面更好；只是概念、或者列的是一个个名字时清单卡更好。`);
    for (let k = card.from; k <= card.to; k++) L.push(`${k}｜${caps[k - 1].text}`);
    L.push('程序建议：{"用": false}');
    L.push('例题（都是编的例句，不是这条片）：［编］“我踩过三个坑 / 第一个是不看合同 / 第二个是不留发票 / 还有就是不签字” → {"用": true, "标题": "三个坑", "几条": ["不看合同", "不留发票", "不签字"]}（明明白白在列三条，每条都是原话里的字）；［编］“我这半年学到的 / 主要是心态变了 / 人也踏实了” → {"用": false}（是在讲感受，不是一条条列东西）');
    L.push('回法：不用回 {"用": false}；用的话回 {"用": true, "标题": "≤6 个字", "几条": ["每条≤7 个字", …]}，2–4 条、按说的顺序；标题和每条都从上面几句原话里抄（可以省字，不能添字、换顺序）。');
  } else if (card.kind === 'stats') {
    L.push('要做的事：这几句一口气说了好几个数。可以排成“数字卡叠”：说到一个数落下一张卡（小标题 + 数字滚上来），前面的往上缩成一行，人物缩成右上圆头像。数要真实、是这几句里说的。');
    for (let k = card.from; k <= card.to; k++) L.push(`${k}｜${caps[k - 1].text}`);
    L.push('程序建议：{"用": false}');
    L.push('例题（都是编的例句，不是这条片）：［编］“5｜上个月投了 3000 块 / 6｜来了 40 个客人 / 7｜成交了 12 单” → {"用": true, "几个数": [{"行": 6, "名": "来了客人", "数": 40, "单位": "个"}, {"行": 7, "名": "成交", "数": 12, "单位": "单"}]}');
    L.push('回法：不用回 {"用": false}；用的话回 {"用": true, "几个数": [{"行": 行号, "名": "≤8 个字，从那一行原话抄", "数": 数字, "单位": "≤4 个字"}, …]}，2–4 个、按说的顺序；不是一个数的（“7 到 9 单”）把 "数" 写成字符串 "7–9"。');
  } else if (card.kind === 'versus') {
    L.push('要做的事：这几句拿两个数在比（以前 / 现在、上一代 / 新版、A 是 B 的几倍）。可以排成“上下对比巨数”：上面一张出第一个数，中间 VS，下面一张数字滚上来、数完变亮，下面还能压一句结论。人物缩成右上圆头像。');
    for (let k = card.from; k <= card.to; k++) L.push(`${k}｜${caps[k - 1].text}`);
    L.push('程序建议：{"用": false}');
    L.push('例题（都是编的例句，不是这条片）：［编］“3｜以前剪一条要 2 天 / 4｜现在 20 分钟就出来了” → {"用": true, "上": {"行": 3, "名": "以前剪一条", "数": 2, "单位": "天"}, "下": {"行": 4, "名": "现在", "数": 20, "单位": "分钟"}, "结论": "20分钟就出来"}');
    L.push('回法：不用回 {"用": false}；用的话回 {"用": true, "上": {"行", "名", "数", "单位"}, "下": {"行", "名", "数", "单位"}, "结论": "≤10 个字（可不写）"}；“名”从那一行原话抄（≤8 个字），“结论”从这几句原话抄。');
  } else if (card.kind === 'timeline') {
    L.push('要做的事：这几句在讲一段有起伏的经过（本来 / 后来 / 最后，或者几个日子）。可以排成“事件时间线卡”：竖着摆 2–3 个箭头格，讲到哪段落哪一格（上面一个日期或阶段签 + 一句话），好事金色、坏事红色、转折青色。人物缩成右上圆头像。');
    for (let k = card.from; k <= card.to; k++) L.push(`${k}｜${caps[k - 1].text}`);
    L.push('程序建议：{"用": false}');
    L.push('例题（都是编的例句，不是这条片）：［编］“2｜本来想多赚点 / 3｜后来店租涨了 / 4｜最后只能关门” → {"用": true, "几段": [{"行": 2, "签": "本来", "事": "想多赚点", "好坏": "转折"}, {"行": 3, "签": "后来", "事": "店租涨了", "好坏": "坏"}, {"行": 4, "签": "最后", "事": "只能关门", "好坏": "坏"}]}');
    L.push('回法：不用回 {"用": false}；用的话回 {"用": true, "标题": "≤8 个字（可不写）", "几段": [{"行": 行号, "签": "≤6 个字", "事": "≤9 个字", "好坏": "好 / 坏 / 转折"}, …]}，2–3 段、按说的顺序；“签”和“事”都从那一行原话抄。');
  } else if (card.kind === 'improve') {
    L.push(`要做的事：程序打分发现：${card.why}。从下面几行里挑一行，给它标一个重点词（程序会把它排成大字），让这段画面动一下。`);
    for (const n of card.lines) L.push(`${n}｜${caps[n - 1].text}`);
    L.push('程序建议：{"跳过": true}');
    L.push('回法：{"行号": "重点词"}，只挑一行；觉得都不值得标就回 {"跳过": true}。');
  }
  L.push(tail(o.via, o));
  return L.join('\n');
};

// ── 解析、验、改 ──
export const parseAnswer = (raw) => {
  if (raw && typeof raw === 'object') return raw;
  let s = String(raw ?? '').trim();
  s = s.replace(/[“”]/g, '"').replace(/：/g, ':').replace(/，/g, ',');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b < a) return {error: '没找到 JSON（要用 { } 包起来）'};
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch (e) {
    return looseAnswer(s.slice(a + 1, b)) ?? {error: `JSON 写错了：${e.message}`};
  }
};

// Windows PowerShell 5.1 和 cmd 传参会吃掉 JSON 里的双引号：{"25": "80分"} 到程序里变成 {25: 80分}。
// 卡上的回法都是一层 {键: 值}，键只有行号、用、左、右、跳过，所以按“逗号 + 键 + 冒号”切开读回来。
const LOOSE_KEY = /(^|,)\s*["']?(\d+|用|左|右|跳过|删|留|标题|几条)["']?\s*:/g;
// 列表值（{删: [5, 6]}、{几条: [不看合同, 不留发票]}）：先当 JSON 读，读不了按逗号拆
const looseList = (v) => {
  try {
    return JSON.parse(v);
  } catch {
    return v
      .slice(1, -1)
      .split(/[,，]/)
      .map((x) => x.trim().replace(/^["']|["']$/g, '').trim())
      .filter(Boolean)
      .map((x) => (/^\d+$/.test(x) ? Number(x) : x));
  }
};
const looseAnswer = (inner) => {
  const hits = [...inner.matchAll(LOOSE_KEY)];
  if (!hits.length) return inner.trim() ? null : {};
  if (inner.slice(0, hits[0].index).trim()) return null;
  const out = {};
  hits.forEach((m, i) => {
    const end = i + 1 < hits.length ? hits[i + 1].index : inner.length;
    const raw = inner.slice(m.index + m[0].length, end).trim();
    if (/^\[.*\]$/s.test(raw)) {
      out[m[2]] = looseList(raw);
      return;
    }
    const v = raw.replace(/^["']|["']$/g, '').trim();
    out[m[2]] = v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : v;
  });
  return out;
};

/** 返回 {error} 或 {apply: () => note} */
const check = (card, ans, ctx) => {
  const {caps, sheet, core, lib} = ctx;
  if (ans.error) return {error: ans.error};
  const entries = Object.entries(ans);
  if (card.kind === 'typo') {
    let refs = null;
    for (const [k, v] of entries) {
      const n = Number(k);
      if (!card.lines.includes(n)) return {error: `第 ${k} 行不在这张卡里`};
      if (typeof v !== 'string' || !v.trim()) return {error: `第 ${k} 行要写成改好的整行文字`};
      const a = clean(caps[n - 1].text);
      const b = clean(v);
      if (a === b) continue;
      // 一个英文词、一串数字算一个字：“评论区Code666” → “评论区扣个666”是把一个听错的词换回来，不是改了 4 个字
      // （2026-11-15 豆包验收：这样被打回两次，它干脆不改了，字幕留着“Code666”）
      const tok = (s) => s.match(/[A-Za-z]+|[0-9]+|[\s\S]/gu) ?? [];
      const d = lev(tok(a), tok(b));
      refs ??= typoRefs(ctx.w, caps);
      // 改成和“原片”那一遍识别一模一样的，有依据，不限改动量（11-16 3632“自己用AI自己的月”→原片“这几个月”改了 3 个字被打回）
      const asRef = refs.get(n)?.show && clean(refs.get(n).show.replace(/[【】]/g, '')).toLowerCase() === b.toLowerCase();
      if (!asRef && (d > Math.max(2, Math.ceil(tok(a).length * 0.2)) || Math.abs(tok(a).length - tok(b).length) > 3)) return {error: `第 ${k} 行改得太多了（改了 ${d} 个字）：只改识别错的字，不改说法`};
      // 补字只能补原片识别里有的字（2026-11-15 作者定）：读着通顺加个“的”、换个说法，都不是识别漏的
      refs ??= typoRefs(ctx.w, caps);
      const {extra, n: added} = unsupportedAdds(caps[n - 1].text, v, refs.get(n));
      if (added > 2) return {error: `第 ${k} 行补了 ${added} 个字：一行最多补两个字（漏得更多的程序已经补过了，剩下的多半是原片识别多编的）`};
      if (extra.length) return {error: `第 ${k} 行加了“${extra.join('、')}”，原片识别里这一行没有这个字：改错字只在原位置换听错的字（同音字、英文听成中文），补字只能补“原片”里有、字幕漏掉的字；读着不顺不是识别错，不改`};
    }
    return {
      apply: () => {
        const raw = JSON.parse(fs.readFileSync(ctx.capPath, 'utf8'));
        const arr = raw.lines ?? raw;
        let n0 = 0;
        for (const [k, v] of entries) if (clean(arr[Number(k) - 1].text) !== clean(v)) (arr[Number(k) - 1].text = v.trim()), n0++;
        fs.writeFileSync(ctx.capPath, JSON.stringify(raw, null, 1));
        return n0 ? `改了 ${n0} 行字幕` : '字幕不用改';
      },
      changed: entries.some(([k, v]) => clean(caps[Number(k) - 1].text) !== clean(v)),
    };
  }
  if (card.kind === 'marks' || card.kind === 'improve') {
    if (card.kind === 'improve' && ans['跳过']) return {apply: () => '跳过'};
    const ups = [];
    for (const [k, v] of entries) {
      const n = Number(k);
      if (!card.lines.includes(n)) return {error: `第 ${k} 行不在这张卡里（这张卡是第 ${card.lines[0]}–${card.lines.at(-1)} 行）`};
      if (v === '-' || v === '' || v === null) {
        ups.push({n, key: null});
        continue;
      }
      if (typeof v !== 'string') return {error: `第 ${k} 行的重点词要写成文字`};
      const rk = core.resolveKey(caps[n - 1].text, v);
      if (!rk) return {error: `第 ${k} 行没有“${v}”这几个字，这一行是：${caps[n - 1].text}。重点词要从这一行里原样抄`};
      // 英文词按内核 keyLen 的算法（每 3 个字母算一个字）：“WorkBuddy”是 3 个字不是 9 个（11-16 被打回过）
      const klen = len(rk.key.replace(/[A-Za-z0-9]+/g, '')) + (rk.key.match(/[A-Za-z0-9]+/g) ?? []).reduce((s, w) => s + Math.ceil(w.length / 3), 0);
      if (klen > 8) return {error: `第 ${k} 行的重点词“${rk.key}”太长了（最多 8 个字），挑最要紧的 2–5 个字`};
      ups.push({n, key: rk.key});
    }
    if (card.kind === 'improve' && ups.filter((u) => u.key).length !== 1) return {error: '只挑一行、写一个重点词（或者回 {"跳过": true}）'};
    const after = new Map((sheet.captions?.marks ?? []).map((m) => [m.line, m]));
    for (const u of ups) u.key ? after.set(u.n, {line: u.n}) : after.delete(u.n);
    const cap = markCap(caps.length);
    if (after.size > cap) return {error: `这样全片标了 ${after.size} / ${caps.length} 行，最多 ${cap} 行（多了就没有重点了）；加的同时删掉几行不要紧的（写 "-"）`};
    return {
      apply: () => {
        const s = readSheet(ctx.w);
        s.captions = s.captions ?? {};
        const ms = (s.captions.marks ?? []).filter((m) => !ups.some((u) => u.n === m.line));
        const keep = s.captions.keep ?? [];
        for (const u of ups) if (u.key) ms.push({line: u.n, key: u.key, role: core.guessRole(caps[u.n - 1].text, u.key, u.n, keep)});
        s.captions.marks = ms.sort((a, b) => a.line - b.line);
        writeSheet(ctx.w, s);
        return ups.length ? `改了 ${ups.length} 行的重点` : '照程序标的';
      },
    };
  }
  if (card.kind === 'proof') {
    const b = sheet.blocks[card.block];
    const byLine = new Map(b.items.map((it) => [Number(String(it.at).match(/^\d+/)?.[0]), it]));
    const ch = [];
    for (const [k, v] of entries) {
      const n = Number(k);
      const it = byLine.get(n);
      if (!it) return {error: `第 ${k} 行不在这一段里，这一段是第 ${[...byLine.keys()].join('、')} 行`};
      const {opts} = proofCands(lib, caps, it);
      const pick = Number(v);
      if (!Number.isInteger(pick) || pick < 0 || pick > opts.length) return {error: `第 ${k} 行只能选 0–${opts.length}`};
      if (pick > 1) ch.push({it, c: opts[pick - 1]});
      if (pick === 0) ch.push({it, drop: true});
    }
    return {
      apply: () => {
        const s = readSheet(ctx.w);
        const blk = s.blocks[card.block];
        for (const x of ch) {
          const it = blk.items.find((y) => y.at === x.it.at);
          if (x.drop) blk.items = blk.items.filter((y) => y !== it);
          else {
            const file = caseFile(x.c);
            cutCase(x.c, path.join(ctx.pub, file));
            it.clip = file;
            if (x.c.kind === 'image') it.pos = it.pos ?? '50% 30%';
            else delete it.pos;
          }
        }
        if (!blk.items.length) s.blocks[card.block] = {type: 'talk', shape: 'card', ...(blk.from ? {from: blk.from} : {})};
        else if (blk.from && blk.from !== blk.items[0].at) blk.from = blk.items[0].at;
        writeSheet(ctx.w, s);
        return ch.length ? `换了 ${ch.filter((x) => !x.drop).length} 样、去掉 ${ch.filter((x) => x.drop).length} 样` : '都用现在的';
      },
    };
  }
  if (card.kind === 'scene') {
    if (!ans['用']) return {apply: () => '不用场景'};
    const left = String(ans['左'] ?? '').trim();
    const right = String(ans['右'] ?? '').trim();
    if (!left || !right) return {error: '用的话要写 "左" 和 "右" 两个词'};
    if (len(left) > 8 || len(right) > 8) return {error: '左右两个词各最多 8 个字'};
    const span = [card.line, card.line + 1, card.line + 2].filter((k) => caps[k - 1]);
    const where = (wd) => span.find((k) => caps[k - 1].text.includes(wd));
    const lL = where(left);
    const lR = where(right);
    if (!lL) return {error: `“${left}”不在这几句原话里，要原样抄`};
    if (!lR) return {error: `“${right}”不在这几句原话里，要原样抄`};
    return {
      apply: () => {
        const s = readSheet(ctx.w);
        const startLine = card.line;
        // 场景至少 3.6 秒：从这一句开始，往后吃到够长、而且过了“右”那个词所在的那一句
        let endLine = Math.max(lR, startLine);
        while (endLine < caps.length && caps[endLine].from - caps[startLine - 1].from < 3.6) endLine++;
        insertSpan(s, ctx.plan, caps, startLine, endLine, {type: 'scene', scene: 'showdown', from: String(startLine), left, right, cues: {charge: `${lL}:${left}`, reveal: `${lR}:${right}`}});
        writeSheet(ctx.w, s);
        return `第 ${startLine}–${endLine} 行演成对决：${left} 对 ${right}`;
      },
      needsCheck: true,
    };
  }
  if (card.kind === 'recheck') {
    const r = checkRecheck(ctx.w, ctx.recheck, ans, {rough: ctx.roughRows ?? [], fallback: !!ans.__fallback});
    if (r.error) return r;
    return {
      apply: () => {
        const x = r.apply();
        ctx.onRecut?.(x.recut);
        return x.note;
      },
    };
  }
  if (card.kind === 'rough') {
    const {chunks, plan, list, doubts} = ctx.rough;
    const extra = Object.keys(ans).filter((k) => k !== '删' && k !== '留' && k !== '__fallback');
    if (extra.length) return {error: `只认“删”和“留”两样，多写了：${extra.join('、')}`};
    const pick = {};
    for (const k of ['删', '留']) {
      const v = ans[k] ?? [];
      if (!Array.isArray(v)) return {error: `“${k}”要写成块号的列表，比如 {"${k}": [5, 6]}`};
      pick[k] = v.map(Number);
      const bad = pick[k].filter((x) => !card.nums.includes(x));
      if (bad.length) return {error: `第 ${bad.join('、')} 块不在这张卡里（这张卡是第 ${card.nums[0]}–${card.nums.at(-1)} 块）`};
    }
    const both = pick['删'].filter((x) => pick['留'].includes(x));
    if (both.length) return {error: `第 ${both.join('、')} 块又写删又写留，只能写一边`};
    // 切块是按停顿切的，会把一个词切在两块里（“行业经验知 / 识它就没任何价值了”“办法用A / I赋能”）：
    // 删了一块、留着隔壁那块，就剩半个词。要删得连着一起删（2026-11-15 豆包删了“行业经验知”，剩“识它就没任何价值了”）
    {
      const txt = (n) => clean(String(list[n - 1]?.text ?? '').replace(/\([^)]*\)/g, '').replace(/⟨[^⟩]*⟩/g, ''));
      const programDropped0 = (c) => plan.drop.reduce((s, d) => s + overlapLen(d.src[0], d.src[1], c.a, c.b), 0) >= 0.5 * (c.b - c.a);
      const gone = (n) => pick['删'].includes(n) || (!pick['留'].includes(n) && list[n - 1] && programDropped0(list[n - 1]));
      const across = (a, b) => {
        const [A, B] = [Array.from(txt(a)).slice(-4).join(''), Array.from(txt(b)).slice(0, 4).join('')];
        if (!A || !B) return null;
        for (const s of WORDSEG.segment(A + B)) if (s.index < A.length && s.index + s.segment.length > A.length && /[\p{Script=Han}A-Za-z]/u.test(s.segment)) return s.segment;
        return null;
      };
      for (const x of pick['删']) {
        for (const [a, b, other] of [[x - 1, x, x - 1], [x, x + 1, x + 1]]) {
          if (other < 1 || other > list.length || gone(other)) continue;
          const w = across(a, b);
          if (w) return {error: `第 ${x} 块和第 ${other} 块是把一个词（“${w}”）切成了两半：只删第 ${x} 块会剩半个词。${card.nums.includes(other) ? `要删就把第 ${other} 块也写进“删”（连着读一遍，确实是废话才删），不然第 ${x} 块留着` : `第 ${x} 块留着`}`};
        }
      }
    }
    // ★ 的块必须表态（三次不过时程序用自己猜的，不走这一条）
    if (!ans.__fallback) {
      const miss = roughRows(card, list, plan, doubts ?? [])
        .filter((r) => r.dz && !pick['删'].includes(r.n) && !pick['留'].includes(r.n))
        .map((r) => r.n);
      if (miss.length) return {error: `★ 的第 ${miss.join('、')} 块还没表态：每一块都要写进“删”或者“留”`};
    }
    // 删：整块加进删的区间；留：从删的区间里扣掉这一块
    let ds = plan.drop.map((d) => ({a: d.src[0], b: d.src[1], why: d.why}));
    for (const x of pick['删']) {
      const c = list[x - 1];
      ds.push({...dropSpan(c), why: `第 ${x} 块“${clean(c.text.replace(/\([^)]*\)/g, '')).slice(0, 16)}”删掉（答卡时判断）`});
    }
    // 留：只对程序删了的块起作用。程序本来就留着的块写进“留”等于没改——不能拿它去扣别的删的区间：
    // 话中间下刀时删的区间会往前多扣 0.07 秒（抵掉 cut 的字尾余量），扣回去就会剩半个字
    // （2026-11-15 豆包把没删的块全写进“留”，“什么什么”剩了半个“什么”）
    const programDropped = (c) => plan.drop.reduce((s, d) => s + overlapLen(d.src[0], d.src[1], c.a, c.b), 0) >= 0.5 * (c.b - c.a);
    pick['留'] = pick['留'].filter((x) => programDropped(list[x - 1]) || list[x - 1].hint);
    // 程序判成“前一遍 / 没说完”删掉的块不能放回来（作者 2026-11-15 定：豆包把程序删对的前一遍放回来、复查时还判留；
    // 程序这类判断在样片上没错过）。写了也不算，回执里说明；真要留的，人去改 edit/rough-cut.json。
    const lockedBack = pick['留'].filter((x) => lockedDrop(plan.drop.find((d) => overlapLen(d.src[0], d.src[1], list[x - 1].a, list[x - 1].b) > 0.1)));
    pick['留'] = pick['留'].filter((x) => !lockedBack.includes(x));
    for (const x of pick['留']) {
      const c = list[x - 1];
      if (!programDropped(c)) continue; // ★ 块答“留”：程序本来就没删，只记进 checked
      ds = ds.flatMap((d) => (overlapLen(d.a, d.b, c.a, c.b) <= 0 ? [d] : [...(d.a < c.a - 0.02 ? [{...d, b: c.a}] : []), ...(d.b > c.b + 0.02 ? [{...d, a: c.b}] : [])]));
    }
    const r = planFrom(chunks, ds, plan.srcDur);
    // 防手滑：删完剩下的话不到全片说话的一半，退回
    const talk = list.reduce((s, c) => s + (c.b - c.a), 0);
    const left = list.reduce((s, c) => s + r.keep.reduce((t, k) => t + overlapLen(c.a, c.b, k.src[0], k.src[1]), 0), 0);
    if (left < talk * 0.5) return {error: `这样删完只剩 ${Math.round((left / talk) * 100)}% 的话了：只删重说的、说岔的，别的都留`};
    return {
      apply: () => {
        // ★ 的块答“留”的记进剪辑单的 checked：粗剪后的可疑处清单看到同一处就不再问（rough-cut verify）
        const checked = [...(plan.checked ?? [])];
        for (const x of pick['留']) if (list[x - 1].hint && !checked.some((k) => k.text === list[x - 1].text)) checked.push({text: list[x - 1].text, keep: true, why: '答卡时判断留'});
        // 程序删了、模型又放回来的块记下来：剪完复查时打 ★ 再问一次（2026-11-15 豆包把程序删对的“前一遍”放回来两处）
        const restored = [...(plan.restored ?? [])];
        // 挨着的几块并成一段（“大家有 / 需要想要用这么一个渠道来 / 做这件事情的”是一句话）
        const groups = [];
        for (const x of [...pick['留']].sort((p, q) => p - q)) {
          if (!programDropped(list[x - 1])) continue;
          const g = groups.at(-1);
          if (g && g.at(-1) === x - 1) g.push(x);
          else groups.push([x]);
        }
        for (const g of groups) {
          const cs = g.map((x) => list[x - 1]);
          const d = plan.drop.find((y) => overlapLen(y.src[0], y.src[1], cs[0].a, cs.at(-1).b) > 0);
          const text = cs.map((c) => clean(c.text.replace(/\([^)]*\)/g, ''))).join('');
          if (text && !restored.some((k) => k.text === text)) restored.push({text, src: [cs[0].a, cs.at(-1).b], why: (d?.why ?? '').replace(/（程序猜）/g, '').split('——')[0]});
        }
        fs.writeFileSync(roughFiles(ctx.w).plan, JSON.stringify({...plan, keep: r.keep, drop: r.drop, ...(checked.length ? {checked} : {}), ...(restored.length ? {restored} : {})}, null, 1));
        const n = pick['删'].length + pick['留'].length;
        const lockNote = lockedBack.length ? `（第 ${lockedBack.join('、')} 块是程序判的前一遍，后面完整说过了，不能放回来，照删）` : '';
        return (n ? `改了 ${n} 块${pick['删'].length ? `：删第 ${pick['删'].join('、')} 块` : ''}${pick['留'].length ? `${pick['删'].length ? '，' : '：'}留第 ${pick['留'].join('、')} 块` : ''}` : '照程序猜的') + lockNote;
      },
    };
  }
  if (card.kind === 'slots') {
    if (!ans['用']) return {apply: () => '不用清单卡'};
    // 模型爱在英文词两边加空格（“统筹 AI 做产品”），原话里没有：汉字挨着的空格去掉，不然片表对不上原话、整张撤回（11-15 新原片）
    const tight = (x) => String(x ?? '').trim().replace(/(?<=\p{Script=Han})\s+|\s+(?=\p{Script=Han})/gu, '');
    const title = tight(ans['标题']);
    const items = Array.isArray(ans['几条']) ? ans['几条'].map(tight).filter(Boolean) : [];
    const span = [];
    for (let k = card.from; k <= card.to; k++) span.push(k);
    const allText = span.map((k) => caps[k - 1].text).join('');
    if (!title || len(title) > 6) return {error: '“标题”要写，最多 6 个字'};
    if (!inOrder(title, allText)) return {error: `标题“${title}”不是这几句原话里的字（可以省字，不能添字、换顺序）`};
    if (items.length < 2 || items.length > 4) return {error: '“几条”要写 2–4 条'};
    const at = [];
    let from = card.from;
    for (const t of items) {
      if (len(t) > 7) return {error: `“${t}”太长了，每条最多 7 个字`};
      const k = span.find((n) => n >= from && inOrder(t, caps[n - 1].text));
      if (!k) return {error: `“${t}”不在这几句原话里（或者顺序不对）：每条都要从原话里原样抄、按说的顺序写`};
      at.push(k);
      from = k;
    }
    return {
      apply: () => {
        const s = readSheet(ctx.w);
        const endLine = Math.max(card.to, at.at(-1));
        // 每条说到时亮：词在那一句里连着就对到这个词，不连着就对到那一句开头
        const anchor = (t, k) => (clean(caps[k - 1].text).includes(clean(t)) ? `${k}:${t}` : String(k));
        insertSpan(s, ctx.plan, caps, card.from, endLine, {type: 'slots', from: String(card.from), title, items: items.map((t, i) => ({at: anchor(t, at[i]), text: t}))});
        writeSheet(ctx.w, s);
        return `第 ${card.from}–${endLine} 行排成清单卡：${title}（${items.join(' / ')}）`;
      },
      needsCheck: true,
    };
  }
  // ── 2026-12-01 竖版新模板的三种卡：数字卡叠 / 上下对比 / 时间线 ──
  if (card.kind === 'stats' || card.kind === 'versus' || card.kind === 'timeline') {
    const nameOf = {stats: '数字卡', versus: '上下对比', timeline: '时间线'}[card.kind];
    if (!ans['用']) return {apply: () => `不用${nameOf}`};
    const inRange = (k) => Number.isInteger(k) && k >= card.from && k <= card.to;
    const spanText = Array.from({length: card.to - card.from + 1}, (_, j) => caps[card.from + j - 1].text).join('');
    /** 一个数：{行, 名, 数, 单位} → 片表里的 {label, value / show, unit}；错了返回字符串 */
    const side = (x, what) => {
      const k = Number(x?.['行']);
      const name = tightText(x?.['名']);
      const unit = tightText(x?.['单位']);
      if (!inRange(k)) return `${what}的“行”要在第 ${card.from}–${card.to} 行之间`;
      if (!name || len(name) > 8) return `${what}的“名”要写，最多 8 个字`;
      if (!inOrder(name, caps[k - 1].text)) return `${what}的“${name}”不是第 ${k} 行原话里的字（可以省字，不能添字、换顺序）`;
      if (len(unit) > 4) return `${what}的“单位”最多 4 个字`;
      const v = numOf(x?.['数']);
      if (!v) return `${what}的“数”要写数字，或者“7–9”这样的字符串（≤6 个字）`;
      return {k, label: name, ...v, ...(unit ? {unit} : {})};
    };
    if (card.kind === 'stats') {
      const xs = Array.isArray(ans['几个数']) ? ans['几个数'] : [];
      if (xs.length < 2 || xs.length > 4) return {error: '“几个数”要写 2–4 个'};
      const items = [];
      for (const [j, x] of xs.entries()) {
        const r = side(x, `第 ${j + 1} 个数`);
        if (typeof r === 'string') return {error: r};
        if (items.length && r.k < items[items.length - 1].k) return {error: '“几个数”要按说的顺序写'};
        items.push(r);
      }
      return {
        apply: () => {
          const s = readSheet(ctx.w);
          const endLine = stretch(caps, card.from, Math.max(card.to, items[items.length - 1].k), 2.6);
          insertSpan(s, ctx.plan, caps, card.from, endLine, {type: 'stats', from: String(card.from), items: items.map(({k, ...it}) => ({at: anchorIn(caps, k, String(it.value ?? '')), ...it}))});
          writeSheet(ctx.w, s);
          return `第 ${card.from}–${endLine} 行排成数字卡：${items.map((it) => `${it.label} ${it.value ?? it.show}${it.unit ?? ''}`).join(' / ')}`;
        },
        needsCheck: true,
      };
    }
    if (card.kind === 'versus') {
      const top = side(ans['上'], '“上”');
      if (typeof top === 'string') return {error: top};
      const bot = side(ans['下'], '“下”');
      if (typeof bot === 'string') return {error: bot};
      if (bot.k < top.k) return {error: '“下”要是后说的那个数'};
      const verdict = tightText(ans['结论']);
      if (verdict && (len(verdict) > 10 || !inOrder(verdict, spanText))) return {error: `结论“${verdict}”要 ≤10 个字、从这几句原话抄`};
      return {
        apply: () => {
          const s = readSheet(ctx.w);
          const endLine = stretch(caps, card.from, Math.max(card.to, bot.k), 3.2);
          const {k: kt, ...t} = top;
          const {k: kb, ...b} = bot;
          insertSpan(s, ctx.plan, caps, card.from, endLine, {type: 'versus', from: String(card.from), top: t, bottom: {at: anchorIn(caps, kb, String(b.value ?? '')), ...b}, ...(verdict ? {verdict: {text: verdict}} : {})});
          writeSheet(ctx.w, s);
          return `第 ${card.from}–${endLine} 行排成上下对比：${t.label} ${t.value ?? t.show}${t.unit ?? ''} 对 ${b.label} ${b.value ?? b.show}${b.unit ?? ''}`;
        },
        needsCheck: true,
      };
    }
    // timeline
    const xs = Array.isArray(ans['几段']) ? ans['几段'] : [];
    if (xs.length < 2 || xs.length > 3) return {error: '“几段”要写 2–3 段'};
    const TONE = {好: 'up', 坏: 'down', 转折: 'turn'};
    const ks = xs.map((x) => Number(x?.['行']));
    const items = [];
    for (const [j, x] of xs.entries()) {
      const k = ks[j];
      const date = tightText(x?.['签']);
      const text = tightText(x?.['事']);
      const tone = TONE[String(x?.['好坏'] ?? '').trim()];
      if (!inRange(k)) return {error: `第 ${j + 1} 段的“行”要在第 ${card.from}–${card.to} 行之间`};
      if (items.length && k <= items[items.length - 1].k) return {error: '“几段”要按说的顺序写，一行一段'};
      // “事”常常和日期不在同一行（“在11月19号 / 纳斯达克正式上市”）：从这一行到下一段开始前都算这一段
      const end = j + 1 < ks.length && inRange(ks[j + 1]) ? ks[j + 1] - 1 : card.to;
      const segText = Array.from({length: Math.max(1, end - k + 1)}, (_, q) => caps[k + q - 1]?.text ?? '').join('');
      if (!date || len(date) > 6 || !inOrder(date, caps[k - 1].text)) return {error: `第 ${j + 1} 段的“签”要 ≤6 个字、从第 ${k} 行原话抄`};
      if (!text || len(text) > 9 || !inOrder(text, segText)) return {error: `第 ${j + 1} 段的“事”要 ≤9 个字、从第 ${k}${end > k ? `–${end}` : ''} 行原话抄`};
      if (!tone) return {error: `第 ${j + 1} 段的“好坏”只能写 好 / 坏 / 转折`};
      items.push({k, date, text, tone});
    }
    const title = tightText(ans['标题']);
    if (title && (len(title) > 8 || !inOrder(title, spanText))) return {error: `标题“${title}”要 ≤8 个字、从这几句原话抄`};
    return {
      apply: () => {
        const s = readSheet(ctx.w);
        const endLine = stretch(caps, card.from, Math.max(card.to, items[items.length - 1].k), 3.6);
        insertSpan(s, ctx.plan, caps, card.from, endLine, {type: 'timeline', from: String(card.from), ...(title ? {title} : {}), items: items.map(({k, ...it}) => ({at: anchorIn(caps, k, it.date), ...it}))});
        writeSheet(ctx.w, s);
        return `第 ${card.from}–${endLine} 行排成时间线：${items.map((it) => `${it.date}·${it.text}`).join(' → ')}`;
      },
      needsCheck: true,
    };
  }
  return {error: '这张卡不认识'};
};

// ── 对外：next / answer / status ──
const ctxOf = async (o) => {
  const lk = await look(o);
  const sheet = fs.existsSync(sheetFile(o.w)) ? readSheet(o.w) : null;
  const lib = loadCases() ?? buildCases(() => {});
  return {...lk, sheet, caps: readCaps(o.w), lib, w: o.w, pub: o.w.pub, capPath: capFile(o.w)};
};

const autoFill = async (o) => {
  const r = await loadSheet({w: o.w, app: o.app, slug: o.slug});
  if (!r?.plan || !r.check) return null;
  const fa = fillAll(r.sheet, r.plan, r.caps, r.check);
  if (!fa) return null;
  writeSheet(o.w, fa.sheet);
  return `程序自己补了画面空：${fa.notes.join('，')}`;
};

const startPhase = async (st, o) => {
  // 往下一个阶段走，直到有卡或者做完
  for (;;) {
    if (st.phase === 'rough' || st.phase === 'recheck') {
      // 粗剪卡答完：剪 → 重新识别、列可疑处清单 → 复查卡（第一遍一定发：通读找“同一件事说了两遍”；
      // 后面只在清单还有没清的 ★ 时再发，最多三遍）→ 清单清完才出字幕、建片表、排保底片，进改错字。
      const e0 = cutAndVerify(o, st.phase === 'rough' || !!st.recut);
      if (e0) return e0;
      st.recut = false;
      const rows = recheckRows(o.w);
      const open = rows.filter((r) => r.star);
      st.recheckRound = (st.recheckRound ?? 0) + 1;
      if (st.recheckRound === 1 || (open.length && st.recheckRound <= 3)) {
        st.phase = 'recheck';
        st.recheck = rows;
        st.cards = [{kind: 'recheck', round: st.recheckRound}];
        st.i = 0;
        st.total = st.done + 1 + Math.ceil(rows.length / 16) + Math.ceil(rows.length / 12) + 4;
        return null;
      }
      if (open.length) return `粗剪后的可疑处复查了三遍还有 ${open.length} 处没清，要人看一下（清单没清完不能出字幕）：${open.map((r) => `第 ${r.n} 行“${r.star.text}”`).join('、')}。要留就在 edit/rough-cut.json 的 checked 里写明原因，要删就改剪辑单，然后接着 next`;
      // 字幕是新出的，原来的片表（重新粗剪的时候会有）对不上了：先留一份 .bak，再照新字幕重排
      if (fs.existsSync(sheetFile(o.w))) fs.copyFileSync(sheetFile(o.w), `${sheetFile(o.w)}.bak`);
      const e = finishRough(o) ?? redraft(o, false);
      if (e) return e;
      const c = await ctxOf(o);
      if (!c.ok) return `保底片表有错，先修：${(c.errs ?? []).map((x) => `[${x.id}] ${x.where}：${x.msg}`).join('；') || c.why}`;
      st.base = c.score?.total ?? null;
      st.phase = 'typo';
      st.cards = makeTypoCards(c.caps);
      st.log.push({card: 'auto', used: 'program', answer: null, note: `剪好了：${c.caps.length} 行字幕，保底片导演分 ${st.base ?? '?'}（换了说法的重复程序和模型都可能漏：出片前人把 edit/verify.asr.txt 从头读一遍）`, strikes: 0});
      st.i = 0;
      st.total = st.done + st.cards.length + Math.ceil(c.caps.length / 12) + 4;
      if (st.cards.length) return null;
      continue;
    }
    if (st.phase === 'typo') {
      if (st.capsChanged) {
        const e = redraft(o, true);
        if (e) return e;
        st.capsChanged = false;
      }
      st.phase = 'main';
      const c = await ctxOf(o);
      st.cards = makeMainCards(c.sheet, c.caps, c.plan);
    } else if (st.phase === 'main') {
      st.phase = 'improve';
      // 第 4 期：模型改过重点、插过场景之后，程序先自己补“画面空”（大卡片下面空太久改全屏、8 秒以上没变化补一处排版句），
      // 分数不掉才留；补不上的再交给改进回合问模型
      const note = await autoFill(o);
      if (note) st.log.push({card: 'auto', used: 'program', answer: null, note, strikes: 0});
      const c = await ctxOf(o);
      st.cards = makeImproveCards(c);
    } else if (st.phase === 'improve') {
      st.phase = 'done';
      st.cards = [];
      return null;
    } else return null;
    st.i = 0;
    st.total = st.done + st.cards.length + (st.phase === 'main' ? 2 : 0);
    if (st.cards.length) return null;
  }
};

export const roundsNext = async (o) => {
  let st = loadState(o.w);
  // 还没剪的片（一步出片）：先答粗剪卡；重来 = 程序重新猜一遍
  if ((!st || o.restart) && inRough(o.w)) {
    if (o.restart) {
      const r = spawnSync(process.execPath, [ROUGH_CLI, 'judge', '--force', '--project', o.project, '--slug', o.slug], {encoding: 'utf8'});
      if (r.status !== 0) return {text: `程序猜剪辑单没跑完：${(r.stdout + r.stderr).trim().split('\n').slice(-2).join(' | ')}`, error: true};
    }
    const list = loadRows(o.w, {log: o.log});
    if (!list.length) return {text: '原片里没识别出话：看看原片有没有声音', error: true};
    st = {v: 1, slug: o.slug, at: new Date().toISOString(), base: null, phase: 'rough', rough: list, cards: makeRoughCards(list), i: 0, done: 0, strikes: 0, lastError: '', log: [], capsChanged: false};
    // 一块话大约出 1.5 行字幕
    st.total = st.cards.length + Math.ceil((list.length * 1.5) / 16) + Math.ceil((list.length * 1.5) / 12) + 4;
    saveState(o.w, st);
  } else if (!st || o.restart) {
    const e = o.restart ? redraft(o, true) : ensureDraft(o); // 重来 = 从程序排的保底片重新开始
    if (e) return {text: e, done: false, error: true};
    const c = await ctxOf(o);
    if (!c.ok) return {text: `保底片表有错，先修：${(c.errs ?? []).map((x) => `[${x.id}] ${x.where}：${x.msg}`).join('；') || c.why}`, error: true};
    st = {v: 1, slug: o.slug, at: new Date().toISOString(), base: c.score?.total ?? null, phase: 'typo', cards: makeTypoCards(c.caps), i: 0, done: 0, strikes: 0, lastError: '', log: [], capsChanged: false};
    st.total = st.cards.length + Math.ceil(c.caps.length / 12) + 4;
    saveState(o.w, st);
  }
  if (st.phase !== 'done' && st.i >= st.cards.length) {
    const e = await startPhase(st, o);
    saveState(o.w, st);
    if (e) return {text: e, error: true};
  }
  if (st.phase === 'done') return {text: await finish(st, o), done: true};
  const c = st.phase === 'rough' || st.phase === 'recheck' ? {} : await ctxOf(o);
  return {text: render(st, {...o, capsPath: path.relative(STUDIO, capFile(o.w)).replace(/\\/g, '/')}, c), done: false};
};

export const roundsAnswer = async (o, raw) => {
  const st = loadState(o.w);
  if (!st) return {text: '还没开始：先跑 next', error: true};
  if (st.phase === 'done') return {text: await finish(st, o), done: true};
  if (st.i >= st.cards.length) return roundsNext(o);
  const card = st.cards[st.i];
  const c = card.kind === 'rough' ? {rough: {...roughCtx(o.w), list: st.rough}, w: o.w} : card.kind === 'recheck' ? {recheck: st.recheck, roughRows: st.rough, w: o.w, onRecut: (v) => (st.recut = v)} : await ctxOf(o);
  const ans = parseAnswer(raw);
  let res = check(card, ans, c);
  let used = 'answer';
  if (res.error) {
    st.strikes++;
    st.lastError = res.error;
    if (st.strikes < 3) {
      saveState(o.w, st);
      return {text: (await roundsNext(o)).text, rejected: true};
    }
    // 三次不过：用程序建议
    res = check(card, {...(['scene', 'slots', 'stats', 'versus', 'timeline'].includes(card.kind) ? {'用': false} : card.kind === 'improve' ? {'跳过': true} : card.kind === 'rough' || card.kind === 'recheck' ? {__fallback: true} : {})}, c);
    used = 'suggestion';
  }
  // 改进回合：先记下改之前的片表和分数，改完分数掉了就撤回
  const before = card.kind === 'improve' || res.needsCheck ? fs.readFileSync(sheetFile(o.w), 'utf8') : null;
  const note = res.apply();
  if (res.changed) st.capsChanged = true;
  let reverted = '';
  if (before) {
    const after = await look(o);
    const was = c.score?.total ?? 0;
    if (!after.ok) {
      fs.writeFileSync(sheetFile(o.w), before);
      reverted = `这样改片表会出错（${(after.errs ?? []).map((x) => x.msg).slice(0, 1).join('')}），撤回了`;
    } else if (card.kind === 'improve' && (after.score?.total ?? 0) < was) {
      fs.writeFileSync(sheetFile(o.w), before);
      reverted = `改完导演分从 ${was} 掉到 ${after.score.total}，撤回了`;
    }
  }
  st.log.push({card: card.kind, ...(card.lines ? {lines: `${card.lines[0]}–${card.lines.at(-1)}`} : card.nums ? {lines: `块 ${card.nums[0]}–${card.nums.at(-1)}`} : {}), used, answer: used === 'answer' ? ans : null, note, ...(reverted ? {reverted} : {}), strikes: st.strikes});
  st.i++;
  st.done++;
  st.strikes = 0;
  st.lastError = '';
  saveState(o.w, st);
  const next = await roundsNext(o);
  let lead = `✓ ${used === 'suggestion' ? '三次没答对，用了程序建议' : '收到'}：${note}${reverted ? `；${reverted}` : ''}`;
  // 粗剪卡答完这一下程序剪了片、出了字幕：说一声
  const st2 = loadState(o.w);
  if ((card.kind === 'rough' || card.kind === 'recheck') && st2?.phase !== 'rough' && st2?.phase !== 'recheck' && st2?.log.at(-1)?.card === 'auto') lead += `\n✓ ${st2.log.at(-1).note}`;
  return {text: `${lead}\n\n${next.text}`, done: next.done, ...(next.error ? {error: true} : {})};
};

const finish = async (st, o) => {
  const lk = await look(o);
  const km = `node ${path.join(KOUBO, 'koubo.mjs').replace(/\\/g, '/')}`;
  const L = [`全部答完（${st.done} 张卡）。`];
  if (lk.score) L.push(`导演分：${st.base ?? '?'} → ${lk.score.total}（保底片 → 现在）`);
  const sug = st.log.filter((x) => x.used === 'suggestion').length;
  if (sug) L.push(`有 ${sug} 张卡三次没答对，用了程序建议。`);
  const rev = st.log.filter((x) => x.reverted).length;
  if (rev) L.push(`有 ${rev} 处改完反而变差，已撤回。`);
  if (!lk.ok) L.push(`片表现在有错：${(lk.errs ?? []).map((x) => x.msg).join('；')}`);
  if (o.via === 'page') {
    L.push('下一步：点下面的“① 检查”；检查说“必须改”是 0，再点“② 渲染出片”（会顺带做母带）。');
    return L.join('\n');
  }
  L.push('下一步（照顺序跑，不要跳）：');
  L.push(`  1. ${km} check --project ${o.project} --slug ${o.slug}`);
  // 写本机真路径（2026-12-03 开源：公开版没有 studio 目录）
  const appDir = (projects()[o.project]?.app ?? 'studio').replace(/\\/g, '/');
  L.push(`  2. 检查“必须改”是 0 再渲：在 ${appDir} 里跑 npm run film -- render ${o.slug}`);
  L.push(`  3. 渲完做母带：${RC} master <渲出来的 Film.mp4> <交付文件.mp4>`);
  return L.join('\n');
};

/** 片表现在排成什么样（不渲染，几秒）：镜头时间表 + 导演分 */
export const roundsPreview = async (o) => {
  const lk = await look(o);
  if (!lk.plan) return `片表有错：${(lk.errs ?? []).map((x) => x.msg).join('；') || lk.why}`;
  const NAME = {talk: '讲话', proof: '放真画面', list: '并列几样', slots: '清单卡', scene: '比喻场景', crowd: '很多人'};
  const L = lk.plan.blocks.map((b) => `${b.t0.toFixed(1)}–${b.t1.toFixed(1)} 秒 ${NAME[b.type] ?? b.type}${b.type === 'talk' ? `（${b.p.shape}）` : ''}${b.p.items ? `：${b.p.items.map((x) => x.tag ?? x.text).join(' / ')}` : ''}${b.type === 'scene' ? `：${b.p.left} 对 ${b.p.right}` : ''}`);
  L.push(`字幕排版 ${lk.plan.fx.length} 处，标重点 ${lk.plan.marks?.length ?? 0} 行`);
  if (lk.score) L.push(`导演分 ${lk.score.total} / 100：${lk.score.parts.map((p) => `${p.name} ${p.got}/${p.of}`).join('，')}`);
  return L.join('\n');
};

export const roundsStatus = async (o) => {
  const st = loadState(o.w);
  if (!st) return '还没开始（跑 next 开始）';
  const lk = await look(o);
  return [st.phase === 'done' ? `做完了：答了 ${st.done} 张卡` : `阶段：${{rough: '粗剪', recheck: '剪后复查', typo: '改错字', main: '标重点 / 选画面 / 比喻', improve: '改进回合'}[st.phase]}；第 ${st.done + 1} 张 / 共约 ${Math.max(st.total, st.done + 1)} 张`, ...(st.phase === 'rough' || st.phase === 'recheck' ? ['粗剪阶段：粗剪卡、复查卡答完，可疑处清完，程序才出字幕、排保底片'] : [`导演分：保底 ${st.base ?? '?'}，现在 ${lk.score?.total ?? '?'}`]), ...st.log.slice(-5).map((x) => `  · ${x.card}${x.lines ? ` ${x.lines}` : ''}：${x.note}${x.used === 'suggestion' ? '（用了建议）' : ''}${x.reverted ? `（${x.reverted}）` : ''}`)].join('\n');
};

// 测试用（2026-12-01）：答卡单测直接调卡片生成和答案检查，不走片子流程
export const _forTest = {makeMainCards, check, render};
