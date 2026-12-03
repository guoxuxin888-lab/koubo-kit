// 不渲染就能查的：文件齐不齐、原片尺寸写没写错、引用的素材和图标在不在、字幕、人声响度、字幕动效密度。
// 每条发现：{level: 'error' | 'warn' | 'info', id, msg, fix}。id 是规则编号，skill 里按编号写“报了怎么改”。
import fs from 'node:fs';
import path from 'node:path';
import {loudness, probe} from '../../rough-cut/src/lib.mjs';
import {RC} from './config.mjs';

const MEDIA_EXT = /\.(png|jpe?g|webp|svg|gif|mp4|mov|webm|wav|mp3|m4a|json|ttf|otf|woff2?)$/i;

const lev = (a, b) => {
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const nearest = (name, pool, n = 3) => [...pool].sort((x, y) => lev(name, x) - lev(name, y)).slice(0, n);

/** 片子目录里的源码（不含 json） */
/** 去掉注释（行号不变）：注释里的示例、说明不算代码 */
const stripComments = (text) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1'))
    .join('\n');
export const filmSources = (film) =>
  fs.existsSync(film)
    ? fs.readdirSync(film).filter((f) => /\.tsx?$/.test(f)).map((f) => ({file: f, text: stripComments(fs.readFileSync(path.join(film, f), 'utf8'))}))
    : [];

/** 把源码里拼出来的素材路径尽量还原成字符串：字符串常量、`${DIR}/x.mp4`、VI('xx') 这种一行小函数 */
const assetRefs = (sources) => {
  const consts = {};
  const helpers = {};
  for (const {text} of sources) {
    for (const m of text.matchAll(/const\s+([A-Za-z_]\w*)\s*(?::\s*string\s*)?=\s*(['"`])([^'"`\n]*)\2\s*;/g)) consts[m[1]] = m[3];
    for (const m of text.matchAll(/const\s+([A-Za-z_]\w*)\s*=\s*\(\s*(\w+)\s*(?::\s*string\s*)?\)\s*(?::\s*string\s*)?=>\s*`([^`\n]*)`/g)) helpers[m[1]] = {param: m[2], tpl: m[3]};
  }
  const fill = (s) => s.replace(/\$\{(\w+)\}/g, (all, n) => (n in consts ? consts[n] : all));
  const refs = [];
  for (const {file, text} of sources) {
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (/^\s*import\s/.test(line) || /^\s*\/\//.test(line)) return;
      const code = line.replace(/\/\/.*$/, '');
      for (const m of code.matchAll(/(['"`])([^'"`\n]+)\1/g)) {
        const v = fill(fill(m[2]));
        // 以点开头的不是路径（'.mp4' 这种是在判断扩展名，'./x.json' 是 import）
        if (MEDIA_EXT.test(v) && !v.includes('${') && !v.startsWith('.') && !v.startsWith('/') && !/^https?:/.test(v) && !/\s/.test(v)) refs.push({file, line: i + 1, path: v, raw: m[2]});
      }
      for (const [name, h] of Object.entries(helpers)) {
        for (const m of code.matchAll(new RegExp(`\\b${name}\\(\\s*(['"])([^'"\\n]+)\\1\\s*\\)`, 'g'))) {
          const v = fill(fill(h.tpl.replace(new RegExp(`\\$\\{${h.param}\\}`, 'g'), m[2])));
          if (MEDIA_EXT.test(v) && !v.includes('${')) refs.push({file, line: i + 1, path: v, raw: `${name}('${m[2]}')`});
        }
      }
    });
  }
  return refs;
};

export const staticCheck = ({w, app, slug, sheet = false}) => {
  const out = [];
  const add = (level, id, msg, fix) => out.push({level, id, msg, ...(fix ? {fix} : {})});
  const pub = path.join(app, 'public');
  const sources = filmSources(w.film);
  // 呈现选择来自 film.json，不写入 cut 会重建的 media.json。片表内核另行严格校验类型/镜头。
  let preserveSource = false;
  if (sheet) {
    try { preserveSource = JSON.parse(fs.readFileSync(path.join(w.film, 'film.json'), 'utf8')).media?.preserveSource === true; }
    catch { /* 片表缺失/语法错误由 loadSheet 报告；不能据此免除人物检查。 */ }
  }

  // ── F 文件 ──
  if (!sources.length) {
    add('error', 'F01', `没有片子源码：${w.film}`, `在工程里跑 npm run film -- new ${slug} "<片名>"，或用 koubo new 生成骨架`);
    return {findings: out, media: null, caps: null, sources};
  }
  const arollP = path.join(w.pub, 'aroll.mp4');
  const mediaP = path.join(w.pub, 'media.json');
  let media = fs.existsSync(mediaP) ? JSON.parse(fs.readFileSync(mediaP, 'utf8')) : null;
  if (!fs.existsSync(arollP)) add('warn', 'F02', `标准素材名没用上：没有 public/projects/${slug}/aroll.mp4（粗剪工具的产物）`, '粗剪用 rough-cut 的 cut，产物固定叫 aroll.mp4 / voice.wav / media.json，不要自己起名');
  if (!media) add('warn', 'F03', '没有 media.json（画面尺寸、时长、脸框）——取景和压脸检查都靠它', `${RC} face --project <portrait|landscape> --slug ${slug}`);
  else if (preserveSource) add('info', 'F06', '片表启用完整原画：演示源及已有小窗保持原位，不要求人物跟脸取景；仍查文字出界、平台按钮区、字号和叠字');
  else if (media.face === null) add('info', 'F05', '这条片量过脸了，画面里没有人：按“画面片”做（全程全屏，不缩人物框），压脸检查不适用');
  else if (!media.face) add('warn', 'F04', 'media.json 里没有脸框（face）', '跑 rough-cut 的 face；检不出来用 --marker 或 --face');

  const all = sources.map((s) => s.text).join('\n');

  // ── N 原片尺寸：代码里手写的和实际不一致 ──
  const videoRef = assetRefs(sources).find((r) => /\.(mp4|mov|webm)$/i.test(r.path) && /aroll|video/i.test(r.path));
  const videoFile = videoRef ? path.join(pub, videoRef.path) : arollP;
  const real = fs.existsSync(videoFile) ? probe(videoFile) : null;
  const nat = all.match(/NATIVE\s*=\s*\{\s*w:\s*(\d+)\s*,\s*h:\s*(\d+)\s*\}/) ?? all.match(/native=\{\{\s*w:\s*(\d+)\s*,\s*h:\s*(\d+)\s*\}\}/);
  if (nat && real && (Number(nat[1]) !== real.width || Number(nat[2]) !== real.height))
    add('error', 'N01', `代码里写的原片尺寸是 ${nat[1]}×${nat[2]}，实际画面是 ${real.width}×${real.height}（手机竖拍的原片登记的是横的宽高加旋转，容易看反）`, '删掉手写的尺寸，改成读 media.json：native={media.aroll} sourceFace={media.face}');
  if (!sheet && /sourceFace=/.test(all) === false && /StageShift/.test(all)) add('warn', 'N02', '人物框没传 sourceFace：取景靠手填的 zoom，检查工具也没法判断脸在不在框里', '传 sourceFace={media.face}，keys 里的 zoom 全删掉（自动取景）');
  const zooms = [...all.matchAll(/\bzoom:\s*(?:Z\.\w+|[\d.]+)/g)].length;
  if (/sourceFace=/.test(all) && zooms) add('info', 'N03', `传了 sourceFace 还写了 ${zooms} 处 zoom：这些会乘在自动取景上，一般不需要`);

  // ── A 素材和图标 ──
  for (const r of assetRefs(sources)) {
    const p = path.join(pub, r.path);
    if (fs.existsSync(p)) continue;
    const dir = path.dirname(p);
    const pool = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    add('error', 'A01', `${r.file}:${r.line} 引用的素材不存在：public/${r.path}（代码里写的是 ${r.raw}）`, pool.length ? `这个目录里最像的：${nearest(path.basename(p), pool).join('、')}` : `目录也不存在：public/${path.dirname(r.path)}`);
  }
  const viFile = path.join(app, 'src/claude-kit/core/vi-icons.ts');
  if (fs.existsSync(viFile)) {
    const vi = fs.readFileSync(viFile, 'utf8');
    const ids = new Set([...vi.matchAll(/'(vi-[a-z0-9-]+)'\s*:/g)].map((m) => m[1]));
    for (const {file, text} of sources)
      for (const m of text.matchAll(/(?:obj|object|icon)\s*:\s*['"`](vi-[a-z0-9-]+)['"`]/g))
        if (!ids.has(m[1])) add('error', 'A02', `${file} 用的图标 ${m[1]} 不在图标库里`, `最像的：${nearest(m[1], ids).join('、')}（查图标用 skill 的 vi-icon-find.mjs）`);
  }

  // ── C 字幕 ──
  const capP = path.join(w.film, 'captions.json');
  let caps = null;
  if (!fs.existsSync(capP)) add('warn', 'C01', '片子目录里没有 captions.json', 'rough-cut 的 captions 会生成');
  else {
    caps = JSON.parse(fs.readFileSync(capP, 'utf8'));
    const dur = media?.aroll?.dur ?? real?.duration;
    const bad = caps.filter((l, i) => !(l.to > l.from) || (i && l.from < caps[i - 1].from));
    if (bad.length) add('error', 'C02', `字幕有 ${bad.length} 行时间不对（结束不晚于开始，或顺序倒了）：${bad.slice(0, 3).map((l) => l.text).join(' / ')}`);
    if (dur && caps.at(-1).to > dur + 0.15) add('error', 'C03', `字幕末行到 ${caps.at(-1).to} 秒，画面只有 ${dur} 秒`, '字幕是在 1 倍速粗剪上做的话，captions 加 --from-1x');
    const long = caps.filter((l) => [...l.text].length > 16);
    if (long.length) add('warn', 'C04', `${long.length} 行字幕超过 16 个字（屏幕上会自动断行，但按“第几行、第几个字”定时间会不准）：${long.slice(0, 3).map((l) => l.text).join(' / ')}`, '重跑 rough-cut 的 captions，会按空格拆开');
  }

  // ── L 人声 ──
  const voiceRef = assetRefs(sources).find((r) => /\.(wav|mp3|m4a)$/i.test(r.path) && /voice/i.test(r.path));
  const voiceFile = voiceRef ? path.join(pub, voiceRef.path) : path.join(w.pub, 'voice.wav');
  if (!sheet && !voiceRef && !/voice/i.test(all)) add('warn', 'L03', '片子没有单独的人声文件（人声烘在画面文件里）：响度和混音没法单独控制，也没法做母带前的余量', '粗剪用 rough-cut 的 cut，人声单独出 voice.wav；片子里 StageShift 传 muted，人声自己放一条 <Audio>');
  else if (fs.existsSync(voiceFile)) {
    const l = loudness(voiceFile);
    if (l.I < -14.5 || l.I > -12.5) add(l.I < -16 || l.I > -11.5 ? 'error' : 'warn', 'L01', `人声 ${l.I} LUFS，标准是 −13.5（±1）：${path.basename(voiceFile)}`, `${RC} voice <原人声> <新人声>，不要自己写压缩限幅`);
    if (l.peak > -1) add('error', 'L02', `人声峰值 ${l.peak} dB，高于 −1 dB`, '同上，用 rough-cut 的 voice');
  } else add('warn', 'L03', '没找到人声文件（voice.wav）：人声要是烘在画面文件里，响度和混音都没法单独控制', '粗剪用 rough-cut 的 cut，人声单独出 voice.wav');
  if (/StageShift/.test(all) && !/HEADROOM/.test(all)) add('warn', 'L04', '混音没留余量（没有 HEADROOM）：人声、音乐、音效相加可能顶过 0 dB 削波', '照骨架：三路都乘 HEADROOM = 0.7，渲染不加 --loudnorm，出来后跑 rough-cut 的 master');

  // ── X 字幕动效 ──
  const fxUsed = [...all.matchAll(/\bfx\.(\w+)\s*\(/g)].map((m) => m[1]);
  const dur = media?.aroll?.dur ?? real?.duration ?? caps?.at(-1)?.to;
  if (dur && !sheet) {
    const need = Math.ceil(dur / 8);
    if (fxUsed.length < need) add('warn', 'X01', `字幕动效 ${fxUsed.length} 处，这条片 ${Math.round(dur)} 秒至少要 ${need} 处（时长 ÷ 8）`, 'skill 的 scripts/caption-fx-plan.mjs 出草稿；连续 12 秒没有只能是因为在放实拍或场景');
  }
  const dup = [...new Set(fxUsed.filter((n, i) => fxUsed.indexOf(n) !== i && !['list', 'act'].includes(n)))];
  if (dup.length) add('warn', 'X02', `同一种字幕动效版式用了不止一次：${dup.join('、')}`, '换一种版式（句型 → 版式表在 skill 的 portrait-kit.md）');
  if (/fxMuteLines\s*\(/.test(all)) add('warn', 'X03', '用了 fxMuteLines（按时间窗让字幕让位）：会连带吞掉后面的行', '改用 system/slots.ts 的 replacedLines，或按行号过滤');
  if (/<CaptionFX[^>]*box=\{(?:fxBox\(|BOX_CHEST|BOX\b)/.test(all) && fxUsed.length > 1 && !/fxGroup\s*\(/.test(all) && (all.match(/<CaptionFX/g) ?? []).length === 1)
    add('warn', 'X04', '几处字幕动效共用一个 <CaptionFX box>：每处是按各自盒子尺寸算的坐标，放进同一个盒子位置会错', '每处用 fxGroup(KEYS, at, (b) => fx.xxx(b, …))，一处一个 <CaptionFX box={g.box}>');

  return {findings: out, media, caps, sources, real};
};
