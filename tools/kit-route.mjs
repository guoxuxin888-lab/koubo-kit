#!/usr/bin/env node
// 口播句子 → 动效库候选模板（2026-11-10：vibe-oss 十几块画面明明库里有模板却手写，加这个命令在排画面前先查）。
// 用法：
//   node kit-route.mjs "以前可能是要去到一万，现在十几块钱" "我的Codex、WorkBuddy都能装"
//   node kit-route.mjs --portrait "..."          查竖版工程
//   node kit-route.mjs --beats beats.txt          一行一句（可写成“秒<TAB>句子”），每句列前 5 个
// 按 registry.ts 里每个模板的名字和“什么时候用”（when）做中文双字匹配打分，同时看 skill 的路由表 claude-kit.md。
// 分数只是提示：最后由人看 when 原文判断合不合适；都不合适才手写，并在交付说明里写原因。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const args = process.argv.slice(2);
const portrait = args.includes('--portrait');
const beatsIdx = args.indexOf('--beats');
const top = Number((args.find((a) => a.startsWith('--top=')) ?? '--top=5').slice(6));
let queries = args.filter((a, i) => !a.startsWith('--') && i !== beatsIdx + 1 || (beatsIdx < 0 && !a.startsWith('--')));
if (beatsIdx >= 0) queries = fs.readFileSync(args[beatsIdx + 1], 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
if (!queries.length) {
  console.log('用法：node kit-route.mjs [--portrait] [--top=5] "口播句子" ...  或  --beats 文件');
  process.exit(1);
}

const REG = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', portrait ? 'portrait' : 'landscape', 'src/claude-kit/registry.ts');
const here = path.dirname(fileURLToPath(import.meta.url));
const ROUTE = path.join(here, '../skills/koubo-production/references/claude-kit.md');

const entries = [];
// 按条目读（有的条目一行写完，有的分成多行）：从一个 id: 到下一个 id: 是一条
for (const block of fs.readFileSync(REG, 'utf8').split(/(?=\bid: ')/).slice(1)) {
  const id = block.match(/id: '([^']+)'/)?.[1];
  const name = block.match(/name: '([^']+)'/)?.[1];
  const when = block.match(/when: '([^']+)'/)?.[1];
  if (id && name && when && !id.startsWith('CK-')) entries.push({id, name, text: `${name} ${when}`});
}
// 路由表：| 口播信号 | 模板 | 组件 | 演示 |，把口播信号并进对应模板的文本
if (fs.existsSync(ROUTE)) {
  for (const line of fs.readFileSync(ROUTE, 'utf8').split(/\r?\n/)) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 5) continue;
    const code = cells[2]?.match(/CK\d+[a-z]?/)?.[0];
    if (!code) continue;
    for (const e of entries) if (e.id.startsWith(code + '-')) e.text += ' ' + cells[1];
  }
}

const STOP = new Set(['一个', '这个', '那个', '我们', '你们', '他们', '就是', '然后', '可以', '什么', '怎么', '现在的', '的话', '一下', '起来', '出来', '一条', '的时', '了一']);
const grams = (s) => {
  const out = new Set();
  const zh = s.replace(/[^\u4e00-\u9fa5]+/g, ' ').split(' ').filter(Boolean);
  for (const w of zh) for (let i = 0; i + 1 < w.length; i++) { const g = w.slice(i, i + 2); if (!STOP.has(g)) out.add(g); }
  for (const w of s.toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? []) out.add(w);
  return out;
};
const index = entries.map((e) => ({...e, g: grams(e.text)}));

// 说法 → 画面意图 → 模板（口播原话和模板说明用词常对不上，这张表补上；每命中一条加 3 分）。
// 新入库模板时在这里加一行。横版编号；竖版同号多数是同一个动效的竖版。
const INTENT = [
  [/以前|过去|原来|现在|如今|还是|对比|相比|不如|vs/i, ['CK06', 'CK65', 'CK25'], '以前 / 现在、A 还是 B'],
  [/\d|[一二三四五六七八九十百千万几]+(块|元|万|千|秒|分钟|小时|天|个星期|周|条|种|倍|单|%)/, ['CK08', 'CK13', 'CK28'], '出现一个要记住的数'],
  [/发给|输入|打字|说一句|一句话|提示词|对话框|问它|跟它说/, ['CK38'], '跟 AI 说一句 / 输入框'],
  [/codex|workbuddy|claude|kimi|trae|豆包|工具|软件|平台|都能装|都能用/i, ['CK09'], '一串工具名 / 人名'],
  [/先.*再|然后|最后|步骤|流程|第一步|样片.*全|一步步/, ['CK16', 'CK30', 'CK71'], '先…再…最后的流程'],
  [/门槛|降|拉到|最低|最高|涨|跌|趋势|越来越|曲线|变化/, ['CK13', 'CK74'], '变化趋势 / 门槛高低'],
  [/画风|作品|封面|示意片|案例|做过|这些都是|一墙|合集/, ['CK36', 'CK79', 'CK35', 'CK78'], '一堆作品 / 封面'],
  [/有三|几种|分别|哪几|三个|四个|总有一款|讲历史|讲哲学/, ['CK07', 'CK18', 'CK09'], '几种 / 几个并列'],
  [/不是|而是|其实|划掉|错了|记不住/, ['CK37', 'CK06'], '否定 → 纠正'],
  [/原话|写着|他说|评论|条款|原句/, ['CK37', 'CK23'], '念原文 / 引语'],
  [/开源|免费|地址|链接|github/i, ['CK38', 'CK34'], '给地址 / 片尾回顾'],
  // 2026-11-29 竖版不露脸参考片 P1 五项（竖版专属；变体写全编号 CK14b 这样才加得上分）
  [/盘点|这期|这个月|一共.*个|剩下的管|第[一二三四五六七八九十\d]+个/, ['CK97', 'CK14b'], '盘点 N 个 / 第 X 个'],
  [/第[一二三四五六七八九十\d]+名|排第|名次|涨星/, ['CK14b', 'CK14'], '第 X 名出场'],
  [/评论区|留言|告诉我|扣[a-zA-Z0-9一-龥]/, ['CK38b'], '评论区互动'],
  [/\d[^，,。]*[，,、][^，,。]*\d/, ['CK08b'], '一口气两三个数'],
  [/AI味|AI腔|一看就是|破发|差评|坏口碑|×0|贴标签/i, ['CK05b'], '下判断 / 盖章'],
  // 2026-12-01 竖版 P2 三项
  [/本来.*最后|后来|结果|那天|当时.*现在|反转|起伏|时间线|翻身|出事/, ['CK98'], '一段有起伏的经过'],
  [/\d+[日号][^，,。]*[，,、][^。]*\d+[日号]/, ['CK98', 'CK87'], '几个日期连着讲'],
  [/[三四两]个.{0,3}(变化|坑|关键|原因|点)|三连发|连出|分别是/, ['CK83b'], '几条要点各配一张图'],
  [/砍到|是它的|几倍|翻了|上一代|新版|以前.*现在|原来.*现在/, ['CK06c'], '两个数一比'],
];

for (const q of queries) {
  const text = q.replace(/^[\d.]+\s+/, '');
  const qg = grams(text);
  const boosts = new Map();
  for (const [re, codes, why] of INTENT) if (re.test(text)) for (const c of codes) boosts.set(c, [...(boosts.get(c) ?? []), why]);
  const scored = index
    .map((e) => {
      const code = e.id.split('-')[0];
      const why = boosts.get(code) ?? [];
      const hits = [...qg].filter((g) => e.g.has(g));
      return {e, hits: [...why.map((w) => `【${w}】`), ...hits], score: hits.length + 3 * why.length};
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, top);
  console.log(`\n「${q}」`);
  if (!scored.length) console.log('  没有候选：可以手写，交付说明里写“这块手写，库里没有对应模板”');
  for (const {e, hits, score} of scored) console.log(`  ${String(score).padStart(2)}  ${e.id.padEnd(22)} ${e.name}   ← ${hits.slice(0, 6).join(' ')}`);
}
