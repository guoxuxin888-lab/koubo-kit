#!/usr/bin/env node
// koubo 的 MCP 服务（第 3 期，2026-11-14）：给支持 MCP 的 Agent（WorkBuddy 等）用，和命令行 next / answer 是同一套回合协议。
// 不依赖任何第三方包：标准输入输出上一行一个 JSON-RPC 消息（MCP stdio 传输）。
// 在 Agent 的 MCP 配置里加一项：{"command": "node", "args": ["<koubo 目录>/mcp.mjs"]}（node skills/build.mjs 生成的 skills/dist/mcp.json 里是本机的真路径）
// 工具：koubo_next（发卡）、koubo_answer（交答案）、koubo_status（进度）、koubo_preview（片表现在排成什么样）
import readline from 'node:readline';
import {workspace} from '../rough-cut/src/lib.mjs';
import {roundsAnswer, roundsNext, roundsPreview, roundsStatus} from './src/rounds.mjs';
import path from 'node:path';

const VERSION = '0.3.0';
const slugArg = {project: {type: 'string', description: '工程：portrait（竖版）', default: 'portrait'}, slug: {type: 'string', description: '片子的名字（projects 下的文件夹名）'}};
const TOOLS = [
  {name: 'koubo_next', description: '剪口播：发下一张卡。照卡上的要求想好答案，用 koubo_answer 交。第一次调用会自动排好保底片。restart=true 从保底片重来。', inputSchema: {type: 'object', properties: {...slugArg, restart: {type: 'boolean', description: '从保底片重新开始'}}, required: ['slug']}},
  {name: 'koubo_answer', description: '剪口播：交这张卡的答案（一行 JSON，卡上写了格式）。答对了会直接返回下一张卡；答错了返回原因和同一张卡，照原因改了再交。', inputSchema: {type: 'object', properties: {...slugArg, answer: {type: 'string', description: '卡上要求的那一行 JSON，比如 {"25": "80分"}'}}, required: ['slug', 'answer']}},
  {name: 'koubo_status', description: '剪口播：看进度（第几张卡、导演分、最近答了什么）。', inputSchema: {type: 'object', properties: slugArg, required: ['slug']}},
  {name: 'koubo_preview', description: '剪口播：看片表现在排成什么样（镜头时间表、字幕排版几处、导演分），不渲染，几秒。', inputSchema: {type: 'object', properties: slugArg, required: ['slug']}},
];

const ctx = (a) => {
  const project = a.project || 'portrait';
  const w = workspace({project, slug: a.slug});
  return {w, app: path.resolve(w.film, '../../..'), project, slug: a.slug, via: 'mcp', restart: !!a.restart};
};
const call = async (name, a) => {
  if (!a?.slug) throw new Error('要写 slug（片子的名字）');
  const o = ctx(a);
  if (name === 'koubo_next') return (await roundsNext(o)).text;
  if (name === 'koubo_answer') return (await roundsAnswer(o, a.answer ?? '')).text;
  if (name === 'koubo_status') return roundsStatus(o);
  if (name === 'koubo_preview') return roundsPreview(o);
  throw new Error(`没有工具 ${name}`);
};

// 回合引擎里有地方会往 stdout 打字（比如建库的进度），MCP 的 stdout 只能放协议消息：都改到 stderr
const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');
console.log = (...x) => process.stderr.write(x.join(' ') + '\n');

const rl = readline.createInterface({input: process.stdin});
// 一条处理完再处理下一条：回合是有顺序的（先 next 再 answer），并发跑会读到旧的进度
let chain = Promise.resolve();
rl.on('line', (line) => {
  chain = chain.then(() => handle(line)).catch((e) => process.stderr.write(`${e.stack}\n`));
});
const handle = async (line) => {
  if (!line.trim()) return;
  let m;
  try {
    m = JSON.parse(line);
  } catch {
    return send({jsonrpc: '2.0', id: null, error: {code: -32700, message: 'parse error'}});
  }
  const reply = (result) => m.id !== undefined && send({jsonrpc: '2.0', id: m.id, result});
  const fail = (code, message) => m.id !== undefined && send({jsonrpc: '2.0', id: m.id, error: {code, message}});
  try {
    if (m.method === 'initialize') reply({protocolVersion: m.params?.protocolVersion ?? '2024-11-05', capabilities: {tools: {}}, serverInfo: {name: 'koubo', version: VERSION}});
    else if (m.method === 'tools/list') reply({tools: TOOLS});
    else if (m.method === 'tools/call') {
      try {
        reply({content: [{type: 'text', text: await call(m.params?.name, m.params?.arguments ?? {})}]});
      } catch (e) {
        reply({content: [{type: 'text', text: `出错了：${e.message}`}], isError: true});
      }
    } else if (m.method === 'ping') reply({});
    else if (m.method?.startsWith('notifications/')) return;
    else fail(-32601, `不支持 ${m.method}`);
  } catch (e) {
    fail(-32603, e.message);
  }
};
