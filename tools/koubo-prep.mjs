// 口播原片一键备料：转 H.264 画面、抽人声、量峰值、本地识别字幕。
// 用法（在横版工程根目录跑，先 npm run film -- new <slug> "<片名>"）：
//   node <skill>/scripts/koubo-prep.mjs <原片路径> <slug> [--root 工程目录] [--no-asr]
// 产出：
//   public/projects/<slug>/aroll.mp4   画面（无声，H.264 yuv420p；原片已是 H.264 就直接拷流）
//   public/projects/<slug>/voice.wav   人声（48k 单声道）
//   projects/<slug>/source/asr.srt     本地识别字幕（错字多，必须拿脚本校对后另存 字幕.srt）
//   终端打印：时长、编码、人声峰值、建议的 voiceGain、停顿点（可做切点）
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1] === '--root'));
const [src, slug] = pos;
if (!src || !slug) {
  console.log('用法：node koubo-prep.mjs <原片路径> <slug> [--root 工程目录] [--no-asr]');
  process.exit(1);
}
const root = path.resolve(opt('--root', process.cwd()));
// whisper.cpp 打不开中文路径，模型必须放纯英文路径
const MODEL = process.env.WHISPER_MODEL || fileURLToPath(new URL('./asr/ggml-small-q5_1.bin', import.meta.url));

const pub = path.join(root, 'public', 'projects', slug);
const srcDir = path.join(root, 'projects', slug, 'source');
if (!fs.existsSync(src)) { console.log(`✗ 原片找不到：${src}`); process.exit(1); }
if (!fs.existsSync(pub) || !fs.existsSync(srcDir)) {
  console.log(`✗ 片子没建：先在 ${root} 跑 npm run film -- new ${slug} "<片名>"`);
  process.exit(1);
}

const run = (cmd, a) => {
  const r = spawnSync(cmd, a, {encoding: 'utf8', maxBuffer: 1 << 28});
  if (r.status !== 0) { console.log(`✗ ${cmd} 失败：\n${(r.stderr || '').split('\n').slice(-6).join('\n')}`); process.exit(1); }
  return r;
};

// 1. 原片信息
const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', src]).stdout);
const v = probe.streams.find((s) => s.codec_type === 'video');
const a = probe.streams.find((s) => s.codec_type === 'audio');
if (!v || !a) { console.log('✗ 原片缺画面或声音'); process.exit(1); }
const dur = Number(probe.format.duration);
console.log(`原片 ${dur.toFixed(2)} 秒 · ${v.codec_name} ${v.width}×${v.height} ${v.pix_fmt} · ${v.r_frame_rate} fps`);

// 2. 画面：H.264 yuv420p 直接拷流，其余（HEVC、10bit、ProRes）转码
const aroll = path.join(pub, 'aroll.mp4');
const copyOk = v.codec_name === 'h264' && v.pix_fmt === 'yuv420p';
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-map', '0:v:0', '-an',
  ...(copyOk ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p']),
  '-movflags', '+faststart', aroll]);
console.log(`✓ 画面 public/projects/${slug}/aroll.mp4（${copyOk ? '拷流' : '已转 H.264'}）`);

// 3. 人声
const voice = path.join(pub, 'voice.wav');
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', voice]);
const vd = run('ffmpeg', ['-hide_banner', '-i', voice, '-af', 'volumedetect', '-f', 'null', '-']).stderr;
const peak = Number((vd.match(/max_volume: (-?[\d.]+) dB/) || [])[1]);
const mean = Number((vd.match(/mean_volume: (-?[\d.]+) dB/) || [])[1]);
// 目标：人声峰值约 -6 dB，交给 render --loudnorm 收到 -14 LUFS
const gain = Math.min(1, Math.max(0.3, Math.pow(10, (-6 - peak) / 20)));
console.log(`✓ 人声 public/projects/${slug}/voice.wav · 峰值 ${peak} dB · 平均 ${mean} dB → 建议 "voiceGain": ${gain.toFixed(2)}`);

// 4. 停顿点（≥0.35 秒、低于 -35 dB），剪辑表的口播段在这里切
const sd = run('ffmpeg', ['-hide_banner', '-i', voice, '-af', 'silencedetect=noise=-35dB:d=0.35', '-f', 'null', '-']).stderr;
const gaps = [];
let s0 = null;
for (const l of sd.split('\n')) {
  const m1 = l.match(/silence_start: ([\d.]+)/); if (m1) s0 = Number(m1[1]);
  const m2 = l.match(/silence_end: ([\d.]+)/); if (m2 && s0 != null) { gaps.push([s0, Number(m2[1])]); s0 = null; }
}
const gapFile = path.join(srcDir, 'pauses.json');
fs.writeFileSync(gapFile, JSON.stringify(gaps.map(([x, y]) => ({from: +x.toFixed(2), to: +y.toFixed(2), cut: +((x + y) / 2).toFixed(2)})), null, 1));
console.log(`✓ 停顿 ${gaps.length} 处 → projects/${slug}/source/pauses.json（cut = 推荐切点）`);

// 5. 本地识别字幕
if (!flag('--no-asr')) {
  if (!fs.existsSync(MODEL)) {
    console.log(`⚠ 识别模型不在 ${MODEL}，跳过字幕；有剪映导出的 SRT 就放 projects/${slug}/source/字幕.srt`);
  } else {
    const out = path.join(srcDir, 'asr.srt');
    // 冒号要过两层转义（滤镜图一层、选项一层），实际传给 ffmpeg 的是 D\\:/...
    const esc = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\\\:');
    const t0 = Date.now();
    run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', voice, '-af',
      `whisper=model=${esc(MODEL)}:language=zh:queue=10:destination=${esc(out)}:format=srt`, '-f', 'null', '-']);
    const n = (fs.readFileSync(out, 'utf8').match(/-->/g) || []).length;
    console.log(`✓ 识别字幕 ${n} 条 → projects/${slug}/source/asr.srt（${((Date.now() - t0) / 1000).toFixed(0)} 秒）`);
    console.log('  识别错字多（专有名词、英文名几乎全错）：拿脚本逐条校对文字、时间不动，另存 source/字幕.srt，剪辑表写 "srt": "source/字幕.srt"');
  }
}
console.log(`\n下一步：写 projects/${slug}/edit/cut.json → npm run film -- check ${slug}`);
