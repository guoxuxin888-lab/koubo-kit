// CK62 安静字幕块：逐字模糊渐显，一句句叠成一块放在画面空处，说完整块虚掉；最后一句可加粗当落点。配角标 SourceCorner（左上章节名、右下斜体出处）。
// 《什么道理都懂》2026-10-31 入库。字体默认品牌字幕字，片子要换传 font。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {F} from '../core/tokens';
import {clamp01} from '../core/time';

export type BlurRow = {text: string; from: number; to: number; color?: string; big?: boolean};
export type BlurBlockData = {rows: BlurRow[]; end: number; top: number; left?: number; width?: number; size?: number; ink?: boolean};
export const blurRow = (text: string, from: number, to: number, o: Partial<BlurRow> = {}): BlurRow => ({text, from, to, ...o});

/** ink=true 是纸面上的深色字 */
export const BlurBlock: React.FC<{b: BlurBlockData; t: number; font?: string; light?: string; dark?: string}> = ({b, t, font = F.caption, light = '#F4EEE4', dark = '#2B241E'}) => {
  if (t < b.rows[0].from - 0.1 || t > b.end + 0.5) return null;
  const out = clamp01((t - b.end) / 0.45);
  const size = b.size ?? 54;
  return (
    <div style={{position: 'absolute', left: b.left ?? 0, top: b.top, width: b.width ?? 1920, textAlign: 'center', opacity: 1 - out, filter: out > 0 ? `blur(${out * 10}px)` : undefined}}>
      {b.rows.map((r, i) => {
        const chars = Array.from(r.text);
        const span = Math.max(0.3, (r.to - r.from) * 0.8);
        return (
          <div key={i} style={{fontFamily: font, fontWeight: r.big ? 900 : 600, fontSize: r.big ? size * 1.4 : size, lineHeight: 1.42, letterSpacing: 3, color: r.color ?? (b.ink ? dark : light), textShadow: b.ink ? undefined : '0 2px 14px rgba(0,0,0,0.75)'}}>
            {chars.map((c, j) => {
              const q = clamp01((t - (r.from + (j / chars.length) * span)) / 0.28);
              return <span key={j} style={{opacity: q, filter: q < 1 ? `blur(${(1 - q) * 9}px)` : undefined}}>{c}</span>;
            })}
          </div>
        );
      })}
    </div>
  );
};

/** source 只写真实出处，没有就不传 */
export const SourceCorner: React.FC<{label?: string; source?: string; a?: number; font?: string}> = ({label, source, a = 1, font = F.caption}) => (
  <AbsoluteFill style={{opacity: a}}>
    {label && <div style={{position: 'absolute', left: 72, top: 48, fontFamily: font, fontWeight: 800, fontSize: 34, letterSpacing: 4, color: 'rgba(244,238,228,0.82)'}}>{label}</div>}
    {source && <div style={{position: 'absolute', right: 72, bottom: 48, fontFamily: font, fontStyle: 'italic', fontSize: 26, color: 'rgba(244,238,228,0.55)'}}>{source}</div>}
  </AbsoluteFill>
);
