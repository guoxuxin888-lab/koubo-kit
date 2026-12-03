// 技能包生成：node skills/build.mjs —— 一份源（skills/src/koubo-cut.md），按各家 Agent 能做的事生成三份：
//   dist/workbuddy/koubo-cut/SKILL.md  WorkBuddy：有 MCP 先用 MCP 工具，没有就跑命令
//   dist/claude/koubo-cut/SKILL.md     Claude Code：跑命令
//   dist/codex/koubo-cut/SKILL.md      Codex：跑命令
// 另出 dist/mcp.json：加到 Agent 的 MCP 配置里的那一项。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {RC, projects} from '../src/config.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KOUBO = path.resolve(HERE, '..').replace(/\\/g, '/');
const SRC = fs.readFileSync(path.join(HERE, 'src', 'koubo-cut.md'), 'utf8');
const KM = `node ${KOUBO}/koubo.mjs`;
// 竖版 Remotion 工程（渲染在这里跑）：rough-cut/projects.json 登记的 portrait
const APP = (projects().portrait?.app ?? '<竖版工程>/studio').replace(/\\/g, '/');

const CLI_LOOP = `能跑命令就这样（\`<片子>\` 换成片子的名字）：

1. 发卡：\`${KM} next --project portrait --slug <片子>\`
2. 读卡，想好答案，交：\`${KM} answer --project portrait --slug <片子> '<那一行 JSON>'\`
3. 回来的是下一张卡就接着答；是“上次的回答不行”就照原因改了再交。
4. 看到“全部答完”就停，做第三节。

中途断了，再跑一次第 1 步就接着上次那张。想从头来加 \`--restart\`。看进度：\`${KM} status --project portrait --slug <片子>\`。`;

const MCP_LOOP = `**有 koubo 的 MCP 工具（koubo_next、koubo_answer）就用工具**，不用跑命令：

1. 调 \`koubo_next\`，slug 填片子的名字。
2. 读卡，想好答案，调 \`koubo_answer\`，answer 填那一行 JSON。
3. 回来的是下一张卡就接着答；是“上次的回答不行”就照原因改了再交。
4. 看到“全部答完”就停，做第三节。

想看片表现在排成什么样调 \`koubo_preview\`，看进度调 \`koubo_status\`。

没有这几个工具时：

${CLI_LOOP}`;

const build = (target, loop) => {
  const out = path.join(HERE, 'dist', target, 'koubo-cut', 'SKILL.md');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, SRC.replace('{{LOOP}}', loop).replaceAll('{{KOUBO}}', KM).replaceAll('{{APP}}', APP).replaceAll('{{RC}}', RC));
  return out;
};
// Kimi Work（Kimi 桌面版，2026-06 起公测）：以 Kimi Code 为内核，能装“开放 Agent Skills”格式的技能（文件夹 + SKILL.md，name 小写连字符），
// 默认模式下跑代码前会先问用户——所以给它“跑命令”那一版。装法：Kimi Work 里“上传本地技能”，选 dist/kimi/koubo-cut 文件夹。
const files = [build('workbuddy', MCP_LOOP), build('claude', CLI_LOOP), build('codex', CLI_LOOP), build('kimi', CLI_LOOP)];
// 豆包（网页 / 电脑版聊天）：不确定能不能跑本机命令、接 MCP，走片场页面复制粘贴；这里出一份“答卡助手”设定，
// 存成豆包的智能体设定，或者每次开新对话先发一遍（和片场页面“第一次用”里那段一样）
const rules = fs.readFileSync(path.join(HERE, '..', 'page', 'rules.md'), 'utf8');
const doubao = path.join(HERE, 'dist', 'doubao', '口播答卡-智能体设定.md');
fs.mkdirSync(path.dirname(doubao), {recursive: true});
fs.writeFileSync(
  doubao,
  `# 口播答卡助手（豆包 / Kimi 网页 / 任何只能聊天的模型）\n\n用法：\n1. 新片：把原片（MOV / MP4）拖到 \`${KOUBO}/start-cut.bat\` 上，它切块识别完会自己打开片场页面；老片：双击 \`${KOUBO}/start-page.bat\`（或 \`node ${KOUBO}/page.mjs\`），浏览器打开 http://localhost:4790 。左边选片子。\n2. 把下面“设定”整段发给豆包（或存成豆包智能体的设定），它回“好”。\n3. 页面上点“复制卡片”，贴给豆包；把它回的那一行贴回页面点“交答案”。拿不准就点“用程序建议”。\n4. 全部答完，页面上点“① 检查”，“必须改”是 0 再点“② 渲染出片”。\n\n每条片开一个新对话，别让它看到别的片子的答案。\n\n## 设定\n\n${rules}`,
);
files.push(doubao);
fs.writeFileSync(path.join(HERE, 'dist', 'mcp.json'), JSON.stringify({mcpServers: {koubo: {command: 'node', args: [`${KOUBO}/mcp.mjs`]}}}, null, 2));
console.log(['技能包：', ...files, path.join(HERE, 'dist', 'mcp.json')].join('\n  '));
