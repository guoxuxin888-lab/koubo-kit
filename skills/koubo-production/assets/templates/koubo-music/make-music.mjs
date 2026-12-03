// 口播片原创配乐（vibe-studio 作曲引擎合成，无采样、无版权问题）。作者 2026-11-09 听 vibe-oss 后认可这套做法。
// 用法：把本目录两个文件复制到 <工程>/projects/<slug>/edit/music/，改 score.mjs，然后在工程根目录跑
//   node projects/<slug>/edit/music/make-music.mjs
// 输出 public/projects/<slug>/music.wav（-14 LUFS）和 music.timeline.json（bpm、拍长、各段起点秒），
// Film.tsx 里用 core/beat.ts 的 beatGrid(timeline.bpm) 把画面动作对到拍上。slug 按本文件所在目录自动取。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// 作曲引擎在仓库根目录 tools/music-engine（来自 vibe-studio，MIT）；本文件放在 landscape/projects/<slug>/edit/music/ 下
const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../tools/music-engine');
const {compose, renderAudio, writeWav} = await import(pathToFileURL(`${ENGINE}/compose.mjs`).href);
const {normalize} = await import(pathToFileURL(`${ENGINE}/loudness.mjs`).href);

const here = path.dirname(fileURLToPath(import.meta.url));
const slug = path.basename(path.resolve(here, '../..'));
const out = path.resolve(here, `../../../../public/projects/${slug}`);
fs.mkdirSync(out, {recursive: true});
const {default: score} = await import(pathToFileURL(path.join(here, 'score.mjs')).href);
const plan = compose(score);
const [L, R] = renderAudio(plan);
const wav = path.join(out, 'music.wav');
writeWav(wav, L, R, fs);
console.log(normalize(wav));
const beat = 60 / plan.bpm;
fs.writeFileSync(path.join(out, 'music.timeline.json'), JSON.stringify({bpm: plan.bpm, beat, bar: beat * 4, duration: plan.duration, cues: plan.cues}, null, 1));
console.log(`${slug}: ${plan.duration.toFixed(2)}s ${plan.bpm} BPM ${plan.key} ${plan.mode}`, Object.entries(plan.cues).map(([k, v]) => `${k}=${v.toFixed(3)}`).join(' '));
