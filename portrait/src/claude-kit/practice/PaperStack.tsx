// CK21 稿纸堆：一页一页往下落、越堆越高，页角写着这页装了什么；计数器跟着涨。
// 堆太高时会晃（wobble）；最后可以扇形摊开（fanAt）或者整堆被划掉（crossAt）。
// 适合“越加越多”“十几页”“改了 N 稿”。
import React from 'react';
import {useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {noiseLayer, tight} from '../core/materials';

export type Sheet = {at: number; label?: string};

const P = {w: 440, h: 560};

const Lines: React.FC<{seed: number}> = ({seed}) => (
  <div style={{position: 'absolute', left: 40, right: 40, top: 110}}>
    {Array.from({length: 11}).map((_, i) => (
      <div key={i} style={{height: 12, marginBottom: 20, borderRadius: 6, width: `${60 + ((seed * 37 + i * 23) % 40)}%`, background: rgba(C.ink, 0.1)}} />
    ))}
  </div>
);

export const PaperStack: React.FC<{
  sheets: Sheet[];
  /** 计数器：数到这里时显示 “+” */
  plusAfter?: number;
  counterLabel?: string;
  wobbleAt?: number;
  fanAt?: number;
  crossAt?: number;
  crossText?: string;
  until?: number;
  cx?: number;
  baseY?: number;
}> = ({sheets, plusAfter, counterLabel = '页', wobbleAt = Infinity, fanAt = Infinity, crossAt = Infinity, crossText = '还是 AI 味', until = Infinity, cx = 540, baseY = 1200}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const out = prog(t, until, 0.4, E.in);
  if (out >= 1 || !sheets.length || t < sheets[0].at - 0.5) return null;
  const landed = sheets.filter((s) => t >= s.at + 0.35).length;
  const fan = prog(t, fanAt, 0.9, E.inOut);
  const wob = t > wobbleAt ? Math.sin((t - wobbleAt) * 7) * 2.2 * Math.exp(-(t - wobbleAt) * 0.6) * (1 - fan) : 0;
  const n = sheets.length;
  const cross = springAt(t, crossAt, fps, SPR.bouncy);
  const counterP = prog(t, sheets[0].at, 0.4);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out}}>
      {/* 地面阴影 */}
      <div style={{position: 'absolute', left: cx - P.w * 0.7, top: baseY - 30, width: P.w * 1.4, height: 70, borderRadius: '50%', background: 'rgba(0,0,0,0.5)', filter: 'blur(18px)'}} />
      <div style={{position: 'absolute', left: cx, top: baseY, transform: `rotate(${wob}deg)`, transformOrigin: '50% 100%'}}>
        {sheets.map((s, i) => {
          const fall = springAt(t, s.at, fps, {damping: 16, stiffness: 140, mass: 1});
          if (fall <= 0.001) return null;
          const stackY = -i * 9;
          const jitR = ((i * 53) % 9) - 4;
          const jitX = ((i * 31) % 15) - 7;
          // 扇形摊开
          const fanAngle = (i - (n - 1) / 2) * (70 / Math.max(1, n - 1));
          const fanX = (i - (n - 1) / 2) * 44;
          const x = mix(jitX, fanX, fan);
          const y = mix(stackY, -Math.abs(fanAngle) * 1.6 - 40, fan);
          const r = mix(jitR, fanAngle, fan);
          const top = i === landed - 1 || (fan > 0 && i === n - 1);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: -P.w / 2 + x,
                top: -P.h + y - (1 - fall) * 700,
                width: P.w,
                height: P.h,
                transformOrigin: '50% 100%',
                transform: `rotate(${r + (1 - fall) * (i % 2 ? 18 : -14)}deg)`,
                borderRadius: 8,
                background: `linear-gradient(180deg, #FFFFFF 0%, ${C.paper} 100%)`,
                boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
                opacity: Math.min(1, fall * 2),
                overflow: 'hidden',
              }}
            >
              <div style={noiseLayer(0.1)} />
              <div style={{position: 'absolute', left: 40, top: 40, right: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <div style={{fontFamily: F.display, fontSize: 40, color: C.ink, opacity: top ? 1 : 0.85}}>{s.label ? tight(s.label) : ''}</div>
                <div style={{fontFamily: F.mono, fontSize: 20, color: rgba(C.ink, 0.45)}}>P.{i + 1}</div>
              </div>
              <Lines seed={i} />
            </div>
          );
        })}
        {cross > 0.001 ? (
          <div style={{position: 'absolute', left: -P.w * 0.62, top: -P.h * 0.75, width: P.w * 1.24, transform: `rotate(-10deg) scale(${cross})`, textAlign: 'center'}}>
            <div style={{display: 'inline-block', padding: '12px 30px', border: `7px solid ${C.red}`, borderRadius: 18, color: C.red, background: rgba(C.cream, 0.94), fontFamily: F.display, fontSize: 64, whiteSpace: 'nowrap', boxShadow: '0 16px 40px rgba(0,0,0,0.45)'}}>{tight(crossText)}</div>
          </div>
        ) : null}
      </div>
      {/* 计数器 */}
      <div style={{position: 'absolute', left: cx + P.w / 2 + 30, top: baseY - P.h - 40, opacity: counterP, whiteSpace: 'nowrap'}}>
        <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 22, letterSpacing: '0.2em', color: rgba(C.cream, 0.6)}}>提示词</div>
        <div style={{fontFamily: F.display, fontSize: 130, lineHeight: 1, color: C.yellow, textShadow: '0 10px 30px rgba(0,0,0,0.5)'}}>
          {landed}
          {plusAfter && landed >= plusAfter ? <span style={{fontSize: 90}}>+</span> : null}
          <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 34, marginLeft: 8, color: C.cream}}>{counterLabel}</span>
        </div>
      </div>
    </div>
  );
};
