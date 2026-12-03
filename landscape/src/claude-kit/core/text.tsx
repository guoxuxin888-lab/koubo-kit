// 文字动效：数字滚动、马克笔高亮、逐字升起、打字机。
import React from 'react';
import {C} from './tokens';
import {clamp01, E, prog, rgba} from './time';

// 数字滚动不跟 PACE 提速：数字要让人看清在涨。
const countP = (t: number, at: number, dur: number) => E.out(clamp01((t - at) / Math.max(dur, 1e-6)));

/** 数字从 from 滚到 to（秒为单位）。 */
export const countText = (
  t: number,
  {to, from = 0, at = 0, dur = 1.1, decimals = 0, sep = true}: {to: number; from?: number; at?: number; dur?: number; decimals?: number; sep?: boolean},
) => {
  const v = from + (to - from) * countP(t, at, dur);
  const s = v.toFixed(decimals);
  if (!sep) return s;
  const [i, d] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '');
};

/** 马克笔高亮：p 0→1 时从左往右刷出底色。 */
export const Marker: React.FC<{p: number; color?: string; children: React.ReactNode; style?: React.CSSProperties}> = ({
  p,
  color = C.yellow,
  children,
  style,
}) => (
  <span
    style={{
      backgroundImage: `linear-gradient(${rgba(color, 0.85)}, ${rgba(color, 0.85)})`,
      backgroundRepeat: 'no-repeat',
      backgroundPosition: '0 88%',
      backgroundSize: `${clamp01(p) * 100}% 46%`,
      padding: '0 2px',
      ...style,
    }}
  >
    {children}
  </span>
);

/** 逐字升起。中文按字、英文按词拆。 */
export const Rise: React.FC<{text: string; t: number; at: number; per?: number; dur?: number; style?: React.CSSProperties; charStyle?: React.CSSProperties}> = ({
  text,
  t,
  at,
  per = 0.035,
  dur = 0.5,
  style,
  charStyle,
}) => {
  const parts = Array.from(text.matchAll(/[A-Za-z0-9%.,+\-]+|\s|./g)).map((m) => m[0]);
  return (
    <span style={{display: 'inline-block', whiteSpace: 'pre', ...style}}>
      {parts.map((ch, i) => {
        const p = prog(t, at + i * per, dur, E.out);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: p,
              transform: `translateY(${(1 - p) * 0.45}em)`,
              filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined,
              ...charStyle,
            }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
};

/** 打字机：按秒出字，带光标。 */
export const TypeOn: React.FC<{text: string; t: number; at: number; cps?: number; caret?: boolean; style?: React.CSSProperties}> = ({
  text,
  t,
  at,
  cps = 14,
  caret = true,
  style,
}) => {
  const chars = Array.from(text);
  const n = Math.max(0, Math.min(chars.length, Math.floor((t - at) * cps)));
  const typing = t >= at && n < chars.length;
  const blink = Math.floor(t * 2.2) % 2 === 0;
  return (
    <span style={{whiteSpace: 'pre-wrap', ...style}}>
      {chars.slice(0, n).join('')}
      {caret && t >= at && (typing || blink) ? <span style={{opacity: 0.85}}>▍</span> : null}
    </span>
  );
};
