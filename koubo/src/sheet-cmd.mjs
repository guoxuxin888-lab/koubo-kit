// 片表：校验 + 时间表 + “有哪些镜头可以填”。内核是工程里的 claude-kit/sheet/core.ts（渲染器用的同一份），这里用 node 直接跑它。
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const lev = (a, b) => {
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};

export const loadCore = async (app) => {
  const f = path.join(app, 'src/claude-kit/sheet/core.ts');
  if (!fs.existsSync(f)) return null;
  // node 直接读 .ts 会打一条“没写模块类型”的提示，和片子无关，不让它刷屏
  const keep = process.emitWarning;
  process.emitWarning = () => {};
  try {
    return await import(pathToFileURL(f).href);
  } finally {
    process.emitWarning = keep;
  }
};

/** 读片表和它要用的东西；没有片表返回 null */
export const loadSheet = async ({w, app, slug}) => {
  const sheetFile = path.join(w.film, 'film.json');
  if (!fs.existsSync(sheetFile)) return null;
  const core = await loadCore(app);
  if (!core) return {error: '这个工程的动效库里还没有片表内核（claude-kit/sheet/core.ts）'};
  let sheet;
  try {
    sheet = JSON.parse(fs.readFileSync(sheetFile, 'utf8'));
  } catch (e) {
    return {error: `film.json 不是合法的 JSON：${e.message}`, fix: '多半是少了逗号、引号，或最后一项后面多了逗号'};
  }
  const capFile = path.join(w.film, 'captions.json');
  if (!fs.existsSync(capFile)) return {error: `没有字幕 ${capFile}`, fix: 'rough-cut 的 captions 会生成'};
  const caps = JSON.parse(fs.readFileSync(capFile, 'utf8'));
  const dir = path.join(app, 'public/projects', sheet.assets ?? slug);
  const mediaFile = path.join(dir, 'media.json');
  if (!fs.existsSync(mediaFile)) return {error: `没有 ${mediaFile}`, fix: 'rough-cut 的 cut 或 face 会生成'};
  const media = JSON.parse(fs.readFileSync(mediaFile, 'utf8'));
  const viFile = path.join(app, 'src/claude-kit/core/vi-icons.ts');
  const icons = fs.existsSync(viFile) ? [...fs.readFileSync(viFile, 'utf8').matchAll(/'(vi-[a-z0-9-]+)'\s*:/g)].map((m) => m[1]) : [];
  const env = {
    dur: media.aroll.dur,
    closeUp: !!media.face && media.face.h / media.aroll.h >= 0.24,
    assetExists: (rel) => fs.existsSync(path.join(dir, rel)),
    iconExists: (id) => icons.includes(id),
    nearest: (x) => {
      if (x.startsWith('vi-')) return [...icons].sort((a, b) => lev(x, a) - lev(x, b)).slice(0, 3);
      const d = path.join(dir, path.dirname(x));
      const pool = fs.existsSync(d) ? fs.readdirSync(d) : [];
      return pool.sort((a, b) => lev(path.basename(x), a) - lev(path.basename(x), b)).slice(0, 3).map((n) => path.posix.join(path.dirname(x).replace(/\\/g, '/'), n).replace(/^\.\//, ''));
    },
  };
  const res = core.checkSheet(sheet, caps, env);
  // check：拿同一份字幕和环境校验别的片表（第 4 期回合里自动补“画面空”要用）
  return {sheet, caps, media, core, check: (s2) => core.checkSheet(s2, caps, env), ...res};
};

const NAME = {talk: '讲话', proof: '放真画面', list: '并列几样', slots: '清单卡', scene: '比喻场景', crowd: '很多人', rundown: '盘点母图', rank: '名次名牌', comment: '评论区', stats: '数字卡叠', timeline: '时间线', heads: '编号标题', versus: '上下对比'};
// 2026-12-01 新镜头：时间表里写一眼能认出的内容
const KIT2_WHAT = {
  rundown: (p) => `${p.title ?? ''}${p.items ? `（${p.items.length} 格）` : '（回到网格）'}${p.enter ? ` → 放大第 ${p.enter} 格` : ''}${p.marks ? ` · 盖词 ${p.marks.map((m) => m.text).join(' / ')}` : ''}`,
  rank: (p) => `No.${p.rank} ${p.name}${p.stat ? ` · ${p.stat.label ?? ''}${p.stat.value}${p.stat.unit ?? ''}` : ''}`,
  comment: (p) => `扣 ${p.keyword}（${String(p.big ?? '').replace('{k}', p.keyword)}）`,
  stats: (p) => p.items.map((i) => `${i.label} ${i.value ?? i.show}${i.unit ?? ''}`).join(' / '),
  heads: (p) => `${p.intro ? `${p.intro} → ` : ''}${p.items.map((i) => i.title).join(' / ')}`,
  timeline: (p) => `${p.title ? `${p.title}：` : ''}${p.items.map((i) => `${i.date}·${i.text}`).join(' → ')}`,
  versus: (p) => `${p.top.label} ${p.top.value ?? p.top.show}${p.top.unit ?? ''} vs ${p.bottom.label} ${p.bottom.value ?? p.bottom.show}${p.bottom.unit ?? ''}${p.verdict ? ` · ${p.verdict.text}` : ''}`,
};
const what = (b) => (KIT2_WHAT[b.type] ? KIT2_WHAT[b.type](b.p) : b.type === 'talk' ? {card: '大卡片', full: '全屏', push: '推近'}[b.p.shape] : b.type === 'scene' ? `${b.p.left} 对 ${b.p.right}` : b.p.items ? b.p.items.map((i) => i.tag ?? i.text).join(' / ') : (b.p.beam ?? ''));

export const printSheet = (r, log = console.log) => {
  if (r.error) {
    log(`✗ ${r.error}${r.fix ? `\n   改法：${r.fix}` : ''}`);
    return 1;
  }
  const errs = r.findings.filter((f) => f.level === 'error');
  const warns = r.findings.filter((f) => f.level === 'warn');
  for (const [title, list] of [['✗ 必须改', errs], ['⚠ 建议改', warns]]) {
    if (!list.length) continue;
    log(`\n${title}（${list.length}）`);
    for (const f of list) log(`  [${f.id}] ${f.where}：${f.msg}${f.fix ? `\n        改法：${f.fix}` : ''}`);
  }
  if (r.plan) {
    log('\n时间表（秒，已对到音乐半拍）');
    for (const b of r.plan.blocks) {
      log(`  ${b.t0.toFixed(2).padStart(6)} – ${b.t1.toFixed(2).padEnd(6)} ${String(b.i + 1).padStart(2)}  ${(NAME[b.type] ?? b.type).padEnd(5, '　')} ${what(b)}`);
      for (const f of r.plan.fx.filter((x) => x.at >= b.t0 - 0.01 && x.at < b.t1)) log(`           └ 字幕动效 ${f.at.toFixed(2)}–${f.until.toFixed(2)}  ${f.layout}  第 ${f.lines.map((n) => n + 1).join('、')} 行`);
    }
    log(`\n${errs.length ? '' : `片表没有错${warns.length ? `，${warns.length} 处建议改` : ''}。`}共 ${r.plan.blocks.length} 个镜头、${r.plan.fx.length} 处字幕动效，${r.plan.dur} 秒。`);
  } else log(`\n片表有 ${errs.length} 处必须改，改完再跑。`);
  return errs.length ? 1 : 0;
};

/** 能填什么：给人和模型看的清单 */
export const printTypes = async (app, log = console.log) => {
  const core = await loadCore(app);
  const d = core.describeContracts();
  if (d.roles) {
    log('标重点（captions.marks，最要紧、最先改的就是这个）');
    log(`  ${d.marks}`);
    log('  作用（role）十选一：');
    for (const r of d.roles) log(`    "${r.role}"  ${r.name}`);
    log('  例：{"line": 25, "key": "80分", "role": "number"}　{"line": 3, "key": "机关枪", "role": "contrast", "from": "大砍刀"}\n');
  }
  log('镜头（blocks 里一项一个；第一个不写 from，后面每个写 from = 从哪句开始）');
  for (const b of d.blocks) log(`\n  "${b.type}"  ${b.name}（至少 ${b.minSec} 秒）\n    什么时候用：${b.when}\n    ${b.fields.join('\n    ')}`);
  if (d.stamps) log(`\n盖章（片表顶层 stamps，和镜头叠在一起用）\n  ${d.stamps}`);
  log('\n字幕动效（手写 fx，懂行的人用；一般只标重点就够了。fx 里一项一处，都要写 line = 第几行字幕，跨行再写 toLine）');
  for (const f of d.fx) log(`\n  "${f.layout}"${f.heavy ? '（重手法）' : ''}  ${f.when}\n    ${f.fields.join('\n    ')}`);
  log('\n时间怎么写（锚点）："5" 第 5 行开始 · "5$" 第 5 行结束 · "3:大砍刀" 第 3 行说到这个词 · "大砍刀" 全片只出现一次的词');
  log('  后面可加 +0.3 / -0.25 秒；再加 ! 对整拍（重点动作），~ 不对拍。画面上的字只能取原话（可省字，不能添字）。');
};
