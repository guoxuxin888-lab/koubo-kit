// CK61 慢动作跨过去：小人快步走来，到跟前进入慢动作、拖三层残影跨过目标，再快步走掉。
// 《什么道理都懂》2026-10-31 入库。t1 到跟前，t2 跨完；t1–t2 约 1.1–1.3 秒，对准口播里“跨过去”那几个字。
import React from 'react';
import {clamp01} from '../core/time';
import {figLerp, figWalk, FIG, FIG_GROUND, FIG_WHITE, FigPose, GlowMan} from './GlowFigure';

export const GhostStepOver: React.FC<{t: number; t1: number; t2: number; x: number; ground?: number; s?: number; color?: string; a?: number}> = ({t, t1, t2, x, ground = FIG_GROUND, s = 1.25, color = FIG_WHITE, a = 1}) => {
  const X0 = x - 110, X1 = x + 170;
  const xAt = (q: number) => (q < t1 ? X0 - (t1 - q) * 520 : q < t2 ? X0 + (X1 - X0) * clamp01((q - t1) / (t2 - t1)) : X1 + (q - t2) * 520);
  const poseOf = (q: number): {pose: FigPose; y: number} => {
    const nx = xAt(q);
    const l = nx > X0 && nx < X1 ? Math.sin((Math.PI * (nx - X0)) / (X1 - X0)) : 0;
    return {pose: figLerp(figWalk(q * 13, 1.25), FIG.step, l * 1.6), y: ground - l * 62};
  };
  const cur = poseOf(t);
  const slow = t > t1 - 0.1 && t < t2 + 0.1;
  return (
    <>
      {slow && [0.22, 0.44, 0.66].map((d, i) => {
        const g = poseOf(t - d);
        return <GlowMan key={i} pose={g.pose} x={xAt(t - d)} y={g.y} s={s} color={color} a={a * (0.26 - i * 0.07)} glow={0} />;
      })}
      <GlowMan pose={cur.pose} x={xAt(t)} y={cur.y} s={s} color={color} a={a} />
    </>
  );
};
