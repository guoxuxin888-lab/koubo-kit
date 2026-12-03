// 案例画面库（2026-11-14）：作者说保底片“没有去调用对应的案例图片或者视频来佐证，只是修饰了文字”。
// 口播讲到“我做了什么 / 它能做什么”时，要放作者做出来的真东西。这里把手上的真画面编成一个能搜的库：
//   精选：以前做片时一段段挑过、写了“证明什么”的证据片段（各片的 edit/proof-clips.mjs）——最可靠
//   全量：作者的横版成片按字幕一句一条（哪条片、几秒、说了什么）——讲到同一件事时，那几秒的画面多半就在演这件事
// 竖版成片不进全量（中带是横条，竖片裁出来是人的胸口）；字幕和成片时间轴对不上的不进全量；没打码的客户片不进库。
// 库文件：koubo/library/cases.json（koubo cases build 生成）。截出来的片段放进这条片的 public/projects/<片>/proof/。
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import {ff, parseSrt, probe} from '../../rough-cut/src/lib.mjs';
import {detectFace} from '../../rough-cut/src/face.mjs';
import {CASE_DIRS, CLIENTS, projects} from './config.mjs';

const KOUBO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIB_FILE = path.join(KOUBO, 'library', 'cases.json');
/** 精选来源：各片手工截证据的脚本——登记的口播工程（rough-cut/projects.json）里所有 projects/<片>/edit/proof-clips.mjs，新片照这个格式截的会自动进库 */
const curatedScripts = () =>
  Object.values(projects()).flatMap((p) => {
    const dir = p.projects.replace(/\\/g, '/');
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter((s) => !/^zz/.test(s)).map((s) => `${dir}/${s}/edit/proof-clips.mjs`).filter((f) => fs.existsSync(f)) : [];
  });
/** 片表片里自己放进 proof/ 的片段（不是从库里截的 case-*，也没有 proof-clips.mjs 的片子）：章节签 + 那句原话当说明 */
const sheetProofs = () => {
  const out = [];
  const P = projects().portrait;
  if (!P) return out;
  const films = P.films.replace(/\\/g, '/');
  for (const slug of fs.existsSync(films) ? fs.readdirSync(films) : []) {
    if (/^zz/.test(slug) || fs.existsSync(`${P.projects}/${slug}/edit/proof-clips.mjs`)) continue;
    const sf = `${films}/${slug}/film.json`;
    const cf = `${films}/${slug}/captions.json`;
    if (!fs.existsSync(sf) || !fs.existsSync(cf)) continue;
    let sheet;
    let caps;
    try {
      sheet = JSON.parse(fs.readFileSync(sf, 'utf8'));
      caps = JSON.parse(fs.readFileSync(cf, 'utf8'));
    } catch {
      continue;
    }
    caps = caps.lines ?? caps;
    for (const b of sheet.blocks ?? []) {
      if (b.type !== 'proof') continue;
      for (const it of b.items ?? []) {
        if (!it.clip || /(^|\/)case-/.test(it.clip)) continue;
        const src = `${P.public.replace(/\\/g, '/')}/${sheet.assets ?? slug}/${it.clip}`;
        if (!fs.existsSync(src)) continue;
        const ln = Number(String(it.at).match(/^\d+/)?.[0]);
        const said = caps[ln - 1]?.text ?? '';
        const video = /\.(mp4|mov|webm)$/i.test(src);
        out.push({id: `${slug}-${path.basename(it.clip).replace(/\.\w+$/, '')}`, kind: video ? 'video' : 'image', src, ...(video ? {at: 0, dur: Math.min(3, probe(src).duration)} : {crop: ''}), desc: `${it.tag}：${slug} 片里“${said}”`, from: slug});
      }
    }
  }
  return out;
};
/** 全量来源：横版成片 + 它的字幕（字幕要是成片的时间轴） */
const filmSources = () => {
  const out = [];
  const L = projects().landscape?.projects.replace(/\\/g, '/');
  for (const slug of L && fs.existsSync(L) ? fs.readdirSync(L) : []) {
    if (/test|^zz/.test(slug)) continue;
    const film = `${L}/${slug}/delivery/Film.mp4`;
    const srt = `${L}/${slug}/source/字幕.srt`;
    if (fs.existsSync(film) && fs.existsSync(srt)) out.push({id: `横版·${slug}`, film, srt});
  }
  // config.local.json 的 caseDirs：成片目录（成片.mp4 + 同名 .srt）
  for (const dirAbs of CASE_DIRS) {
    const dir = dirAbs.replace(/\\/g, '/');
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      if (!f.endsWith('.mp4')) continue;
      const base = f.replace(/\.mp4$/, '');
      const srt = [`${dir}/${base}.srt`, `${dir}/${base.replace(/-精剪完整版$/, '-同步字幕')}.srt`].find((x) => fs.existsSync(x));
      if (srt) out.push({id: `成片·${base}`, film: `${dir}/${f}`, srt});
    }
  }
  return out;
};
/** 客户的片子：没打码不进库；打过码的标出来（名单在 config.local.json 的 clients） */
const CLIENT = CLIENTS;

const readCurated = (file) => {
  const s = fs.readFileSync(file, 'utf8');
  const vars = {};
  for (const m of s.matchAll(/const (\w+) = '([^']+)';/g)) vars[m[1]] = m[2];
  const sub = (x) => x.replace(/\$\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  const src = {};
  const srcBlock = s.match(/const SRC = \{([\s\S]*?)\};/)?.[1] ?? '';
  for (const m of srcBlock.matchAll(/(\w+):\s*['`]([^'`]+)['`]/g)) src[m[1]] = sub(m[2]);
  const proj = path.basename(path.dirname(path.dirname(file)));
  const out = [];
  for (const m of s.matchAll(/\['(\w+)', '(\w+)', ([\d.]+), ([\d.]+), '([^']*)'\]/g)) {
    if (!src[m[2]]) continue;
    out.push({id: `${proj}-${m[1]}`, kind: 'video', src: src[m[2]], at: +m[3], dur: +m[4], desc: m[5], from: proj});
  }
  for (const m of s.matchAll(/\['([\w-]+)', `([^`]+)`, '([^']*)', '([^']*)'\]/g)) out.push({id: `${proj}-${m[1]}`, kind: 'image', src: sub(m[2]), crop: m[3], desc: m[4], from: proj});
  return out;
};

/** 建库：精选 + 全量，写 library/cases.json */
// ── 素材索引和两张“缺”的清单（第 4 期） ──
// library/素材索引.json：作者自己加的截图、录屏、成片片段（koubo cases add）
// library/缺素材.json：口播讲到“做了 / 能做”什么、库里却没有这件事的画面——提醒作者补拍、补截
// library/缺场景.json：像比喻的句子——库里只有“对决”一个场景，别的比喻做片时顺手补场景（作者 11-12 定：场景不特意做）
const INDEX_FILE = path.join(KOUBO, 'library', '素材索引.json');
export const readIndex = () => (fs.existsSync(INDEX_FILE) ? JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8')) : {说明: '作者自己加的素材：koubo cases add <文件> "这段能证明什么" [--at 起点秒 --dur 长度秒]；加完 koubo cases build。exclude 写原因就不收。', items: []});
export const addIndex = ({file, desc, at, dur}) => {
  const idx = readIndex();
  const abs = path.resolve(file).replace(/\\/g, '/');
  idx.items = idx.items.filter((x) => !(x.file === abs && (x.at ?? 0) === (at ?? 0)));
  idx.items.push({file: abs, desc, ...(at !== undefined ? {at: Number(at)} : {}), ...(dur !== undefined ? {dur: Number(dur)} : {}), added: new Date().toISOString().slice(0, 10)});
  fs.writeFileSync(INDEX_FILE, JSON.stringify(idx, null, 1));
  return abs;
};
const LACK = {素材: path.join(KOUBO, 'library', '缺素材.json'), 场景: path.join(KOUBO, 'library', '缺场景.json')};
const readLack = (k) => (fs.existsSync(LACK[k]) ? JSON.parse(fs.readFileSync(LACK[k], 'utf8')) : {说明: k === '素材' ? '口播讲到“做了 / 能做”什么、案例画面库里没有这件事的画面（koubo draft 自动记，koubo cases todo 看）。补了素材用 koubo cases add 加进库。' : '像比喻的句子（koubo draft 自动记）。库里只有“对决”场景；做片时做出新场景就按契约登记，这里的句子是以后补场景的清单。', films: {}});
/** koubo draft 排完一条片记一笔：同一条片重排就整条替换 */
export const recordLack = (slug, {missing = [], metaphors = []}) => {
  for (const [k, items] of [['素材', missing], ['场景', metaphors]]) {
    const L = readLack(k);
    if (items.length) L.films[slug] = {at: new Date().toISOString().slice(0, 10), items};
    else delete L.films[slug];
    fs.writeFileSync(LACK[k], JSON.stringify(L, null, 1));
  }
};
/** 两张清单合起来看；片子目录已经没了的（删掉的测试片）不列 */
export const lackReport = (exists) => {
  const out = [];
  for (const k of ['素材', '场景']) {
    const L = readLack(k);
    for (const [slug, f] of Object.entries(L.films)) if (exists(slug)) for (const it of f.items) out.push({kind: k, slug, ...it});
  }
  return out;
};

export const buildCases = (log = console.log) => {
  const curated = [];
  for (const f of curatedScripts()) curated.push(...readCurated(f));
  curated.push(...sheetProofs());
  // 工作台截图：逐张看过写了说明的（library/截图说明.json），写了 exclude 的不收
  const shotsFile = path.join(KOUBO, 'library', '截图说明.json');
  if (fs.existsSync(shotsFile)) {
    const S = JSON.parse(fs.readFileSync(shotsFile, 'utf8'));
    for (const s of S.shots) if (!s.exclude && s.desc) curated.push({id: `截图-${path.basename(s.file, '.png')}`, kind: 'image', src: `${S.root}/${s.file}`, crop: '', desc: s.desc, from: '片场·剪辑工作台截图'});
  }
  // 作者自己加的素材（第 4 期，koubo cases add）：一条一个文件 + “这段能证明什么”，视频可写起点和长度
  const idx = readIndex();
  for (const s of idx.items) {
    if (s.exclude || !s.desc || !fs.existsSync(s.file)) continue;
    const kind = /\.(png|jpe?g|webp)$/i.test(s.file) ? 'image' : 'video';
    curated.push({id: `素材-${path.basename(s.file).replace(/\.[^.]+$/, '')}`, kind, src: s.file.replace(/\\/g, '/'), ...(kind === 'video' ? {at: s.at ?? 0, dur: s.dur ?? 3} : {crop: ''}), desc: s.desc, from: '素材索引'});
  }
  // Claude 做片时给每段真画面起的章节签（tools/harvest.mjs 整理的 例题-Claude.json）补进说明：
  // 说明里写的是“把链接发给 AI，让它自己装”，章节签是“安装使用”——补上以后口播说“怎么去安装”也搜得到（2026-11-14 补短板）
  const harvestFile = path.join(KOUBO, 'library', '例题-Claude.json');
  if (fs.existsSync(harvestFile)) {
    const H = JSON.parse(fs.readFileSync(harvestFile, 'utf8'));
    for (const p of H.proof ?? []) {
      const c = curated.find((x) => x.desc === p.pick);
      if (c && p.tag && !c.desc.includes(p.tag)) c.desc = `${c.desc}（${p.tag}）`;
    }
  }
  // 同一段画面在两条片里都截过：按来源 + 起点去重，两边的说明合并（一条写“自动剪视频：vibe-oss…”、一条写“vibe-oss：…”，两种说法都要搜得到）
  const seen = new Map();
  const cur = curated.filter((c) => {
    const k = `${c.src}@${c.at ?? c.crop ?? ''}`;
    const first = seen.get(k);
    if (first) {
      if (!clean(first.desc).includes(clean(c.desc))) first.desc = `${first.desc} / ${c.desc}`;
      return false;
    }
    if (!fs.existsSync(c.src)) return false;
    seen.set(k, c);
    return true;
  });
  const films = [];
  for (const s of filmSources()) {
    const client = CLIENT.find((c) => c.re.test(s.film));
    if (client && !client.masked) {
      log(`  不进库（客户片，没打码）：${s.id}`);
      continue;
    }
    const p = probe(s.film);
    const lines = parseSrt(fs.readFileSync(s.srt, 'utf8'));
    const last = lines.at(-1)?.to ?? 0;
    if (p.height > p.width) {
      log(`  只算竖版，不进全量：${s.id}`);
      continue;
    }
    if (!lines.length || last > p.duration + 0.5 || p.duration - last > 10) {
      log(`  字幕和成片时间轴对不上（片长 ${p.duration.toFixed(1)}，字幕到 ${last.toFixed(1)}），不进全量：${s.id}`);
      continue;
    }
    films.push({id: s.id, src: s.film, w: p.width, h: p.height, dur: +p.duration.toFixed(2), ...(client ? {masked: client.note} : {}), lines: lines.map((l) => ({from: +l.from.toFixed(2), to: +l.to.toFixed(2), text: l.text}))});
  }
  // 同一条片的几个版本（-v2、音效修正版……）只留最新的一个
  const base = (id) => id.replace(/[-_]?(v\d+|音效修正版|剪辑版|1080p)/g, '');
  const newest = new Map();
  for (const f of films) {
    const k = base(f.id);
    const cur0 = newest.get(k);
    if (!cur0 || fs.statSync(f.src).mtimeMs > fs.statSync(cur0.src).mtimeMs) newest.set(k, f);
  }
  const kept = films.filter((f) => newest.get(base(f.id)) === f);
  if (kept.length < films.length) log(`  同一条片的旧版本不重复收：去掉 ${films.length - kept.length} 条`);
  films.splice(0, films.length, ...kept);
  const lib = {at: new Date().toISOString(), curated: cur, films};
  fs.mkdirSync(path.dirname(LIB_FILE), {recursive: true});
  fs.writeFileSync(LIB_FILE, JSON.stringify(lib, null, 1));
  log(`案例画面库：精选 ${cur.length} 条，全量 ${films.length} 条成片 / ${films.reduce((n, f) => n + f.lines.length, 0)} 句`);
  return lib;
};

export const loadCases = () => (fs.existsSync(LIB_FILE) ? JSON.parse(fs.readFileSync(LIB_FILE, 'utf8')) : null);

const clean = (s) => s.replace(/[\s，。！？、；：,.!?;:…—“”"'（）()]/g, '');
const len = (s) => Array.from(s).length;
/** 两句话有几个字是一样的（粗略的相似度） */
const overlap = (a, b) => {
  const B = new Set(Array.from(clean(b)));
  return Array.from(new Set(Array.from(clean(a)))).filter((c) => B.has(c)).length;
};
/** 两边都在这个词后面接了别的实字、而且接的不一样（知识分享 / 知识库）：不是一回事。接的是虚字或句尾就不算（“还有设计” 可以配 “设计图”） */
/** 重点词的分量：中文按字数；英文词（Claude、Codex）按一个词算 3，不按字母数（不然 Claude 六个字母压过“知识库”三个字） */
const klen = (k) => (/^[A-Za-z0-9]+$/.test(k) ? 3 : len(k));
const FUNC_CH = /[的了和与跟给把被在是也都就还呢吗吧啊、，。！？：:；;“”（）()·\-\s]/;
const compoundClash = (k, line, desc) => {
  if (!line) return false;
  const nextIn = (s) => {
    const t = s.replace(/\s+/g, '');
    const i = t.indexOf(k);
    if (i < 0) return '';
    const ch = Array.from(t.slice(i + k.length))[0] ?? '';
    return FUNC_CH.test(ch) ? '' : ch;
  };
  const a = nextIn(line);
  const b = nextIn(desc);
  return !!a && !!b && a !== b;
};

/**
 * 按重点词找真画面。返回按分数排好的候选（最多 n 条）：
 *   精选里“证明什么”写到了这个词：分高；全量里有一句说到了这个词：按和口播这句话的相似度排。
 */
export const findCases = (lib, key, line = '', n = 3) => {
  if (!lib || !key) return [];
  const k = clean(key);
  if (len(k) < 2) return [];
  const out = [];
  for (const c of lib.curated) {
    const d = clean(c.desc);
    if (!d.includes(k)) continue;
    // 词搭配撞了：口播里“知识”后面跟的是“分享”，说明里“知识”后面跟的是“库”，说的是两样东西，往后排（不删：没有更好的还能用）
    const clash = compoundClash(k, line, c.desc) ? 40 : 0;
    out.push({id: c.id, kind: c.kind, src: c.src, at: c.at, dur: c.dur, crop: c.crop, label: c.desc, from: c.from, score: 100 + klen(k) * 4 + overlap(c.desc, line) - clash, layer: '精选', ...(clash ? {clash: true} : {})});
  }
  for (const f of lib.films) {
    f.lines.forEach((l, i) => {
      if (!clean(l.text).includes(k)) return;
      // 只撞上一个词不够：两句话除了这个词还要有两个字以上一样（“看一下效果”≠“效果也做出来了”）
      if (line && overlap(l.text, line) - new Set(Array.from(k)).size < 2) return;
      // 画面在演这件事多半是说到它的那一刻起的两三秒；太靠片头（开场人脸）不要
      if (l.from < 3) return;
      const dur = Math.min(3, Math.max(1.8, l.to - l.from + 0.4));
      if (l.from + dur > f.dur) return;
      out.push({id: `${f.id}#${i + 1}`, kind: 'video', src: f.src, at: l.from, dur, label: `${f.id.replace(/^\S+·/, '')} ${Math.floor(l.from)} 秒：“${l.text}”`, score: 40 + klen(k) * 3 + overlap(l.text, line) * 2, layer: '全量', ...(f.masked ? {masked: f.masked} : {})});
    });
  }
  out.sort((a, b) => b.score - a.score);
  // 同一条成片里挨得很近的几句只留一句
  const pick = [];
  for (const c of out) if (!pick.some((p) => p.src === c.src && Math.abs((p.at ?? -99) - (c.at ?? -99)) < 4)) pick.push(c);
  return pick.slice(0, n);
};

/** 截一段：视频裁掉下面 15%（原片自带字幕）、缩到 1280 宽、静音；图片按 crop 裁、缩到 1600 宽 */
export const cutCase = (c, outFile) => {
  if (fs.existsSync(outFile)) return outFile;
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  if (c.kind === 'image') {
    ff(['-i', c.src, '-vf', [c.crop, 'scale=1600:-2'].filter(Boolean).join(','), '-frames:v', '1', '-q:v', '3', outFile]);
  } else {
    const raw = outFile.replace(/\.mp4$/, '.raw.mp4');
    ff(['-ss', String(c.at), '-t', String(c.dur), '-i', c.src, '-vf', 'crop=iw:ih*0.85:0:0,scale=1280:-2', '-an', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', raw]);
    const boxes = avatarBoxes(raw);
    if (boxes.length) {
      // delogo 盖掉，再把这一块单独糊一下：头像压在花的画面上时（vibe-oss 的 23 宫格），delogo 会拉出横竖几道线，糊一下就成了一团暗光
      const graph = boxes.map((b, k) => `[v${k}]delogo=x=${b.x}:y=${b.y}:w=${b.w}:h=${b.h},split[a${k}][b${k}];[b${k}]crop=${b.w}:${b.h}:${b.x}:${b.y},boxblur=12:2[p${k}];[a${k}][p${k}]overlay=${b.x}:${b.y}[v${k + 1}]`).join(';');
      ff(['-i', raw, '-filter_complex', `[0:v]null[v0];${graph}`, '-map', `[v${boxes.length}]`, '-an', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outFile]);
      fs.rmSync(raw, {force: true});
    } else fs.renameSync(raw, outFile);
  }
  return outFile;
};

// 别的成片里作者的圆窗头像（2026-11-14 作者看验收样片指出“做分析”那段画面不对：左右被切，右边还露着半个旧头像）：
// 放进新片会多一张脸，截的时候盖掉。头像脸只有 50 px 上下，整幅检测看不到，切成四块各自放大了再找；
// 只盖“小脸、整段都在”的（脸高不到这一块的一半、八成以上的帧都有），大脸是“人在讲话”的镜头，由 draft 整段换掉。
const avatarBoxes = (file) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'koubo-avatar-'));
  const out = [];
  try {
    for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const q = path.join(tmp, `q${qx}${qy}.mp4`);
      ff(['-i', file, '-vf', `crop=iw/2:ih/2:${qx}*iw/2:${qy}*ih/2`, '-an', q]);
      const r = detectFace(q);
      if (!r?.face || r.hit < 0.8 || r.face.h > r.info.height * 0.5) continue;
      const W = r.info.width * 2;
      const H = r.info.height * 2;
      // 圆窗直径约脸高 2.3–2.4 倍（量过两条片），盖的框取 2.9 倍：框边压在红圈上，delogo 会把红边拉成一道“十”字
      const s = Math.round(r.face.h * 2.9);
      const x = Math.max(1, Math.round(r.face.x + qx * r.info.width - s / 2));
      const y = Math.max(1, Math.round(r.face.y + qy * r.info.height - s / 2));
      out.push({x, y, w: Math.min(s, W - 2 - x), h: Math.min(s, H - 2 - y)});
    }
  } finally {
    fs.rmSync(tmp, {recursive: true, force: true});
  }
  return out.filter((b) => b.w > 8 && b.h > 8);
};
// 片表里已经填好的 clip（截好的文件名）倒查是库里哪一段：回合卡要给模型看“现在配的是什么”（2026-11-14 豆包验收：不倒查只能写“现在配的这段”，模型没法判断）
export const describeClip = (lib, clip) => {
  if (!lib || !clip) return null;
  for (const c of lib.curated ?? []) if (caseFile(c) === clip) return c.desc;
  for (const f of lib.films ?? [])
    for (const [i, l] of (f.lines ?? []).entries()) {
      const dur = Math.min(3, Math.max(1.8, l.to - l.from + 0.4));
      if (caseFile({id: `${f.id}#${i + 1}`, kind: 'video', src: f.src, at: l.from, dur}) === clip) return `${f.id.replace(/^\S+·/, '')} ${Math.floor(l.from)} 秒：“${l.text}”`;
    }
  return null;
};
// 文件名：英文部分 + 来源和起点的短哈希（只留英文会撞名：不同成片的同一行号去掉中文后一模一样，后截的会被当成“截过了”）
export const caseFile = (c) => `proof/case-${c.id.replace(/[^\w-]+/g, '_').replace(/_+/g, '_').slice(0, 40)}-${createHash('sha1').update(`${c.src}@${c.at ?? ''}@${c.dur ?? ''}@${c.crop ?? ''}${c.kind === 'image' ? '' : '@av3'}`).digest('hex').slice(0, 8)}.${c.kind === 'image' ? 'jpg' : 'mp4'}`;
