// 找素材、记来源、打码（2026-12-01）→ projects/<slug>/assets.json + public/projects/<slug>/assets/
//   1. 作者给的素材文件夹：--from <目录>[=说明][!peer]（说明 = 这一批是什么，比如“团购主图”；!peer = 同行素材，多糊背书数字）
//      每个文件：复制 → 自动打码（scripts/mask.mjs）→ 记原路径、SHA-256、找到并糊掉了什么、复查结果
//   2. 作者做过的成片画面库（koubo 案例库，--cases）：按字幕每句找能佐证的画面，截 2–3 秒，盖掉别的片子里的头像，再按打码规则过一遍
// 用法：node scripts/assets.mjs <slug> --from "D:/素材/主图=团购主图" --from "D:/素材/同行=同行主图!peer" [--desc 说明.json] [--cases] [--exclude ai-design]
//   视频另出一份 480 宽的小代理（small），图片墙同时放二十几段时用；同名封面图跳过。
// 产出的每一条都写清来源；打码复查没过（还能认出字）的标 needsCheck，必须人看一眼。OCR 认不出的（半透明水印、Logo 图形）也要人看——
// 所以最后出一张 assets-check.jpg 打码检查图，全部素材缩略图一张，看一眼就行。
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {readSrt} from './sheet.mjs';
import {maskFile} from './mask.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KOUBO = path.resolve(APP, '../koubo/src/cases.mjs');
const MEDIA = /\.(png|jpe?g|webp|mp4|mov|webm)$/i;
const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : MEDIA.test(e.name) ? [path.join(d, e.name)] : []));
const ascii = (s) => s.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').slice(0, 40);

/** 视频再出一份小尺寸代理（480 宽、无声），图片墙一次放二十几段时用它，渲染不卡 */
const smallCopy = (out) => {
  const small = out.replace(/\.mp4$/i, '.small.mp4');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', 'scale=480:-2', '-an', '-c:v', 'libx264', '-crf', '24', '-pix_fmt', 'yuv420p', small], {encoding: 'utf8'});
  return r.status === 0 ? path.relative(path.join(APP, 'public'), small).replace(/\\/g, '/') : undefined;
};

export const collect = ({slug, from = [], cases = false, exclude = [], desc = {}, log = console.log}) => {
  const proj = path.join(APP, 'projects', slug);
  const pub = path.join(APP, 'public', 'projects', slug, 'assets');
  fs.mkdirSync(pub, {recursive: true});
  const items = [];
  let k = 0;
  for (const spec of from) {
    const m = spec.match(/^(.*?)(?:=([^!]*))?(!peer)?$/);
    // --from 可以是文件夹，也可以是单个文件（比如一条成片）
    const src = path.resolve(m[1]);
    const single = fs.statSync(src).isFile();
    const dir = single ? path.dirname(src) : src;
    const label = m[2] || path.basename(src);
    const peer = !!m[3];
    const all = single ? [src] : walk(dir).sort();
    // 同名的封面图和视频只要视频（画风图鉴每段都带一张 jpg 封面）
    const vids = new Set(all.filter((f) => /\.(mp4|mov|webm)$/i.test(f)).map((f) => f.replace(/\.\w+$/, '')));
    for (const f of all) {
      const isVid = /\.(mp4|mov|webm)$/i.test(f);
      if (!isVid && vids.has(f.replace(/\.\w+$/, ''))) continue;
      k++;
      const rel = path.relative(dir, f).replace(/\\/g, '/');
      const base = path.parse(rel).name;
      const d = desc[base] ?? {};
      const out = path.join(pub, `${String(k).padStart(3, '0')}-${ascii(base) || 'a'}${isVid ? '.mp4' : '.jpg'}`);
      // 说明里写了 clip:[起, 长] 的只截这一段（整条成片不全拷进 public）
      let input = f;
      if (isVid && d.clip) {
        input = out.replace(/\.mp4$/i, '.clip.mp4');
        const c = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(d.clip[0]), '-t', String(d.clip[1]), '-i', f, '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', input], {encoding: 'utf8'});
        if (c.status !== 0) throw new Error(`截取 ${f} 失败：${c.stderr}`);
      }
      const r = maskFile(input, out, {peer});
      if (input !== f) fs.unlinkSync(input);
      const small = isVid ? smallCopy(out) : undefined;
      items.push({
        file: path.relative(path.join(APP, 'public'), out).replace(/\\/g, '/'),
        ...(small ? {small} : {}),
        kind: isVid ? 'video' : 'image',
        group: label,
        // 说明文件（--desc）里写了名字的，口播点到这个名字就放这段（draft 的点名换片）
        ...(d.name ? {name: d.name, aliases: d.aliases ?? []} : {}),
        desc: [label, d.name ?? base.replace(/^\d+[-_.\s]*/, ''), ...(d.aliases ?? []), d.desc ?? ''].filter(Boolean).join(' '),
        source: {path: f.replace(/\\/g, '/'), sha256: sha(f), ...(d.clip ? {clip: d.clip} : {})},
        masked: {rule: peer ? '同行：背书数字 + 打码词' : '打码词', found: r.found.map((x) => x.text), verified: r.verified},
        ...(r.verified ? {} : {needsCheck: `打完码还认得出：${r.left.join('、')}`}),
        ...(peer ? {noBed: true} : {}),
      });
      log(`  ${rel} → ${r.found.length ? '糊掉 ' + r.found.map((x) => x.text).join('、') : '没找到要打码的字'}${r.verified ? '' : '（复查没过）'}`);
    }
  }
  if (cases) {
    const lines = readSrt(path.join(proj, 'source', '字幕.srt'));
    return import(pathToFileURL(KOUBO).href).then(({loadCases, findCases, cutCase}) => {
      const lib = loadCases();
      if (!lib) throw new Error('案例画面库没建：先在 koubo 里跑 cases build');
      if (exclude.length) {
        lib.curated = lib.curated.filter((c) => !exclude.some((x) => c.src.includes(x) || (c.from ?? '').includes(x)));
        lib.films = lib.films.filter((f) => !exclude.some((x) => f.src.includes(x) || f.id.includes(x)));
      }
      const seen = new Set();
      // 第一遍只挑，不剪：两个字的词（“剪辑 / 风格 / 写稿”）太泛，2026-12-01 auto-oss 配出了别的项目的画面。
      // 先看三个字以上的词搜到的都是哪个项目（说明“：”前面那截），两个字的词只认同一个项目的画面
      const picks = [];
      for (const l of lines) {
        // 每句拿 2–4 字的词去搜；搜到的说明里也有这个词才算
        const cs = Array.from(l.text.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, ''));
        const keys = new Set();
        for (let n = 4; n >= 2; n--) for (let i = 0; i + n <= cs.length; i++) keys.add(cs.slice(i, i + n).join(''));
        let best = null;
        // 只拿实词搜：至少两个汉字、不是“下来 / 好了 / 历史（任务历史≠讲历史）”这种两头都能用的词，也不拿纯英文数字搜
        // （2026-12-01 第一轮：“0到1”配给了“6000到1万”、“下来”配给了“算下来”，都是字面撞上）
        const GENERIC = /^(我们|你们|他们|我的|你的|这个|那个|就是|一个|了一个|可以|现在|以前|直接|直接出|然后|什么|怎么|下来|好了|出来|起来|一下|东西|事情|时候|历史|知道|确定|觉得|已经|还是|都是|都有|没有|不要|只要|所有|自己|一句|句话|给你|你看|放在|每一|挑一|做出|的画|后呢|就是)$/;
        for (const key of keys) {
          if (GENERIC.test(key) || (key.match(/[一-龥]/g) ?? []).length < 2) continue;
          // 只用“精选”层（作者截过、写了“证明什么”的片段）；“全量”层是别的片子的字幕，只是字面撞上
          for (const c of findCases(lib, key, l.text, 1)) if (c.layer === '精选' && (!best || c.score > best.score)) best = {...c, key};
        }
        if (!best || best.score < 100) continue;
        picks.push({l, best});
      }
      const subject = (c) => c.label.split(/[：:]/)[0].trim();
      const votes = new Map();
      for (const {best} of picks) if (Array.from(best.key).length >= 3) votes.set(subject(best), (votes.get(subject(best)) ?? 0) + 1);
      const topic = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      for (const {l, best: b0} of picks) {
        let best = b0;
        if (Array.from(best.key).length < 3 && subject(best) !== topic) {
          log(`  “${l.text}” 只撞上两个字“${best.key}”，画面是别的项目（${best.label}），不用`);
          continue;
        }
        if (seen.has(best.id)) continue;
        seen.add(best.id);
        // 画面库里记的原片挪过位置（2026-12-01 发现：成片挪进了“已发”）：同名文件往下一层找，找不到就跳过
        let movedFrom = null;
        if (!fs.existsSync(best.src)) {
          const dir = path.dirname(best.src);
          const hit = fs.existsSync(dir) ? fs.readdirSync(dir, {withFileTypes: true}).filter((e) => e.isDirectory()).map((e) => path.join(dir, e.name, path.basename(best.src))).find((p) => fs.existsSync(p)) : null;
          if (!hit) {
            log(`  “${l.text}” 想用 ${best.label}，但原片找不到了：${best.src}（画面库要重建）`);
            continue;
          }
          movedFrom = best.src;
          best = {...best, src: hit.replace(/\\/g, '/')};
        }
        const out = path.join(pub, `case-${ascii(best.id)}.${best.kind === 'image' ? 'jpg' : 'mp4'}`);
        cutCase(best, out);
        const r = maskFile(out, out.replace(/(\.\w+)$/, '.m$1'), {subtitles: best.kind !== 'image'});
        fs.renameSync(r.out, out);
        items.push({
          file: path.relative(path.join(APP, 'public'), out).replace(/\\/g, '/'),
          kind: best.kind === 'image' ? 'image' : 'video',
          group: '作者成片画面',
          desc: best.label,
          line: l.text,
          key: best.key,
          source: {path: best.src.replace(/\\/g, '/'), at: best.at, dur: best.dur, from: best.from ?? null, ...(movedFrom ? {movedFrom} : {})},
          masked: {rule: '别的片子里的头像 + 打码词', found: r.found.map((x) => x.text), verified: r.verified},
          ...(r.verified ? {} : {needsCheck: `打完码还认得出：${r.left.join('、')}`}),
        });
        log(`  “${l.text}” ← ${best.label}（搜“${best.key}”）`);
      }
      return finish(proj, items, log);
    });
  }
  return Promise.resolve(finish(proj, items, log));
};

const finish = (proj, items, log) => {
  fs.writeFileSync(path.join(proj, 'assets.json'), JSON.stringify({at: new Date().toISOString(), 说明: '素材清单：每条的原路径、打码情况；needsCheck 的必须人看', items}, null, 1));
  // 打码检查图：全部素材缩略图拼一张
  const files = items.map((it) => path.join(APP, 'public', it.file));
  if (files.length) {
    const cols = 6;
    const sheet = path.join(proj, 'assets-check.jpg');
    const inputs = files.flatMap((f) => (/\.mp4$/i.test(f) ? ['-ss', '0.5', '-i', f] : ['-i', f]));
    const pads = files.map((_, i) => `[${i}:v]scale=320:240:force_original_aspect_ratio=decrease,pad=320:240:(ow-iw)/2:(oh-ih)/2:gray,setsar=1[v${i}]`);
    const rows = Math.ceil(files.length / cols);
    const layout = files.map((_, i) => `${(i % cols) * 320}_${Math.floor(i / cols) * 240}`).join('|');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${pads.join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=gray`, '-frames:v', '1', '-q:v', '3', sheet], {encoding: 'utf8'});
    if (r.status === 0) log(`打码检查图 → ${sheet}（${rows} 行）`);
    else log(`打码检查图没出来：${(r.stderr || '').slice(0, 200)}`);
  }
  const bad = items.filter((i) => i.needsCheck);
  log(`素材 ${items.length} 条 → ${path.join(proj, 'assets.json')}；${bad.length ? `${bad.length} 条复查没过，要人看` : '打码复查都过了'}（OCR 认不出的水印、Logo 图形仍要看一眼检查图）`);
  return items;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const slug = args[0];
  const from = args.flatMap((a, i) => (a === '--from' ? [args[i + 1]] : []));
  const exclude = args.flatMap((a, i) => (a === '--exclude' ? [args[i + 1]] : []));
  // --desc 说明.json：{"文件名(不带扩展名)": {"name": "暗金物证", "aliases": ["…"], "desc": "画面是什么"}}，可以给多个
  const desc = Object.assign({}, ...args.flatMap((a, i) => (a === '--desc' ? [JSON.parse(fs.readFileSync(args[i + 1], 'utf8'))] : [])));
  if (!slug) {
    console.error('用法：node scripts/assets.mjs <slug> --from "<目录>=说明[!peer]" [--desc 说明.json] [--cases] [--exclude 片名]');
    process.exit(1);
  }
  await collect({slug, from, cases: args.includes('--cases'), exclude, desc});
}
