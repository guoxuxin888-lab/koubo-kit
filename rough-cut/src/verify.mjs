// 第 4 步：粗剪出来以后自己先验一遍，再交人看。
//   · 重新识别粗剪的人声，整段读一遍通不通（重说的、半句话、结巴有没有漏）
//   · 可疑处清单（2026-11-15）：程序在逐句稿里找“半中间重说、半句、卡住、想词的垫话、列举重来”，一处处列出来。
//     每一处要么回去删（改剪辑单重新 cut，这一处就不再出现），要么在剪辑单的 checked 里写明为什么留。
//     清单没清完，captions 不给出字幕——作者 11-15 定：清单没清完不许交。
//   · 数还剩几处 ≥ 0.25 秒的停顿（去气口有没有做干净）
//   · 量人声响度和峰值
// 识别只是“代替耳朵先过一遍”：识别成怪字的地方，回 chunks 的细档看块边界、画频谱，或用 try 试几个切点。
// 程序找不出“换了说法说同一件事”：清单清完也要把逐句稿从头读一遍。
import fs from 'node:fs';
import path from 'node:path';
import {die, loudness, silences, transcribe} from './lib.mjs';
import {fillOmissions} from './align.mjs';
import {keptRef} from './judge.mjs';
import {findSuspects, fixTerms} from './suspects.mjs';

const norm = (s) => fixTerms(String(s ?? '')).replace(/[\s，。！？、；：,.!?;:…—“”"'（）()·]/g, '').toLowerCase();
const bigrams = (s) => {
  const a = Array.from(norm(s));
  const o = new Set();
  for (let i = 0; i + 1 < a.length; i++) o.add(a[i] + a[i + 1]);
  return o;
};
/** 这一处是不是已经写明“留”了：字一样、互相包含，或者两字词有六成重合（两次识别的字会差一点） */
const sameSpot = (a, b) => {
  const [x, y] = [norm(a), norm(b)];
  if (!x || !y) return false;
  if (x.includes(y) || y.includes(x)) return true;
  const [A, B] = [bigrams(a), bigrams(b)];
  return A.size > 0 && [...A].filter((k) => B.has(k)).length >= 0.6 * Math.min(A.size, B.size);
};
const sigOf = (voice) => {
  const s = fs.statSync(voice);
  return `${s.size}-${Math.round(s.mtimeMs)}`;
};
const verifyFile = (w) => path.join(w.edit, 'verify.json');

export const verify = (w, {log = console.log} = {}) => {
  const voice = path.join(w.pub, 'voice.wav');
  if (!fs.existsSync(voice)) die(`没有粗剪人声：${voice}（先跑 cut）`);
  const planFile = path.join(w.edit, 'rough-cut.json');
  const plan = fs.existsSync(planFile) ? JSON.parse(fs.readFileSync(planFile, 'utf8')) : {};
  // 重新识别会漏字：拿留下来的话在原片里的识别稿对一遍，漏的补回来（见 align.mjs）
  const raw = transcribe(voice);
  const cf = path.join(w.edit, 'chunks.json');
  const ref = fs.existsSync(cf) ? keptRef(JSON.parse(fs.readFileSync(cf, 'utf8')), plan.keep).map((x) => ({...x, text: fixTerms(x.text)})) : [];
  const fill = raw === null ? {lines: null, filled: []} : fillOmissions(raw.map((l) => ({...l, text: fixTerms(l.text)})), ref);
  const lines = fill.lines;
  const pauses = silences(voice, -35, 0.25).list;
  const loud = loudness(voice);
  log('── 粗剪逐句（识别稿，错字正常，看的是通不通）──');
  if (lines === null) log('  （没有识别模型，跳过）');
  else for (const [i, l] of lines.entries()) log(`  ${String(i + 1).padStart(2)} ${l.from.toFixed(2).padStart(6)}  ${fixTerms(l.text)}`);
  if (fill.filled.length) log(`  （重新识别漏了 ${fill.filled.length} 处字，已经照原片识别稿补回：${fill.filled.map((x) => `第 ${x.line} 行“${x.text}”`).join('、')}）`);
  // 可疑处清单
  const checked = plan.checked ?? [];
  const rows = (lines ?? []).map((l) => ({a: l.from, b: l.to, text: fixTerms(l.text)}));
  // 重新识别自己多认出来的重复（2026-11-15 豆包验收：识别把“自动写稿”多认了一遍，程序当成重说打了 ★，豆包照删，剪掉了 2 秒好话）：
  // 半中间重说的那几个字，在留下来的话的原片识别稿里出现不到两次，就不是真说了两遍，不进清单
  const flat = (s) => Array.from(fixTerms(String(s ?? ''))).filter((c) => c.trim() !== '' && !/[，。！？、；：,.!?;:…—“”"'（）()·]/.test(c)).join('').toLowerCase();
  const refAll = flat(ref.map((x) => x.text).join(''));
  const count = (hay, needle) => {
    let n = 0;
    for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) n++;
    return n;
  };
  const asrOnly = [];
  let all = findSuspects(rows, {gap: 0}).filter((s) => {
    if (s.kind !== 'restart' || !s.rep || !refAll) return true;
    const ok = count(refAll, flat(s.rep)) >= 2;
    if (!ok) asrOnly.push(s);
    return ok;
  });
  // 粗剪卡上程序删了、模型又放回来的话（rough-cut.json 的 restored）：在逐句稿里找到它，打 ★ 再问一次
  {
    const bg = (s) => {
      const a = Array.from(flat(s));
      const o = new Set();
      for (let i = 0; i + 1 < a.length; i++) o.add(a[i] + a[i + 1]);
      return o;
    };
    // 按原片时间认：放回来的那段在这一版里还留着多少（rough-map.json 原片秒 ↔ 成片秒），已经删了就不再问；
    // 只在时间对得上的几行里找（2026-11-15：“交流一下”前一遍删掉后，后面该留的那遍字一样，被误标过 ★）
    const mapFile = path.join(w.edit, 'rough-map.json');
    const segs = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, 'utf8')).map ?? [] : [];
    const ovl = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
    for (const r of plan.restored ?? []) {
      const want = bg(r.text);
      if (want.size < 2) continue;
      const outs = segs
        .filter((m) => ovl(m.src[0], m.src[1], r.src[0], r.src[1]) > 0.05)
        .map((m) => {
          const k = (m.out[1] - m.out[0]) / Math.max(0.001, m.src[1] - m.src[0]);
          return [m.out[0] + (Math.max(m.src[0], r.src[0]) - m.src[0]) * k, m.out[0] + (Math.min(m.src[1], r.src[1]) - m.src[0]) * k];
        });
      if (outs.reduce((s, [a, b]) => s + b - a, 0) < 0.3) continue;
      const near = (row) => outs.some(([a, b]) => ovl(row.a, row.b, a - 0.5, b + 0.5) > 0);
      let best = null;
      for (let i = 0; i < rows.length; i++) {
        if (!near(rows[i])) continue;
        for (let j = i; j < Math.min(rows.length, i + 3) && near(rows[j]); j++) {
          const have = bg(rows.slice(i, j + 1).map((x) => x.text).join(''));
          const hit = [...want].filter((k) => have.has(k)).length / want.size;
          const extra = have.size - [...have].filter((k) => want.has(k)).length;
          if (hit >= 0.6 && (!best || hit > best.hit || (hit === best.hit && extra < best.extra))) best = {i, j, hit, extra};
        }
      }
      if (!best || all.some((s) => s.a < rows[best.j].b && s.b > rows[best.i].a)) continue;
      all.push({kind: 'restored', a: rows[best.i].a, b: rows[best.j].b, text: rows.slice(best.i, best.j + 1).map((x) => x.text).join(''), why: `粗剪时程序判它是前一遍或没说完（${r.why || '后面又说了一遍'}），粗剪卡上又被留了下来——真是前一遍就删，确定要留写进“留”`});
    }
    all.sort((x, y) => x.a - y.a);
  }
  const open = all.filter((s) => !checked.some((k) => k.keep && k.why && sameSpot(k.text, s.text)));
  if (asrOnly.length) log(`  （${asrOnly.map((s) => `“${s.rep}”`).join('、')} 在原片识别稿里只说了一遍，是重新识别多认出来的，不算）`);
  log(`── 可疑处 ${all.length} 处${all.length ? `，已经写明留的 ${all.length - open.length} 处，没清的 ${open.length} 处` : ''}`);
  for (const s of open) log(`  ✗ ${s.a.toFixed(2)}–${s.b.toFixed(2)} “${s.text}”：${s.why}`);
  if (open.length) log('  每一处：要删 → 改 rough-cut.json 重新 cut；要留 → 在 rough-cut.json 的 "checked" 里加 {"text": "上面引号里的字", "keep": true, "why": "为什么留"}，再跑 verify。清完才能出字幕。');
  log(`── 还剩 ${pauses.length} 处 ≥ 0.25 秒的停顿${pauses.length ? '：' + pauses.map(([a, b]) => `${a.toFixed(2)}（${(b - a).toFixed(2)}s）`).join('、') : ''}`);
  log(`── 人声 ${loud.I} LUFS，峰值 ${loud.peak} dB，响度范围 ${loud.LRA} LU`);
  log('── 程序找不出“换了说法说同一件事”和识别稿里看不出来的卡住：上面的逐句稿还要从头读一遍。');
  if (lines) fs.writeFileSync(path.join(w.edit, 'verify.asr.txt'), lines.map((l) => `${l.from.toFixed(2)}\t${fixTerms(l.text)}`).join('\n'));
  if (lines) fs.writeFileSync(verifyFile(w), JSON.stringify({at: new Date().toISOString(), sig: sigOf(voice), lines: lines.map((l) => ({from: l.from, to: l.to, text: fixTerms(l.text)})), suspects: all.length, open}, null, 1));
  return {lines, pauses, loud, open};
};

/** 出字幕之前的闸：这一版粗剪跑过 verify、可疑处清完了才放行 */
export const requireVerified = (w) => {
  const voice = path.join(w.pub, 'voice.wav');
  if (!fs.existsSync(voice)) die(`没有粗剪人声：${voice}（先跑 cut）`);
  const f = verifyFile(w);
  if (!fs.existsSync(f)) die('这一版粗剪还没跑 verify：先 verify（重新识别、列可疑处清单），清单清完再出字幕');
  const v = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (v.sig !== sigOf(voice)) die('粗剪重新出过了，verify 是上一版的：再跑一次 verify');
  if (v.open?.length) die(`可疑处清单还有 ${v.open.length} 处没清，不能出字幕：\n${v.open.map((s) => `  ✗ ${s.a.toFixed(2)}–${s.b.toFixed(2)} “${s.text}”：${s.why}`).join('\n')}\n要删就改剪辑单重新 cut；要留就在 rough-cut.json 的 "checked" 里写 {"text": "…", "keep": true, "why": "…"}，再跑 verify`);
  return v;
};
