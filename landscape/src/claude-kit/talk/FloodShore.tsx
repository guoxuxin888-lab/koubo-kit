// CK69 水漫转场 + 落笔生长：一片带毛边的纸色从下方漫上来盖住画面，留出一条岸线；InkGrow 让下一幕从一个点（笔尖）往外长出来，InkTouch 是落点墨晕。
// 《齐白石三幅画》2026-11-01 入库。人物要站在这片纸上，用同样的 p 一起升上来，前后才有因果。
import React from 'react';
import {clamp01, E} from '../core/time';

export const floodProgress = (t: number, at: number, dur = 0.6) => E.out(clamp01((t - at) / dur));

export const FloodShore: React.FC<{t: number; at: number; shore: string; color: string; rise?: number; dur?: number; id?: string}> = ({t, at, shore, color, rise = 960, dur = 0.6, id = 'frag'}) => {
  const p = floodProgress(t, at, dur);
  if (p <= 0) return null;
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency={0.03} numOctaves={3} seed={9} />
          <feDisplacementMap in="SourceGraphic" scale={14} />
        </filter>
      </defs>
      <g transform={`translate(0 ${(1 - p) * rise})`} filter={`url(#${id})`}><path d={shore} fill={color} /></g>
    </svg>
  );
};

/** 子内容以 (x,y) 为圆心显现 */
export const InkGrow: React.FC<{t: number; at: number; x: number; y: number; dur?: number; max?: number; children: React.ReactNode}> = ({t, at, x, y, dur = 1.7, max = 1500, children}) => {
  const r = E.inOut(clamp01((t - at) / dur)) * max + 60;
  return <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `radial-gradient(circle at ${x}px ${y}px, #000 ${r * 0.8}px, transparent ${r}px)`}}>{children}</div>;
};

export const InkTouch: React.FC<{t: number; at: number; x: number; y: number; size?: number}> = ({t, at, x, y, size = 340}) => {
  const d = t - at;
  if (d < 0 || d > 0.9) return null;
  const q = E.out(d / 0.9);
  return <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: '50%', mixBlendMode: 'multiply', transform: `scale(${0.2 + q})`, opacity: (1 - q) * 0.75, background: 'radial-gradient(circle, rgba(30,27,24,0.85), rgba(30,27,24,0.25) 45%, rgba(30,27,24,0) 70%)'}} />;
};
