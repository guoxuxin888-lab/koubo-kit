// CK68 条屏依次打开：一排竖幅像折页一样一条条翻开，每半拍一条；可整体甩走。
// 《齐白石三幅画》2026-11-01 入库。适合“一组作品 / 几个阶段 / 十二个月”，放真实图。
import React from 'react';
import {Img} from 'remotion';
import {clamp01, E} from '../core/time';

export const ScreenFold: React.FC<{t: number; items: string[]; at: number; step: number; awayAt?: number; w?: number; h?: number; gap?: number; x?: number; y?: number; backing?: string; shadow?: string}> = ({t, items, at, step, awayAt = 1e9, w = 152, h = 582, gap = 6, x = 15, y = 118, backing = '#EDE7D8', shadow = '30,4,0'}) => (
  <>
    {items.map((src, i) => {
      const open = E.out(clamp01((t - (at + i * step)) / 0.3));
      const away = E.in(clamp01((t - (awayAt + i * 0.012)) / 0.38));
      if (open <= 0) return null;
      return (
        <div key={i} style={{position: 'absolute', left: x + i * (w + gap), top: y, width: w, height: h, transformOrigin: '0 50%', transform: `translateY(${-1250 * away}px) rotate(${-7 * away}deg) perspective(1500px) rotateY(${(1 - open) * -96}deg)`, boxShadow: `10px 16px 30px rgba(${shadow},${0.55 * open})`, background: backing}}>
          <Img src={src} style={{position: 'absolute', inset: 0, width: w, height: h}} />
        </div>
      );
    })}
  </>
);
