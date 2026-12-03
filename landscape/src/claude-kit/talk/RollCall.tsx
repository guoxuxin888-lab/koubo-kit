// CK09 点名快切：一串名字（工具名、人名、关键词）依次冲向镜头，带色差和圆环隧道，最后停在一句总结上。
// 只用文字，不仿制任何品牌标志。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, clamp01, mix, prog, rgba, useSec} from '../core/time';
import {RingTunnel, StageBase} from '../core/backdrop';
import {noiseLayer, tight} from '../core/materials';

const Split: React.FC<{text: string; size: number; d: number; blur: number; color?: string; font?: string}> = ({text, size, d, blur, color = C.cream, font = F.display}) => {
  const base: React.CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: '50%',
    fontFamily: font,
    fontSize: size,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
    mixBlendMode: 'screen',
  };
  return (
    <>
      <div style={{...base, color: '#FF3B30', transform: `translate(calc(-50% - ${d}px), -50%)`}}>{text}</div>
      <div style={{...base, color: '#22E6FF', transform: `translate(calc(-50% + ${d}px), -50%)`}}>{text}</div>
      <div style={{...base, color, transform: 'translate(-50%, -50%)', mixBlendMode: 'normal', opacity: 0.92}}>{text}</div>
    </>
  );
};

export const RollCall: React.FC<{
  names: string[];
  at?: number;
  per?: number;
  final?: {zh: string; en?: string; hold?: number};
  accent?: string;
}> = ({names, at = 0, per = 0.32, final, accent = C.yellow}) => {
  const t = useSec() - at;
  const total = names.length * per + (final ? final.hold ?? 1.6 : 0);
  if (t < 0 || t > total) return null;
  const i = Math.min(names.length - 1, Math.floor(t / per));
  const inNames = t < names.length * per;
  const p = inNames ? (t - i * per) / per : 1;
  const flash = inNames ? Math.max(0, 1 - (t - i * per) / 0.07) : Math.max(0, 1 - (t - names.length * per) / 0.12);
  const fin = final ? prog(t, names.length * per, 0.55, E.out) : 0;
  const speed = inNames ? 1.4 : mix(1.4, 0.15, fin);
  // 每个名字：由远及近，冲过镜头
  const scale = mix(0.35, 2.1, E.in(p) * 0.7 + p * 0.3);
  const op = clamp01(p / 0.18) * clamp01((1 - p) / 0.22);
  const d = 4 + 26 * p;
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <StageBase accent={C.red} />
      <AbsoluteFill style={{mixBlendMode: 'screen', transform: `translateX(-5px) scale(${1 + 0.04 * Math.sin(t * 20)})`}}>
        <RingTunnel t={t * speed * 3} color="#FF3B30" speed={0.5} intensity={0.8} />
      </AbsoluteFill>
      <AbsoluteFill style={{mixBlendMode: 'screen', transform: 'translateX(5px)'}}>
        <RingTunnel t={t * speed * 3} color="#22E6FF" speed={0.5} intensity={0.8} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, ${rgba(accent, 0.18)} 0%, transparent 45%)`}} />
      {inNames ? (
        <div style={{position: 'absolute', left: W / 2, top: H / 2, transform: `scale(${scale})`, opacity: op}}>
          <Split text={names[i]} size={150} d={d} blur={Math.abs(p - 0.5) * 8} />
        </div>
      ) : null}
      {final && !inNames ? (
        <div style={{position: 'absolute', left: W / 2, top: H / 2 - 30, transform: `scale(${mix(1.7, 1, fin)})`, opacity: fin}}>
          <Split text={tight(final.zh)} size={140} d={(1 - fin) * 30} blur={(1 - fin) * 6} color={C.cream} />
          {final.en ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 110,
                transform: 'translateX(-50%)',
                fontFamily: F.body,
                fontWeight: 700,
                fontSize: 30,
                letterSpacing: '0.42em',
                color: rgba(C.cream, 0.66),
                whiteSpace: 'nowrap',
              }}
            >
              {final.en.toUpperCase()}
            </div>
          ) : null}
        </div>
      ) : null}
      <AbsoluteFill style={{background: '#FFF8EF', opacity: flash * 0.22}} />
      <div style={noiseLayer(0.14)} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 65% at 50% 50%, transparent 50%, rgba(0,0,0,0.75) 100%)'}} />
    </AbsoluteFill>
  );
};
