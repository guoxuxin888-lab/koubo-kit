#!/usr/bin/env node
// koubo-rough-cut：口播粗剪。去气口停顿、去噪、重说的留后面那遍、人声定响度、可选变速。
// 用法见 README.md；一行总览：setup → chunks → （写 edit/rough-cut.json）→ cut → verify → captions
import fs from 'node:fs';
import path from 'node:path';
import {buildCaptions, draftCaptions} from './captions.mjs';
import {chunkFile, extractVoice} from './chunks.mjs';
import {buildCut} from './cut.mjs';
import {judge} from './judge.mjs';
import {faceStep, writeMedia} from './face.mjs';
import {spectrogram, tryCuts} from './inspect.mjs';
import {die, loudness, parseArgs, probe, workspace} from './lib.mjs';
import {check, vendor} from './setup.mjs';
import {requireVerified, verify} from './verify.mjs';
import {describe, masterMix, masterVoice, VOICE_TARGET} from './voice.mjs';

const HELP = `koubo-rough-cut  口播粗剪

  setup [--vendor]                         检查 ffmpeg / 滤镜 / 识别模型；--vendor 把它们存一份到 tools/
  probe <文件>                             看时长、分辨率、方向、响度、峰值
  chunks <原片> [--no-asr]                 抽人声，按停顿切块逐块识别（粗细两档），出 edit/chunks.txt 和剪辑单草稿
  judge [--force]                          照取舍规则先猜一份剪辑单（重说的前一遍、结巴、片头片尾空），拿不准的写 edit/rough-doubts.json；
                                           剪辑单还是“全留”才写，人改过的不动（--force 覆盖）
  cut                                      照 edit/rough-cut.json 出粗剪（去停顿、去噪、定响度、变速）
  verify                                   重新识别粗剪 + 可疑处清单（重说、半句、卡住、垫话、列举重来）+ 数剩余停顿 + 量响度；
                                           清单没清完 captions 不出字幕（要留的在 rough-cut.json 的 checked 里写明原因）
  face [--marker red] [--face x,y,w,h]     量脸并写进 media.json（cut 会自动跑；老片补一份用它）
  captions --draft | captions [--from-1x]  字幕草稿 / 改好的 字幕.srt → captions.json
  try --a 44.00,44.12 --b 47.98            试几个下刀点（原片秒），每个单独识别并留小样
  spec --a 43.5 --b 45                     画一段频谱图
  voice <输入> <输出> [--lufs -13.5] [--peak -1.5]   单独给一条人声定响度（老片补救用）
  master <成片> <输出> [--lufs -13] [--peak -1.5]    成片母带：整片推到目标响度并限幅，画面不重编码

  除 setup / probe / voice / master 外都要指明在哪干活：
    --project portrait|landscape --slug <片子>     口播工程（projects.json 里登记的竖版 / 横版）
    --dir <目录>                                   独立目录（source/ edit/ public/ 建在它下面）
`;

const [cmd, ...rest] = process.argv.slice(2);
const o = parseArgs(rest, ['vendor', 'draft', 'from-1x', 'no-asr', 'force']);
const nums = (s) => String(s ?? '').split(',').filter(Boolean).map(Number);

switch (cmd) {
  case 'setup': {
    console.log('检查环境：');
    const c = check();
    if (o.vendor) vendor();
    else console.log(c.ok ? '可以开工。想把这套工具存一份固定版本：node src/cli.mjs setup --vendor' : '有缺的，补齐再来。');
    process.exitCode = c.ok ? 0 : 1;
    break;
  }
  case 'probe': {
    const f = o._[0] ?? die('给一个文件');
    const p = probe(f);
    const l = loudness(f);
    console.log(`${path.basename(f)}  ${p.duration.toFixed(2)} 秒  ${p.vcodec ? `${p.width}×${p.height}${p.rotation ? `（旋转 ${p.rotation}°）` : ''}  ${p.fps} fps  ${p.vcodec}/` : '只有声音  '}${p.acodec} ${p.sampleRate} Hz`);
    console.log(`响度 ${l.I} LUFS，峰值 ${l.peak} dB，响度范围 ${l.LRA} LU`);
    if (l.peak > -3 && l.I < -20) console.log(`  → 整体偏小但峰值已经很高：不能直接加 dB（加 ${Math.round(VOICE_TARGET.lufs - l.I)} dB 会削波 ${Math.round(VOICE_TARGET.lufs - l.I + l.peak)} dB），cut 会用压缩 + 限幅把它抬到 ${VOICE_TARGET.lufs} LUFS`);
    break;
  }
  case 'chunks': {
    const src = o._[0] ?? die('给原片路径');
    if (!fs.existsSync(src)) die(`原片找不到：${src}`);
    const w = workspace(o);
    const wav = extractVoice(src, path.join(w.edit, 'voice-src.wav'));
    const info = probe(src);
    const loud = loudness(wav);
    const out = [`原片 ${src}`, `${info.duration.toFixed(2)} 秒，人声 ${loud.I} LUFS / 峰值 ${loud.peak} dB`, ''];
    const log = (s) => {
      console.log(s);
      out.push(s);
    };
    const res = {};
    for (const level of ['coarse', 'fine']) {
      log(`── ${level === 'coarse' ? '粗档（看整句：通不通、哪句重说了）' : '细档（看细处：结巴、半个词，找下刀点）'} ──`);
      res[level] = chunkFile(wav, level, {asr: !o['no-asr'], log});
      log('');
    }
    fs.writeFileSync(path.join(w.edit, 'chunks.txt'), out.join('\n'));
    fs.writeFileSync(path.join(w.edit, 'chunks.json'), JSON.stringify({source: src, ...res}, null, 1));
    const planFile = path.join(w.edit, 'rough-cut.json');
    if (!fs.existsSync(planFile) || o.force) {
      const plan = {
        source: src.replace(/\\/g, '/'),
        srcDur: +info.duration.toFixed(2),
        speed: 1.1,
        fps: 30,
        denoise: {highpass: 80, notch: [], nr: 12, nf: -50},
        voice: {...VOICE_TARGET},
        pauseSplit: {silenceDb: -35, minPause: 0.28},
        keep: res.coarse.chunks.map((c) => ({src: [c.a, c.b], text: c.text})),
        drop: [],
      };
      fs.writeFileSync(planFile, JSON.stringify(plan, null, 1));
      console.log(`剪辑单草稿 ${planFile}：现在是“全留”。按 docs/取舍规则.md 把要删的块从 keep 挪到 drop（写 why），再跑 cut`);
    } else console.log(`剪辑单已经有了，没动：${planFile}（要重出加 --force）`);
    break;
  }
  case 'judge': {
    const w = workspace(o);
    const cf = path.join(w.edit, 'chunks.json');
    const pf = path.join(w.edit, 'rough-cut.json');
    if (!fs.existsSync(cf)) die('先跑 chunks');
    const chunks = JSON.parse(fs.readFileSync(cf, 'utf8'));
    const plan = fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, 'utf8')) : null;
    if (!plan) die('没有剪辑单：先跑 chunks');
    if ((plan.drop ?? []).length && !o.force) die(`剪辑单已经有删的了（人或模型改过），没动：${pf}（要重猜加 --force）`);
    const r = judge(chunks, {srcDur: plan.srcDur});
    // 重猜 = 从头来：上一版写的“为什么留”（checked）对不上新的剪法，一起清掉（2026-11-15 重来后旧的 checked 让清单漏标了 ★）
    const {checked: _old, ...rest} = plan;
    fs.writeFileSync(pf, JSON.stringify({...rest, captionsFrom: 'whisper', keep: r.keep, drop: r.drop}, null, 1));
    fs.writeFileSync(path.join(w.edit, 'rough-doubts.json'), JSON.stringify(r.doubts, null, 1));
    console.log(`剪辑单 ${pf}：留 ${r.keep.length} 段，删 ${r.drop.length} 段（why 里写了“程序猜”）`);
    for (const d of r.drop) console.log(`  删 ${d.src.join('–')}  ${d.why}`);
    if (r.doubts.length) console.log(`拿不准的 ${r.doubts.length} 处（edit/rough-doubts.json）：${r.doubts.map((x) => `“${x.text}”`).join(' ')}`);
    break;
  }
  case 'cut':
    buildCut(workspace(o));
    break;
  case 'face': {
    const w = workspace(o);
    const a = path.join(w.pub, 'aroll.mp4');
    if (!fs.existsSync(a)) die(`没有 ${a}`);
    const p = probe(a);
    const v = path.join(w.pub, 'voice.wav');
    const l = fs.existsSync(v) ? loudness(v) : null;
    writeMedia(w, {aroll: {file: 'aroll.mp4', w: p.width, h: p.height, fps: p.fps, dur: +p.duration.toFixed(3)}, ...(l ? {voice: {file: 'voice.wav', lufs: l.I, peak: l.peak}} : {})});
    faceStep(w, {marker: o.marker, manual: o.face});
    break;
  }
  case 'verify':
    verify(workspace(o));
    break;
  case 'captions':
    // 2026-11-15：这一版粗剪的可疑处清单没清完不出字幕
    requireVerified(workspace(o));
    o.draft ? draftCaptions(workspace(o)) : buildCaptions(workspace(o), {from1x: !!o['from-1x']});
    break;
  case 'try':
    tryCuts(workspace(o), nums(o.a), nums(o.b));
    break;
  case 'spec':
    spectrogram(workspace(o), Number(o.a), Number(o.b));
    break;
  case 'voice': {
    const [input, output] = o._;
    if (!input || !output) die('voice <输入> <输出>');
    const r = masterVoice(input, output, {lufs: Number(o.lufs ?? VOICE_TARGET.lufs), peak: Number(o.peak ?? VOICE_TARGET.peak)});
    console.log(describe(r));
    break;
  }
  case 'master': {
    const [input, output] = o._;
    if (!input || !output) die('master <成片> <输出>');
    const r = masterMix(input, output, {lufs: Number(o.lufs ?? -13), peak: Number(o.peak ?? -1.5)});
    console.log(`成片 ${r.before.I} LUFS（峰值 ${r.before.peak} dB）→ ${r.after.I} LUFS（真峰值 ${r.after.peak} dB，响度范围 ${r.after.LRA} LU），增益 ${r.gainDb} dB`);
    if (r.after.peak > -1) console.log('  ⚠ 真峰值高于 −1 dB：把 --peak 再降 0.5 重跑');
    break;
  }
  default:
    console.log(HELP);
}
