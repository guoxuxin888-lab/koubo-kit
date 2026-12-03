// 生成 gallery/index.html（离线可开，不依赖外部资源）。
// 数据来自 src/claude-kit/registry.ts；缩略图 thumbs/<id>.jpg，预览 previews/<id>.mp4。
//   node scripts/build-claude-kit-catalog.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'gallery');
const reg = fs.readFileSync(path.join(root, 'src', 'claude-kit', 'registry.ts'), 'utf8');
const items = [...reg.matchAll(/id: '([^']+)',\s*code: '([^']+)',\s*name: '([^']+)',\s*layer: '([^']+)',\s*when: '([^']+)',\s*refs: '([^']+)'/g)].map((m) => ({
  id: m[1],
  code: m[2],
  name: m[3],
  layer: m[4],
  when: m[5],
  refs: m[6],
}));

// 每个模板对应的组件名（从 src/claude-kit 统一入口导入）
const API = {
  CK90: 'LevelMap · levelMapSfx',
  CK91: 'BlurSwap · blurSwapSfx',
  CK92: 'MediaSpec · mediaSpecSfx',
  CK93: 'SlotDock · slotDockSfx',
  CK94: 'ClockTimeline · clockTimelineSfx',
  CK95: 'BlindTest · blindTestSfx',
  CK96: 'Balance · balanceSfx',
  CK01: 'Presenter · usePresenterGeo',
  CK02: 'Chapter · ChapterTag',
  CK03: 'StepDeck（金属卡）· StepRail（轻量）',
  CK04: 'Backdrop · RingTunnel',
  CK05: 'HoldCard',
  CK06: 'SpotlightPair · FlankCompare',
  CK07: 'MysterySlots',
  CK08: 'BigNumber',
  CK09: 'RollCall',
  CK10: 'GlitchBeat · ColorBars',
  CK11: 'DocFocus',
  CK12: 'TiltTable',
  CK13: 'BarChart · LineChart',
  CK14: 'RankBoard',
  CK15: 'LayerStack',
  CK16: 'FlowChain',
  CK17: 'Flywheel',
  CK18: 'CardMatrix',
  CK19: 'UnitGrid',
  CK20: 'ScreenFocus · ResultSplit',
  CK21: 'PaperStack',
  CK22: 'PauseInsert',
  CK23: 'QuoteCard',
  CK24: 'SideWords',
  CK25: 'ToggleBar',
  CK26: 'SourceCard',
  CK27: 'DeviceShow（写实电脑）· DeviceFrame（手机）',
  CK28: 'RingGauge',
  CK29: 'ColumnMatrix',
  CK30: 'FlowList',
  CK31: 'Quadrant',
  CK32: 'SpeakerBar',
  CK33: 'AIBadge',
  CK34: 'Recap',
  CK35: 'MediaWall',
  CK60: 'GlowMan · GlowRoad · GlowDoor · SoundRings · GlowHalo · FIG · figAt · figWalk',
  CK61: 'GhostStepOver',
  CK62: 'BlurBlock · blurRow · SourceCorner',
  CK63: 'BookDive',
  CK64: 'PageDrop · MiniPage',
  CK65: 'SplitHalf · SplitStat · SplitDivider',
  CK66: 'InkRibbon · InkSwimmer · ribbonBez',
  CK67: 'PullReveal',
  CK68: 'ScreenFold',
  CK69: 'FloodShore · InkGrow · InkTouch',
  CK70: 'SealSignature',
};

const LAYERS = {
  系统层: '不管讲什么都在的常驻元素：人物机位、章节签、步骤轨、母题底。',
  讲述层: '口播抛出一个词、一个对比、一个数、一个悬念时用。',
  证据层: '拿出原文、表格、图表、榜单时用。',
  结构层: '讲清楚一个东西怎么组成、怎么运转时用；同一张图可以反复回访。',
  实操层: '演示操作过程和产出时用。',
  插入层: '原片放到一半停下来插一句。',
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const has = (p) => fs.existsSync(path.join(dir, p));

const card = (f) => `
  <article class="card">
    <div class="media">
      <img src="thumbs/${esc(f.id)}.jpg" alt="${esc(f.code)} ${esc(f.name)}" loading="lazy">
      ${has(`previews/${f.id}.mp4`) ? `<video src="previews/${esc(f.id)}.mp4" muted loop playsinline preload="none"></video><span class="play">悬停播放</span>` : ''}
    </div>
    <div class="body">
      <div class="row"><span class="code">${esc(f.code)}</span><span class="layer">${esc(f.layer)}</span></div>
      <h3>${esc(f.name)}</h3>
      <p class="when">什么时候用：${esc(f.when)}</p>
      <p class="meta"><b>组件</b> <code>${esc(API[f.code] ?? '')}</code></p>
      <p class="meta"><b>Studio</b> <code>${esc(f.id)}</code></p>
      <p class="meta"><b>参考</b> ${esc(f.refs)}</p>
    </div>
  </article>`;

const reel = items.find((f) => f.layer === '样片');
const layers = Object.keys(LAYERS);
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Claude 版动效库</title>
<style>
  :root { --bg:#100E0C; --card:#1C1915; --line:#3A342D; --ink:#FFF8EF; --muted:#A99F92; --yellow:#FFC533; --red:#E11916; --teal:#1D7F78; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font-family:"Noto Sans SC","Microsoft YaHei",sans-serif; }
  header, main { max-width:1480px; margin:0 auto; padding:0 24px; }
  header { padding-top:32px; }
  h1 { margin:0 0 8px; font-size:32px; }
  h1 small { font-size:15px; color:var(--muted); font-weight:500; margin-left:10px; }
  header p { margin:0 0 6px; color:var(--muted); font-size:14px; line-height:1.7; }
  .reel { display:grid; grid-template-columns:minmax(0,1.6fr) minmax(0,1fr); gap:20px; background:var(--card); border:1px solid var(--line); border-radius:16px; padding:16px; margin:20px 0 8px; }
  .reel video, .reel img { width:100%; border-radius:10px; background:#000; display:block; }
  .reel h2 { margin:4px 0 8px; font-size:20px; }
  .reel p, .reel li { font-size:14px; line-height:1.7; color:#E5DCCF; }
  .reel ol { margin:6px 0 0; padding-left:20px; }
  nav { position:sticky; top:0; z-index:2; background:rgba(16,14,12,.95); border-bottom:1px solid var(--line); margin-top:18px; }
  nav .inner { max-width:1480px; margin:0 auto; padding:12px 24px; display:flex; flex-wrap:wrap; gap:8px; }
  nav button { background:#27231E; color:var(--ink); border:1px solid var(--line); border-radius:999px; padding:6px 14px; font-size:14px; cursor:pointer; }
  nav button.on { background:var(--yellow); color:#141414; border-color:var(--yellow); }
  section h2 { font-size:21px; margin:30px 0 4px; }
  section > p { margin:0 0 14px; color:var(--muted); font-size:14px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(330px,1fr)); gap:16px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; }
  .media { position:relative; aspect-ratio:16/9; background:#000; }
  .media img, .media video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
  .media video { opacity:0; transition:opacity .2s; }
  .card:hover .media video { opacity:1; }
  .play { position:absolute; right:8px; bottom:8px; font-size:12px; padding:2px 8px; border-radius:999px; background:rgba(0,0,0,.6); color:#ddd; }
  .card:hover .play { display:none; }
  .body { padding:12px 14px 14px; }
  .row { display:flex; justify-content:space-between; align-items:center; }
  .code { font-weight:800; color:var(--yellow); }
  .layer { font-size:12px; padding:2px 8px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }
  h3 { margin:6px 0; font-size:18px; }
  p { margin:4px 0; font-size:13px; line-height:1.6; }
  .when { color:var(--ink); }
  .meta { color:var(--muted); }
  code { font-size:12px; color:#E7D6BF; word-break:break-all; }
  footer { max-width:1480px; margin:40px auto 60px; padding:0 24px; color:var(--muted); font-size:13px; line-height:1.7; }
  @media (max-width:760px) { .reel { grid-template-columns:1fr; } header, main, nav .inner, footer { padding-left:16px; padding-right:16px; } .grid { grid-template-columns:1fr; } }
</style>
</head>
<body>
<header>
  <h1>Claude 版动效库 <small>${items.length - 1} 个模板 · 2026-10-09</small></h1>
  <p>从 23 条参考视频从头拆解（拆解笔记：<code>gallery/analysis/</code>），没有沿用 Codex 版的家族划分和代码。按“口播在干什么”分成 6 层。</p>
  <p>代码：<code>src/claude-kit/</code>，统一从 <code>src/claude-kit/index.ts</code> 导入。Studio：「Claude版动效库」文件夹。</p>
  ${
    reel
      ? `<div class="reel">
    <div>${has('claude-kit-reel.mp4') ? `<video src="claude-kit-reel.mp4" controls preload="metadata" poster="thumbs/${esc(reel.id)}.jpg"></video>` : `<img src="thumbs/${esc(reel.id)}.jpg" alt="样片">`}</div>
    <div>
      <h2>${esc(reel.name)}</h2>
      <p>整段 60 秒原片（02_aroll/AI写脚本一股AI味.mov）+ 原字幕，按真实成片的方式套模板：点名快切 → 手持卡 → 稿纸堆 → 彩条梗 → 章节卡/签 → 卡片矩阵 → 分层架构 → 两侧对照 → 文档聚焦 → 步骤轨。Studio 合成：<code>${esc(reel.id)}</code></p>
      <p><b>和 Codex 版对比：</b></p>
      <ol>
        <li>同一段素材：Codex 版看 Studio「模板目录」→ <code>Kit-Director-Module-Preview</code>（同一期的 7 个片段）。</li>
        <li>同一种手法：对照下面每张卡的“参考”栏，在 Codex 目录里找同类家族并排看。</li>
        <li>看三件事：节奏是否跟口播、画面是否挡脸、同一张图能不能反复回访。</li>
      </ol>
    </div>
  </div>`
      : ''
  }
</header>
<nav><div class="inner"><button class="on" data-f="all">全部 ${items.length - 1}</button>${layers
  .map((l) => `<button data-f="${esc(l)}">${esc(l)} ${items.filter((f) => f.layer === l).length}</button>`)
  .join('')}</div></nav>
<main>
${layers
  .map(
    (l) => `<section data-layer="${esc(l)}"><h2>${esc(l)}</h2><p>${esc(LAYERS[l])}</p><div class="grid">${items
      .filter((f) => f.layer === l)
      .map(card)
      .join('')}</div></section>`,
  )
  .join('\n')}
</main>
<footer>
  缩略图：<code>node scripts/claude-kit-stills.cjs --thumbs</code>　预览视频：<code>node scripts/claude-kit-render.cjs previews</code>　样片：<code>node scripts/claude-kit-render.cjs reel</code>　本页：<code>node scripts/build-claude-kit-catalog.mjs</code><br>
  演示里的数据：CK13 柱状图、CK14 榜单、CK19 分词来自主播 token 那期的实测截图；标注“示例”的文字和折线是演示用，不是事实。
</footer>
<script>
  document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('main section').forEach(s => { s.style.display = b.dataset.f === 'all' || s.dataset.layer === b.dataset.f ? '' : 'none'; });
  }));
  document.querySelectorAll('.card').forEach(c => {
    const v = c.querySelector('video'); if (!v) return;
    c.addEventListener('mouseenter', () => { v.currentTime = 0; v.play().catch(() => {}); });
    c.addEventListener('mouseleave', () => v.pause());
  });
</script>
</body>
</html>
`;
fs.mkdirSync(dir, {recursive: true});
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log('wrote', path.join(dir, 'index.html'), items.length, 'items');
