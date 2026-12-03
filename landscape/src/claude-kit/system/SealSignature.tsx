// CK70 落款落印：大字逐字模糊显影，小字跟上，卡重拍盖一枚印，整块轻轻一震。
// 《齐白石三幅画》2026-11-01 入库。片尾署名、人物名、章节收束。印用真实素材，没有就不盖，不要编印文。
import React from 'react';
import {Img} from 'remotion';
import {F} from '../core/tokens';
import {clamp01, prog} from '../core/time';

export const SealSignature: React.FC<{t: number; at: number; stampAt: number; name: string; sub?: string; seal?: string; x?: number; y?: number; size?: number; font?: string; color?: string; subColor?: string; sealX?: number; sealY?: number; sealBack?: string}> = ({t, at, stampAt, name, sub, seal, x = 1040, y = 92, size = 172, font = F.display, color = '#F7F0E2', subColor = 'rgba(247,240,226,0.9)', sealX = 1648, sealY = 118, sealBack = '#F4EDDD'}) => {
  const chars = Array.from(name);
  const q = clamp01((t - stampAt) / 0.16);
  const shake = t >= stampAt && t < stampAt + 0.2 ? Math.sin((t - stampAt) * 90) * (1 - (t - stampAt) / 0.2) * 5 : 0;
  return (
    <div style={{transform: `translateY(${shake}px)`}}>
      <div style={{position: 'absolute', left: x, top: y, fontFamily: font, fontWeight: 900, fontSize: size, letterSpacing: 26, lineHeight: 1, color, textShadow: '0 4px 20px rgba(40,4,0,0.5)'}}>
        {chars.map((c, i) => {
          const a = clamp01((t - (at + i * 0.28)) / 0.34);
          return <span key={i} style={{opacity: a, filter: a < 1 ? `blur(${(1 - a) * 14}px)` : undefined}}>{c}</span>;
        })}
      </div>
      {sub && <div style={{position: 'absolute', left: x + 8, top: y + 190, fontFamily: font, fontWeight: 700, fontSize: 42, letterSpacing: 6, color: subColor, opacity: prog(t, at + 0.8, 0.4)}}>{sub}</div>}
      {seal && q > 0 && (
        <div style={{position: 'absolute', left: sealX, top: sealY, width: 128, height: 122, background: sealBack, transform: `scale(${1.7 + (1 - 1.7) * q}) rotate(-2deg)`, opacity: q, boxShadow: '4px 6px 14px rgba(40,4,0,0.45)'}}>
          <Img src={seal} style={{position: 'absolute', left: 4, top: 4, width: 120, height: 114, mixBlendMode: 'multiply'}} />
        </div>
      )}
    </div>
  );
};
