// 剪辑表出片（横竖两个工程逐字节相同；目前只有横版有 CutFilm）。由 film.mjs 调用：
//   check <slug>   校验 projects/<slug>/edit/cut.json，打印时间轴表；有问题逐条指出，不改任何文件
//   build <slug>   校验通过后生成 src/films/<slug>/cut.generated.ts（全部换成输出秒），Film.tsx 不存在或带“由剪辑表生成”标记时一并生成（--force 强制覆盖）
// 剪辑表写法见工程根目录 剪辑速查.md 的“剪辑表出片”一节，示例 projects/vibe-oss/edit/cut.json。
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PATTERN = {cut: [2, 1, 1, 0.5, 0.5, 1, 4], window: [3, 3, 3, 3, 4], grid: [2, 1, 1, 1, 1, 4]};
const MARK = '// 由剪辑表生成';

const parseSrt = (text) =>
  text
    .replace(/\r/g, '')
    .split(/\n\n+/)
    .map((b) => b.split('\n').filter(Boolean))
    .filter((b) => b.length >= 2)
    .map((b) => {
      const i = b.findIndex((l) => l.includes('-->'));
      const [a, z] = b[i].split('-->').map((s) => {
        const [h, m, rest] = s.trim().split(':');
        return Number(h) * 3600 + Number(m) * 60 + Number(rest.replace(',', '.'));
      });
      return {from: a, to: z, text: b.slice(i + 1).join(' ')};
    });

const probe = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'});
  const d = Number((r.stdout || '').trim());
  return Number.isFinite(d) && d > 0 ? d : null;
};

export function loadSheet({app, top, slug}) {
  const errs = [];
  const warns = [];
  const sheetPath = path.join(top, 'projects', slug, 'edit', 'cut.json');
  if (!fs.existsSync(sheetPath)) throw new Error(`没有剪辑表：${sheetPath}`);
  let sheet;
  try {
    sheet = JSON.parse(fs.readFileSync(sheetPath, 'utf8'));
  } catch (e) {
    throw new Error(`剪辑表不是合法 JSON：${e.message}`);
  }
  const pub = (p) => path.join(app, 'public', p);
  // 素材路径：claude-kit/ 或 projects/ 开头的按 public/ 算，其余按 public/projects/<slug>/ 算
  const asset = (p) => (/^(claude-kit|projects)\//.test(p) ? p : `projects/${slug}/${p}`);
  const need = (p, what) => {
    if (!p) return errs.push(`缺 ${what}`);
    if (!fs.existsSync(pub(p))) errs.push(`${what} 找不到：public/${p}`);
  };
  const aroll = asset(sheet.aroll ?? 'aroll.mp4');
  const voice = asset(sheet.voice ?? 'voice.wav');
  need(aroll, '口播画面 aroll');
  need(voice, '人声 voice');
  const arollDur = fs.existsSync(pub(aroll)) ? probe(pub(aroll)) : null;
  // 音乐库：public/claude-kit/showcase/<id>.beats.json + <id>.mp3
  const libDir = pub('claude-kit/showcase');
  const music = (id) => {
    const j = path.join(libDir, `${id}.beats.json`);
    if (!fs.existsSync(j)) return null;
    const m = JSON.parse(fs.readFileSync(j, 'utf8'));
    return {src: `claude-kit/showcase/${id}.mp3`, beat: m.beat, drops: m.drops ?? [0]};
  };
  const lib = fs.existsSync(libDir) ? fs.readdirSync(libDir).filter((n) => n.endsWith('.beats.json')).map((n) => n.replace('.beats.json', '')) : [];

  const segs = [];
  let out = 0;
  (sheet.segments ?? []).forEach((s, i) => {
    const no = `第 ${i + 1} 段`;
    if (s.talk) {
      const [a, b] = s.talk;
      if (!(b > a)) errs.push(`${no} 口播 talk 要写 [开始秒, 结束秒]，结束要大于开始`);
      if (arollDur && b > arollDur + 0.05) errs.push(`${no} 口播到 ${b} 秒，原片只有 ${arollDur.toFixed(2)} 秒`);
      segs.push({type: 'talk', out, dur: b - a, from: a, ...(s.shots ? {shots: s.shots} : {})});
      out += b - a;
      return;
    }
    if (s.showcase) {
      const preset = s.showcase;
      if (!['wall', 'cut', 'window', 'grid'].includes(preset)) {
        errs.push(`${no} showcase 只能是 wall / cut / window / grid，写的是 ${preset}`);
        return;
      }
      const m = music(s.music ?? 'drive-100');
      if (!m) {
        errs.push(`${no} 音乐 ${s.music} 不在音乐库（可选：${lib.join('、') || '无'}）`);
        return;
      }
      const items = (s.items ?? []).map((it) => (typeof it === 'string' ? {src: asset(it)} : {...it, src: asset(it.src)}));
      if (!items.length) errs.push(`${no} 没有作品 items`);
      items.forEach((it, k) => {
        need(it.src, `${no} items[${k}]`);
        if (it.title && [...it.title].length > 18) errs.push(`${no} items[${k}] 名字 ${[...it.title].length} 字，最多 18 字`);
        if (it.tags && (it.tags.length > 4 || it.tags.some((g) => [...g].length > 6))) errs.push(`${no} items[${k}] 标签最多 4 个、每个最多 6 字`);
      });
      if ((preset === 'wall' || preset === 'grid') && !(s.counter && Number.isInteger(s.counter.total) && s.counter.total > 0)) {
        errs.push(`${no} ${preset} 要写 counter.total（真实数字，比如方案总页数、发布条数）`);
      }
      if (preset === 'wall' && new Set(items.map((x) => x.src)).size < 6) warns.push(`${no} 作品墙只有 ${new Set(items.map((x) => x.src)).size} 张不同的图，墙上会很重复，建议至少 6 张`);
      if (s.counter?.caption && [...s.counter.caption].length > 10) errs.push(`${no} counter.caption 最多 10 字`);
      const pattern = preset === 'wall' ? null : s.pattern ?? PATTERN[preset];
      if (pattern) {
        const sum = pattern.reduce((x, y) => x + y, 0);
        if (Math.abs(sum - Math.round(sum)) > 1e-6) warns.push(`${no} 节奏 pattern 加起来 ${sum} 拍，不是整拍，回口播会落在两拍中间`);
        if (pattern[0] < 2) warns.push(`${no} 第一件只给 ${pattern[0]} 拍，看不清；建议 2 拍`);
        if (pattern[pattern.length - 1] < 3) warns.push(`${no} 最后一件只停 ${pattern[pattern.length - 1]} 拍，没有落点；建议 3–4 拍`);
      }
      const dur = preset === 'wall' ? 10 * m.beat : pattern.reduce((x, y) => x + y, 0) * m.beat;
      const dropIdx = (s.drop ?? 1) - 1;
      if (!(dropIdx >= 0 && dropIdx < m.drops.length)) errs.push(`${no} drop 只能是 1–${m.drops.length}`);
      segs.push({
        type: 'showcase',
        out,
        dur,
        preset,
        items,
        beat: m.beat,
        ...(pattern ? {pattern} : {}),
        ...(s.counter ? {counter: s.counter} : {}),
        ...(s.heroIndex != null ? {heroIndex: s.heroIndex} : {}),
        ...(s.label ? {label: s.label} : {}),
        ...(s.tagLabel ? {tagLabel: s.tagLabel} : {}),
        ...(s.ticker ? {ticker: s.ticker} : {}),
        music: {src: m.src, from: m.drops[Math.max(0, Math.min(dropIdx, m.drops.length - 1))], gain: s.musicGain ?? 0.68},
      });
      out += dur;
      return;
    }
    errs.push(`${no} 既不是 talk 也不是 showcase`);
  });
  if (!segs.length) errs.push('剪辑表没有任何段 segments');

  // 字幕：落在哪个口播段就按那段顺延；跨段的提醒
  let lines = [];
  let dropped = 0;
  if (sheet.srt) {
    const srtPath = path.join(top, 'projects', slug, sheet.srt);
    if (!fs.existsSync(srtPath)) errs.push(`字幕找不到：projects/${slug}/${sheet.srt}`);
    else {
      const k = sheet.srtScale ?? 1;
      parseSrt(fs.readFileSync(srtPath, 'utf8')).forEach((l, n) => {
        const a = l.from * k;
        const b = l.to * k;
        // 归到和它重叠最多的口播段（倍速换算有 0.001 秒级误差，不能只看起点）
        let seg = null;
        let best = 0;
        for (const s of segs) {
          if (s.type !== 'talk') continue;
          const ov = Math.min(b, s.from + s.dur) - Math.max(a, s.from);
          if (ov > best + 1e-6) [seg, best] = [s, ov];
        }
        if (!seg) return dropped++;
        const a2 = Math.max(a, seg.from);
        const b2 = Math.min(b, seg.from + seg.dur);
        if (b2 - a2 < 0.5) return warns.push(`第 ${n + 1} 条字幕“${l.text}”在这段里只剩 ${(b2 - a2).toFixed(2)} 秒，已去掉`);
        if (b - b2 > 0.05 || a2 - a > 0.05) warns.push(`第 ${n + 1} 条字幕“${l.text}”跨出口播段，只显示 ${(b2 - a2).toFixed(2)} 秒`);
        lines.push({from: +(seg.out + a2 - seg.from).toFixed(3), to: +(seg.out + b2 - seg.from).toFixed(3), text: l.text});
      });
    }
  } else warns.push('没写字幕 srt，成片没有字幕');
  const total = out;
  return {
    errs,
    warns,
    dropped,
    plan: {slug, frames: Math.round(total * 30), aroll, voice, voiceGain: sheet.voiceGain ?? 0.55, segments: segs, lines},
  };
}

const NAME = {wall: '3D 作品墙', cut: '全屏快切', window: '窗口播放器', grid: '网格爆发'};
const fmt = (x) => x.toFixed(2);
// 按显示宽度补空格（中文算 2 格）
const pad = (s, w) => s + ' '.repeat(Math.max(1, w - [...s].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 2 : 1), 0)));

function report({errs, warns, dropped, plan}) {
  console.log(pad('段', 4) + pad('类型', 12) + pad('输出秒', 16) + pad('原片秒', 16) + '说明');
  plan.segments.forEach((s, i) => {
    const o = pad(`${fmt(s.out)}–${fmt(s.out + s.dur)}`, 16);
    if (s.type === 'talk') console.log(pad(String(i + 1), 4) + pad('口播', 12) + o + `${fmt(s.from)}–${fmt(s.from + s.dur)}`);
    else console.log(pad(String(i + 1), 4) + pad(NAME[s.preset], 12) + o + pad('—', 16) + `${s.items.length} 件 · ${path.basename(s.music.src)} 从 ${s.music.from}s${s.counter ? ` · 计数 ${s.counter.total}` : ''}`);
  });
  console.log(`总长 ${fmt(plan.frames / 30)} 秒（${plan.frames} 帧）；字幕 ${plan.lines.length} 条${dropped ? `，${dropped} 条不在任何口播段里没用` : ''}`);
  warns.forEach((w) => console.log(`⚠ ${w}`));
  errs.forEach((e) => console.log(`✗ ${e}`));
}

export function checkSheet(ctx) {
  const r = loadSheet(ctx);
  report(r);
  if (r.errs.length) throw new Error(`剪辑表有 ${r.errs.length} 处要改`);
  return r;
}

export function buildSheet({app, top, slug, force}) {
  const r = checkSheet({app, top, slug});
  if (!fs.existsSync(path.join(app, 'src/claude-kit/system/CutFilm.tsx'))) throw new Error('这个工程还没有 CutFilm（剪辑表出片目前只有横版）');
  const dir = path.join(app, 'src/films', slug);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(
    path.join(dir, 'cut.generated.ts'),
    `${MARK}：不要手改，改 projects/${slug}/edit/cut.json 后跑 npm run film -- build ${slug}\nimport type {CutPlan} from '../../claude-kit/system/CutFilm';\n\nexport const PLAN: CutPlan = ${JSON.stringify(r.plan, null, 1)};\n`,
  );
  const film = path.join(dir, 'Film.tsx');
  const entry = path.join(dir, 'entry.tsx');
  const canWrite = force || !fs.existsSync(film) || fs.readFileSync(film, 'utf8').startsWith(MARK);
  if (canWrite) {
    fs.writeFileSync(
      film,
      `${MARK}。时间轴、字幕、音乐都在 cut.generated.ts；剪辑表管不到的花字、卡片写在 CutFilm 里面，时间用 srcToOut(PLAN, 原片秒) 换算。\nimport React from 'react';\nimport {CutFilm} from '../../claude-kit/system/CutFilm';\nimport {PLAN} from './cut.generated';\n\nexport const Film: React.FC = () => <CutFilm plan={PLAN} />;\nexport const FILM_FRAMES = PLAN.frames;\nexport const FILM_SIZE = {w: 1920, h: 1080};\n`,
    );
  }
  if (!fs.existsSync(entry)) {
    fs.writeFileSync(entry, `import React from 'react';\nimport {Composition, registerRoot} from 'remotion';\nimport {Film, FILM_FRAMES, FILM_SIZE} from './Film';\n\nconst Root: React.FC = () => <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={FILM_SIZE.w} height={FILM_SIZE.h} />;\nregisterRoot(Root);\n`);
  }
  console.log(`已生成 src/films/${slug}/cut.generated.ts${canWrite ? ' 和 Film.tsx' : '（Film.tsx 是手写的，没动；要用剪辑表版本加 --force）'}`);
  console.log(`下一步：npm run film -- still ${slug} <秒> 看画面，npm run film -- render ${slug} --loudnorm 出片`);
}
