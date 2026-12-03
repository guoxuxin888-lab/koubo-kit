// koubo doctor（2026-11-28 开源准备）：装好以后自检一遍，哪项不行给一句改法。只看、不改、不联网。
// 查：Node 版本、ffmpeg 和识别（复用 rough-cut 的 setup 检查）、竖版工程的依赖和渲染浏览器、配乐引擎、磁盘空间、路径里有没有中文和空格、答卡技能包生成没有。
import fs from 'node:fs';
import path from 'node:path';
import {check as roughCheck} from '../../rough-cut/src/setup.mjs';
import {HOME, KOUBO, MUSIC_ENGINE, projects} from './config.mjs';

export const doctor = ({log = console.log} = {}) => {
  let bad = 0;
  let warn = 0;
  const ok = (m) => log(`  ✓ ${m}`);
  const no = (m, fix) => (bad++, log(`  ✗ ${m}${fix ? `\n      改法：${fix}` : ''}`));
  const meh = (m, fix) => (warn++, log(`  ⚠ ${m}${fix ? `\n      改法：${fix}` : ''}`));

  log('koubo doctor：检查出片环境\n');
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 20) no(`Node ${process.versions.node} 太旧，要 20 以上`, 'winget install -e --id OpenJS.NodeJS.LTS，装完新开一个终端');

  // 路径：whisper.cpp 打不开中文路径；Node 25 的部分文件函数遇中文路径会无声退出
  if (/[^\x00-\x7f]/.test(HOME)) no(`工程放在有中文的路径里：${HOME}`, '整个文件夹挪到纯英文路径（比如 D:\\koubo-kit）再跑');
  else if (/\s/.test(HOME)) meh(`工程路径里有空格：${HOME}`, '最好挪到没有空格的路径，个别命令行工具会出错');
  else ok(`工程路径 ${HOME}`);

  // ffmpeg、滤镜、识别模型：rough-cut 的检查（它自己打印明细）
  log('');
  const rc = roughCheck({log: (s) => log(s.replace(/^检查环境：/, '粗剪环境（ffmpeg、识别模型）：'))});
  if (!rc.ok) bad++;
  log('');

  // 竖版工程：依赖、渲染浏览器
  const P = projects().portrait;
  if (!P) no('rough-cut/projects.json 里没登记竖版工程（portrait）', '用仓库自带的 rough-cut/projects.example.json，别删它');
  else {
    const app = P.app;
    if (fs.existsSync(path.join(app, 'node_modules', 'remotion', 'package.json'))) {
      const v = JSON.parse(fs.readFileSync(path.join(app, 'node_modules', 'remotion', 'package.json'), 'utf8')).version;
      ok(`竖版工程依赖（Remotion ${v}）`);
    } else no(`竖版工程还没装依赖：${app}`, `在 ${app} 里跑 npm install（国内加 --registry=https://registry.npmmirror.com）`);
    const plat = process.platform === 'win32' ? 'win64' : process.platform === 'darwin' ? (process.arch === 'arm64' ? 'mac-arm64' : 'mac-x64') : 'linux64';
    const exe = path.join(app, 'node_modules', '.remotion', 'chrome-headless-shell', plat, `chrome-headless-shell-${plat}`, process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell');
    if (fs.existsSync(exe)) ok('渲染用的浏览器（chrome-headless-shell）');
    else no('还没有渲染用的浏览器', '重新跑安装脚本（国内加 -China，会从 npmmirror 下载）；或在竖版工程里跑 npx remotion browser ensure');
  }

  // 配乐引擎：没有也能出片，只是不配乐
  if (fs.existsSync(path.join(MUSIC_ENGINE, 'compose.mjs'))) ok('配乐引擎');
  else meh(`没找到配乐引擎（${MUSIC_ENGINE}）：片子照样能出，只是不配乐`, '用仓库自带的 tools/music-engine，或在 koubo/config.local.json 里写 musicEngine');

  // 磁盘：渲染时 Remotion 会把 public 整个复制一份，留够空间
  try {
    const st = fs.statfsSync(HOME);
    const gb = (st.bavail * st.bsize) / 1e9;
    if (gb >= 10) ok(`磁盘剩 ${gb.toFixed(0)} GB`);
    else meh(`磁盘只剩 ${gb.toFixed(1)} GB：渲染一条片会临时占几个 GB`, '清一点空间，或把工程挪到空的盘');
  } catch {}

  // 答卡技能包：node koubo/skills/build.mjs 生成（里面写着本机路径）
  if (fs.existsSync(path.join(KOUBO, 'skills', 'dist', 'claude', 'koubo-cut', 'SKILL.md'))) ok('答卡技能包已生成（koubo/skills/dist）');
  else meh('答卡技能包还没生成', 'node koubo/skills/build.mjs（安装脚本会做，并装进你的 Agent）');

  log(bad ? `\n有 ${bad} 项必须先修好${warn ? `，${warn} 项建议改` : ''}。` : `\n全部通过${warn ? `（${warn} 项建议改）` : ''}。下一步：把原片拖到 koubo/start-cut.bat 上，或跟你的 AI 说“帮我剪这条口播”。`);
  return {ok: bad === 0, bad, warn};
};
