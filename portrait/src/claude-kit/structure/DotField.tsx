// CK19 变体“点阵巨数”（2026-11-09 从“小Lin说”M08 迪士尼 6:21、M11 手机回收 1:52–2:11、M12 AI 眼镜 3:14 吸收；颜色字体走品牌）。
// 一个很大的数（几百个人、几千天）用满屏小圆点表示：点阵从上往下一排排铺开，再在中间砸出一个数字框；
// 讲到其中一部分时，那部分点按顺序亮起来（从中间往外 / 从头往后）。
// 实测（逐帧 b2/D1 fD D2 D3）：上一张图 0.2 秒压暗淡掉（379.97–380.17），点阵从顶上往下铺，0.8 秒铺满（380.20–381.00），
//   铺开的那条边是虚的；铺满约 1 秒后中间出数字框（暗底 + 金边，小标题 + 大数字，382.0）；人物圆头像一直在右上。
//   M11 / M12 是方格：彩色格子一个个按顺序补上（192.0–193.0，约 0.1 秒一个），百分比淡淡地挂在上面。
// 作者 2026-11-09 定不硬切：人物 0.45 秒缩成右上头像（dotShots），数字框 0.2 秒从虚到实，不是一帧蹦出来。
// 字：数字框小标题 64、大数字 140，得意黑。点阵不写字。
// 场合：5 公里里几千户、一年 365 天里有多少天下雨、几百个会员里有多少回头——“总数很大，其中一部分”的量感。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, PACE, clamp01, mix, rgba, useSec} from '../core/time';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type DotStep = {
  at: number;
  /** 点亮多少个点、什么颜色、按什么顺序（center 从中间往外 / linear 从头往后），用多少秒亮完 */
  lit?: {count: number; color?: string; order?: 'center' | 'linear'; dur?: number} | null;
  /** 中间的数字框；null 收起 */
  callout?: {big: string; sub?: string; /** 小标题放在大数字下面（“5公里 / 的人”这种读法） */ below?: boolean} | null;
};

/** 点阵区域：左右各留 60，上沿 150（右上留给头像），下沿 1270（字幕带 1300 起） */
export const DOT_AREA = {x: 60, y: 150, w: W - 120, h: 1120} as const;
export const DOT_TRANS = 0.45;
export const dotAvatarBox = () => ({x: 800, y: 110, w: 220, h: 220});

type St = {lit: DotStep['lit']; litAt: number; callout: DotStep['callout']; calloutAt: number; prevCallout: DotStep['callout']};
const stateAt = (steps: DotStep[], t: number): St => {
  const s: St = {lit: null, litAt: -99, callout: null, calloutAt: -99, prevCallout: null};
  for (const st of steps) {
    if (t < st.at) break;
    if (st.lit !== undefined) {
      s.lit = st.lit;
      s.litAt = st.at;
    }
    if (st.callout !== undefined) {
      s.prevCallout = s.callout;
      s.callout = st.callout;
      s.calloutAt = st.at;
    }
  }
  return s;
};

export const DotField: React.FC<{
  steps: DotStep[];
  /** 列数（默认 24；行数按区域自动算） */
  cols?: number;
  /** 出现的时段：点阵 0.8 秒从上往下铺开；离开时 DOT_TRANS 秒淡掉 */
  windows: {at: number; until: number}[];
}> = ({steps, cols = 24, windows}) => {
  const t = useSec();
  const w = windows.find((x) => t >= x.at && t < x.until + DOT_TRANS);
  if (!w) return null;
  const outK = t >= w.until ? E.in(clamp01((t - w.until) / DOT_TRANS)) : 0;
  const s = stateAt(steps, t);
  const pitch = DOT_AREA.w / cols;
  const rows = Math.floor(DOT_AREA.h / pitch);
  const r = pitch * 0.34;
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  // 点亮顺序：每个点一个名次
  const n = cols * rows;
  const order = new Map<number, number>();
  if (s.lit) {
    const idx = Array.from({length: n}, (_, i) => i);
    if ((s.lit.order ?? 'center') === 'center') idx.sort((a, b) => Math.hypot((a % cols) - cx, Math.floor(a / cols) - cy) - Math.hypot((b % cols) - cx, Math.floor(b / cols) - cy));
    idx.forEach((v, k) => order.set(v, k));
  }
  const litCount = s.lit ? Math.min(s.lit.count, n) : 0;
  const litDur = s.lit?.dur ?? 1.2;
  const sweep = (t - w.at) / 0.8; // 0→1：铺到第几排
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const row = Math.floor(i / cols);
    const rowK = clamp01((sweep - row / rows) * rows / 3); // 边缘虚：往下 3 排渐变
    if (rowK <= 0) continue;
    const rank = order.get(i);
    const lit = rank !== undefined && rank < litCount ? E.out(clamp01((t - s.litAt - (rank / Math.max(1, litCount)) * litDur) / 0.15)) : 0;
    const col = s.lit?.color ?? C.red;
    dots.push(
      <circle key={i} cx={DOT_AREA.x + pitch * (c + 0.5)} cy={DOT_AREA.y + pitch * (row + 0.5)} r={r * (1 + 0.25 * lit)} fill={lit > 0 ? col : C.cream} fillOpacity={mix(0.55, 1, lit) * rowK} />,
    );
  }
  const callK = s.callout ? E.out(clamp01((t - s.calloutAt) / 0.2)) : 0;
  const prevK = s.prevCallout && t - s.calloutAt < 0.15 ? 1 - clamp01((t - s.calloutAt) / 0.15) : 0;
  const box = (c: NonNullable<DotStep['callout']>, k: number) => (
    <div style={{position: 'absolute', left: 0, right: 0, top: DOT_AREA.y + DOT_AREA.h / 2 - 150, display: 'flex', justifyContent: 'center', opacity: k, filter: k < 1 ? `blur(${(1 - k) * 12}px)` : undefined, transform: `scale(${mix(1.08, 1, k)})`}}>
      <div style={{padding: '22px 56px 26px', borderRadius: 22, background: rgba('#0E0D0B', 0.92), border: `3px solid ${rgba(C.yellow, 0.75)}`, boxShadow: '0 24px 60px rgba(0,0,0,0.6)', textAlign: 'center'}}>
        {c.sub && !c.below ? <div style={{fontFamily: F.smiley, fontSize: 64, color: rgba(C.cream, 0.85), lineHeight: 1.1}}>{c.sub}</div> : null}
        <div style={{fontFamily: F.smiley, fontSize: 140, color: C.yellow, lineHeight: 1.05, whiteSpace: 'nowrap'}}>{c.big}</div>
        {c.sub && c.below ? <div style={{fontFamily: F.smiley, fontSize: 64, color: rgba(C.cream, 0.85), lineHeight: 1.1}}>{c.sub}</div> : null}
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{background: C.stage, opacity: 1 - outK}}>
      <svg width={W} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {dots}
      </svg>
      {s.prevCallout && prevK > 0 ? box(s.prevCallout, prevK) : null}
      {s.callout ? box(s.callout, callK) : null}
    </AbsoluteFill>
  );
};

/** 人物镜头：进点阵时 0.45 秒缩成右上头像，离开时放大回满屏 */
export const dotShots = (windows: {at: number; until: number}[], zoom = 2.2): Shot[] => {
  const md = DOT_TRANS / PACE;
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const w of windows) {
    out.push({at: w.at, mode: 'circle', box: dotAvatarBox(), zoom, dur: w.at > 0 ? md : 0.001});
    if (Number.isFinite(w.until)) out.push({at: w.until, mode: 'full', dur: md});
  }
  return out;
};

/** 铺点阵一层气声 + 一串轻 tick；点亮：tick；数字框：ding（第一次）/ pop（换字） */
export const dotSfx = (steps: DotStep[], windows: {at: number; until: number}[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  for (const w of windows) {
    hits.push({at: f(w.at), name: 'whoosh-soft', volume: 0.2}, {at: f(w.at + 0.1), name: 'tick', volume: 0.14});
    if (Number.isFinite(w.until)) hits.push({at: f(w.until), name: 'whoosh-soft', volume: 0.18});
  }
  let first = true;
  for (const st of steps) {
    if (st.lit) hits.push({at: f(st.at), name: 'tick', volume: 0.18});
    if (st.callout) {
      hits.push({at: f(st.at), name: first ? 'ding' : 'pop', volume: 0.26});
      first = false;
    }
  }
  return hits;
};
