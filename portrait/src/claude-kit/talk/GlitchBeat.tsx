// CK10 彩条梗：2–6 帧的电视彩条 + 扫描线，接一句压在画面上的大字吐槽。用来打断节奏、制造笑点。
import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, F} from '../core/tokens';
import {E, mix, prog, useSec} from '../core/time';
import {noiseLayer, tight} from '../core/materials';

const TOP = ['#C0C0C0', '#C0C000', '#00C0C0', '#00C000', '#C000C0', '#C00000', '#0000C0'];
const MID = ['#0000C0', '#131313', '#C000C0', '#131313', '#00C0C0', '#131313', '#C0C0C0'];

export const ColorBars: React.FC<{seed: number}> = ({seed}) => (
  <AbsoluteFill>
    {[0, 1, 2].map((band) => {
      const off = (random(`cb${seed}-${band}`) - 0.5) * 120;
      const colors = band === 1 ? MID : TOP;
      const top = band === 0 ? 0 : band === 1 ? 67 : 75;
      const h = band === 0 ? 67 : band === 1 ? 8 : 25;
      return (
        <div key={band} style={{position: 'absolute', left: off, right: -off, top: `${top}%`, height: `${h}%`, display: 'flex'}}>
          {(band === 2 ? ['#00214C', '#FFFFFF', '#32006A', '#131313', '#090909', '#1D1D1D', '#131313'] : colors).map((c, i) => (
            <div key={i} style={{flex: 1, background: c}} />
          ))}
        </div>
      );
    })}
    <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 2px, transparent 2px 5px)'}} />
    <div style={noiseLayer(0.35)} />
  </AbsoluteFill>
);

export const GlitchBeat: React.FC<{
  at: number;
  /** 彩条持续秒数（默认 4 帧） */
  bars?: number;
  /** 吐槽大字（可选） */
  text?: string;
  textHold?: number;
  textColor?: string;
  /** 大字位置：中心点 */
  cx?: number;
  cy?: number;
  /** 大字砸进来时的起始放大倍数；人物在旁边时调小，免得进场一瞬间扫过脸 */
  enterScale?: number;
}> = ({at, bars = 4 / 30, text, textHold = 1.4, textColor = C.yellow, cx = 540, cy = 1080, enterScale = 1.8}) => {
  const t = useSec() - at;
  if (t < 0) return null;
  const inBars = t < bars;
  const after = t - bars;
  const scan = inBars ? 0 : Math.max(0, 1 - after / 0.25);
  const showText = text && !inBars && after < textHold;
  const tp = showText ? prog(after, 0, 0.18, E.back) : 0;
  const tout = showText ? prog(after, textHold - 0.2, 0.2, E.in) : 1;
  const shake = showText && after < 0.35 ? (random(`gs${Math.floor(after * 30)}`) - 0.5) * 14 : 0;
  if (!inBars && scan <= 0 && !showText) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {inBars ? <ColorBars seed={Math.floor(t * 30)} /> : null}
      {scan > 0 ? (
        <AbsoluteFill
          style={{
            opacity: scan,
            backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.10) 0 1px, transparent 1px 4px)',
            boxShadow: 'inset 0 0 160px rgba(0,0,0,0.6)',
          }}
        />
      ) : null}
      {showText ? (
        <div
          style={{
            position: 'absolute',
            left: cx,
            top: cy,
            transform: `translate(-50%, -50%) translate(${shake}px, ${-shake * 0.6}px) scale(${mix(enterScale, 1, tp)}) rotate(-4deg)`,
            opacity: Math.min(1, tp * 2) * (1 - tout),
            fontFamily: F.display,
            fontSize: 150,
            lineHeight: 1,
            color: textColor,
            WebkitTextStroke: `10px ${C.ink}`,
            paintOrder: 'stroke fill',
            textShadow: '0 16px 40px rgba(0,0,0,0.55)',
            whiteSpace: 'nowrap',
          }}
        >
          {tight(text)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
