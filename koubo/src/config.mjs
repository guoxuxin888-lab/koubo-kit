// 本机路径都从这里来（2026-11-28 开源准备）：代码里不再写死 D:/、F:/。
//   工程在哪：读 rough-cut/projects.json（没有就读 projects.example.json）；
//   配乐引擎、案例成片目录、客户片子名单：读 koubo/config.local.json（本机自己的，不进开源仓库），没有就用默认。
// config.local.json 写法见 koubo/config.example.json。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

/** koubo 目录 */
export const KOUBO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** koubo、rough-cut 所在的上一级（私有版是 koubo-studio，开源版是仓库根目录） */
export const HOME = path.resolve(KOUBO, '..');
export const ROUGH = path.join(HOME, 'rough-cut');
const slash = (p) => p.replace(/\\/g, '/');
/** 给人照抄的粗剪命令前缀：node <rough-cut>/src/cli.mjs */
export const RC = `node ${slash(path.join(ROUGH, 'src', 'cli.mjs'))}`;

const readJson = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
const local = readJson(path.join(KOUBO, 'config.local.json')) ?? {};

/** 作曲引擎（vibe-studio 的 engine/，里面有 compose.mjs）：环境变量 KOUBO_MUSIC_ENGINE > config.local.json 的 musicEngine > 仓库里的 tools/music-engine */
export const MUSIC_ENGINE = process.env.KOUBO_MUSIC_ENGINE ?? (local.musicEngine ? path.resolve(KOUBO, local.musicEngine) : path.join(HOME, 'tools', 'music-engine'));
/** 案例画面库额外扫的成片目录（放 成片.mp4 + 同名 .srt）：config.local.json 的 caseDirs */
export const CASE_DIRS = (local.caseDirs ?? []).map((d) => path.resolve(KOUBO, d));
/** 客户的片子（没打码不进案例库）：config.local.json 的 clients，[{match: 正则, masked: 打过码没有, note}] */
export const CLIENTS = (local.clients ?? []).map((c) => ({re: new RegExp(c.match), masked: !!c.masked, ...(c.note ? {note: c.note} : {})}));

/** 登记的口播工程（rough-cut/projects.json）：{portrait: {root, projects, public, films, app}, landscape: {...}}，都是绝对路径；app = Remotion 工程（package.json 那层） */
export const projects = () => {
  const cfg = readJson(path.join(ROUGH, 'projects.json')) ?? readJson(path.join(ROUGH, 'projects.example.json')) ?? {};
  const out = {};
  for (const [k, v] of Object.entries(cfg)) {
    if (k.startsWith('_') || !v?.root) continue;
    const root = path.resolve(ROUGH, v.root);
    const films = path.join(root, v.films);
    out[k] = {root, projects: path.join(root, v.projects), public: path.join(root, v.public), films, app: path.resolve(films, '../..')};
  }
  return out;
};
