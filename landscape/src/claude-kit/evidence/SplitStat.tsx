// CK65 对半分屏 + 百分比：左右两个世界同时演，讲到哪边另一边压暗；数字数上去，底部光条一起长。
// 《什么道理都懂》2026-10-31 入库。数字只放真实数据，来源用 SourceCorner 挂在右下。
import React from 'react';
import {F} from '../core/tokens';
import {E, prog} from '../core/time';

/** 把 1920 宽的画面取中间一段放进半屏；a<1 压暗；shift 调取景 */
export const SplitHalf: React.FC<{side: 0 | 1; a?: number; shift?: number; children: React.ReactNode}> = ({side, a = 1, shift = -390, children}) => (
  <div style={{position: 'absolute', left: side * 960, top: 0, width: 960, height: 1080, overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: shift, top: 0, width: 1920, height: 1080}}>{children}</div>
    {a < 1 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: 1 - a}} />}
  </div>
);

export const SplitDivider: React.FC<{top?: number}> = ({top = 0}) => <div style={{position: 'absolute', left: 958, top, width: 4, bottom: 0, background: '#FFF8EC', boxShadow: '0 0 18px #FFF0D8'}} />;

export const SplitStat: React.FC<{t: number; at: number; pct: number; color: string; side: 0 | 1; font?: string; y?: number; barY?: number}> = ({t, at, pct, color, side, font = F.display, y = 300, barY = 830}) => {
  const q = E.out(prog(t, at, 0.7));
  return (
    <div style={{position: 'absolute', left: side * 960, top: 0, width: 960, height: 1080}}>
      <div style={{position: 'absolute', left: 40, right: 40, top: barY, height: 16, background: 'rgba(255,248,236,0.14)'}} />
      <div style={{position: 'absolute', left: 40, top: barY, height: 16, width: 880 * (pct / 100) * q, background: color, boxShadow: `0 0 22px ${color}`}} />
      <div style={{position: 'absolute', left: 0, width: 960, top: y, textAlign: 'center', fontFamily: font, fontWeight: 900, fontSize: 190, color, opacity: prog(t, at, 0.15), textShadow: '0 4px 30px rgba(0,0,0,0.8)'}}>{Math.round(pct * q)}%</div>
    </div>
  );
};
