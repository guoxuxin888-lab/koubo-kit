// 第 0 步：检查这台机器能不能干活；--vendor 把正在用的 ffmpeg / ffprobe / 识别模型存一份到 tools/，
// 以后换机器、ffmpeg 升级改了行为，都还能用这份跑出一样的结果。只复制本机已有的文件，不联网下载。
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {KIT, modelPath, run, sha256, tool} from './lib.mjs';

const NEED_FILTERS = ['whisper', 'silencedetect', 'afftdn', 'acompressor', 'alimiter', 'ebur128', 'atempo', 'equalizer', 'highpass', 'showspectrumpic'];
const NEED_ENCODERS = ['libx264', 'aac'];
const SOURCES = {
  ffmpeg: {name: 'FFmpeg', license: 'GPL-3.0-or-later（gyan.dev full build 带 GPL 组件）', home: 'https://ffmpeg.org', windowsBuild: 'https://www.gyan.dev/ffmpeg/builds/', install: 'winget install Gyan.FFmpeg（Windows）/ brew install ffmpeg（macOS）'},
  model: {name: 'Whisper small（ggml，q5_1 量化）', license: 'MIT（OpenAI Whisper 权重 + whisper.cpp）', home: 'https://github.com/ggml-org/whisper.cpp', download: 'https://huggingface.co/ggerganov/whisper.cpp → ggml-small-q5_1.bin（约 190 MB）'},
};

const whereIs = (name) => {
  const local = tool(name);
  if (path.isAbsolute(local)) return local;
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], {encoding: 'utf8'});
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
};

export const check = ({log = console.log} = {}) => {
  let ok = true;
  const bad = (m) => {
    ok = false;
    log('  ✗ ' + m);
  };
  const major = Number(process.versions.node.split('.')[0]);
  major >= 20 ? log(`  ✓ Node ${process.versions.node}`) : bad(`Node ${process.versions.node} 太旧，要 20 以上`);

  const ffPath = whereIs('ffmpeg');
  const fpPath = whereIs('ffprobe');
  if (!ffPath || !fpPath) {
    bad(`找不到 ffmpeg / ffprobe。装法：${SOURCES.ffmpeg.install}`);
    return {ok, ffPath, fpPath};
  }
  const ver = run('ffmpeg', ['-version']).stdout.split('\n')[0].trim();
  log(`  ✓ ${ver}`);
  log(`    ${ffPath}${ffPath.startsWith(KIT) ? '（本目录存的那份）' : '（系统里装的）'}`);
  const filters = run('ffmpeg', ['-hide_banner', '-filters']).stdout;
  const missF = NEED_FILTERS.filter((f) => !new RegExp(`\\s${f}\\s`).test(filters));
  missF.length ? bad(`ffmpeg 缺滤镜：${missF.join('、')}${missF.includes('whisper') ? '（whisper 滤镜要 ffmpeg 8.0 以后、编译时带 --enable-whisper 的 full build）' : ''}`) : log(`  ✓ 滤镜齐：${NEED_FILTERS.join(' ')}`);
  const encoders = run('ffmpeg', ['-hide_banner', '-encoders']).stdout;
  const missE = NEED_ENCODERS.filter((e) => !new RegExp(`\\s${e}\\s`).test(encoders));
  missE.length ? bad(`ffmpeg 缺编码器：${missE.join('、')}`) : log(`  ✓ 编码器齐：${NEED_ENCODERS.join(' ')}`);

  const model = modelPath();
  if (!model) bad(`没有识别模型。把 ggml-small-q5_1.bin 放到 tools/models/（${SOURCES.model.download}）。没有模型也能剪，只是不出识别稿`);
  else if (/[^\x00-\x7f]/.test(model)) bad(`模型路径里有中文：${model}——whisper.cpp 打不开，挪到纯英文路径`);
  else log(`  ✓ 识别模型 ${model}（${(fs.statSync(model).size / 1048576).toFixed(0)} MB）`);
  return {ok, ffPath, fpPath, model, ver};
};

export const vendor = ({log = console.log} = {}) => {
  const c = check({log: () => {}});
  if (!c.ffPath || !c.fpPath) return log('✗ 本机没有 ffmpeg，没东西可存');
  const bin = path.join(KIT, 'tools', 'bin');
  const models = path.join(KIT, 'tools', 'models');
  fs.mkdirSync(bin, {recursive: true});
  fs.mkdirSync(models, {recursive: true});
  const items = [];
  const save = (from, dir, key) => {
    const to = path.join(dir, path.basename(from));
    if (path.resolve(from) !== path.resolve(to)) {
      if (fs.existsSync(to) && fs.statSync(to).size === fs.statSync(from).size) log(`  = ${path.basename(to)} 已经存过`);
      else {
        fs.copyFileSync(from, to);
        log(`  + ${path.basename(to)}  ${(fs.statSync(to).size / 1048576).toFixed(0)} MB`);
      }
    }
    items.push({file: path.relative(KIT, to).replace(/\\/g, '/'), sizeMB: +(fs.statSync(to).size / 1048576).toFixed(1), sha256: sha256(to), copiedFrom: from, ...SOURCES[key]});
  };
  save(c.ffPath, bin, 'ffmpeg');
  save(c.fpPath, bin, 'ffmpeg');
  if (c.model) save(c.model, models, 'model');
  const ver = spawnSync(path.join(bin, path.basename(c.ffPath)), ['-version'], {encoding: 'utf8'}).stdout.split('\n');
  fs.writeFileSync(
    path.join(KIT, 'tools', 'tools.json'),
    JSON.stringify({savedAt: new Date().toISOString().slice(0, 10), platform: `${process.platform}-${process.arch}`, ffmpegVersion: ver[0].trim(), ffmpegConfiguration: (ver.find((l) => l.startsWith('configuration:')) || '').trim(), items}, null, 1),
  );
  log(`存好了，清单在 tools/tools.json（版本、大小、sha256、来源、许可）。tools/bin 和 tools/models 不进 git。`);
};
