// 用 vibe-studio 的作曲引擎渲染本片开头配乐：node projects/vibe-oss/edit/music/make-music.mjs
// 输出 public/projects/vibe-oss/music.wav（-14 LUFS）和 music.timeline.json（拍点、各小节起点）
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// 作曲引擎在仓库根目录 tools/music-engine（来自 vibe-studio，MIT）；本文件放在 landscape/projects/<slug>/edit/music/ 下
const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../tools/music-engine');
const {compose, renderAudio, writeWav} = await import(pathToFileURL(`${ENGINE}/compose.mjs`).href);
const {normalize} = await import(pathToFileURL(`${ENGINE}/loudness.mjs`).href);

const here = path.dirname(fileURLToPath(import.meta.url));
const {default: score} = await import(pathToFileURL(path.join(here, 'score.mjs')).href);
const out = path.resolve(here, '../../../../public/projects/vibe-oss');
const plan = compose(score);
const [L, R] = renderAudio(plan);
const wav = path.join(out, 'music.wav');
writeWav(wav, L, R, fs);
console.log(normalize(wav));
const beat = 60 / plan.bpm;
fs.writeFileSync(path.join(out, 'music.timeline.json'), JSON.stringify({bpm: plan.bpm, beat, bar: beat * 4, duration: plan.duration, cues: plan.cues}, null, 1));
console.log(`${plan.duration.toFixed(2)}s ${plan.bpm} BPM ${plan.key} ${plan.mode}`, Object.entries(plan.cues).map(([k, v]) => `${k}=${v.toFixed(3)}`).join(' '));
