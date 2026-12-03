// 把 粗剪五类.json 写进 取舍规则.md 里两个标记中间的那张表：node docs/sync-rules.mjs
// 改“删哪五类”只改 JSON，再跑这个；答卡的粗剪卡直接读 JSON，不用同步。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const rules = JSON.parse(fs.readFileSync(path.join(here, '粗剪五类.json'), 'utf8'));
const md = path.join(here, '取舍规则.md');
const [A, B] = ['<!-- 五类:开始（node docs/sync-rules.mjs 生成，别手改） -->', '<!-- 五类:结束 -->'];
const table = ['| 哪一类 | 怎么认 | 例（编的） | 怎么办 |', '|---|---|---|---|', ...rules['五类'].map((r) => `| ${r['名']} | ${r['怎么认']} | ${r['例'] ?? ''} | ${r['怎么办']} |`), '', `留：${rules['留']}`].join('\n');
const s = fs.readFileSync(md, 'utf8');
const [i, j] = [s.indexOf(A), s.indexOf(B)];
if (i < 0 || j < i) throw new Error('取舍规则.md 里没找到“五类”的两个标记');
fs.writeFileSync(md, `${s.slice(0, i + A.length)}\n${table}\n${s.slice(j)}`);
console.log(`写好了：${rules['五类'].length} 类`);
