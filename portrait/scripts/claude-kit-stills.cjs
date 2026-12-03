// 渲染 Claude 版动效库的静帧。
//   node scripts/claude-kit-stills.cjs <输出目录> '[["CK01-Presenter",[0,120]],...]' [缩放=0.5]
//   node scripts/claude-kit-stills.cjs --thumbs        （按 registry 的 thumb 帧出全部缩略图到 gallery/thumbs）
// 竖版工程版（2026-10-18 从横版平移）：只把字体、public/claude-kit、public/sample 拷进临时 public。输出到 ../library/gallery-portrait。
require('./remotion-temp.cjs');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
// Node 25 的 fs.cpSync 在源路径含中文（portrait）时会原生崩溃（0xC0000409），这里用逐个文件复制代替。
const copyDir = (src, dst) => {
  fs.mkdirSync(dst, {recursive: true});
  for (const e of fs.readdirSync(src, {withFileTypes: true})) {
    const a = path.join(src, e.name);
    const b = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
};

const {bundle} = require(path.join(root, 'node_modules/@remotion/bundler'));
const {selectComposition, renderStill, openBrowser, getCompositions} = require(path.join(root, 'node_modules/@remotion/renderer'));

const tmp = process.env.TEMP || path.join(root, '.tmp');
const slim = path.join(tmp, 'ck-public-portrait');

const prepPublic = () => {
  fs.rmSync(slim, {recursive: true, force: true, maxRetries: 5});
  fs.mkdirSync(path.join(slim, 'brand'), {recursive: true});
  copyDir(path.join(root, 'public/brand/fonts'), path.join(slim, 'brand/fonts'));
  copyDir(path.join(root, 'public/claude-kit'), path.join(slim, 'claude-kit'));
  copyDir(path.join(root, 'public/sample'), path.join(slim, 'sample'));
  copyDir(path.join(root, 'public/UI/vi-3d-icons/cutouts'), path.join(slim, 'UI/vi-3d-icons/cutouts')); // VI 3D 图标（2026-10-29）
};

(async () => {
  const args = process.argv.slice(2);
  const thumbs = args[0] === '--thumbs';
  const out = thumbs ? path.join(root, 'gallery/thumbs') : path.resolve(args[0]);
  const scale = thumbs ? 0.5 : Number(args[2] || 0.5);
  fs.mkdirSync(out, {recursive: true});
  prepPublic();
  const serveUrl = await bundle({entryPoint: path.join(root, 'src/claude-kit/entry.ts'), publicDir: slim});
  const browser = await openBrowser('chrome');
  try {
    let jobs;
    if (thumbs) {
      const comps = await getCompositions(serveUrl, {puppeteerInstance: browser});
      const reg = fs.readFileSync(path.join(root, 'src/claude-kit/registry.ts'), 'utf8');
      jobs = comps.map((c) => {
        const m = reg.match(new RegExp(`id: '${c.id}'[\\s\\S]*?thumb: ((?:Math\\.round\\([^)]*\\))|[^,}\\n]+)`));
        // eslint-disable-next-line no-eval
        let f = Math.round(c.durationInFrames / 2);
        try {
          if (m) f = Math.round(eval(m[1]));
        } catch {
          // thumb 写成常量名（如 CK52_THUMB）时 eval 不了：退回中间帧，常量在 demo 文件里另渲
        }
        // 竖版演示有的比横版短：缩略图帧超出时取最后一帧
        return [c.id, [Math.min(f, c.durationInFrames - 1)], c.id];
      });
    } else {
      jobs = JSON.parse(args[1]);
    }
    for (const [id, frames] of jobs) {
      const comp = await selectComposition({serveUrl, id, puppeteerInstance: browser});
      for (const frame of frames) {
        const file = thumbs ? path.join(out, `${id}.jpg`) : path.join(out, `${id}__${frame}.jpg`);
        await renderStill({serveUrl, composition: comp, frame, output: file, imageFormat: 'jpeg', jpegQuality: 88, scale, puppeteerInstance: browser, timeoutInMilliseconds: 120000});
        console.log('ok', id, frame);
      }
    }
  } finally {
    await browser.close({silent: true}).catch(() => {});
    fs.rmSync(serveUrl, {recursive: true, force: true, maxRetries: 5});
    fs.rmSync(slim, {recursive: true, force: true, maxRetries: 5});
  }
})().catch((e) => {
  console.error('ERR', e && e.stack ? e.stack : e);
  process.exit(1);
});
