// CK63 翻书钻进去：暗场里书翻开 → 推进书页铺满全屏，故事在纸上演 → 退回书 → 书缩到角落。
// 《什么道理都懂》2026-10-31 入库。world 是全屏的纸面世界（用 glow=0 的 GlowMan 画墨线小人）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {F} from '../core/tokens';
import {clamp01, E} from '../core/time';

export const PAGE_PAPER = '#EFE7D8';
export const PAGE_INK = '#2B241E';

export const BookDive: React.FC<{
  t: number;
  /** 开始翻开（0.7 秒翻完） */
  openAt: number;
  /** 开始往书页里推（0.75 秒） */
  intoAt: number;
  /** 开始退回书（0.75 秒） */
  backAt: number;
  /** 书缩到右下角（1 秒），不传就不缩 */
  shrinkAt?: number;
  title: string;
  sub?: string;
  world: React.ReactNode;
  /** 退回后右页上显示的东西 */
  rightPage?: React.ReactNode;
  font?: string;
  background?: string;
}> = ({t, openAt, intoAt, backAt, shrinkAt = 1e9, title, sub, world, rightPage, font = F.body, background = '#0B0A0A'}) => {
  const open = E.inOut(clamp01((t - openAt) / 0.7));
  const z = E.inOut(clamp01((t - intoAt) / 0.75)) * (1 - E.inOut(clamp01((t - backAt) / 0.75)));
  const shrink = E.inOut(clamp01((t - shrinkAt) / 1));
  return (
    <AbsoluteFill style={{background}}>
      <div style={{position: 'absolute', left: 960, top: 480, transform: `translate(${-z * 2100 - shrink * 700}px, ${shrink * 240}px) scale(${(1 + z * 3.2) * (1 - shrink * 0.9)})`, transformOrigin: '0 0'}}>
        <div style={{position: 'absolute', left: -560, top: -340, width: 560, height: 680, background: PAGE_PAPER, transformOrigin: '100% 50%', transform: `perspective(2400px) rotateY(${(1 - open) * 86}deg)`, boxShadow: 'inset -40px 0 50px rgba(70,50,30,0.24)', padding: 60, boxSizing: 'border-box', color: PAGE_INK}}>
          <div style={{fontFamily: font, fontSize: 68, fontWeight: 900}}>{title}</div>
          {sub && <div style={{fontFamily: font, fontSize: 28, marginTop: 16, fontStyle: 'italic'}}>{sub}</div>}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} style={{height: 9, marginTop: i ? 24 : 72, background: '#B9AF9D', width: i === 7 ? '50%' : '100%'}} />)}
        </div>
        <div style={{position: 'absolute', left: 0, top: -340, width: 560, height: 680, background: PAGE_PAPER, boxShadow: 'inset 40px 0 50px rgba(70,50,30,0.2)', overflow: 'hidden'}}>
          {t > backAt && rightPage}
        </div>
      </div>
      <AbsoluteFill style={{opacity: clamp01((z - 0.55) / 0.45)}}>{world}</AbsoluteFill>
    </AbsoluteFill>
  );
};
