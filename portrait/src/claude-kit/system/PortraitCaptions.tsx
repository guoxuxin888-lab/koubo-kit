// CK47 竖版字幕（竖版专属，2026-10-18；2026-10-19 作者改为单行）
// 字幕在下三分之一，一次只出一行、每行不超过 10 个字；一句话超过 10 个字时，在不影响阅读的地方断开，
// 前半句先出、后半句接着出（按字数分配时间）。字体得意黑 64px、无底色、黑色阴影不透明度 90%；重点词变黄。
// 文字和时间只认传进来的字幕（最终 SRT 派生），组件里不写字。断得不顺的地方用 options.breaks 手动指定。
// 旧的“两句上下错开成一组”还在：options.mode = 'paired'。
import React from 'react';
import {AbsoluteFill, interpolateColors} from 'remotion';
import {C, F, H} from '../core/tokens';
import {clamp01, E, mix, useSec} from '../core/time';
import {Line} from '../core/captions';

export type CapRow = {from: number; to: number; text: string};
export type CapBlock = {from: number; to: number; rows: CapRow[]};

/** 作者2026-10-19：普通口播字幕位置是最低线，可上移、不可下沉。 */
export const PORTRAIT_CAPTION_MIN_BOTTOM = 500;

export type PortraitCaptionOptions = {
  /** single = 一次一行（默认）；paired = 两句上下错开成一组（旧版） */
  mode?: 'single' | 'paired';
  /** 每行最多几个字（默认 10） */
  maxChars?: number;
  /** 手动断句：整句原文 → 断开后的几段（拼起来必须等于原文） */
  breaks?: Record<string, string[]>;
  /** 永远不拆的词（行业词、人名、重点词）；组件会自动把 highlights 也加进来 */
  keep?: string[];
  /** paired 模式：两句之间停顿不超过这么久（秒）才配成一组 */
  pairGap?: number;
  /** paired 模式：一组从上句开口到下句说完不超过这么久（秒） */
  pairMax?: number;
  /** paired 模式：只有以这些文字开头的句子才和下一句配成一组 */
  pairStarts?: string[];
};

const len = (s: string) => Array.from(s).length;

// 断句：先用浏览器自带的中文分词（Intl.Segmenter）找词边界，只在词与词之间断；
// 标点后最好；“了 说 们 呢 吧 啊”后面、“就 也 还 都 到 把 让 给 在 是 但是 然后 所以 如果”前面次之；
// 不在“和 跟 的”两边断、不在两个单字之间断（多半是分词不认识的词，比如“普洗”“精洗”）；keep 里的词永远不拆。
// 只是启发式，拿不准的整句用 breaks 手动指定。
const PUNCT = /[，,、。；;：:！!？? ]/;
const AFTER = /(了|说|们|呢|吧|啊|吗|么|着|过)$/;
const BEFORE = /^(就|也|还|都|到|把|让|给|在|再|才|又|但|而|所以|因为|如果|是|就是|可是|但是|然后|最后|其实)/;
const GLUE = /^(和|跟|与|及|的)$/;
type Seg = {k: number; prev: string; next: string};
const boundaries = (text: string, keep: string[]): Seg[] => {
  const segr = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new (Intl as unknown as {Segmenter: new (l: string, o: {granularity: string}) => {segment: (s: string) => Iterable<{segment: string}>}}).Segmenter('zh', {granularity: 'word'}) : null;
  const words = segr ? Array.from(segr.segment(text)).map((x) => x.segment) : Array.from(text);
  // keep 里的词覆盖到的位置不能断
  const ch = Array.from(text);
  const blocked = new Set<number>();
  keep.forEach((w) => {
    if (!w) return;
    let i = text.indexOf(w);
    while (i >= 0) {
      const start = Array.from(text.slice(0, i)).length;
      const L = Array.from(w).length;
      for (let k = start + 1; k < start + L; k++) blocked.add(k);
      i = text.indexOf(w, i + 1);
    }
  });
  const out: Seg[] = [];
  let acc = 0;
  words.forEach((w, i) => {
    acc += Array.from(w).length;
    if (i < words.length - 1 && !blocked.has(acc) && acc < ch.length) out.push({k: acc, prev: w, next: words[i + 1]});
  });
  return out;
};

/** 一句话切成若干段，每段 ≤ maxChars；尽量切在好断的地方，段长尽量均匀 */
// 显示宽度：英文字母、数字大约半个汉字宽，空格更窄（“Claude Code”11 个字符，屏幕上约 6 个字宽）。按宽度放得下就不拆
const width = (s: string) => Array.from(s).reduce((a, c) => a + (/[A-Za-z0-9]/.test(c) ? 0.55 : /\s/.test(c) ? 0.3 : 1), 0);
export const splitLine = (text: string, maxChars: number, keep: string[] = []): string[] => {
  const ch = Array.from(text);
  if (ch.length <= maxChars || width(text) <= maxChars) return [text];
  const parts = Math.ceil(ch.length / maxChars);
  const ideal = ch.length / parts;
  const lo = Math.max(1, ch.length - maxChars * (parts - 1));
  const hi = Math.min(maxChars, ch.length - 1);
  let best = -1;
  let bestScore = -Infinity;
  for (const c of boundaries(text, keep)) {
    if (c.k < lo || c.k > hi) continue;
    let sc = 0;
    if (PUNCT.test(c.prev)) sc += 10;
    if (AFTER.test(c.prev)) sc += 3;
    if (BEFORE.test(c.next)) sc += 3;
    if (GLUE.test(c.next) || GLUE.test(c.prev)) sc -= 3;
    if (Array.from(c.prev).length === 1 && Array.from(c.next).length === 1 && !BEFORE.test(c.next)) sc -= 2;
    // 一两个字的碎段单独占一屏很难看（“我 / 也有海外的这个国家的”：“也”前面的加分把它顶了上去，2026-11-16），重罚
    if (c.k < 3 || ch.length - c.k < 3) sc -= 5;
    sc -= Math.abs(c.k - ideal) * 0.5;
    if (sc > bestScore) {
      bestScore = sc;
      best = c.k;
    }
  }
  // 范围里没有能断的地方（“Claude Code已经五个月了”：7–10 都在 keep 词里）：宁可这段长一点，也不从词中间硬切
  // （原来直接取中间，切成“Claude Co / de已经五个月了”，2026-11-16 新原片）
  if (best < 0) {
    const all = boundaries(text, keep);
    best = all.length ? all.reduce((b, c) => (Math.abs(c.k - ideal) < Math.abs(b.k - ideal) ? c : b)).k : Math.min(hi, Math.max(lo, Math.round(ideal)));
  }
  const head = ch.slice(0, best).join('').replace(/[，,、 ]$/, '');
  return [head, ...splitLine(ch.slice(best).join(''), maxChars, keep)];
};

const splitTimed = (l: CapRow, maxChars: number, breaks?: Record<string, string[]>, keep: string[] = []): CapRow[] => {
  const pieces = breaks?.[l.text] ?? splitLine(l.text, maxChars, keep);
  if (pieces.length <= 1) return [l];
  const total = pieces.reduce((a, p) => a + len(p), 0) || 1;
  let acc = 0;
  return pieces.map((p) => {
    const from = mix(l.from, l.to, acc / total);
    acc += len(p);
    return {from, to: mix(l.from, l.to, acc / total), text: p};
  });
};

/** 字幕行 → 字幕组（纯函数，结果只取决于输入） */
export const buildCaptionBlocks = (lines: Line[], o: PortraitCaptionOptions = {}): CapBlock[] => {
  const {mode = 'single', maxChars = mode === 'single' ? 10 : 12, breaks, keep = [], pairGap = 0.15, pairMax = 2.8, pairStarts} = o;
  const out: CapBlock[] = [];
  if (mode === 'single') {
    lines.forEach((l) => splitTimed(l, maxChars, breaks, keep).forEach((r) => out.push({from: r.from, to: r.to, rows: [r]})));
    return out;
  }
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const parts = splitTimed(l, maxChars, breaks, keep);
    if (parts.length > 1) {
      out.push({from: l.from, to: l.to, rows: parts.slice(0, 2).map((p, k) => ({...p, to: k === 0 ? l.to : p.to}))});
      continue;
    }
    const n = lines[i + 1];
    const allowed = pairStarts ? pairStarts.some((p) => l.text.startsWith(p)) : true;
    if (allowed && n && len(n.text) <= maxChars && n.from - l.to <= pairGap && n.to - l.from <= (pairStarts ? 4 : pairMax)) {
      out.push({from: l.from, to: n.to, rows: [{...l, to: n.to}, {...n}]});
      i++;
      continue;
    }
    out.push({from: l.from, to: l.to, rows: [l]});
  }
  return out;
};

const Highlighted: React.FC<{text: string; marks: string[]; hi?: string}> = ({text, marks, hi = C.yellow}) => {
  const hits = marks.filter((m) => m && text.includes(m));
  if (!hits.length) return <>{text}</>;
  const re = new RegExp(`(${hits.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return (
    <>
      {text.split(re).map((p, i) => (hits.includes(p) ? <span key={i} style={{color: hi}}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}
    </>
  );
};

/** 句内强调（2026-11-14 字幕排版系统）：说到重点词的那一刻，它变强调色、轻弹放大一下，之后停在略大的样子。不出声（太密）。 */
export type CaptionMark = {from: number; to: number; key: string; at: number};
const MarkedText: React.FC<{text: string; mark: CaptionMark; t: number; marks: string[]; base?: string; hi?: string}> = ({text, mark, t, marks, base = C.cream, hi = C.yellow}) => {
  const i = text.indexOf(mark.key);
  if (i < 0) return <Highlighted text={text} marks={marks} hi={hi} />;
  const k = clamp01((t - mark.at) / 0.28);
  const on = clamp01((t - mark.at + 0.04) / 0.12);
  const sc = t < mark.at ? 1 : k < 0.45 ? mix(1, 1.18, k / 0.45) : mix(1.18, 1.1, (k - 0.45) / 0.55);
  return (
    <>
      <Highlighted text={text.slice(0, i)} marks={marks} hi={hi} />
      <span style={{display: 'inline-block', color: on > 0.5 ? hi : base, opacity: 1, transform: `scale(${sc})`, transformOrigin: '50% 70%', margin: `0 ${0.06 * (sc - 1) * 10}em`}}>{mark.key}</span>
      <Highlighted text={text.slice(i + mark.key.length)} marks={marks} hi={hi} />
    </>
  );
};

/** 亮色：t 时刻字幕在舞台上的程度（0 = 压在人身上，1 = 在奶油舞台上），进出各 0.3 秒 */
export const inkAmount = (wins: {at: number; until: number}[], t: number) =>
  wins.reduce((a, w) => Math.max(a, Math.min(clamp01((t - (w.at - 0.15)) / 0.3), 1 - clamp01((t - (w.until - 0.15)) / 0.3))), 0);

export const PortraitCaptions: React.FC<{
  lines: Line[];
  /** 字幕时间相对当前 Sequence 的偏移（Sequence 从原片第几秒开始就传几） */
  offset?: number;
  /** 重点词：出现在字幕里就变黄（只给作者确认过的） */
  highlights?: string[];
  options?: PortraitCaptionOptions;
  size?: number;
  /** 单行 / 上行底边距、下行底边距 */
  bottom?: number;
  bottom2?: number;
  stagger?: number;
  /** 阴影：默认黑色、不透明度 90% */
  shadow?: string;
  /** 托盘段字幕上移（作者10-19：出现底部托盘时字幕移到托盘上方，如托盘 top1040 配 bottom900）：和 [at, until) 重叠的那组字幕用这个 bottom */
  zones?: {at: number; until: number; bottom: number}[];
  /** 句内强调：每行一个重点词，说到时变色轻弹（片表 captions.marks） */
  marks?: CaptionMark[];
  /** 亮色主题（2026-11-23）：这几段时间字幕落在奶油舞台上，换墨黑字、品牌红重点、不加黑影；前后 0.3 秒渐变。不传 = 暗色原样 */
  ink?: {at: number; until: number}[];
}> = ({lines, offset = 0, highlights = [], options, size = 64, bottom: bottomIn = 500, bottom2 = 374, stagger = 60, shadow = '0 3px 6px rgba(0,0,0,0.9)', zones = [], marks = [], ink = []}) => {
  const t = useSec() + offset;
  const ik = inkAmount(ink, t);
  const base = ik <= 0 ? C.cream : ik >= 1 ? C.ink : interpolateColors(ik, [0, 1], [C.cream, C.ink]);
  const hi = ik <= 0 ? C.yellow : ik >= 1 ? C.red : interpolateColors(ik, [0, 1], [C.yellow, C.red]);
  const textShadow = ik <= 0 ? shadow : ik >= 1 ? 'none' : `0 3px 6px rgba(0,0,0,${(0.9 * (1 - ik)).toFixed(3)})`;
  const blocks = React.useMemo(() => buildCaptionBlocks(lines, {...options, keep: [...(options?.keep ?? []), ...highlights]}), [lines, options, highlights]);
  const b = blocks.find((x) => t >= x.from && t < x.to);
  if (!b) return null;
  const paired = b.rows.length === 2;
  // 和托盘段重叠超过 0.3 秒的这一组就上移（托盘升起前已经开口的那句也一起上去，不被托盘压住）
  const bottom = zones.find((z) => b.from < z.until - 0.3 && b.to > z.at + 0.3)?.bottom ?? bottomIn;
  const safetyLift = Math.max(0, PORTRAIT_CAPTION_MIN_BOTTOM - (paired ? bottom2 : bottom));
  const fade = 1 - clamp01((t - (b.to - 0.09)) / 0.09);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {b.rows.map((r, i) => {
        if (t < r.from) return null;
        const side = paired ? (i === 0 ? -1 : 1) : 0;
        const enter = E.out(clamp01((t - r.from) / 0.22));
        const u = clamp01((t - r.from) / 0.3);
        const pop = u < 0.6 ? mix(0.96, 1.025, u / 0.6) : mix(1.025, 1, (u - 0.6) / 0.4);
        const bot = (paired && i === 1 ? bottom2 : bottom) + safetyLift;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 70,
              right: 70,
              top: H - bot - size * 1.2,
              textAlign: 'center',
              fontFamily: F.smiley,
              fontWeight: 400,
              fontSize: size,
              lineHeight: 1.16,
              color: base,
              whiteSpace: 'nowrap',
              textShadow,
              opacity: fade * clamp01(enter * 1.5),
              transform: `translateX(${side * (stagger + (1 - enter) * 32)}px) scale(${pop})`,
            }}
          >
            {(() => {
              const m = marks.find((x) => r.from < x.to - 0.01 && r.to > x.from + 0.01 && r.text.includes(x.key));
              return m ? <MarkedText text={r.text} mark={m} t={t} marks={highlights} base={base} hi={hi} /> : <Highlighted text={r.text} marks={highlights} hi={hi} />;
            })()}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
