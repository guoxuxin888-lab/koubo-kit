// 渲帧探针：每隔一小段时间渲一帧小图，同时让片子里的版面探针（claude-kit/core/probe.ts）报出
// “人物框在哪、原片怎么映到屏幕上、每块字在哪”，据此算：字压脸、脸不在框里、出界、压平台按钮、字太小、叠字。
// 顺手把其中 12 帧拼成一张图，能看图的看一眼，不能看图的以报告为准。
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {ff} from '../../rough-cut/src/lib.mjs';

const CANVAS_GUARD = 6;
const area = (r) => Math.max(0, r.w) * Math.max(0, r.h);
const inter = (a, b) => {
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  return x1 > x0 && y1 > y0 ? (x1 - x0) * (y1 - y0) : 0;
};
const shrink = (r, k) => ({x: r.x + r.w * k, y: r.y + r.h * k, w: r.w * (1 - 2 * k), h: r.h * (1 - 2 * k)});

/** 渲帧并收探针数据。返回 [{t, stage, texts} | {t, error}] */
export const runProbe = async ({app, slug, step = 0.75, outDir, comp = 'Film', log = console.log}) => {
  const req = createRequire(path.join(app, 'package.json'));
  req('./scripts/remotion-temp.cjs');
  const {bundle} = req('@remotion/bundler');
  const renderer = req('@remotion/renderer');
  const entryPoint = path.join(app, 'src/films', slug, 'entry.tsx');
  const t0 = Date.now();
  const serveUrl = await bundle({entryPoint, publicDir: path.join(app, 'public')});
  process.once('exit', () => {
    try {
      fs.rmSync(serveUrl, {recursive: true, force: true});
    } catch {}
  });
  // 用工程里已经装好的浏览器。不指定的话 Remotion 在“当前目录”下找不到就会自己联网再下一份（270 MB）
  const plat = process.platform === 'win32' ? 'win64' : process.platform === 'darwin' ? (process.arch === 'arm64' ? 'mac-arm64' : 'mac-x64') : process.arch === 'arm64' ? 'linux-arm64' : 'linux64';
  const exe = path.join(app, 'node_modules/.remotion/chrome-headless-shell', plat, `chrome-headless-shell-${plat}`, process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell');
  const browserExecutable = fs.existsSync(exe) ? exe : null;
  if (!browserExecutable) log('  提示：工程里没找到渲染用的浏览器（node_modules/.remotion），Remotion 会联网下载一份（约 270 MB，只下一次）');
  const inputProps = {kouboProbe: true};
  const composition = await renderer.selectComposition({serveUrl, id: comp, inputProps, logLevel: 'error', browserExecutable});
  const {fps, durationInFrames, width, height} = composition;
  const dur = durationInFrames / fps;
  const frames = [];
  for (let t = step / 2; t < dur; t += step) frames.push(Math.min(durationInFrames - 1, Math.round(t * fps)));
  const dir = path.join(outDir, '_frames');
  fs.mkdirSync(dir, {recursive: true});
  const browser = await renderer.openBrowser('chrome', {logLevel: 'error', browserExecutable});
  // 所有探针帧共用一个渲染服务器（2026-11-14）：renderStill 每帧都新开一个服务器、各下一份 aroll.mp4（几百 MB），
  // Windows 上那份文件还被占着删不掉，要等进程退出才清——100 秒的片子一次检查攒 30–40 GB，把 D 盘写满过。
  // 做法：探针期间把 Remotion 内部的 makeOrReuseServer 包一层，第一帧开的服务器后面每帧接着用；Remotion 改了内部结构就退回原来的做法
  let shared = null;
  let restore = () => {};
  try {
    const ps = req(path.join(path.dirname(req.resolve('@remotion/renderer')), 'prepare-server.js'));
    const orig = ps.makeOrReuseServer;
    if (typeof orig === 'function') {
      ps.makeOrReuseServer = async (server, config, extra) => {
        if (server) return orig(server, config, extra);
        if (!shared) shared = await orig(undefined, config, extra);
        return orig(shared.server, config, extra);
      };
      restore = () => (ps.makeOrReuseServer = orig);
    }
  } catch {}
  // Remotion 会把页面的 console 原样打到终端（不受 logLevel 管）：探针一帧一行、一行几 KB，一条片几十 KB，全是给程序看的——渲帧期间滤掉
  const rawWrite = process.stdout.write;
  process.stdout.write = function (chunk, ...rest) {
    if (String(chunk).includes('KOUBO_PROBE ')) {
      const cb = rest.find((r) => typeof r === 'function');
      if (cb) cb();
      return true;
    }
    return rawWrite.call(this, chunk, ...rest);
  };
  const out = [];
  let fails = 0;
  try {
    for (const [i, frame] of frames.entries()) {
      let rec = null;
      const file = path.join(dir, `f${String(i).padStart(4, '0')}.jpg`);
      try {
        await renderer.renderStill({
          composition, serveUrl, output: file, frame, inputProps, imageFormat: 'jpeg', jpegQuality: 72, scale: 0.3, logLevel: 'error', overwrite: true, puppeteerInstance: browser, browserExecutable,
          onBrowserLog: (l) => {
            if (l.text.startsWith('KOUBO_PROBE ')) {
              try {
                const j = JSON.parse(l.text.slice(12));
                if (j.f === frame) rec = j;
              } catch {}
            }
          },
        });
        out.push({t: +(frame / fps).toFixed(2), file, stage: rec?.stage ?? null, texts: rec?.texts ?? null});
      } catch (e) {
        fails++;
        out.push({t: +(frame / fps).toFixed(2), error: String(e?.message || e).split('\n')[0].slice(0, 300)});
        if (fails >= 3) break; // 同一个错不用渲完全片
      }
    }
  } finally {
    process.stdout.write = rawWrite;
    restore();
    if (shared) await shared.cleanupServer(true).catch(() => {});
    await browser.close({silent: true}).catch(() => {});
  }
  log(`  渲了 ${out.filter((o) => !o.error).length} 帧探针（每 ${step} 秒一帧，用时 ${Math.round((Date.now() - t0) / 1000)} 秒）`);
  return {records: out, dur, width, height, fps};
};

/** 12 帧拼图 */
export const contactSheet = (records, outFile) => {
  const ok = records.filter((r) => r.file && fs.existsSync(r.file));
  if (ok.length < 2) return null;
  const n = Math.min(12, ok.length);
  const pick = Array.from({length: n}, (_, i) => ok[Math.min(ok.length - 1, Math.round(((i + 0.5) * ok.length) / n - 0.5))]);
  const cols = Math.min(6, n);
  const rows = Math.ceil(n / cols);
  ff([...pick.flatMap((p) => ['-i', p.file]), '-filter_complex', `${pick.map((_, i) => `[${i}]`).join('')}concat=n=${n}:v=1:a=0,tile=${cols}x${rows}:padding=6:color=0x202020`, '-frames:v', '1', outFile]);
  return {file: outFile, times: pick.map((p) => p.t)};
};

/** 这一刻脸在屏幕上的框：用 media.json 的脸（真位置）经人物框的映射算出来，不信片子自己填的焦点 */
const faceOnScreen = (rec, face, track) => {
  // 由实际 StageShift 呈现模式上报，不读取 DOM data 属性；源画内已有小窗不作为口播取景对象。
  if (rec.stage?.preserveSource === true) return null;
  const m = rec.stage?.map;
  if (!m || !face) return rec.stage?.face ?? null;
  let c = {x: face.x, y: face.y};
  if (track?.length) {
    const st = rec.t + (m.from ?? 0);
    const a = [...track].reverse().find((p) => p.at <= st) ?? track[0];
    const b = track.find((p) => p.at > st) ?? a;
    const k = b.at > a.at ? (st - a.at) / (b.at - a.at) : 0;
    c = {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k};
  }
  const w = (face.w ?? face.h * 0.74) * m.s;
  const h = face.h * m.s;
  return {x: m.ox + c.x * m.s - w / 2, y: m.oy + c.y * m.s - h / 2, w, h};
};

/** 字幕动效里每个字是单独的元素：把同一行、挨着的字并回一句话 */
const mergeTexts = (texts) => {
  const rows = [...texts].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2) || a.x - b.x);
  const out = [];
  for (const t of rows) {
    const cy = t.y + t.h / 2;
    const m = out.find((o) => Math.abs(o.y + o.h / 2 - cy) < 0.35 * Math.max(o.h, t.h) && Math.abs(o.fs - t.fs) < 0.25 * o.fs && t.x - (o.x + o.w) < 0.9 * o.fs && t.x + t.w > o.x - 0.9 * o.fs);
    if (!m) {
      out.push({...t});
      continue;
    }
    const x0 = Math.min(m.x, t.x);
    const y0 = Math.min(m.y, t.y);
    m.s = t.x >= m.x ? m.s + t.s : t.s + m.s;
    m.w = Math.max(m.x + m.w, t.x + t.w) - x0;
    m.h = Math.max(m.y + m.h, t.y + t.h) - y0;
    m.x = x0;
    m.y = y0;
    m.a = Math.max(m.a, t.a);
    m.u = m.u && t.u ? 1 : 0;
  }
  return out;
};

/** 按时间归并：连续几帧都有同一类问题算一处，列出涉及的字（最多 3 块） */
const timeRuns = (hits, step) => {
  const runs = [];
  for (const h of [...hits].sort((a, b) => a.t - b.t)) {
    const last = runs.at(-1);
    if (last && h.t - last.to <= step * 1.6) {
      last.to = h.t;
      last.v = Math.max(last.v, h.v);
      if (h.t !== last.lastT) last.n++;
      last.lastT = h.t;
      if (!last.texts.some((x) => x.includes(h.text) || h.text.includes(x))) last.texts.push(h.text);
      else last.texts = last.texts.map((x) => (h.text.includes(x) ? h.text : x));
    } else runs.push({from: h.t, to: h.t, v: h.v, n: 1, lastT: h.t, texts: [h.text]});
  }
  return runs.map((r) => ({...r, text: [...new Set(r.texts)].sort((a, b) => b.length - a.length).slice(0, 3).map((x) => `“${x}”`).join('、') + (r.texts.length > 3 ? ' 等' : '')}));
};

const groupRuns = (hits, step) => {
  // hits: [{key, t, v, text}] → 同一个 key 时间相邻的并成一段
  const by = new Map();
  for (const h of hits) {
    const runs = by.get(h.key) ?? [];
    const last = runs.at(-1);
    if (last && h.t - last.to <= step * 1.6) {
      last.to = h.t;
      last.v = Math.max(last.v, h.v);
      last.n++;
    } else runs.push({from: h.t, to: h.t, v: h.v, n: 1, text: h.text});
    by.set(h.key, runs);
  }
  return [...by.values()].flat();
};
const span = (r, step) => (r.n === 1 ? `${r.from.toFixed(1)} 秒` : `${Math.max(0, r.from - step / 2).toFixed(1)}–${(r.to + step / 2).toFixed(1)} 秒`);

// designed：片表里“故意叠字”的版式（keyUnder 小字压大字下沿、fadeBase 大字压浅底……）的时间和字，这段时间里这几块字叠在一起不报（第 4 期）
export const layoutFindings = ({records, width, height, step, face, track, noFace = false, sheet = false, designed = []}) => {
  const inDesign = (t, x, y) => designed.some((d) => t >= d.at - 0.05 && t <= d.until + 0.45 && [x, y].every((s) => d.strs.some((w) => w.includes(s) || s.includes(w))));
  const out = [];
  const add = (level, id, msg, fix) => out.push({level, id, msg, ...(fix ? {fix} : {})});
  const errs = records.filter((r) => r.error);
  if (errs.length) {
    const first = errs[0];
    const m404 = first.error.match(/Error loading (?:image|video|audio)? ?with src: \S*?\/public\/(\S+)/);
    add('error', 'R01', `渲到 ${first.t} 秒报错，片子出不来：${m404 ? `素材加载不了 public/${m404[1]}` : first.error}`, m404 ? '这个文件不存在或名字写错了；看上面 A01 / A02 的提示' : '先把这个报错修掉再检查版面');
  }
  const good = records.filter((r) => !r.error);
  if (!good.length) return out;
  if (!good.some((r) => r.stage)) {
    add('info', 'P00', '这条片没用 CK88 人物框（StageShift），压脸和取景检查跳过；只查了出界和字号');
  } else if (good.filter((r) => r.stage).every((r) => r.stage.preserveSource === true)) {
    add('info', 'P00', '完整原画模式：跳过人物跟脸检查，继续检查文字出界、平台按钮区、字号和叠字');
  } else if (!face && !good.some((r) => r.stage?.face && !r.stage.preserveSource) && !noFace) {
    add('warn', 'P00', '不知道脸在哪（没有 media.json 的脸框，片子也没传 sourceFace），压脸和取景没法查', '跑 rough-cut 的 face');
  }
  const faceHits = [];
  const cutHits = [];
  const offHits = [];
  const btnHits = [];
  const smallHits = [];
  const pileHits = [];
  for (const r of good) {
    const fr = r.stage ? faceOnScreen(r, face, track) : null;
    const box = r.stage?.box;
    if (fr && box && area(box) > 4 && area(fr) > 4) {
      const vis = inter(fr, box) / area(fr);
      if (vis < 0.85) cutHits.push({key: r.stage.shape, t: r.t, v: 1 - vis, text: r.stage.shape});
    }
    const texts = mergeTexts((r.texts ?? []).filter((x) => x.a >= 0.5 && x.s !== ''));
    for (const x of texts) {
      // 垫在人物后面的内容（u = 1）盖不住脸，不算压脸
      if (fr && box && !x.u) {
        const core = shrink({x: Math.max(fr.x, box.x), y: Math.max(fr.y, box.y), w: Math.min(fr.x + fr.w, box.x + box.w) - Math.max(fr.x, box.x), h: Math.min(fr.y + fr.h, box.y + box.h) - Math.max(fr.y, box.y)}, 0.1);
        if (area(core) > 100) {
          const ov = inter(x, core);
          if (ov > 0.04 * area(core) || ov > 0.25 * area(x)) faceHits.push({key: x.s, t: r.t, v: ov / area(x), text: x.s});
        }
      }
      if (x.x < -CANVAS_GUARD || x.y < -CANVAS_GUARD || x.x + x.w > width + CANVAS_GUARD || x.y + x.h > height + CANVAS_GUARD) offHits.push({key: x.s, t: r.t, v: 1, text: x.s});
      if (height > width && inter(x, {x: 940, y: 1000, w: width - 940, h: 640}) > 0.15 * area(x)) btnHits.push({key: x.s, t: r.t, v: 1, text: x.s});
      const minFs = height > width ? 52 : 38;
      if (x.fs < minFs && x.a >= 0.8) smallHits.push({key: x.s, t: r.t, v: x.fs, text: x.s});
    }
    for (let i = 0; i < texts.length; i++)
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i];
        const b = texts[j];
        if (a.s === b.s || a.s.includes(b.s) || b.s.includes(a.s)) continue; // 残影、描边层是同一个字
        if (inDesign(r.t, a.s, b.s)) continue; // 版式本来就是叠着排的
        const ov = inter(a, b) / Math.min(area(a), area(b));
        if (ov > 0.3) pileHits.push({key: 'pile', t: r.t, v: ov, text: `${a.s} × ${b.s}`});
      }
  }
  for (const g of timeRuns(faceHits, step)) add('error', 'P01', `字压在脸上：${span(g, step)} ${g.text}（这块字最多有 ${Math.round(g.v * 100)}% 在脸上）`, '字放进空位：字幕动效用 fxGroup(KEYS, at, …)，小签的 y 用 tagY(KEYS, at)（system/slots.ts）；近景全屏没有空位，就先把人物换成大卡片（shape: card）');
  for (const g of groupRuns(cutHits, step)) add(g.v > 0.5 ? 'error' : 'warn', 'P02', g.v > 0.5 ? `人物框里看不到脸：形状 ${g.text} ${span(g, step)}（脸露出不到 ${Math.round((1 - g.v) * 100)}%）` : `脸被人物框切掉约 ${Math.round(g.v * 100)}%：形状 ${g.text} ${span(g, step)}`, sheet ? '片表的人物框已经是自动取景：这是近景原片放进矮框的老问题（比喻场景上面那条矮卡片，手写版也一样切到额头），切得不多可以不管；要改就把这一段换成高一点的框（片表里 shape 换成 card）' : '传 sourceFace={media.face} 并删掉手填的 zoom（自动取景）；还被切就是这个框装不下近景的脸，换高一点的框');
  for (const g of timeRuns(offHits, step)) add('error', 'P03', `字出了画面：${span(g, step)} ${g.text}`, '缩短文字或换版式；位置用空位');
  for (const g of timeRuns(btnHits, step)) add('warn', 'P04', `字压到右侧平台按钮区（x 940 以右、y 1000–1640）：${span(g, step)} ${g.text}`, '往左挪，或放进空位');
  const small = groupRuns(smallHits, step);
  if (small.length) add('warn', 'P05', `有 ${small.length} 处字偏小（屏幕上行高不到 ${height > width ? 52 : 38} px）：${small.slice(0, 4).map((g) => `“${g.text}”${Math.round(g.v)}px`).join('、')}${small.length > 4 ? ' 等' : ''}`, '字幕动效调大 u；得意黑偏窄，看着会比数字小');
  for (const g of timeRuns(pileHits, step).filter((g) => g.n >= 2)) add('warn', 'P06', `两块字叠在一起：${span(g, step)} ${g.text}`, '错开时间（上一块收干净再出下一块），或换空位');
  return out;
};
