#!/usr/bin/env node
// koubo：口播出片的总入口（第 0 期先有 check 和 new；片表、自动导演、next 在后面几期加）。
//   node koubo.mjs check --project portrait|landscape --slug <片子> [--out <目录>] [--no-render] [--step 0.75]
//   node koubo.mjs new   --project portrait --slug <片子> "<片名>"
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {detectFace} from '../rough-cut/src/face.mjs';
import {die, loudness, parseArgs, workspace} from '../rough-cut/src/lib.mjs';
import {newFilm} from './src/new-film.mjs';
import {RC, projects} from './src/config.mjs';
import {contactSheet, layoutFindings, runProbe} from './src/probe-check.mjs';
import {loadSheet, printSheet, printTypes} from './src/sheet-cmd.mjs';
import {staticCheck} from './src/static-check.mjs';
import {draftSheet, fillAll, repair, scoreSheet} from './src/director.mjs';
import {autoScore, makeMusic} from './src/music.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [cmd, ...rest] = process.argv.slice(2);
const o = parseArgs(rest, ['no-render', 'force', 'code', 'no-music', 'restart', 'no-cases']);

const HELP = `koubo  口播出片

  doctor                                           装好以后自检：Node、ffmpeg、识别模型、渲染浏览器、配乐引擎、磁盘、路径
  check --project portrait|landscape --slug <片子>   渲染前体检：素材、原片尺寸、字幕、人声、字幕动效、字压脸 / 出界 / 叠字，出 12 帧拼图
        [--out <目录>]  报告和拼图写到别处（默认 projects/<片子>/edit/check）
        [--no-render]   只做不用渲染的检查（几秒）
        [--step 0.75]   探针每隔几秒渲一帧
  start <原片> [--slug <片子>] [--title <片名>]     一步出片：建片、切块识别、程序先猜剪辑单，然后接着答卡（第一张是粗剪卡）；--theme light 出亮色版
  new   --project portrait --slug <片子> "<片名>"    建一条新片：目录 + 一张能直接渲的片表 film.json（--code 改出手写代码的骨架；--theme light 出亮色版：奶油舞台）
  next / answer / status --project portrait --slug <片>   回合协议：程序一张张发卡（改错字、标重点、选真画面、比喻），照卡回一行 JSON；--restart 重来
  cases build | find <词> | add <文件> "说明" | todo   案例画面库：重建 / 按词找真画面 / 加作者素材 / 看缺的画面和场景（draft 会自动用、自动记）
  draft --project portrait --slug <片子>            程序自己排一张完整片表（保底片）并配乐、打分；不用模型。已有改过的片表时写到 film.draft.json（--force 覆盖）
        [--no-music]    不配乐
  score --project portrait --slug <片子>            给现在的片表打导演分，指出最弱的几处
  music --project portrait --slug <片子>            按现在的片表重新配乐
  sheet --project portrait --slug <片子>            校验片表 film.json，打印时间表（几秒，不渲染）
  types --project portrait                          片表里能填什么：有哪些镜头、哪些字幕动效、各填哪几项

粗剪（去气口、定响度、量脸、字幕）用 ../rough-cut：node ../rough-cut/src/cli.mjs
`;

const LEVEL = {error: '✗ 必须改', warn: '⚠ 建议改', info: '· 说明'};
// 故意叠字的版式：小字压在大字下沿 / 大字压在浅色底字上，检查的“两块字叠在一起”不算这些（第 4 期）
const DESIGNED = ['keyUnder', 'fadeBase', 'maskOver', 'underlay', 'underlayPair', 'laserOver'];
const designedOverlaps = (plan) => (plan?.fx ?? []).filter((f) => DESIGNED.includes(f.layout)).map((f) => ({at: f.at, until: f.until, strs: [f.p.key, f.p.sub, f.p.big, f.p.top, f.p.line, f.p.sentence, f.p.text].filter((x) => typeof x === 'string' && x)}));

if (cmd === 'check') {
  const w = workspace(o);
  const slug = o.slug;
  const app = path.resolve(w.film, '../../..');
  const outDir = path.resolve(o.out ?? path.join(w.edit, 'check'));
  fs.mkdirSync(outDir, {recursive: true});
  console.log(`koubo check · ${slug}`);
  // 有片表先查片表：片表有错就不往下渲了
  const sh = await loadSheet({w, app, slug});
  const comp = o.comp ?? 'Film';
  const st = staticCheck({w, app, slug, sheet: !!sh});
  let findings = [...st.findings];
  let sheetBad = false;
  if (sh) {
    if (sh.error) {
      findings.push({level: 'error', id: 'S00', msg: sh.error, fix: sh.fix});
      sheetBad = true;
    } else {
      // X12 开头是大卡片：作者 11-23 定“开头人物全屏”，出片前必须改（内核里只是提醒，免得老片渲不出来）
      findings.push(...sh.findings.map((f) => ({level: f.id === 'X12' ? 'error' : f.level, id: f.id, msg: `片表 · ${f.where}：${f.msg}`, fix: f.fix})));
      sheetBad = !sh.plan;
    }
  }
  let sheet = null;
  let probeInfo = '';
  const hasSource = st.sources.length > 0;
  if (hasSource && !o['no-render'] && !sheetBad) {
    // 脸：优先 media.json；没有就现量一次（只在内存里用，不往片子目录写）
    let face = st.media?.face ?? null;
    let track = st.media?.faceTrack ?? null;
    // media.json 里明写 face: null = 量过了、画面里没有人（画面片），不再现量
    if (!face && st.media?.face !== null) {
      const video = ['aroll.mp4', 'aroll-cut.mp4'].map((n) => path.join(w.pub, n)).find((p) => fs.existsSync(p));
      if (video) {
        try {
          const r = detectFace(video);
          if (r?.face) {
            face = r.face;
            track = r.faceTrack;
            probeInfo = `（没有 media.json，脸是这次现量的：${path.basename(video)}）`;
          }
        } catch {}
      }
    }
    const step = Number(o.step ?? 0.75);
    try {
      const p = await runProbe({app, slug, step, outDir, comp});
      findings.push(...layoutFindings({records: p.records, width: p.width, height: p.height, step, face, track, noFace: st.media?.face === null, sheet: fs.existsSync(path.join(w.film, "film.json")), designed: designedOverlaps(sh?.plan)}));
      sheet = contactSheet(p.records, path.join(outDir, 'sheet.jpg'));
      fs.writeFileSync(path.join(outDir, 'probe.json'), JSON.stringify(p.records.map(({file, ...r}) => r)));
      try {
        fs.rmSync(path.join(outDir, '_frames'), {recursive: true, force: true});
      } catch {}
    } catch (e) {
      findings.push({level: 'error', id: 'R00', msg: `探针没跑起来：${String(e?.message || e).split('\n')[0].slice(0, 240)}`, fix: '多半是代码编译不过：在工程里跑 npx tsc --noEmit 看报错'});
    }
  }
  // 粗剪的可疑处清单（rough-cut verify，2026-11-15）：没清完不能交；粗剪重出过要重新 verify
  {
    const vf = path.join(w.edit, 'verify.json');
    const voice = path.join(w.pub, 'voice.wav');
    if (fs.existsSync(vf) && fs.existsSync(voice)) {
      const v = JSON.parse(fs.readFileSync(vf, 'utf8'));
      const vs = fs.statSync(voice);
      const rc = RC;
      if (v.sig !== `${vs.size}-${Math.round(vs.mtimeMs)}`) findings.push({level: 'warn', id: 'V02', msg: '粗剪重新出过，可疑处清单是上一版的', fix: `${rc} verify --project … --slug …`});
      else if (v.open?.length) findings.push({level: 'error', id: 'V01', msg: `粗剪的可疑处清单还有 ${v.open.length} 处没清：${v.open.map((x) => `“${x.text}”`).join('、')}`, fix: '要删：改 edit/rough-cut.json 重新 cut；要留：在 rough-cut.json 的 checked 里写明原因；再跑 verify'});
    }
  }
  // 成片（有的话）
  const delivery = path.resolve(w.edit, '../delivery');
  const films = fs.existsSync(delivery) ? fs.readdirSync(delivery).filter((f) => /^Film.*\.mp4$/.test(f) && !/proxy/i.test(f)).map((f) => path.join(delivery, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs) : [];
  if (films[0]) {
    const l = loudness(films[0]);
    const name = path.basename(films[0]);
    if (l.I < -14.5 || l.I > -12) findings.push({level: 'warn', id: 'D01', msg: `成片 ${name} 响度 ${l.I} LUFS，标准 −13（±1）`, fix: `${RC} master <成片> <输出>`});
    if (l.peak > -1) findings.push({level: 'error', id: 'D02', msg: `成片 ${name} 真峰值 ${l.peak} dB，高于 −1 dB（可能削波）`, fix: '混音留余量（HEADROOM 0.7）后重渲，再 master'});
    if (!(l.I < -14.5 || l.I > -12) && !(l.peak > -1)) findings.push({level: 'info', id: 'D00', msg: `成片 ${name}：${l.I} LUFS，真峰值 ${l.peak} dB，达标`});
  }

  const order = ['error', 'warn', 'info'];
  const lines = [];
  for (const lv of order) {
    const fs_ = findings.filter((f) => f.level === lv);
    if (!fs_.length) continue;
    lines.push('', `${LEVEL[lv]}（${fs_.length}）`);
    for (const f of fs_) {
      lines.push(`  [${f.id}] ${f.msg}`);
      if (f.fix) lines.push(`        改法：${f.fix}`);
    }
  }
  const nErr = findings.filter((f) => f.level === 'error').length;
  const nWarn = findings.filter((f) => f.level === 'warn').length;
  lines.push('', nErr ? `结论：${nErr} 处必须改，${nWarn} 处建议改。改完再跑一遍，全过了再渲整片。` : nWarn ? `结论：没有必须改的，${nWarn} 处建议改。` : '结论：全部通过，可以渲整片。');
  if (probeInfo) lines.push(probeInfo);
  if (sheet) lines.push(`拼图（${sheet.times.map((t) => t.toFixed(1)).join(' / ')} 秒）：${sheet.file}`);
  console.log(lines.join('\n'));
  fs.writeFileSync(path.join(outDir, 'report.md'), `# koubo check · ${slug}\n${lines.join('\n')}\n`);
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({slug, at: new Date().toISOString(), errors: nErr, warns: nWarn, findings, sheet}, null, 1));
  console.log(`报告：${path.join(outDir, 'report.md')}`);
  process.exit(nErr ? 1 : 0);
} else if (cmd === 'draft' || cmd === 'score' || cmd === 'music') {
  const w = workspace(o);
  const slug = o.slug;
  const app = path.resolve(w.film, '../../..');
  const sheetFile = path.join(w.film, 'film.json');
  const printScore = (plan, caps) => {
    const sc = scoreSheet(plan, caps);
    console.log(`\n导演分 ${sc.total} / 100`);
    for (const p of sc.parts) console.log(`  ${String(p.got).padStart(2)} / ${String(p.of).padEnd(2)}  ${p.name}：${p.why}`);
    if (sc.weak.length) console.log(`最弱的几处：${sc.weak.map((x) => `${x.name}（丢 ${x.lost} 分）`).join('、')}`);
    return sc;
  };
  if (cmd !== 'draft') {
    const r = await loadSheet({w, app, slug});
    if (!r) die(`这条片没有片表：${sheetFile}`);
    if (r.error || !r.plan) process.exit(printSheet(r));
    if (cmd === 'score') printScore(r.plan, r.caps);
    else {
      const m = await makeMusic({score: autoScore(r.plan, slug), pubDir: w.pub, editDir: w.edit});
      if (m) {
        r.sheet.music = {...(r.sheet.music ?? {}), ...m};
        fs.writeFileSync(sheetFile, JSON.stringify(r.sheet, null, 1));
      }
    }
    process.exit(0);
  }
  // draft
  const capFile = path.join(w.film, 'captions.json');
  const mediaFile = path.join(w.pub, 'media.json');
  if (!fs.existsSync(capFile) || !fs.existsSync(mediaFile)) die(`还缺 ${fs.existsSync(capFile) ? '' : 'captions.json '}${fs.existsSync(mediaFile) ? '' : 'media.json'}：先跑 koubo new，它会列出该补什么`);
  const caps = JSON.parse(fs.readFileSync(capFile, 'utf8'));
  const media = JSON.parse(fs.readFileSync(mediaFile, 'utf8'));
  const {loadCore} = await import('./src/sheet-cmd.mjs');
  const core = await loadCore(app);
  if (!core) die('这个工程的动效库里还没有片表内核');
  const env = {dur: media.aroll.dur, closeUp: !!media.face && media.face.h / media.aroll.h >= 0.24, assetExists: (rel) => fs.existsSync(path.join(w.pub, rel))};
  // 案例画面库：讲到“做了 / 能做”什么时配真画面（没有库就先建一次）
  const C = await import('./src/cases.mjs');
  // --no-cases：不自动配真画面（作者不想要，或者模拟一条库里没素材的新片来测别的镜头）
  const cases = o['no-cases'] ? null : (C.loadCases() ?? C.buildCases(() => {}));
  const d = draftSheet({caps, media, title: o._[0] ?? slug, cases, findCases: C.findCases, caseFile: C.caseFile});
  {
    const theme = o.theme ?? (fs.existsSync(sheetFile) ? JSON.parse(fs.readFileSync(sheetFile, 'utf8')).theme : undefined);
    if (theme === 'light') d.sheet = {theme: 'light', ...d.sheet};
  }
  // 截出来量一下脸：脸占画面高两成以上 = 别的片里“人在讲话”的镜头，不是做出来的东西，换下一个候选；都不行就去掉这一样
  const {detectFace} = await import('../rough-cut/src/face.mjs');
  const talking = (file) => {
    if (!file.endsWith('.mp4')) return false;
    const r = detectFace(file);
    return !!r?.face && r.hit >= 0.5 && r.face.h / r.info.height >= 0.2;
  };
  let swapped = 0;
  const dropped = [];
  for (const cut of d.cuts ?? []) {
    let ok = false;
    for (const c of [cut.c, ...(cut.alts ?? [])]) {
      const file = C.caseFile(c);
      const abs = path.join(w.pub, file);
      C.cutCase(c, abs);
      if (!talking(abs)) {
        if (c !== cut.c) {
          swapped++;
          d.notes.push(`第 ${cut.item.at} 行的真画面换成了：${c.label}（原来配的那段是人在讲话，不是做出来的东西）`);
        }
        cut.item.clip = file;
        ok = true;
        break;
      }
      fs.rmSync(abs, {force: true});
    }
    if (!ok) dropped.push(cut.item);
  }
  // 一样都没配上的从镜头里拿掉；整段都空了就改回讲话
  for (const b of d.sheet.blocks) {
    if (b.type !== 'proof') continue;
    b.items = b.items.filter((it) => !dropped.includes(it));
    // 开头那一样被拿掉了：镜头从剩下的第一样开始（不然那一句挂着下一样的章节签）
    if (b.from && b.items.length && b.from !== b.items[0].at) b.from = b.items[0].at;
  }
  d.sheet.blocks = d.sheet.blocks.map((b, i) => (b.type === 'proof' && !b.items.length ? {type: 'talk', shape: 'card', ...(i ? {from: b.from} : {})} : b));
  if (d.cuts?.length) console.log(`从案例画面库截了 ${d.cuts.length - dropped.length} 段真画面 → public/projects/${slug}/proof/${swapped ? `（${swapped} 段原来配到的是人在讲话，换了候选）` : ''}${dropped.length ? `（${dropped.length} 段候选都是人在讲话，没配）` : ''}`);
  const fixed = repair(d.sheet, (s) => core.checkSheet(s, caps, env));
  if (!fixed.plan) {
    console.log('✗ 保底片表自己没排通（这是程序的问题，不是你的）：');
    for (const f of fixed.findings.filter((x) => x.level === 'error')) console.log(`  [${f.id}] ${f.where}：${f.msg}`);
    process.exit(1);
  }
  // 第 4 期“画面空”：大卡片下面空着的补字幕动效 → 还空的改全屏 → 8 秒以上没变化的补一处（排不通、分数掉了、没变好就不改）
  {
    const fa = fillAll(fixed.sheet, fixed.plan, caps, (s) => core.checkSheet(s, caps, env));
    if (fa) {
      Object.assign(fixed, {sheet: fa.sheet, plan: fa.plan});
      console.log(`画面空：${fa.notes.join('；')}`);
    }
  }
  // 已有片表且被人改过：不覆盖，另存
  let out = sheetFile;
  if (fs.existsSync(sheetFile) && !o.force) {
    const cur = JSON.parse(fs.readFileSync(sheetFile, 'utf8'));
    const untouched = (cur.blocks ?? []).every((b) => b.type === 'talk') && !(cur.fx ?? []).length && (cur.blocks ?? []).length <= 2;
    if (!untouched) out = path.join(w.film, 'film.draft.json');
  }
  console.log(`koubo draft · ${slug}`);
  if (!o['no-music']) {
    const m = await makeMusic({score: autoScore(fixed.plan, slug), pubDir: w.pub, editDir: w.edit});
    if (m) fixed.sheet.music = {...fixed.sheet.music, ...m};
  }
  fs.writeFileSync(out, JSON.stringify(fixed.sheet, null, 1));
  const again = core.checkSheet(fixed.sheet, caps, env);
  printSheet({...again, caps});
  printScore(again.plan, caps);
  if (d.notes.length) {
    console.log('\n程序定不了、留给人或模型判断的：');
    for (const n of d.notes) console.log(`  · ${n}`);
  }
  fs.writeFileSync(path.join(w.edit, 'draft-notes.json'), JSON.stringify({at: new Date().toISOString(), notes: d.notes}, null, 1));
  // 第 4 期：库里缺的画面、像比喻的句子记进 library/缺素材.json、缺场景.json（koubo cases todo 看）
  C.recordLack(slug, {missing: d.missing ?? [], metaphors: d.metaphors ?? []});
  if (d.missing?.length) console.log(`\n库里缺画面的 ${d.missing.length} 句（讲到做了什么，但没有这件事的真画面）：${d.missing.map((m) => `第 ${m.line} 行“${m.text}”`).join('、')}——补了素材用 koubo cases add 加进库`);
  console.log(`\n片表写到 ${out}${out.endsWith('draft.json') ? '（原来的 film.json 有人改过，没覆盖；要用这版加 --force）' : ''}`);
  process.exit(0);
} else if (cmd === 'next' || cmd === 'answer' || cmd === 'status') {
  // 回合协议（第 3 期）：next 发一张卡；answer '<一行 JSON>' 交答案，验过了就发下一张；status 看进度
  const w = workspace(o);
  const app = path.resolve(w.film, '../../..');
  const R = await import('./src/rounds.mjs');
  const ro = {w, app, project: o.project, slug: o.slug, via: 'cli', restart: !!o.restart};
  if (cmd === 'status') console.log(await R.roundsStatus(ro));
  else if (cmd === 'next') console.log((await R.roundsNext(ro)).text);
  else {
    const raw = o._.join(' ');
    if (!raw.trim()) die(`用法：koubo answer --project ${o.project} --slug ${o.slug} '<一行 JSON>'`);
    console.log((await R.roundsAnswer(ro, raw)).text);
  }
  process.exit(0);
} else if (cmd === 'cases') {
  // 案例画面库：koubo cases build（重建）/ koubo cases find <词> [口播原句]
  const C = await import('./src/cases.mjs');
  const sub = o._[0];
  if (sub === 'build') C.buildCases();
  else if (sub === 'find' && o._[1]) {
    const lib = C.loadCases() ?? C.buildCases(() => {});
    const hits = C.findCases(lib, o._[1], o._[2] ?? '', 8);
    if (!hits.length) console.log(`库里没有说到“${o._[1]}”的画面`);
    // 带了 --slug：顺手截进这条片的 proof/，打印能直接填进片表的 clip
    const w = o.slug ? workspace(o) : null;
    for (const h of hits) {
      let clip = '';
      if (w) {
        clip = C.caseFile(h);
        C.cutCase(h, path.join(w.pub, clip));
      }
      console.log(`  [${h.layer}] ${h.label}${h.at !== undefined ? `（${h.at} 秒起 ${h.dur} 秒）` : ''}${h.masked ? `（${h.masked}）` : ''}\n      ${w ? `片表里写 "clip": "${clip}"` : h.src}`);
    }
  } else if (sub === 'add' && o._[1] && o._[2]) {
    // 作者自己加素材：一个文件 + 这段能证明什么（视频可加 --at 起点秒 --dur 长度秒）
    if (!fs.existsSync(o._[1])) die(`没有这个文件：${o._[1]}`);
    const abs = C.addIndex({file: o._[1], desc: o._[2], at: o.at, dur: o.dur});
    const lib = C.buildCases(() => {});
    console.log(`加进素材索引：${abs}\n  说明：${o._[2]}\n案例画面库重建了：精选 ${lib.curated.length} 条。用 koubo cases find <词> 试一下搜不搜得到。`);
  } else if (sub === 'todo') {
    // 两张“缺”的清单：库里缺画面的句子、像比喻的句子（只列片子还在的）
    const exists = (slug) => Object.values(projects()).some((p) => fs.existsSync(path.join(p.films, slug)));
    const rows = C.lackReport(exists);
    if (!rows.length) console.log('两张清单都是空的：做过的片子里，讲到做了什么的都配上了画面，也没有没演的比喻。');
    for (const k of ['素材', '场景']) {
      const r = rows.filter((x) => x.kind === k);
      if (!r.length) continue;
      console.log(`\n缺${k}（${r.length} 句）${k === '素材' ? '：讲到做了什么，库里没有这件事的画面——补拍 / 补截后 koubo cases add' : '：像比喻的句子——库里只有“对决”，做片时做出新场景就登记进库'}`);
      for (const x of r) console.log(`  ${x.slug} 第 ${x.line} 行“${x.text}”${x.key ? `（重点词：${x.key}）` : ''}${x.next ? ` → 下一句“${x.next}”` : ''}`);
    }
  } else die('用法：koubo cases build | koubo cases find <词> [口播原句] [--project portrait --slug <片>（截进这条片，打印 clip）] | koubo cases add <文件> "这段能证明什么" [--at 秒 --dur 秒] | koubo cases todo');
  process.exit(0);
} else if (cmd === 'sheet') {
  const w = workspace(o);
  const app = path.resolve(w.film, '../../..');
  const r = await loadSheet({w, app, slug: o.slug});
  if (!r) die(`这条片没有片表：${path.join(w.film, 'film.json')}（koubo new 会生成）`);
  console.log(`koubo sheet · ${o.slug}`);
  process.exit(printSheet(r));
} else if (cmd === 'doctor') {
  // 装好以后自检（2026-11-28）
  const {doctor} = await import('./src/doctor.mjs');
  process.exit(doctor().ok ? 0 : 1);
} else if (cmd === 'types') {
  const cfgFile = ['projects.json', 'projects.example.json'].map((n) => path.join(HERE, '../rough-cut', n)).find((p) => fs.existsSync(p));
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))[o.project ?? 'portrait'];
  await printTypes(path.resolve(HERE, '../rough-cut', cfg.root, cfg.films, '../..'));
} else if (cmd === 'new') {
  if (!o.project || !o.slug) die('用法：koubo new --project portrait --slug <片子> "<片名>"');
  newFilm({kit: HERE, project: o.project, slug: o.slug, title: o._[0] ?? o.slug, force: !!o.force, code: !!o.code, theme: o.theme});
} else if (cmd === 'start') {
  // 一步出片（2026-11-14）：原片 → 建片 → 切块识别 → 程序先猜剪辑单；接着答卡（粗剪卡 → 程序剪片、出字幕、排保底片 → 改错字 → …）
  const src = o._[0];
  if (!src || !fs.existsSync(src)) die('用法：koubo start <原片 MOV/MP4> [--slug 英文片名] [--title 片名]（把原片拖到 start-cut.bat 上也行）');
  const project = o.project ?? 'portrait';
  const cfgFile = ['projects.json', 'projects.example.json'].map((n) => path.join(HERE, '../rough-cut', n)).find((p) => fs.existsSync(p));
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))[project];
  const films = path.resolve(HERE, '../rough-cut', cfg.root, cfg.films);
  // 片名：给了用给的；没给就从文件名取英文和数字（IMG_3632.MOV → img-3632），取不出来用日期；重名往后加 -2、-3
  let slug = o.slug;
  if (!slug) {
    const base = path.basename(src, path.extname(src)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    slug = base.length >= 3 ? base : `koubo-${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`;
    for (let k = 2, s0 = slug; fs.existsSync(path.join(films, slug)); k++) slug = `${s0}-${k}`;
  } else if (fs.existsSync(path.join(films, slug, 'film.json')) && !o.force) die(`片子 ${slug} 已经有片表了，换个 --slug（或者接着答卡：koubo next --project ${project} --slug ${slug}）`);
  newFilm({kit: HERE, project, slug, title: o.title ?? path.basename(src, path.extname(src)), quiet: true, theme: o.theme});
  const rc = path.join(HERE, '../rough-cut/src/cli.mjs');
  const at = ['--project', project, '--slug', slug];
  console.log(`片子 ${slug}：切块、识别原片（几分钟，片子越长越久）…`);
  const {spawnSync} = await import('node:child_process');
  for (const args of [['chunks', src, ...at], ['judge', ...at]]) {
    const r = spawnSync(process.execPath, [rc, ...args], {stdio: 'inherit'});
    if (r.status !== 0) die(`${args[0]} 没跑完，看上面的输出`);
  }
  // 粗剪卡上的行和话中间的下刀点先算好（要识别十来次，放这里做，答卡的时候不用等）
  {
    const {loadRows} = await import('./src/rough-rows.mjs');
    const rows = loadRows(workspace({project, slug}), {log: (s) => console.log(s)});
    console.log(`粗剪卡 ${rows.length} 行，程序拿不准、要模型表态的 ${rows.filter((r) => r.hint).length} 处`);
  }
  const km = `node ${path.join(HERE, 'koubo.mjs').replace(/\\/g, '/')}`;
  console.log(`\n准备好了。接着答卡（第一张是粗剪卡：程序猜了删哪些话，只改它猜错的）：`);
  console.log(`  片场页面：双击 koubo/start-page.bat，左边点 ${slug}`);
  console.log(`  或者命令行：${km} next --project ${project} --slug ${slug}`);
  console.log(`  或者 MCP：koubo_next，slug 填 ${slug}`);
} else console.log(HELP);
