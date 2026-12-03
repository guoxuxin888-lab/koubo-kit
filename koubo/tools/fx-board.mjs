// 字幕版式体检板（2026-11-14 字幕排版系统）：把能自动用的版式，在大卡片 / 全屏 / 推近三种镜头里各排一遍，抽帧拼图看做工。
// 用法：node tools/fx-board.mjs <体检片的 slug> <第几轮 0|1|2>
//   体检片：任意一条有粗剪产物的片子拷一份（aroll / voice / media / captions），koubo new 建好片表骨架。
//   每一行字幕一个镜头，形状按行号 + 轮次轮换；每行试一个还没上过板的版式，重点词从这一行里自动找能拆开的。
//   跑完再：npm run film -- still <slug> <时刻…>（时刻打印在最后），拼图看。
import fs from 'node:fs';
import path from 'node:path';
import {loadCore} from '../src/sheet-cmd.mjs';
import {projects} from '../src/config.mjs';

const [slug, passArg = '0'] = process.argv.slice(2);
if (!slug) throw new Error('用法：node tools/fx-board.mjs <slug> <轮次>');
const pass = Number(passArg);
const app = projects().portrait.app.replace(/\\/g, '/');
const core = await loadCore(app);
const filmDir = path.join(app, 'src/films', slug);
const caps = JSON.parse(fs.readFileSync(path.join(filmDir, 'captions.json'), 'utf8'));
const lines = caps.lines ?? caps;
const LAYOUTS = [...new Set(Object.values(core.ROLES).flatMap((r) => r.layouts))].filter((l) => l !== 'cta');
const SHAPES = ['card', 'full', 'push'];
const seg = new Intl.Segmenter('zh', {granularity: 'word'});
const keysOf = (text) => {
  const ws = Array.from(seg.segment(text.replace(/[，。！？、\s]/g, ''))).map((x) => x.segment);
  const out = [];
  for (let n = 1; n <= 3; n++) for (let i = ws.length - n; i >= 0; i--) out.push(ws.slice(i, i + n).join(''));
  return out.filter((k) => Array.from(k).length >= 2 && Array.from(k).length <= 5);
};
const blocks = [];
const fx = [];
const left = [...LAYOUTS];
lines.forEach((l, i) => {
  const shape = SHAPES[(i + pass) % 3];
  blocks.push(i === 0 ? {type: 'talk', shape} : {type: 'talk', shape, from: `${i + 1}~`});
  if (l.to - l.from < 0.9) return;
  for (const layout of left) {
    let p = null;
    for (const k of keysOf(l.text)) {
      const from = keysOf(l.text).find((x) => x !== k && !x.includes(k) && !k.includes(x));
      p = core.fillLayout(layout, l.text, k, {question: layout === 'punct', from});
      if (p) break;
    }
    if (p) {
      fx.push({layout, line: i + 1, ...p, replace: 'yes', until: `${i + 1}$~`});
      left.splice(left.indexOf(layout), 1);
      break;
    }
  }
});
const sheet = {schema: 'koubo.sheet/1', title: `体检板 第 ${pass + 1} 轮`, music: {bpm: 104}, captions: {}, blocks, fx};
fs.writeFileSync(path.join(filmDir, 'film.json'), JSON.stringify(sheet, null, 1));
const env = {dur: lines[lines.length - 1].to + 0.3};
const {findings, plan} = core.checkSheet(sheet, lines, env);
findings.filter((f) => f.level === 'error').forEach((f) => console.log(`✗ [${f.id}] ${f.where}：${f.msg}`));
console.log(`上板 ${fx.length} 种，没排上：${left.join('、') || '无'}`);
if (plan) console.log('TIMES ' + plan.fx.map((f) => `${Math.max(f.at + 0.4, Math.min(f.until - 0.3, f.t2 + 0.7)).toFixed(2)}`).join(' '));
if (plan) console.log('LABELS ' + plan.fx.map((f) => `${f.layout}@${SHAPES[(f.lines[0] + pass) % 3]}`).join(' '));
