#!/usr/bin/env node
// 片场页面（第 5 期，2026-11-14）：给既不能跑命令、也没有 MCP 的 Agent（豆包网页、Kimi 网页……）和不用 Agent 的人。
// 浏览器里一张张看卡：点“复制卡片”贴给豆包，把它回的那行 JSON 贴回来交；拿不准点“用程序建议”。答完点“检查”“渲染出片”。
// 和命令行 next / answer、MCP 是同一套回合协议（src/rounds.mjs），进度存在 projects/<片>/edit/rounds.json，三种入口可以接着用。
//   node koubo/page.mjs [--port 4790]   然后打开 http://localhost:4790
// 不依赖任何第三方包；只听本机 127.0.0.1。
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {KIT as ROUGH, parseArgs, workspace} from '../rough-cut/src/lib.mjs';
import {roundsAnswer, roundsNext, roundsPreview, roundsStatus} from './src/rounds.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const o = parseArgs(process.argv.slice(2));
const PORT = Number(o.port ?? 4790);
const PROJECT = 'portrait';
const cfgFile = [path.join(ROUGH, 'projects.json'), path.join(ROUGH, 'projects.example.json')].find((p) => fs.existsSync(p));
const CFG = JSON.parse(fs.readFileSync(cfgFile, 'utf8'))[PROJECT];
const ROOT = path.resolve(ROUGH, CFG.root);
const FILMS = path.join(ROOT, CFG.films);
const STUDIO = path.resolve(FILMS, '../..'); // studio/src/films → studio（npm run film 在这里跑）

const ctx = (slug, extra = {}) => {
  const w = workspace({project: PROJECT, slug});
  return {w, app: path.resolve(w.film, '../../..'), project: PROJECT, slug, via: 'page', ...extra};
};
// 还在粗剪阶段的片（koubo start 建的：有切块识别和程序猜的剪辑单）：还没有 aroll.mp4，或者剪了、正在答粗剪卡 / 剪后复查卡
const roughStage = (s) => {
  const edit = path.join(ROOT, CFG.projects, s, 'edit');
  if (!fs.existsSync(path.join(edit, 'chunks.json')) || !fs.existsSync(path.join(edit, 'rough-cut.json'))) return false;
  if (!fs.existsSync(path.join(ROOT, CFG.public, s, 'aroll.mp4'))) return true;
  const rf = path.join(edit, 'rounds.json');
  if (!fs.existsSync(rf)) return false;
  const ph = JSON.parse(fs.readFileSync(rf, 'utf8')).phase;
  return ph === 'rough' || ph === 'recheck';
};
const okSlug = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(s) && (fs.existsSync(path.join(FILMS, s, 'film.json')) || roughStage(s)) && !lockedBy().has(s);

// 别的 Agent 在 AGENT-LOCKS.md 里登记了的片子不能点（答卡会改片表）
const lockedBy = () => {
  const f = path.join(ROOT, 'AGENT-LOCKS.md');
  const out = new Map();
  if (!fs.existsSync(f)) return out;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const who = line.match(/^\|\s*([^|]+?)\s*\|/)?.[1];
    if (!who || who === 'Agent' || /^-+$/.test(who)) continue;
    for (const m of line.matchAll(/src\/films\/([a-z0-9-]+)/g)) out.set(m[1], who);
  }
  return out;
};
// 片子列表：只列有片表（film.json）的片——koubo new 建的、或程序排过保底片的；手写 Film.tsx 的老片不在这里改。带上进度
const films = () => {
  const locks = lockedBy();
  return fs
    .readdirSync(FILMS, {withFileTypes: true})
    .filter((d) => d.isDirectory() && ((fs.existsSync(path.join(FILMS, d.name, 'captions.json')) && fs.existsSync(path.join(FILMS, d.name, 'film.json'))) || roughStage(d.name)))
    .map((d) => {
      const edit = path.join(ROOT, CFG.projects, d.name, 'edit');
      const st = fs.existsSync(path.join(edit, 'rounds.json')) ? JSON.parse(fs.readFileSync(path.join(edit, 'rounds.json'), 'utf8')) : null;
      const rough = roughStage(d.name);
      const ready = rough || ['aroll.mp4', 'voice.wav', 'media.json'].every((f) => fs.existsSync(path.join(ROOT, CFG.public, d.name, f)));
      return {slug: d.name, ready, rough, locked: locks.get(d.name) ?? null, phase: st?.phase ?? null, done: st?.done ?? 0, total: st?.total ?? null, at: fs.statSync(path.join(FILMS, d.name)).mtimeMs};
    })
    .sort((a, b) => b.at - a.at);
};

// 卡上“程序建议：{...}”那一行
const suggestionOf = (text) => text.match(/程序建议：(\{[^\n]*?\})/)?.[1] ?? null;

// 同一条片的请求一条条处理（回合有顺序）
const chains = new Map();
const serial = (slug, fn) => {
  const prev = chains.get(slug) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  chains.set(slug, next.catch(() => {}));
  return next;
};

// 长任务（检查、渲染）：起一个子进程，页面轮询它的输出
const jobs = new Map();
let jobSeq = 0;
const startJob = (slug, kind) => {
  const running = [...jobs.values()].find((j) => j.slug === slug && !j.end);
  if (running) return running;
  const id = String(++jobSeq);
  const job = {id, slug, kind, out: '', start: Date.now(), end: null, code: null};
  const w = workspace({project: PROJECT, slug});
  const deliv = path.join(path.dirname(w.edit), 'delivery');
  const steps =
    kind === 'check'
      ? [[process.execPath, [path.join(HERE, 'koubo.mjs'), 'check', '--project', PROJECT, '--slug', slug], HERE]]
      : [
          [process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'film', '--', 'render', slug], STUDIO],
          [process.execPath, [path.join(ROUGH, 'src', 'cli.mjs'), 'master', path.join(deliv, 'Film.mp4'), path.join(deliv, 'Film-final.mp4')], HERE],
        ];
  const run = (k) => {
    if (k >= steps.length) {
      job.end = Date.now();
      job.code = 0;
      return;
    }
    const [cmd, args, cwd] = steps[k];
    const p = spawn(cmd, args, {cwd, shell: process.platform === 'win32' && cmd.endsWith('.cmd'), windowsHide: true});
    const add = (b) => (job.out = (job.out + b.toString()).slice(-60000));
    p.stdout.on('data', add);
    p.stderr.on('data', add);
    p.on('close', (code) => {
      if (code) {
        job.end = Date.now();
        job.code = code;
        add(`\n（这一步失败了，退出码 ${code}）\n`);
      } else run(k + 1);
    });
  };
  jobs.set(id, job);
  run(0);
  return job;
};

const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store'});
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};
// 视频要支持 Range，浏览器才能拖进度条
const sendFile = (req, res, file, type) => {
  if (!fs.existsSync(file)) return send(res, 404, {error: '没有这个文件'});
  const size = fs.statSync(file).size;
  const m = (req.headers.range ?? '').match(/bytes=(\d*)-(\d*)/);
  if (m) {
    const a = m[1] ? Number(m[1]) : 0;
    const b = m[2] ? Number(m[2]) : size - 1;
    res.writeHead(206, {'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1});
    fs.createReadStream(file, {start: a, end: b}).pipe(res);
  } else {
    res.writeHead(200, {'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes'});
    fs.createReadStream(file).pipe(res);
  }
};
const body = (req) =>
  new Promise((ok) => {
    let s = '';
    req.on('data', (c) => (s += c));
    req.on('end', () => {
      try {
        ok(JSON.parse(s || '{}'));
      } catch {
        ok({});
      }
    });
  });

const RULES = fs.readFileSync(path.join(HERE, 'page', 'rules.md'), 'utf8');

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  const q = Object.fromEntries(u.searchParams);
  try {
    if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) return send(res, 200, fs.readFileSync(path.join(HERE, 'page', 'index.html'), 'utf8'), 'text/html; charset=utf-8');
    if (u.pathname === '/api/films') return send(res, 200, {films: films(), rules: RULES});
    if (u.pathname === '/api/job') {
      const j = jobs.get(q.id);
      return j ? send(res, 200, j) : send(res, 404, {error: '没有这个任务'});
    }
    const p = req.method === 'POST' ? await body(req) : q;
    const slug = p.slug;
    if (u.pathname.startsWith('/api/') && !okSlug(slug)) return send(res, 400, {error: '先选一条片子'});
    if (u.pathname === '/api/next') return send(res, 200, await serial(slug, () => roundsNext(ctx(slug, {restart: !!p.restart}))));
    if (u.pathname === '/api/answer') return send(res, 200, await serial(slug, () => roundsAnswer(ctx(slug), String(p.answer ?? ''))));
    if (u.pathname === '/api/suggest') {
      const r = await serial(slug, async () => {
        const cur = await roundsNext(ctx(slug));
        const sug = suggestionOf(cur.text);
        // 有的卡没有程序建议（粗剪卡上 ★ 的块要模型自己表态）：原卡退回去，页面提示
        return sug ? roundsAnswer(ctx(slug), sug) : {...cur, noSuggest: true};
      });
      return send(res, 200, r);
    }
    if (u.pathname === '/api/status') return send(res, 200, {text: await roundsStatus(ctx(slug))});
    if (u.pathname === '/api/preview') return send(res, 200, {text: await roundsPreview(ctx(slug))});
    if (u.pathname === '/api/check' || u.pathname === '/api/render') return send(res, 200, startJob(slug, u.pathname.slice(5)));
    if (u.pathname === '/api/sheet.jpg') return sendFile(req, res, path.join(workspace({project: PROJECT, slug}).edit, 'check', 'sheet.jpg'), 'image/jpeg');
    if (u.pathname === '/api/film.mp4') {
      const deliv = path.join(path.dirname(workspace({project: PROJECT, slug}).edit), 'delivery');
      return sendFile(req, res, [path.join(deliv, 'Film-final.mp4'), path.join(deliv, 'Film.mp4')].find((f) => fs.existsSync(f)) ?? '', 'video/mp4');
    }
    send(res, 404, {error: '没有这个地址'});
  } catch (e) {
    send(res, 500, {error: String(e?.message ?? e)});
  }
});
server.on('error', (e) => {
  // 已经开着一个（比如先双击了 start-page.bat，又把原片拖到 start-cut.bat 上）：不用再开，浏览器刷新就能看到新片
  if (e.code === 'EADDRINUSE') console.log(`片场页面已经开着了：http://localhost:${PORT}（刷新一下就能看到新片）`);
  else console.error(e);
  process.exit(e.code === 'EADDRINUSE' ? 0 : 1);
});
server.listen(PORT, '127.0.0.1', () => console.log(`片场页面：http://localhost:${PORT}（Ctrl+C 关掉）`));
