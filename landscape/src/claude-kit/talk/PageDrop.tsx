// CK64 从纸上落到现实：小窗书页里躺着的人飞出来，边飞边变大、变姿势，落到路上闪一下。“稿子里的人，出现在了路上”。
// 《什么道理都懂》2026-10-31 入库。MiniPage 也能单独用：讲现实时在角落放一页“原来的故事”作对照。
import React from 'react';
import {C} from '../core/tokens';
import {clamp01, E} from '../core/time';
import {FIG, figLerp, figWalk, FIG_GROUND, FigPose, GlowHalo, GlowMan} from './GlowFigure';
import {PAGE_INK, PAGE_PAPER} from './BookDive';

const mix01 = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);

/** passer 传数字时，有个墨线小人从书页后方走过（0→5 走完） */
export const MiniPage: React.FC<{x: number; y: number; w: number; h: number; a?: number; passer?: number; hideLie?: boolean; color?: string}> = ({x, y, w, h, a = 1, passer, hideLie, color = C.red}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: PAGE_PAPER, opacity: a, overflow: 'hidden', boxShadow: '0 16px 60px rgba(0,0,0,0.7)'}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: h * 0.76, height: 3, background: PAGE_INK}} />
    {!hideLie && <GlowMan pose={FIG.lie} x={w * 0.42} y={h * 0.76} s={(w / 560) * 0.9} color={color} glow={0} />}
    {passer !== undefined && <GlowMan pose={figWalk(passer * 7)} x={w * 0.2 + passer * w * 0.2} y={h * 0.5} s={(w / 560) * 0.62} color={PAGE_INK} glow={0} />}
  </div>
);

export const PageDrop: React.FC<{
  t: number;
  /** 书页小窗出现 */
  pageAt: number;
  /** 开始飞（dur 秒落地） */
  at: number;
  dur?: number;
  page: {x: number; y: number; w: number; h: number};
  /** 落点和姿势 */
  toX: number;
  ground?: number;
  toPose?: FigPose;
  toS?: number;
  fromS?: number;
  color?: string;
}> = ({t, pageAt, at, dur = 0.8, page, toX, ground = FIG_GROUND, toPose = FIG.crouch, toS = 1.25, fromS, color = C.red}) => {
  const q = clamp01((t - at) / dur);
  const sx = Math.round(page.x + page.w * 0.42), sy = Math.round(page.y + page.h * 0.76);
  const s0 = fromS ?? (page.w / 560) * 0.9;
  return (
    <>
      {t > pageAt && <MiniPage {...page} a={E.out(clamp01((t - pageAt) / 0.4))} hideLie={q > 0} color={color} />}
      {q > 0 && q < 1 && <GlowMan pose={figLerp(FIG.lie, toPose, q)} x={mix01(sx, toX, E.inOut(q))} y={mix01(sy, ground, E.in(q))} s={mix01(s0, toS, q)} color={color} />}
      {q >= 1 && t < at + dur + 0.4 && <GlowHalo x={toX} a={(1 - (t - at - dur) / 0.4) * 0.9} color={color} ground={ground} />}
    </>
  );
};
