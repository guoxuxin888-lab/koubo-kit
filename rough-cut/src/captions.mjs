// 第 5 步：字幕。粗剪定了以后才做——时间以最终人声 public/voice.wav 为准。
//   draft：出 source/字幕-草稿.srt。剪辑单的 keep 里写了字（text）就用那些字——那是剪的人对着原话改过的，
//          按标点断句、按字数比例分到这一块的时间里；没写字才退回“按停顿切块逐块识别”（时间准，字要人改）
//   build：读改好的 source/字幕.srt，出 captions.json（[{from,to,text}]，Remotion 字幕用）
//          字幕如果是在 1 倍速粗剪上做的（比如剪映里对着 rough-cut.mp4 出的），加 --from-1x，时间自动 ÷ 倍速
import fs from 'node:fs';
import path from 'node:path';
import {die, ff, parseSrt, round, speechChunks, transcribe, writeSrt} from './lib.mjs';
import {fillOmissions} from './align.mjs';
import {keptRef} from './judge.mjs';
import {fixTerms} from './suspects.mjs';

const MAX_CHARS = 16; // 竖版一行 64px 得意黑最多 14–16 个字；横版也按这个切，不挤

/** 一段话按标点断成 ≤ MAX_CHARS 的短句（没有标点的长句对半切） */
const phrases = (text) => {
  const out = [];
  for (const p of text.split(/[，。！？、；：,.!?;:\s…—]+/).filter(Boolean)) {
    const n = Math.ceil([...p].length / MAX_CHARS);
    const per = Math.ceil([...p].length / n);
    for (let k = 0; k < n; k++) out.push([...p].slice(k * per, (k + 1) * per).join(''));
  }
  return out;
};

/** 用剪辑单里的字出草稿：同一块 keep 被停顿切成几段，合起来是这块话的时间范围 */
const draftFromPlan = (w) => {
  const mapFile = path.join(w.edit, 'rough-map.json');
  if (!fs.existsSync(mapFile)) return null;
  const {map} = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
  if (!map?.length || map.some((m) => !m.text)) return null;
  const groups = [];
  for (const m of map) {
    const g = groups.at(-1);
    if (g && g.text === m.text) g.to = m.out[1];
    else groups.push({text: m.text, from: m.out[0], to: m.out[1]});
  }
  const lines = [];
  for (const g of groups) {
    const ps = phrases(g.text);
    const total = ps.reduce((a, p) => a + [...p].length, 0);
    let c = 0;
    for (const p of ps) {
      const a = g.from + ((g.to - g.from) * c) / total;
      c += [...p].length;
      lines.push({from: round(a), to: round(g.from + ((g.to - g.from) * c) / total), text: p});
    }
  }
  return lines;
};

/** 识别稿断短句：英文词之间的空格不当断句（“Claude Code”不拆成两行）；太长要切时不切在英文词中间 */
const LATIN = /[A-Za-z0-9]/;
const phrasesW = (text) => {
  const out = [];
  const src = text.replace(/([A-Za-z0-9])\s+(?=[A-Za-z0-9])/g, '$1⁠');
  for (const p of src.split(/[，。！？、；：,.!?;:\s…—]+/).filter(Boolean)) {
    const cs = Array.from(p);
    const k = Math.ceil(cs.length / MAX_CHARS);
    let from = 0;
    for (let j = 1; j <= k; j++) {
      let cut = j === k ? cs.length : Math.round((cs.length * j) / k);
      // 往近处挪：不切在英文词中间；4 个字以内有虚词后头（“的 / 了 / 是 / 过 / 在”，“的话”“的时候”除外）就切在那里，少把一个词切成两半（“直接通 / 过”）
      if (j < k) {
        const ok = (x) => x > from + 2 && x < cs.length - 2 && !(LATIN.test(cs[x - 1]) && LATIN.test(cs[x]));
        const soft = (x) => ok(x) && /[的了是过在就也都还呢吧啊吗呀着和跟]/.test(cs[x - 1]) && !(cs[x - 1] === '的' && /[话时]/.test(cs[x]));
        const near = [0, 1, -1, 2, -2, 3, -3, 4, -4].map((d) => cut + d);
        const far = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7].map((d) => cut + d);
        cut = near.find(soft) ?? far.find(ok) ?? cut;
      }
      const piece = cs.slice(from, cut).join('').replace(/⁠/g, ' ').trim();
      if (piece) out.push(piece);
      from = cut;
    }
  }
  return out;
};

/** 对着剪好的人声整句识别（2026-11-14 一步出片）：按长停顿切成大块，每块整段交给识别（上下文全，字准），
 *  用识别给的每句起止，再把句与句的分界吸到最近的短停顿上；繁体换简体。剪辑单是程序猜的（captionsFrom: 'whisper'）时用 */
const draftWhisper = (w, voice) => {
  const {dur, chunks} = speechChunks(voice, -35, 0.3);
  const fineSil = speechChunks(voice, -30, 0.1).silences;
  const dir = path.join(w.edit, '_cap');
  fs.mkdirSync(dir, {recursive: true});
  const sents = [];
  chunks.forEach(([a, b], i) => {
    const s0 = Math.max(0, a - 0.08);
    const cw = path.join(dir, `w${String(i).padStart(3, '0')}.wav`);
    ff(['-ss', String(s0), '-to', String(Math.min(dur, b + 0.08)), '-i', voice, '-c', 'copy', cw]);
    for (const l of transcribe(cw, {queue: 30}) ?? []) {
      // 繁体换简体 + 识别纠错表（Cloud Code → Claude Code、模法 → 魔法、抱缓复刻 → 爆款复刻……）
      const text = fixTerms(l.text).replace(/[，。！？、,.!?\s]+$/g, '').replace(/^[，。！？、,.!?\s]+/g, '');
      if (!text) continue;
      sents.push({from: Math.max(a, s0 + l.from), to: Math.min(b, s0 + l.to), text});
    }
  });
  fs.rmSync(dir, {recursive: true, force: true});
  // 识别乱编的句子（“谢谢大家收看 拜拜”“我们的视频就到这”这类片尾套话，11-14 豆包验收时在片中间冒出来）：
  // 拿原片粗档识别稿（读得出字的块）对照——一句里的两字词不到三成在原片识别稿里出现过，就当乱编的去掉；
  // 片尾套话（谢谢收看 / 下次见 / 拜拜 / 视频就到这 / 点赞订阅）门槛放到五成
  const dropped = [];
  const chunksFile = path.join(w.edit, 'chunks.json');
  if (fs.existsSync(chunksFile)) {
    const PUNCT = /[\s，。！？、；：,.!?;:…—“”"'（）·]/g;
    const big = (s) => {
      const a = Array.from(s.replace(PUNCT, ''));
      const o = [];
      for (let i = 0; i + 1 < a.length; i++) o.push(a[i] + a[i + 1]);
      return o;
    };
    const src = JSON.parse(fs.readFileSync(chunksFile, 'utf8'));
    const ref = fixTerms((src.coarse?.chunks ?? []).filter((c) => !/短块，字不可信/.test(c.text)).map((c) => c.text.replace(/\([^)]*\)/g, '').replace(/⟨[^⟩]*⟩/g, '')).join(''));
    const have = new Set(big(ref));
    const OUTRO = /谢谢(大家)?(收看|观看)|下次(再)?见|拜拜|视频就到这|点赞|订阅|字幕由/;
    for (let i = sents.length - 1; i >= 0; i--) {
      const bs = big(sents[i].text);
      if (bs.length < 3) continue;
      const sup = bs.filter((b) => have.has(b)).length / bs.length;
      if (sup < (OUTRO.test(sents[i].text) ? 0.5 : 0.3)) dropped.unshift(sents.splice(i, 1)[0].text);
    }
  }
  // 重新识别漏掉的字照原片识别稿补回来（3630 漏过“得心应手的”）
  {
    const pf = path.join(w.edit, 'rough-cut.json');
    const plan = fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, 'utf8')) : {};
    const cf = path.join(w.edit, 'chunks.json');
    const ref = fs.existsSync(cf) ? keptRef(JSON.parse(fs.readFileSync(cf, 'utf8')), plan.keep).map((x) => ({...x, text: fixTerms(x.text)})) : [];
    const fill = fillOmissions(sents, ref);
    if (fill.filled.length) {
      fill.lines.forEach((l, i) => (sents[i].text = l.text));
      console.log(`  重新识别漏了 ${fill.filled.length} 处字，照原片识别稿补回：${fill.filled.map((x) => `“${x.text}”`).join('、')}`);
    }
  }
  // 句与句的分界：0.35 秒内有短停顿就吸到停顿中间
  for (let i = 1; i < sents.length; i++) {
    const t = sents[i].from;
    const hit = fineSil.map(([s, e]) => (s + e) / 2).filter((m) => Math.abs(m - t) <= 0.35 && m > sents[i - 1].from + 0.2 && m < sents[i].to - 0.2).sort((x, y) => Math.abs(x - t) - Math.abs(y - t))[0];
    if (hit !== undefined) {
      sents[i].from = hit;
      if (sents[i - 1].to > hit || hit - sents[i - 1].to < 0.35) sents[i - 1].to = hit;
    }
  }
  for (let i = 1; i < sents.length; i++) if (sents[i - 1].to > sents[i].from) sents[i - 1].to = sents[i].from;
  const lines = [];
  for (const g of sents) {
    const ps = phrasesW(g.text);
    const total = ps.reduce((n, p) => n + [...p].length, 0);
    let c = 0;
    for (const p of ps) {
      const a = g.from + ((g.to - g.from) * c) / total;
      c += [...p].length;
      lines.push({from: round(a), to: round(g.from + ((g.to - g.from) * c) / total), text: p});
    }
  }
  // 太碎的行（不到 0.6 秒或只有 1–2 个字）并进后一行（并起来不超过一行的字数），并不进就并进前一行
  const n = (l) => [...l.text.replace(/\s/g, '')].length;
  const tiny = (l) => l.to - l.from < 0.6 || n(l) <= 2;
  for (let i = 0; i < lines.length; i++) {
    if (!tiny(lines[i])) continue;
    const nx = lines[i + 1];
    const pv = lines[i - 1];
    const okN = nx && nx.from - lines[i].to < 0.3 && n(lines[i]) + n(nx) <= MAX_CHARS;
    const okP = pv && lines[i].from - pv.to < 0.3 && n(pv) + n(lines[i]) <= MAX_CHARS;
    // 两边都能并：并进短的那边
    if (okN && (!okP || n(nx) <= n(pv))) {
      nx.text = `${lines[i].text} ${nx.text}`;
      nx.from = lines[i].from;
      lines.splice(i--, 1);
    } else if (pv && lines[i].from - pv.to < 0.3 && n(pv) + n(lines[i]) <= MAX_CHARS) {
      pv.text = `${pv.text} ${lines[i].text}`;
      pv.to = lines[i].to;
      lines.splice(i--, 1);
    }
  }
  lines.dropped = dropped;
  return lines;
};

export const draftCaptions = (w, {log = console.log} = {}) => {
  const voice = path.join(w.pub, 'voice.wav');
  if (!fs.existsSync(voice)) die(`没有粗剪人声：${voice}（先跑 cut）`);
  const planFile = path.join(w.edit, 'rough-cut.json');
  const plan = fs.existsSync(planFile) ? JSON.parse(fs.readFileSync(planFile, 'utf8')) : {};
  if (plan.captionsFrom === 'whisper') {
    const lines = draftWhisper(w, voice);
    const out = path.join(w.source, '字幕-草稿.srt');
    writeSrt(out, lines);
    log(`草稿 ${lines.length} 条（对着剪好的人声整句识别，繁体已换简体）→ ${out}`);
    if (lines.dropped?.length) log(`  去掉了 ${lines.dropped.length} 句识别乱编的（原片识别稿里没有）：${lines.dropped.map((t) => `“${t}”`).join(' ')}`);
    log('字是识别的，错字要改：改完另存为 source/字幕.srt 再跑 captions（一步出片里“改错字”卡会改）');
    return lines;
  }
  const planned = draftFromPlan(w);
  if (planned) {
    const out = path.join(w.source, '字幕-草稿.srt');
    writeSrt(out, planned);
    log(`草稿 ${planned.length} 条（字取自剪辑单，时间按字数比例分）→ ${out}`);
    log('对着粗剪听一遍 / 对着 verify 的识别稿核一遍：字对不对、每条的起止卡不卡在话上（差得多的用 try 量），改完另存为 source/字幕.srt 再跑 captions');
    return planned;
  }
  const {dur, chunks} = speechChunks(voice, -30, 0.12);
  const dir = path.join(w.edit, '_cap');
  fs.mkdirSync(dir, {recursive: true});
  const lines = [];
  chunks.forEach(([a, b], i) => {
    const cw = path.join(dir, `c${String(i).padStart(3, '0')}.wav`);
    ff(['-ss', String(Math.max(0, a - 0.08)), '-to', String(Math.min(dur, b + 0.08)), '-i', voice, '-c', 'copy', cw]);
    const res = transcribe(cw, {queue: 30});
    const text = (res ?? []).map((l) => l.text).join('').replace(/[，。！？、,.!?\s]+$/g, '');
    if (!text) return;
    // 太长的块按字数等分时间（改字时再按语义挪）
    const n = Math.ceil(text.length / MAX_CHARS);
    const per = Math.ceil(text.length / n);
    for (let k = 0; k < n; k++) {
      const t0 = a + ((b - a) * k * per) / text.length;
      const t1 = a + ((b - a) * Math.min(text.length, (k + 1) * per)) / text.length;
      lines.push({from: round(t0), to: round(t1), text: text.slice(k * per, (k + 1) * per)});
    }
  });
  fs.rmSync(dir, {recursive: true, force: true});
  const out = path.join(w.source, '字幕-草稿.srt');
  writeSrt(out, lines);
  log(`草稿 ${lines.length} 条 → ${out}`);
  log('改字：对着作者原话逐条改（识别错字、英文词、数字），一条不超过 16 个字，改完另存为 source/字幕.srt 再跑 captions');
  return lines;
};

export const buildCaptions = (w, {from1x = false, log = console.log} = {}) => {
  const srt = path.join(w.source, '字幕.srt');
  if (!fs.existsSync(srt)) die(`没有 ${srt}（先 captions --draft 出草稿，改好另存为 字幕.srt）`);
  let lines = parseSrt(fs.readFileSync(srt, 'utf8'));
  const mapFile = path.join(w.edit, 'rough-map.json');
  const map = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : {speed: 1};
  if (from1x && map.speed !== 1) {
    lines = lines.map((l) => ({from: round(l.from / map.speed), to: round(l.to / map.speed), text: l.text}));
    writeSrt(path.join(w.source, `字幕-${map.speed}x.srt`), lines);
  }
  // 归整：句末标点去掉，句中的逗号顿号换成空格；超过 16 个字的行在空格处拆成两三行（时间按字数分）。
  // 屏幕上再细的断行由字幕组件自己做（竖版一次一行、每行 ≤ 10 字）；这里拆短是为了“第几行”和按字定时间更准。
  const tidy = (t) => t.replace(/[。！？；!?;…]+/g, ' ').replace(/[，、,：:]+/g, ' ').replace(/\s+/g, ' ').trim();
  const cut2 = (l) => {
    const n = [...l.text].length;
    if (n <= MAX_CHARS || !l.text.includes(' ')) return [l];
    const words = l.text.split(' ');
    // 找最靠近中间的空格
    let best = 1;
    let bestGap = Infinity;
    for (let i = 1, c = 0; i < words.length; i++) {
      c += [...words[i - 1]].length;
      if (Math.abs(c - n / 2) < bestGap) {
        bestGap = Math.abs(c - n / 2);
        best = i;
      }
    }
    const a = words.slice(0, best).join(' ');
    const b = words.slice(best).join(' ');
    const mid = l.from + ((l.to - l.from) * [...a].length) / ([...a].length + [...b].length);
    return [...cut2({from: l.from, to: mid, text: a}), ...cut2({from: mid, to: l.to, text: b})];
  };
  const before = lines.length;
  lines = lines.map((l) => ({...l, text: tidy(l.text)})).filter((l) => l.text).flatMap(cut2);
  if (lines.length !== before) log(`  长句按空格拆开：${before} 条 → ${lines.length} 条`);
  const long = lines.filter((l) => [...l.text].length > MAX_CHARS);
  const over = map.total ? lines.filter((l) => l.to > map.total + 0.05) : [];
  const dir = w.film && fs.existsSync(w.film) ? w.film : w.edit;
  const out = path.join(dir, 'captions.json');
  fs.writeFileSync(out, JSON.stringify(lines.map((l) => ({from: round(l.from), to: round(l.to), text: l.text})), null, 1));
  log(`${lines.length} 条，末条 ${lines.at(-1).to} 秒 → ${out}`);
  if (long.length) log(`  ⚠ ${long.length} 条超过 ${MAX_CHARS} 个字：${long.map((l) => l.text).join(' / ')}`);
  if (over.length) log(`  ⚠ ${over.length} 条时间超过成片长度 ${map.total} 秒——字幕是不是在 1 倍速上做的？加 --from-1x`);
  return lines;
};
