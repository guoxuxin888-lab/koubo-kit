// CK67 连续后退揭示：特写其实是一幅作品的一小块，镜头一路退到整幅作品挂在墙上。代替硬切，两个画面有空间关系。
// 《齐白石三幅画》2026-11-01 入库。world 按“最终画面”的坐标摆；rect 是开场特写在 world 里的位置。AI 视频自带运镜要先抵消，运镜全归这里。
import React from 'react';
import {AbsoluteFill} from 'remotion';

export const pullRevealScale = (rectW: number, p: number) => Math.pow(1920 / rectW, 1 - p);

/** p：0 特写 → 1 全景（自己算缓动）。offsetX：特写时画面额外平移，用来给别的元素让位 */
export const PullReveal: React.FC<{p: number; rect: {x: number; y: number; w: number}; offsetX?: number; children: React.ReactNode}> = ({p, rect, offsetX = 0, children}) => {
  const S0 = 1920 / rect.w;
  const cx = (-S0 * rect.x - offsetX) / (1 - S0), cy = (-S0 * rect.y) / (1 - S0);
  return <AbsoluteFill style={{transformOrigin: `${cx}px ${cy}px`, transform: `scale(${pullRevealScale(rect.w, p)})`}}>{children}</AbsoluteFill>;
};
