// 配音片工具：
//   npm run film -- setup                    建 node_modules 联接、从横版工程拷字体和音效
//   npm run film -- new <slug> "<片名>"      建一条新片（片表模板 + 入口）
//   npm run film -- build <slug>             片表 → sheet.generated.ts（查时间和素材）
//   npm run film -- still <slug> <秒...> [--comp FilmV] [--full]
//   npm run film -- render <slug> [横|竖|全部=默认]
//        分段渲染（借横版工程的 render-film.mjs）→ 母带 −13 LUFS → projects/<slug>/delivery/<片名>-横版.mp4 / -竖版.mp4
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildSheet} from './sheet.mjs';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = path.resolve(app, '../landscape');
const ROUGH = path.resolve(app, '../rough-cut/src/cli.mjs');
const [cmd, slug, ...rest] = process.argv.slice(2);
const die = (m) => {
  console.error(m);
  process.exit(1);
};

const copyDir = (from, to, filter = () => true) => {
  fs.mkdirSync(to, {recursive: true});
  for (const e of fs.readdirSync(from, {withFileTypes: true})) {
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b, filter);
    else if (filter(e.name)) fs.copyFileSync(a, b); // 不用 cpSync：Node 25 遇中文路径会无声崩溃
  }
};

if (cmd === 'setup') {
  const nm = path.join(app, 'node_modules');
  if (!fs.existsSync(nm)) fs.symlinkSync(path.join(H, 'node_modules'), nm, 'junction');
  copyDir(path.join(H, 'public/brand/fonts'), path.join(app, 'public/brand/fonts'));
  copyDir(path.join(H, 'public/claude-kit/sfx'), path.join(app, 'public/claude-kit/sfx'));
  console.log('依赖联接、字体、音效已就位');
  process.exit(0);
}
if (!cmd || !slug) die('用法：npm run film -- setup | new|build|still|render <slug> ...');
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) die('slug 只用小写英文、数字和连字符');
const films = path.join(app, 'src/films', slug);
const proj = path.join(app, 'projects', slug);

const run = async () => {
  if (cmd === 'new') {
    if (fs.existsSync(films)) die(`已存在：${films}`);
    const title = rest[0] || slug;
    for (const d of [films, path.join(proj, 'source'), path.join(proj, 'delivery'), path.join(app, 'public/projects', slug)]) fs.mkdirSync(d, {recursive: true});
    fs.writeFileSync(path.join(films, 'entry.tsx'), `import {registerRoot} from 'remotion';\nimport {makeRoot} from '../../engine/root';\nimport {LINES, SHEET} from './sheet.generated';\n\nregisterRoot(makeRoot(SHEET, LINES));\n`);
    fs.writeFileSync(
      path.join(proj, 'sheet.json'),
      JSON.stringify({title, account: '', voice: {src: `projects/${slug}/voice.wav`, gain: 0.5}, srt: 'source/字幕.srt', end: 'L1.end', scenes: [{from: 0, type: 'title', lines: [{at: 'L1', zh: title, accent: true}]}]}, null, 2),
    );
    fs.appendFileSync(path.join(app, 'FILMS.md'), `| ${title} | ${slug} | 制作中 | \`projects/${slug}/delivery/\` |\n`);
    console.log(`已建好 ${slug}：配音放 public/projects/${slug}/voice.wav，字幕放 projects/${slug}/source/字幕.srt，改 projects/${slug}/sheet.json`);
    return;
  }
  const built = buildSheet({app, slug, quiet: cmd !== 'build'});
  if (cmd === 'build') return;
  const {renderFilm, stillFilm} = await import(`file://${path.join(H, 'scripts/render-film.mjs').replaceAll('\\', '/')}`);
  if (cmd === 'still') {
    await stillFilm({app, top: app, slug, args: rest});
    return;
  }
  if (cmd === 'render') {
    const which = rest[0] ?? '全部';
    const jobs = [
      ['Film', '横版'],
      ['FilmV', '竖版'],
    ].filter(([, name]) => which === '全部' || name.startsWith(which));
    if (!jobs.length) die('第三个参数写 横 / 竖 / 全部');
    const name = built.sheet.title.replace(/[\\/:*?"<>|·\s]+/g, '-');
    for (const [comp, label] of jobs) {
      await renderFilm({app, top: app, slug, args: [comp, '--loudnorm', '--concurrency', '3', '--seg', '20', ...rest.slice(1)]});
      const raw = path.join(proj, 'delivery', `${comp}.mp4`);
      const final = path.join(proj, 'delivery', `${name}-${label}.mp4`);
      const m = spawnSync(process.execPath, [ROUGH, 'master', raw, final, '--lufs', '-13', '--peak', '-1.5'], {encoding: 'utf8'});
      if (m.status !== 0) die(`母带失败：${m.stderr || m.stdout}`);
      console.log(`${label}：${final}\n  ${(m.stdout || '').trim().split('\n').pop()}`);
    }
    return;
  }
  die(`不认识的命令 ${cmd}`);
};
run().then(() => process.exit(0), (e) => die(`失败：${String(e?.message || e)}`));
