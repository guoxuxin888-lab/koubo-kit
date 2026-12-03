// 稳定渲染和抽帧（横竖两个工程逐字节相同），由 film.mjs 调用：
//   render <slug> [合成ID=Film] [--proxy] [--from 秒] [--to 秒] [--seg 秒] [--resume] [--concurrency N] [--cache GB] [--loudnorm]
//          --cache：视频帧缓存（默认 max(1.5 GB, 空闲内存一半)；内存紧时缓存太小会报 No frame found）
//          --loudnorm：声音编码时整片拉到 −14 LUFS、真峰值 −1.5 dB（交付版用；单遍，交付前仍按 skill 量一次）
//   still  <slug> <秒> [秒...] [--comp 合成ID] [--full]
// 只打包一次；按段渲染（画面 mp4、声音 wav 分开出），每段失败自动重试 3 次，--resume 跳过已完成的段；
// 最后画面无损拼接、声音拼好后只编码一次（分段各自编 AAC 再拼，接缝会错位）。屏幕只打印每段结果和最终结论，省得刷屏。
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const log = (m) => console.log(m);
const short = (e) => String(e?.message || e).split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 3).join(' | ').slice(0, 300);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const secs = (ms) => `${Math.round(ms / 1000)}s`;

function parse(args) {
  const flags = {}, pos = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) pos.push(a);
    else if (['--proxy', '--resume', '--full', '--keep', '--loudnorm'].includes(a)) flags[a.slice(2)] = true;
    else flags[a.slice(2)] = args[++i];
  }
  return {flags, pos};
}

function tools(app) {
  const ok = (bin) => !spawnSync(bin, ['-version'], {stdio: 'ignore'}).error;
  // 没装 ffmpeg 就用 Remotion 自带的
  const via = (name) => (ok(name) ? (a) => spawnSync(name, a, {encoding: 'utf8'}) : (a) => spawnSync(process.execPath, ['scripts/remotion-run.cjs', name, ...a], {cwd: app, encoding: 'utf8'}));
  return {ffmpeg: via('ffmpeg'), ffprobe: via('ffprobe')};
}

async function prepare(app, slug, comp) {
  const req = createRequire(path.join(app, 'package.json'));
  req('./scripts/remotion-temp.cjs');
  const {bundle} = req('@remotion/bundler');
  const renderer = req('@remotion/renderer');
  const entryPoint = path.join(app, 'src/films', slug, 'entry.tsx');
  if (!fs.existsSync(entryPoint)) throw new Error(`没有 ${entryPoint}，先 npm run film -- new ${slug}`);
  const t = Date.now();
  const serveUrl = await bundle({entryPoint, publicDir: path.join(app, 'public')});
  // bundle 带整份 public 的副本（几百 MB），用完就删；Chrome 还占着的零碎留给下次启动清
  process.once('exit', () => fs.rmSync(serveUrl, {recursive: true, force: true}));
  const composition = await renderer.selectComposition({serveUrl, id: comp, inputProps: {}, logLevel: 'error'});
  log(`打包完成 ${secs(Date.now() - t)}：${comp} ${composition.width}×${composition.height} ${composition.fps}fps ${(composition.durationInFrames / composition.fps).toFixed(2)}s`);
  return {serveUrl, composition, renderer};
}

export async function renderFilm({app, top, slug, args}) {
  const {flags, pos} = parse(args);
  const comp = pos[0] || 'Film';
  const t0 = Date.now();
  const {serveUrl, composition, renderer} = await prepare(app, slug, comp);
  const {fps, durationInFrames: dur} = composition;
  const a = flags.from ? Math.max(0, Math.round(Number(flags.from) * fps)) : 0;
  const b = flags.to ? Math.min(dur - 1, Math.round(Number(flags.to) * fps) - 1) : dur - 1;
  if (!(b >= a)) throw new Error(`范围不对：${flags.from}–${flags.to}s`);
  const scale = flags.proxy ? 0.5 : 1;
  // 2026-12-02：内存紧（空闲 2 GB 左右）时 Remotion 默认按空闲内存给视频帧缓存，缓存太小 → 取帧连续报 “No frame found”（随机位置、只在有视频的片子）。
  // 缓存定下限 1.5 GB（空闲多时用空闲的一半，--cache <GB> 指定）；空闲不到 4 GB 时并发最多 3（--concurrency 指定则照指定）
  const freeGB = os.freemem() / 1024 ** 3;
  const cacheBytes = Math.round((Number(flags.cache) || Math.max(1.5, freeGB / 2)) * 1024 ** 3);
  const autoConc = Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2)));
  const concurrency = Number(flags.concurrency) || (freeGB < 4 ? Math.min(3, autoConc) : autoConc);
  const name = comp + (flags.from || flags.to ? `-${(a / fps).toFixed(1)}-${((b + 1) / fps).toFixed(1)}s` : '') + (flags.proxy ? '-proxy' : '');
  const delivery = path.join(top, 'projects', slug, 'delivery');
  const parts = path.join(delivery, '.parts', name);
  const out = path.join(delivery, `${name}.mp4`);
  if (!flags.resume) fs.rmSync(parts, {recursive: true, force: true});
  fs.mkdirSync(parts, {recursive: true});
  const segFrames = Math.max(fps, Math.round((Number(flags.seg) || 60) * fps));
  const segs = [];
  for (let s = a; s <= b; s += segFrames) segs.push([s, Math.min(b, s + segFrames - 1)]);
  log(`渲染 ${((b - a + 1) / fps).toFixed(1)}s，${segs.length} 段，并发 ${concurrency}，视频帧缓存 ${(cacheBytes / 1024 ** 3).toFixed(1)} GB（空闲内存 ${freeGB.toFixed(1)} GB）${flags.proxy ? '，半尺寸代理' : ''}`);

  const attempt = async (label, file, opts) => {
    if (fs.existsSync(file + '.ok')) return log(`${label} 已完成，跳过`);
    for (let k = 1; k <= 3; k++) {
      const t = Date.now();
      try {
        await renderer.renderMedia({composition, serveUrl, outputLocation: file, concurrency, logLevel: 'error', offthreadVideoCacheSizeInBytes: cacheBytes, ...opts});
        fs.writeFileSync(file + '.ok', '');
        return log(`${label} 完成 ${secs(Date.now() - t)}`);
      } catch (e) {
        log(`${label} 第 ${k} 次失败：${short(e)}`);
        if (k === 3) throw new Error(`${label} 连续 3 次失败。修好后加 --resume 续跑，已完成的段不重渲`);
        await sleep(5000 * k);
      }
    }
  };
  const list = [], audio = [];
  for (const [i, [s, e]] of segs.entries()) {
    const file = path.join(parts, `v-${String(s).padStart(6, '0')}.mp4`);
    const wav = file.replace(/\.mp4$/, '.wav');
    list.push(`file '${path.basename(file)}'`);
    audio.push(`file '${path.basename(wav)}'`);
    await attempt(`段 ${i + 1}/${segs.length}（${(s / fps).toFixed(1)}–${((e + 1) / fps).toFixed(1)}s）`, file, {codec: 'h264', frameRange: [s, e], scale, separateAudioTo: wav});
  }

  const {ffmpeg, ffprobe} = tools(app);
  fs.writeFileSync(path.join(parts, 'list.txt'), list.join('\n') + '\n');
  fs.writeFileSync(path.join(parts, 'audio.txt'), audio.join('\n') + '\n');
  const r = ffmpeg(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(parts, 'list.txt'), '-f', 'concat', '-safe', '0', '-i', path.join(parts, 'audio.txt'),
    '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', ...(flags.loudnorm ? ['-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000'] : []), '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', out]);
  if (r.status !== 0) throw new Error(`拼接失败：${(r.stderr || r.error || '').toString().slice(0, 300)}`);
  const p = ffprobe(['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets:format=duration', '-of', 'default=nw=1:nk=1', out]);
  const [frames, duration] = (p.stdout || '').trim().split(/\s+/);
  const want = b - a + 1;
  if (Number(frames) !== want) throw new Error(`帧数不对：应 ${want}，实际 ${frames}。分段保留在 ${parts}`);
  if (!flags.keep) fs.rmSync(parts, {recursive: true, force: true});
  log(`完成 ${secs(Date.now() - t0)}：${out}\n  ${frames} 帧，${Number(duration).toFixed(2)}s，${(fs.statSync(out).size / 1048576).toFixed(1)}MB`);
}

export async function stillFilm({app, top, slug, args}) {
  const {flags, pos} = parse(args);
  const times = pos.map(Number).filter((n) => Number.isFinite(n));
  if (!times.length) throw new Error('用法：npm run film -- still <slug> <秒> [秒...] [--comp 合成ID] [--full]');
  const comp = flags.comp || 'Film';
  const {serveUrl, composition, renderer} = await prepare(app, slug, comp);
  const dir = path.join(top, 'projects', slug, 'edit', 'stills');
  fs.mkdirSync(dir, {recursive: true});
  for (const t of times) {
    const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(t * composition.fps)));
    const output = path.join(dir, `${comp}-${t.toFixed(2)}s.jpg`);
    await renderer.renderStill({composition, serveUrl, output, frame, imageFormat: 'jpeg', jpegQuality: 80, scale: flags.full ? 1 : 0.5, logLevel: 'error', overwrite: true});
    log(output);
  }
}
