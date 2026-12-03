#!/usr/bin/env node
// 把 koubo-kit 的技能装进你的 AI。
//   node setup/install-skills.mjs                       自动：本机有哪个 Agent 装哪个（看它们的配置目录在不在）
//   node setup/install-skills.mjs --agent claude        指定一个或几个，逗号分开：claude,codex,kimi,agents,workbuddy,doubao
//   node setup/install-skills.mjs --list                只列出会装到哪里，不动文件
//   node setup/install-skills.mjs --home D:\假目录      把“用户目录”换成别处（测试用，不碰你真的技能目录）
// 装这几个技能：
//   koubo-cut         照卡答题出片（主线；技能里写着本机的 koubo 命令路径，由 koubo/skills/build.mjs 现生成）
//   koubo-production  精剪：横版剪辑表、动效库、手写片子（给 Claude Code / Codex 这类会写代码的）
//   koubo-rough-cut   粗剪：去停顿、重说留后一遍、定响度（单独粗剪时用）
//   koubo-narration   人不出镜的配音片
// 目标位置已有同名技能时，旧的先挪到 ~/.koubo-kit-backup/ 再装，不直接覆盖。工程搬家后重新跑一次即可。
// 复制只用 copyFileSync、删除只用 unlinkSync：Node 25 的 cpSync / rmSync 遇中文路径会无声退出。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const get = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const home = get('--home') ? path.resolve(get('--home')) : os.homedir();
const listOnly = args.includes('--list');

// 1. 先生成答卡技能包（写入本机路径）
const b = spawnSync(process.execPath, [path.join(root, 'koubo', 'skills', 'build.mjs')], {encoding: 'utf8'});
if (b.status !== 0) {
  console.error(`答卡技能包生成失败：${(b.stderr || b.stdout).trim()}`);
  process.exit(1);
}
const DIST = path.join(root, 'koubo', 'skills', 'dist');
const PROD = path.join(root, 'skills', 'koubo-production');
// 2026-12-03：再加粗剪、配音片（人不出镜）两个
const ROUGH = path.join(root, 'skills', 'koubo-rough-cut');
const NARR = path.join(root, 'skills', 'koubo-narration');
const CODERS = (cut) => [['koubo-cut', path.join(DIST, cut, 'koubo-cut')], ['koubo-production', PROD], ['koubo-rough-cut', ROUGH], ['koubo-narration', NARR]];

const TARGETS = {
  claude: {name: 'Claude Code', dir: path.join(home, '.claude', 'skills'), detect: path.join(home, '.claude'), skills: CODERS('claude')},
  codex: {name: 'Codex', dir: path.join(home, '.codex', 'skills'), detect: path.join(home, '.codex'), skills: CODERS('codex')},
  kimi: {name: 'Kimi Code', dir: path.join(home, '.kimi-code', 'skills'), detect: path.join(home, '.kimi-code'), skills: [['koubo-cut', path.join(DIST, 'kimi', 'koubo-cut')], ['koubo-rough-cut', ROUGH], ['koubo-narration', NARR]]},
  agents: {name: '通用目录 ~/.agents/skills', dir: path.join(home, '.agents', 'skills'), detect: path.join(home, '.agents'), skills: [['koubo-cut', path.join(DIST, 'codex', 'koubo-cut')]]},
  workbuddy: {name: 'WorkBuddy（打成 ZIP，在技能面板里导入）', dir: path.join(root, 'out', 'skills-zip'), detect: null, zip: true, skills: [['koubo-cut', path.join(DIST, 'workbuddy', 'koubo-cut')]]},
  doubao: {name: '豆包 / 只能聊天的模型（用片场页面 + 一段设定）', dir: null, detect: null, skills: []},
};

let want = (get('--agent') || 'auto').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
if (want.includes('all')) want = Object.keys(TARGETS);
if (want.includes('auto')) want = [...Object.keys(TARGETS).filter((k) => TARGETS[k].detect && fs.existsSync(TARGETS[k].detect)), 'workbuddy', 'doubao'];
const bad = want.filter((k) => !TARGETS[k]);
if (bad.length) {
  console.error(`不认识的 Agent：${bad.join(', ')}。可选：${Object.keys(TARGETS).join(', ')}, all, auto`);
  process.exit(1);
}

const copyDir = (src, dst) => {
  fs.mkdirSync(dst, {recursive: true});
  for (const e of fs.readdirSync(src, {withFileTypes: true})) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
};
const removeDir = (dir) => {
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) removeDir(p);
    else fs.unlinkSync(p);
  }
  fs.rmdirSync(dir);
};
const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
const note = `\n> 本机工程位置：\`${root.replace(/\\/g, '/')}\`。命令都按这个位置写好了；工程搬家后在新位置运行 \`node setup/install-skills.mjs\`。\n`;
const stampSkill = (dir) => {
  const f = path.join(dir, 'SKILL.md');
  const s = fs.readFileSync(f, 'utf8');
  const m = s.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  fs.writeFileSync(f, m ? m[0] + note + s.slice(m[0].length) : note + s);
};
const zipDir = (src, out) => {
  if (fs.existsSync(out)) fs.unlinkSync(out);
  const items = fs.readdirSync(src); // SKILL.md 要在 ZIP 根目录
  const tries =
    process.platform === 'win32'
      ? [[path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', out, ...items], src]]
      : [['zip', ['-qr', out, ...items], src], ['ditto', ['-c', '-k', '.', out], src]];
  for (const [cmd, a, cwd] of tries) if (spawnSync(cmd, a, {cwd, stdio: 'ignore'}).status === 0 && fs.existsSync(out)) return true;
  return false;
};

for (const k of want) {
  const t = TARGETS[k];
  console.log(`\n${t.name}${t.dir ? ` → ${t.dir}` : ''}`);
  if (k === 'doubao') {
    console.log(`  不用装：新片把原片拖到 koubo\\start-cut.bat 上（老片双击 koubo\\start-page.bat），浏览器里打开片场页面；`);
    console.log(`  把 ${path.join(DIST, 'doubao', '口播答卡-智能体设定.md')} 里“设定”那段发给豆包（或存成豆包智能体的设定），照页面上的步骤复制卡片、贴回答案。`);
    continue;
  }
  if (listOnly) continue;
  fs.mkdirSync(t.dir, {recursive: true});
  for (const [name, src] of t.skills) {
    if (!fs.existsSync(path.join(src, 'SKILL.md'))) {
      console.log(`  !! 缺 ${src}\\SKILL.md，跳过`);
      continue;
    }
    const tmp = path.join(os.tmpdir(), `koubo-skill-${process.pid}-${name}`);
    if (fs.existsSync(tmp)) removeDir(tmp);
    copyDir(src, tmp);
    stampSkill(tmp);
    if (t.zip) {
      const out = path.join(t.dir, `${name}.zip`);
      console.log(zipDir(tmp, out) ? `  打包好了 ${out}` : `  !! 打包失败：在 WorkBuddy 技能面板里直接导入文件夹 ${src}`);
    } else {
      const dst = path.join(t.dir, name);
      if (fs.existsSync(dst)) {
        const bak = path.join(home, '.koubo-kit-backup', k, `${name}-${stamp}`);
        fs.mkdirSync(path.dirname(bak), {recursive: true});
        fs.renameSync(dst, bak);
        console.log(`  旧版移到 ${bak}`);
      }
      copyDir(tmp, dst);
      console.log(`  装好了 ${name}`);
    }
    removeDir(tmp);
  }
  if (k === 'workbuddy') console.log(`  WorkBuddy 还可以接 MCP（答卡更稳）：把 ${path.join(DIST, 'mcp.json')} 里的 koubo 那一项加进 WorkBuddy 的 MCP 配置。`);
}
if (!listOnly) {
  console.log('\n装好了。重启一下 Agent（或新开一个对话）让它读到新技能，然后这样说：');
  console.log(`  用 koubo-cut 帮我剪这条口播：${path.join(root, 'examples', 'demo', 'IMG_9674.mp4')}`);
}
