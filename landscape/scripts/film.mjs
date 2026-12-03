// 片子工具（横竖两个工程共用，逐字节相同）：
//   npm run film -- new <slug> "<片名>"     建 src/films/<slug>、public/projects/<slug>、projects/<slug>/{source,edit,delivery}，登记 FILMS.md
//   npm run film -- dev <slug>               打开这条片的 Studio
//   npm run film -- render <slug> [合成ID=Film] [--proxy] [--from 秒] [--to 秒] [--resume]
//        分段渲染、失败自动重试、断点续跑，输出 projects/<slug>/delivery/<合成ID>[-起-止s][-proxy].mp4
//   npm run film -- still <slug> <秒> [秒...] [--full]   抽帧到 projects/<slug>/edit/stills/（默认半尺寸）
//   npm run film -- check <slug>              校验剪辑表 projects/<slug>/edit/cut.json，打印时间轴
//   npm run film -- build <slug> [--force]    按剪辑表生成 src/films/<slug>/cut.generated.ts（和 Film.tsx）
//   npm run film -- render-cli <slug> <合成ID> [其他 remotion 参数]   直接调 Remotion CLI（旧用法）
import {spawnSync} from 'node:child_process';
import {appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // 有 src、public 的目录
const top = path.basename(app) === 'studio' ? path.dirname(app) : app; // 有 projects、FILMS.md 的目录
const [cmd, slug, ...rest] = process.argv.slice(2);
const die = (m) => {
  console.error(m);
  process.exit(1);
};
if (!cmd || !slug) die('用法：npm run film -- new|dev|render|still|render-cli <slug> ...');
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) die('slug 只用小写英文、数字和连字符');
const dir = path.join(app, 'src/films', slug);
const run = (args) => process.exit(spawnSync(process.execPath, ['scripts/remotion-run.cjs', ...args], {cwd: app, stdio: 'inherit'}).status ?? 1);

if (cmd === 'new') {
  if (existsSync(dir)) die(`已存在：${dir}`);
  const name = rest[0] || slug;
  for (const d of [dir, path.join(app, 'public/projects', slug), ...['source', 'edit', 'delivery'].map((x) => path.join(top, 'projects', slug, x))]) mkdirSync(d, {recursive: true});
  const tplName = existsSync(path.join(app, 'src/_template/KitNewVideo.tsx')) ? 'KitNewVideo.tsx' : 'PortraitNewVideo.tsx';
  const tpl = readFileSync(path.join(app, 'src/_template', tplName), 'utf8').replaceAll("'../claude-kit", "'../../claude-kit");
  writeFileSync(path.join(dir, 'Film.tsx'), tpl);
  writeFileSync(
    path.join(dir, 'entry.tsx'),
    `import React from 'react';\nimport {Composition, registerRoot} from 'remotion';\nimport {Film, FILM_FRAMES, FILM_SIZE} from './Film';\n\nconst Root: React.FC = () => <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={FILM_SIZE.w} height={FILM_SIZE.h} />;\nregisterRoot(Root);\n`,
  );
  appendFileSync(path.join(top, 'FILMS.md'), `\n| ${name} | ${slug} | 制作中 | \`projects/${slug}/delivery/\` | 工程内 |\n`);
  console.log(`已建好：${slug}\n原片、SRT 放 projects/${slug}/source/，渲染要读的放 public/projects/${slug}/，改 src/films/${slug}/Film.tsx`);
} else if (cmd === 'dev') {
  run(['studio', `src/films/${slug}/entry.tsx`, '--no-open']);
} else if (cmd === 'render' || cmd === 'still') {
  const {renderFilm, stillFilm} = await import('./render-film.mjs');
  try {
    await (cmd === 'render' ? renderFilm : stillFilm)({app, top, slug, args: rest});
    process.exit(0);
  } catch (e) {
    die(`失败：${String(e?.message || e).split('\n').slice(0, 4).join('\n')}`);
  }
} else if (cmd === 'check' || cmd === 'build') {
  const {checkSheet, buildSheet} = await import('./cut-sheet.mjs');
  try {
    if (cmd === 'check') checkSheet({app, top, slug});
    else buildSheet({app, top, slug, force: rest.includes('--force')});
    process.exit(0);
  } catch (e) {
    die(`失败：${String(e?.message || e).split('\n').slice(0, 4).join('\n')}`);
  }
} else if (cmd === 'render-cli') {
  const comp = rest[0];
  if (!comp) die('用法：npm run film -- render-cli <slug> <合成ID>');
  const out = path.join(top, 'projects', slug, 'delivery', `${comp}.mp4`);
  run(['render', `src/films/${slug}/entry.tsx`, comp, out, ...rest.slice(1)]);
} else {
  die(`不认识的命令：${cmd}`);
}
