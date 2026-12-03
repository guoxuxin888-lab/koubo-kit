// CK08 巨数：金属字的大数字，滚动计数 + 扫光。可以压在人物旁，也可以独占画面。
// 竖版：默认放在胸前居中（x 540 / y 1060）。
import React from 'react';
import {useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {metal} from '../core/materials';
import {countText} from '../core/text';

export const BigNumber: React.FC<{
  value: number;
  from?: number;
  decimals?: number;
  prefix?: string;
  /** 紧跟数字的后缀，比如“+”“%” —— 数字滚完才出现 */
  tail?: string;
  unit?: string;
  label?: string;
  note?: string;
  noteAt?: number;
  at?: number;
  until?: number;
  countDur?: number;
  tone?: 'gold' | 'red' | 'cream';
  /** 数字中心点 */
  cx?: number;
  cy?: number;
  size?: number;
  /** 在数字背后压一层暗光，压在视频上时用 */
  scrim?: boolean;
}> = ({
  value,
  from = 0,
  decimals = 0,
  prefix = '',
  tail = '',
  unit = '',
  label,
  note,
  noteAt,
  at = 0,
  until = Infinity,
  countDur = 1.1,
  tone = 'gold',
  cx = 540,
  cy = 1060,
  size = 240,
  scrim = true,
}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  if (t < at) return null;
  const pop = springAt(t, at, fps, SPR.snappy);
  const out = prog(t, until, 0.35, E.in);
  if (out >= 1) return null;
  const tailP = springAt(t, at + countDur * 0.85, fps, SPR.bouncy);
  const sweep = prog(t, at + countDur * 0.6, 0.9, E.inOut);
  const accent = tone === 'red' ? C.red : C.yellow;
  return (
    <div style={{position: 'absolute', left: cx, top: cy, transform: 'translate(-50%, -50%)', opacity: (1 - out) * Math.min(1, pop * 1.6)}}>
      {scrim ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: size * 4.2,
            height: size * 2.6,
            transform: 'translate(-50%, -50%)',
            background: 'radial-gradient(ellipse at center, rgba(10,9,8,0.72) 0%, rgba(10,9,8,0.45) 40%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
      ) : null}
      <div style={{position: 'relative', textAlign: 'center', whiteSpace: 'nowrap'}}>
        {label ? (
          <div
            style={{
              display: 'inline-block',
              marginBottom: size * 0.06,
              padding: '8px 20px',
              borderRadius: 999,
              border: `1.5px solid ${rgba(accent, 0.6)}`,
              background: rgba(C.ink, 0.5),
              fontFamily: F.body,
              fontWeight: 800,
              fontSize: Math.max(24, size * 0.12),
              letterSpacing: '0.12em',
              color: C.cream,
              opacity: prog(t, at, 0.4),
            }}
          >
            {label}
          </div>
        ) : null}
        <div
          style={{
            position: 'relative',
            fontFamily: F.display,
            fontSize: size,
            lineHeight: 1,
            transform: `scale(${mix(1.35, 1, pop)})`,
            filter: pop < 0.98 ? `blur(${(1 - pop) * 10}px)` : undefined,
          }}
        >
          <span style={metal(tone)}>
            {prefix}
            {countText(t, {to: value, from, at, dur: countDur, decimals})}
          </span>
          {tail ? (
            <span style={{display: 'inline-block', width: `${Math.min(1, tailP) * 0.58}em`, textAlign: 'left'}}>
              <span style={{...metal(tone), display: 'inline-block', transform: `scale(${tailP}) translateY(${(1 - tailP) * -20}px)`}}>{tail}</span>
            </span>
          ) : null}
          {unit ? <span style={{...metal('cream'), fontSize: size * 0.32, marginLeft: size * 0.06}}>{unit}</span> : null}
          {/* 扫光 */}
          {sweep > 0 && sweep < 1 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(105deg, transparent ${sweep * 120 - 30}%, rgba(255,255,255,0.75) ${sweep * 120 - 18}%, transparent ${sweep * 120 - 6}%)`,
                mixBlendMode: 'overlay',
                WebkitMaskImage: 'linear-gradient(black, black)',
                pointerEvents: 'none',
              }}
            />
          ) : null}
        </div>
        {note ? (
          <div style={{marginTop: size * 0.08, fontFamily: F.body, fontWeight: 600, fontSize: Math.max(28, size * 0.13), color: rgba(C.cream, 0.86), opacity: prog(t, noteAt ?? at + 0.5, 0.5)}}>{note}</div>
        ) : null}
      </div>
    </div>
  );
};
