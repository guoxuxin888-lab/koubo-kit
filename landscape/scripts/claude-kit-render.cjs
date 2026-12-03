// 渲染 Claude 版动效库的视频。
//   node scripts/claude-kit-render.cjs reel        → gallery/claude-kit-reel.mp4（1080p）
//   node scripts/claude-kit-render.cjs previews [id,id] → gallery/previews/<id>.mp4（540p，目录页用；可只渲染指定几个）
// 只拷字体和 public/claude-kit 到临时 public，渲染完清理临时文件。
require('./remotion-temp.cjs');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const {bundle} = require(path.join(root, 'node_modules/@remotion/bundler'));
const {selectComposition, renderMedia, getCompositions} = require(path.join(root, 'node_modules/@remotion/renderer'));

const outDir = path.join(root, 'gallery');
const slim = path.join(process.env.TEMP, 'ck-public-render');

(async () => {
  const mode = process.argv[2] || 'reel';
  fs.rmSync(slim, {recursive: true, force: true, maxRetries: 5});
  fs.mkdirSync(path.join(slim, 'brand'), {recursive: true});
  fs.cpSync(path.join(root, 'public/brand/fonts'), path.join(slim, 'brand/fonts'), {recursive: true});
  fs.cpSync(path.join(root, 'public/claude-kit'), path.join(slim, 'claude-kit'), {recursive: true});
  fs.cpSync(path.join(root, 'public/UI/vi-3d-icons/cutouts'), path.join(slim, 'UI/vi-3d-icons/cutouts'), {recursive: true}); // VI 3D 图标（2026-10-29）
  fs.cpSync(path.join(root, 'public/projects/vibe-oss'), path.join(slim, 'projects/vibe-oss'), {recursive: true}); // 演示人物：vibe-oss 原片
  const serveUrl = await bundle({entryPoint: path.join(root, 'src/claude-kit/entry.ts'), publicDir: slim});
  try {
    const comps = await getCompositions(serveUrl);
    const jobs =
      mode === 'reel'
        ? [{id: 'CK-Reel', file: path.join(outDir, 'claude-kit-reel.mp4'), scale: 1, crf: 18}]
        : comps.filter((c) => c.id !== 'CK-Reel' && (!process.argv[3] || process.argv[3].split(',').includes(c.id))).map((c) => ({id: c.id, file: path.join(outDir, 'previews', `${c.id}.mp4`), scale: 0.4, crf: 30}));
    for (const j of jobs) {
      fs.mkdirSync(path.dirname(j.file), {recursive: true});
      const composition = await selectComposition({serveUrl, id: j.id});
      const t0 = Date.now();
      await renderMedia({
        serveUrl,
        composition,
        codec: 'h264',
        crf: j.crf,
        scale: j.scale,
        outputLocation: j.file,
        concurrency: 4,
        timeoutInMilliseconds: 180000,
        onProgress: ({progress}) => {
          if (Math.round(progress * 100) % 25 === 0) process.stdout.write(`\r${j.id} ${Math.round(progress * 100)}%   `);
        },
      });
      console.log(`\nok ${j.id} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  } finally {
    fs.rmSync(serveUrl, {recursive: true, force: true, maxRetries: 5});
    fs.rmSync(slim, {recursive: true, force: true, maxRetries: 5});
  }
})().catch((e) => {
  console.error('ERR', e && e.stack ? e.stack : e);
  process.exit(1);
});
