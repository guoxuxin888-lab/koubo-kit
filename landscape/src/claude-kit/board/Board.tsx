// CK99 板书模式（2026-12-02 拆参考片《AI 变现》口播 + 板书小窗，见 gallery/analysis/ref-20261202-board-pip/notes.md）
//
// 作者 12-02 定：一条片只用一种长相——白线一笔描出来 + 金属卡放关键词（讲到哪张哪张变金）。不用 3D 图标、玻璃卡、写实物件。
// 参考片“丝滑”的来源，照这几条做：
//   1. 只有两种画面：真人全屏 / 板书全屏 + 右侧小窗（boardStage() 给 CK88 StageShift 用；小窗在右中，不放右下）。
//   2. 只有两种换场：切模式（人缩成小窗，同时脸旁的小图放大成板书主图——同一组东西，keys 动过去）/ 擦掉重画（until，0.22 秒）。
//   3. 东西尽量不消失：同一个框换内容、同一张卡挪位置（keys），不是删掉再画一个新的。
//   4. 屏上只放关键词：卡片 1–4 个字，最多 6 个（boardLint 查），整句留给字幕。
//   5. 先画容器再装真东西：frame 先描框，真截图 / 录屏再从框里出来。
//   6. 句子里有动作就演出来：stick 来回跳（反复横跳）、fork 分两条路、dots 一步一步、strike 划掉、strip 裂开插进一格、check 打勾。
// 时间单位：秒（相对所在 Sequence），不乘 PACE——描线要让人看清在画。坐标：1920×1080 画布像素。
import React from 'react';
import {Img, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import {MetalCard, textUnits, tight} from '../core/materials';
import {useKitTheme} from '../core/kitTheme';
import type {KitSfxName, SfxHit} from '../core/sfx';
import type {StageKey} from '../system/StageShift';

export type Pt = [number, number];
/** 一组东西整体挪动 / 缩放：p' = p × s + (dx, dy)（以画布左上角为原点）。按时间排，从上一个状态动过去 */
export type BKey = {at: number; dx?: number; dy?: number; s?: number; dur?: number};

type Common = {
  id: string;
  /** 开始描 / 出现 */
  at: number;
  /** 擦掉（0.22 秒淡出）；不写一直在 */
  until?: number;
  keys?: BKey[];
  /** 线的颜色：ink = 白线（亮色主题墨线），accent = 金，warn = 红 */
  tone?: 'ink' | 'accent' | 'warn';
  /** 描线用几秒（不写按长度算 0.25–0.6 秒） */
  dur?: number;
};

export type BItem = Common &
  (
    | /** 金属卡：关键词。x,y = 中心；lit 时刻变金（当前项），unlit 时刻变回 */
    {kind: 'card'; x: number; y: number; text: string; size?: number; w?: number; h?: number; lit?: number; unlit?: number}
    | /** 折线，arrow = 末端带箭头，curve = 用二次曲线圆滑 */
    {kind: 'line'; pts: Pt[]; arrow?: boolean; curve?: boolean; dash?: boolean}
    | /** 容器：先描框，再把真素材装进来（media 从 mediaAt 起出现，不写 = 描完就出） */
    {kind: 'frame'; x: number; y: number; w: number; h: number; shape?: 'rect' | 'phone' | 'browser'; media?: string; mediaAt?: number; fit?: 'cover' | 'contain'; mediaFrom?: number}
    | /** 搜索框：描出胶囊框，typeAt 起逐字打出 text（打的是原话里的搜索词） */
    {kind: 'search'; x: number; y: number; w: number; text: string; typeAt?: number}
    | /** 圆圈编号（①②③）；lit 时刻填金 */
    {kind: 'ring'; x: number; y: number; r: number; text?: string; lit?: number}
    | {kind: 'check'; x: number; y: number; size?: number}
    | /** 划掉：在一块区域上来回乱划（“不是 X”） */
    {kind: 'strike'; x: number; y: number; w: number; h: number}
    | /** 两条路：下面一根竿，往上分成左右两枝（端点 = 左上、右上角） */
    {kind: 'fork'; x: number; y: number; w: number; h: number}
    | /** 一步一步：n 个小圆一个个出来 */
    {kind: 'dots'; x: number; y: number; n: number; gap?: number; r?: number; step?: number}
    | /** 火柴人：站在 spots[0]；hopFrom 起每 hop 秒跳到下一个点（来回跳） */
    {kind: 'stick'; spots: Pt[]; size?: number; hop?: number; hopFrom?: number; hopUntil?: number}
    | /** 气泡：可带一句关键词 */
    {kind: 'bubble'; x: number; y: number; w: number; h: number; text?: string; tail?: 'left' | 'right'}
    | /** 胶片格：n 格；split = at 时刻从第 after 格后面裂开 gap 宽（插一格进去用） */
    {kind: 'strip'; x: number; y: number; w: number; h: number; n: number; split?: {at: number; after: number; gap: number}}
    | /** 真素材直接放（截图、封面），圆角 + 投影，轻弹出现 */
    {kind: 'media'; x: number; y: number; w: number; h: number; src: string; fit?: 'cover' | 'contain'; mediaFrom?: number}
  );

const p01 = (t: number, at: number, dur: number) => clamp01((t - at) / Math.max(dur, 1e-6));
const ERASE = 0.22;

/** 一组 keys 在 t 时刻的变换（从上一次的状态连续接过去） */
const xfAt = (keys: BKey[] | undefined, t: number) => {
  let cur = {dx: 0, dy: 0, s: 1};
  for (const k of keys ?? []) {
    if (t < k.at) break;
    const tgt = {dx: k.dx ?? cur.dx, dy: k.dy ?? cur.dy, s: k.s ?? cur.s};
    const e = E.inOut(p01(t, k.at, k.dur ?? 0.45));
    cur = {dx: mix(cur.dx, tgt.dx, e), dy: mix(cur.dy, tgt.dy, e), s: mix(cur.s, tgt.s, e)};
  }
  return cur;
};

/** 把一块区域 from 挪成 to 的 key（按宽度等比缩放）：脸旁的小图 ↔ 板书主图 */
export const boxKey = (at: number, from: {x: number; y: number; w: number}, to: {x: number; y: number; w: number}, dur = 0.45): BKey => {
  const s = to.w / from.w;
  return {at, s, dx: to.x - from.x * s, dy: to.y - from.y * s, dur};
};

const polyLen = (pts: Pt[]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const drawDur = (it: Common, len: number) => it.dur ?? Math.max(0.25, Math.min(0.6, len / 1800));
const pathOf = (pts: Pt[], curve?: boolean) => {
  if (!curve || pts.length < 3) return `M${pts.map((p) => p.join(' ')).join(' L')}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const m: Pt = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    d += ` Q${pts[i][0]} ${pts[i][1]} ${i === pts.length - 2 ? pts[i + 1].join(' ') : m.join(' ')}`;
  }
  return d;
};
const rectPath = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

const useInk = () => {
  const th = useKitTheme();
  return {ink: th.light ? C.ink : C.cream, accent: C.yellow, warn: C.red, light: th.light, stage: th.stage};
};

/** 一笔描出来的线（pathLength=1 归一化，d 从 0 到 1） */
const Stroke: React.FC<{d: string; p: number; color: string; width?: number; dash?: boolean; fill?: string}> = ({d, p, color, width = 4, dash, fill}) => (
  <path
    d={d}
    pathLength={1}
    fill={fill ?? 'none'}
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeDasharray={dash ? '0.012 0.018' : 1}
    strokeDashoffset={dash ? 0 : 1 - p}
    style={dash ? {opacity: p} : undefined}
  />
);

const Media: React.FC<{src: string; fit?: 'cover' | 'contain'; from?: number; at: number}> = ({src, fit = 'cover', from = 0, at}) => {
  const {fps} = useVideoConfig();
  const st: React.CSSProperties = {width: '100%', height: '100%', objectFit: fit, display: 'block'};
  return /\.(mp4|mov|webm)$/i.test(src) ? (
    <Sequence from={Math.round(at * fps)} layout="none">
      <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(from * fps)} muted style={st} />
    </Sequence>
  ) : (
    <Img src={staticFile(src)} style={st} />
  );
};

const Item: React.FC<{it: BItem}> = ({it}) => {
  const t = useSec();
  const ink = useInk();
  if (t < it.at - 0.02) return null;
  const xf = xfAt(it.keys, t);
  const fade = it.until === undefined ? 1 : 1 - p01(t, it.until, ERASE);
  if (fade <= 0) return null;
  const color = it.tone === 'accent' ? ink.accent : it.tone === 'warn' ? ink.warn : ink.ink;
  const wrap = (child: React.ReactNode) => (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${xf.dx}px, ${xf.dy}px) scale(${xf.s})`, opacity: fade, pointerEvents: 'none'}}>{child}</div>
  );
  const svg = (child: React.ReactNode) => wrap(<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible', filter: ink.light ? undefined : 'drop-shadow(0 2px 3px rgba(0,0,0,0.55))'}}>{child}</svg>);

  switch (it.kind) {
    case 'card': {
      const size = it.size ?? 46;
      const w = it.w ?? Math.round(textUnits(tight(it.text)) * size + size * 1.5);
      const h = it.h ?? Math.round(size * 1.9);
      const d = it.dur ?? 0.32;
      const p = E.out(p01(t, it.at, d));
      const act = it.lit === undefined || t < it.lit ? 0 : it.unlit !== undefined && t >= it.unlit ? 1 - p01(t, it.unlit, 0.25) : p01(t, it.lit, 0.25);
      return wrap(
        <div style={{position: 'absolute', left: it.x - w / 2, top: it.y - h / 2, width: w, height: h, clipPath: `inset(-40% ${(1 - p) * 100}% -40% -10%)`, transform: `scale(${0.94 + 0.06 * p})`}}>
          <MetalCard w={w} h={h} active={act} radius={Math.min(18, h * 0.25)}>
            <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: size, color: act > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap', letterSpacing: '0.02em'}}>{tight(it.text)}</div>
          </MetalCard>
        </div>,
      );
    }
    case 'line': {
      const d = drawDur(it, polyLen(it.pts));
      const p = E.inOut(p01(t, it.at, d));
      const n = it.pts.length;
      const [a, b] = [it.pts[n - 2], it.pts[n - 1]];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const hl = 20;
      const head = `M${b[0] - hl * Math.cos(ang - 0.5)} ${b[1] - hl * Math.sin(ang - 0.5)} L${b[0]} ${b[1]} L${b[0] - hl * Math.cos(ang + 0.5)} ${b[1] - hl * Math.sin(ang + 0.5)}`;
      return svg(
        <>
          <Stroke d={pathOf(it.pts, it.curve)} p={p} color={color} dash={it.dash} />
          {it.arrow ? <Stroke d={head} p={p01(t, it.at + d * 0.85, 0.15)} color={color} /> : null}
        </>,
      );
    }
    case 'frame': {
      const r = it.shape === 'phone' ? 36 : 16;
      const d = drawDur(it, 2 * (it.w + it.h));
      const p = E.inOut(p01(t, it.at, d));
      const mAt = it.mediaAt ?? it.at + d * 0.85;
      const mp = it.media ? E.out(p01(t, mAt, 0.35)) : 0;
      const inset = it.shape === 'phone' ? 14 : it.shape === 'browser' ? 8 : 8;
      const top = it.shape === 'browser' ? 44 : inset;
      return (
        <>
          {it.media && t >= mAt
            ? wrap(
                <div style={{position: 'absolute', left: it.x + inset, top: it.y + top, width: it.w - inset * 2, height: it.h - top - inset, borderRadius: r - 6, overflow: 'hidden', opacity: mp, transform: `scale(${0.97 + 0.03 * mp})`, background: '#0C0B0A'}}>
                  <Media src={it.media} fit={it.fit} from={it.mediaFrom} at={mAt} />
                </div>,
              )
            : null}
          {svg(
            <>
              <Stroke d={rectPath(it.x, it.y, it.w, it.h, r)} p={p} color={color} />
              {it.shape === 'phone' ? <Stroke d={`M${it.x + it.w / 2 - 34} ${it.y + 16} H${it.x + it.w / 2 + 34}`} p={p01(t, it.at + d, 0.2)} color={color} /> : null}
              {it.shape === 'browser' ? (
                <>
                  <Stroke d={`M${it.x} ${it.y + 36} H${it.x + it.w}`} p={p01(t, it.at + d * 0.6, 0.25)} color={color} />
                  {[0, 1, 2].map((k) => (
                    <circle key={k} cx={it.x + 22 + k * 20} cy={it.y + 18} r={5} fill={color} opacity={p01(t, it.at + d * 0.8 + k * 0.05, 0.1)} />
                  ))}
                </>
              ) : null}
            </>,
          )}
        </>
      );
    }
    case 'search': {
      const h = 76;
      const d = drawDur(it, 2 * it.w);
      const p = E.inOut(p01(t, it.at, d));
      const ta = it.typeAt ?? it.at + d;
      const typed = Array.from(it.text).slice(0, Math.max(0, Math.floor((t - ta) * 12))).join('');
      return (
        <>
          {svg(
            <>
              <Stroke d={rectPath(it.x, it.y, it.w, h, h / 2)} p={p} color={color} />
              <Stroke d={`M${it.x + 44} ${it.y + 34} m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 M${it.x + 54} ${it.y + 44} L${it.x + 64} ${it.y + 54}`} p={p01(t, it.at + d * 0.7, 0.25)} color={color} width={3.5} />
            </>,
          )}
          {wrap(
            <div style={{position: 'absolute', left: it.x + 86, top: it.y, height: h, display: 'flex', alignItems: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 36, color: ink.ink, whiteSpace: 'nowrap'}}>
              {typed}
              {t >= ta && t % 0.8 < 0.45 ? <span style={{color: ink.accent, marginLeft: 2}}>|</span> : null}
            </div>,
          )}
        </>
      );
    }
    case 'ring': {
      const d = drawDur(it, 2 * Math.PI * it.r);
      const p = E.inOut(p01(t, it.at, d));
      const lit = it.lit !== undefined ? p01(t, it.lit, 0.2) : 0;
      return (
        <>
          {svg(
            <>
              <circle cx={it.x} cy={it.y} r={it.r} fill={ink.accent} opacity={lit} />
              <Stroke d={`M${it.x} ${it.y - it.r} a${it.r} ${it.r} 0 1 1 -0.01 0`} p={p} color={lit > 0.5 ? ink.accent : color} />
            </>,
          )}
          {it.text
            ? wrap(<div style={{position: 'absolute', left: it.x - it.r, top: it.y - it.r, width: it.r * 2, height: it.r * 2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: it.r * 1.15, color: lit > 0.5 ? C.ink : ink.ink, opacity: p01(t, it.at + d * 0.6, 0.2)}}>{it.text}</div>)
            : null}
        </>
      );
    }
    case 'check': {
      const s = it.size ?? 44;
      return svg(<Stroke d={`M${it.x - s * 0.45} ${it.y} L${it.x - s * 0.1} ${it.y + s * 0.35} L${it.x + s * 0.5} ${it.y - s * 0.4}`} p={E.out(p01(t, it.at, it.dur ?? 0.25))} color={it.tone ? color : ink.accent} width={6} />);
    }
    case 'strike': {
      const n = 5;
      const pts: Pt[] = Array.from({length: n * 2}, (_, i) => [it.x + (i % 2 ? it.w : 0) + (i % 2 ? -1 : 1) * 6, it.y + (it.h * (i + 0.5)) / (n * 2)]);
      return svg(<Stroke d={pathOf(pts)} p={E.inOut(p01(t, it.at, it.dur ?? 0.4))} color={it.tone ? color : ink.warn} width={7} />);
    }
    case 'fork': {
      const cx = it.x + it.w / 2;
      const mid = it.y + it.h * 0.48;
      const d = it.dur ?? 0.5;
      return svg(
        <>
          <Stroke d={`M${cx} ${it.y + it.h} L${cx} ${mid}`} p={E.inOut(p01(t, it.at, d * 0.4))} color={color} />
          <Stroke d={`M${cx} ${mid} Q${cx} ${it.y + it.h * 0.2} ${it.x} ${it.y}`} p={E.inOut(p01(t, it.at + d * 0.4, d * 0.6))} color={color} />
          <Stroke d={`M${cx} ${mid} Q${cx} ${it.y + it.h * 0.2} ${it.x + it.w} ${it.y}`} p={E.inOut(p01(t, it.at + d * 0.4, d * 0.6))} color={color} />
        </>,
      );
    }
    case 'dots': {
      const r = it.r ?? 16;
      const gap = it.gap ?? 56;
      const step = it.step ?? 0.35;
      return svg(
        <>
          {Array.from({length: it.n}, (_, k) => (
            <Stroke key={k} d={`M${it.x + k * gap} ${it.y - r} a${r} ${r} 0 1 1 -0.01 0`} p={E.out(p01(t, it.at + k * step, 0.25))} color={color} />
          ))}
        </>,
      );
    }
    case 'stick': {
      const s = it.size ?? 90;
      const hop = it.hop ?? 0.5;
      const hf = it.hopFrom ?? Infinity;
      const tt = Math.min(t, it.hopUntil ?? Infinity);
      const k = tt < hf ? 0 : Math.floor((tt - hf) / hop);
      const ph = tt < hf ? 0 : ((tt - hf) % hop) / hop;
      const n = it.spots.length;
      // 来回跳：0→1→…→n-1→…→1→0
      const seq = (i: number) => {
        if (n < 2) return 0;
        const m = i % (2 * (n - 1));
        return m < n ? m : 2 * (n - 1) - m;
      };
      const a = it.spots[seq(k)];
      const b = tt < hf ? a : it.spots[seq(k + 1)];
      const jump = tt < hf ? 0 : E.inOut(Math.min(1, ph / 0.55));
      const fx = mix(a[0], b[0], jump);
      const fy = mix(a[1], b[1], jump) - Math.sin(Math.PI * Math.min(1, ph / 0.55)) * s * 0.55;
      const p = E.out(p01(t, it.at, it.dur ?? 0.45));
      const body = `M${fx} ${fy - s * 0.62} L${fx} ${fy - s * 0.25} M${fx - s * 0.22} ${fy - s * 0.48} L${fx} ${fy - s * 0.56} L${fx + s * 0.22} ${fy - s * 0.48} M${fx} ${fy - s * 0.25} L${fx - s * 0.17} ${fy} M${fx} ${fy - s * 0.25} L${fx + s * 0.17} ${fy}`;
      return svg(
        <>
          <Stroke d={`M${fx} ${fy - s} a${s * 0.17} ${s * 0.17} 0 1 1 -0.01 0`} p={p} color={color} width={4} />
          <Stroke d={body} p={p} color={color} width={4} />
        </>,
      );
    }
    case 'bubble': {
      const d = drawDur(it, 2 * (it.w + it.h));
      const p = E.inOut(p01(t, it.at, d));
      const tx = it.tail === 'right' ? it.x + it.w * 0.75 : it.x + it.w * 0.25;
      const path = `${rectPath(it.x, it.y, it.w, it.h, Math.min(30, it.h / 2))} M${tx - 16} ${it.y + it.h} L${tx + (it.tail === 'right' ? 22 : -22)} ${it.y + it.h + 30} L${tx + 16} ${it.y + it.h}`;
      return (
        <>
          {svg(<Stroke d={path} p={p} color={color} />)}
          {it.text
            ? wrap(<div style={{position: 'absolute', left: it.x, top: it.y, width: it.w, height: it.h, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: Math.min(54, it.h * 0.42), color: ink.ink, opacity: p01(t, it.at + d * 0.7, 0.2)}}>{tight(it.text)}</div>)
            : null}
        </>
      );
    }
    case 'strip': {
      const d = drawDur(it, 2 * (it.w + it.h));
      const p = E.inOut(p01(t, it.at, d));
      const cw = it.w / it.n;
      const sp = it.split ? E.inOut(p01(t, it.split.at, 0.4)) : 0;
      const off = (i: number) => (it.split && i > it.split.after ? sp * it.split.gap : 0);
      const holes = (x0: number, w: number) =>
        Array.from({length: Math.max(1, Math.floor(w / 34))}, (_, k) => x0 + 12 + k * 34).flatMap((hx) => [`M${hx} ${it.y + 10} h14 v10 h-14 Z`, `M${hx} ${it.y + it.h - 20} h14 v10 h-14 Z`]).join(' ');
      return svg(
        <>
          {Array.from({length: it.n}, (_, i) => (
            <g key={i}>
              <Stroke d={rectPath(it.x + i * cw + off(i), it.y, cw, it.h, 6)} p={p} color={color} width={3.5} />
              <path d={holes(it.x + i * cw + off(i), cw)} fill={rgba(ink.light ? C.ink : C.cream, 0.35)} opacity={p01(t, it.at + d * 0.7, 0.25)} />
            </g>
          ))}
        </>,
      );
    }
    case 'media': {
      const p = E.out(p01(t, it.at, it.dur ?? 0.35));
      return wrap(
        <div style={{position: 'absolute', left: it.x, top: it.y, width: it.w, height: it.h, borderRadius: 14, overflow: 'hidden', opacity: p, transform: `translateY(${(1 - p) * 24}px) scale(${0.95 + 0.05 * p})`, boxShadow: '0 18px 40px rgba(0,0,0,0.5)', background: '#0C0B0A'}}>
          <Media src={it.src} fit={it.fit} from={it.mediaFrom} at={it.at} />
        </div>,
      );
    }
  }
};

/** 板书：items 按 at 排（后出来的压在上面）。放在 StageShift 的 over 里——脸部画面时也能在人上面画小图 */
export const Board: React.FC<{items: BItem[]}> = ({items}) => (
  <>
    {[...items]
      .sort((a, b) => a.at - b.at)
      .map((it) => (
        <Item key={it.id} it={it} />
      ))}
  </>
);

/** 板书底：暗场 + 一点点暗角（亮色主题用奶白）。放在 StageShift 的 under 里，人缩成小窗时露出来 */
export const BoardPlate: React.FC = () => {
  const ink = useInk();
  return <div style={{position: 'absolute', inset: 0, background: ink.light ? C.cream : `radial-gradient(ellipse 80% 70% at 45% 45%, #1C1A17 0%, ${C.stage} 70%, #0B0A09 100%)`}} />;
};

/** 小窗：右中（作者规矩：圆窗 / 小窗不放右下，那里是 DY 头像和按钮）。板书内容放 BOARD_FREE 里 */
export const BOARD_PIP = {x: W - 60 - 270, y: 380, w: 270, h: 320};
export const BOARD_FREE = {x: 100, y: 80, w: 1440, h: 850};

/** 两种画面之间切：face = 真人全屏，board = 板书 + 小窗。给 CK88 StageShift 的 keys */
export const boardStage = (modes: {at: number; mode: 'face' | 'board'}[]): StageKey[] =>
  modes.map((m) => (m.mode === 'face' ? {at: m.at, shape: 'full', feel: 'glide'} : {at: m.at, shape: 'card-s-tr', box: BOARD_PIP, feel: 'glide', zoom: 1}));

/** 屏上只放关键词：卡片、气泡里的字超过 maxChars 个就报出来（整句该留给字幕） */
export const boardLint = (items: BItem[], maxChars = 6) =>
  items.flatMap((it) => {
    const text = it.kind === 'card' || it.kind === 'bubble' ? it.text : undefined;
    return text && Array.from(text.replace(/\s/g, '')).length > maxChars ? [`${it.id}：“${text}” 超过 ${maxChars} 个字，屏上只放关键词，整句留给字幕`] : [];
  });

/** 音效：描框 pen、卡片 pop / 变金 tick、打勾 ding、划掉 marker、素材进来 page、整组挪动 whoosh-soft、裂开 whoosh-fast；1 秒最多 2 个 */
export const boardSfx = (items: BItem[], fps = 30): SfxHit[] => {
  const cand: {sec: number; name: KitSfxName; pri: number; volume: number}[] = [];
  for (const it of items) {
    if (it.kind === 'card') {
      cand.push({sec: it.at, name: 'pop', pri: 2, volume: 0.22});
      if (it.lit !== undefined) cand.push({sec: it.lit, name: 'tick', pri: 3, volume: 0.26});
    } else if (it.kind === 'frame' || it.kind === 'search' || it.kind === 'bubble' || it.kind === 'strip') cand.push({sec: it.at, name: 'pen', pri: 1, volume: 0.16});
    else if (it.kind === 'check') cand.push({sec: it.at, name: 'ding', pri: 3, volume: 0.24});
    else if (it.kind === 'strike') cand.push({sec: it.at, name: 'marker', pri: 3, volume: 0.28});
    else if (it.kind === 'media') cand.push({sec: it.at, name: 'page', pri: 2, volume: 0.22});
    if (it.kind === 'frame' && it.media) cand.push({sec: it.mediaAt ?? it.at + 0.4, name: 'page', pri: 2, volume: 0.2});
    if (it.kind === 'strip' && it.split) cand.push({sec: it.split.at, name: 'whoosh-fast', pri: 3, volume: 0.24});
    if (it.kind === 'ring' && it.lit !== undefined) cand.push({sec: it.lit, name: 'tick', pri: 2, volume: 0.22});
    for (const k of it.keys ?? []) cand.push({sec: k.at, name: 'whoosh-soft', pri: 2, volume: 0.18});
  }
  const keep: typeof cand = [];
  for (const c of [...cand].sort((a, b) => b.pri - a.pri || a.sec - b.sec)) {
    if (keep.some((k) => Math.abs(k.sec - c.sec) < 0.15)) continue;
    if (keep.filter((k) => Math.abs(k.sec - c.sec) < 1).length >= 2) continue;
    keep.push(c);
  }
  return keep.sort((a, b) => a.sec - b.sec).map((c) => ({at: Math.round(c.sec * fps), name: c.name, volume: c.volume}));
};
