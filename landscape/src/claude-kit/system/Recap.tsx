// CK34 片尾回顾：有机色块背景上，把片中几张关键画面一张张回放（每张 1–2 秒放大居中，然后缩进底部一排），
// 最后“谢谢观看”逐字弹跳（参考 V05/V06/V10/V11/V21 同一套片尾）。不放卡通形象，主播用真人小窗。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useVideoConfig} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {noiseLayer, tight} from '../core/materials';

export type RecapShot = {src: string; label: string};

const Blob: React.FC<{x: number; y: number; r: number; color: string; t: number; seed: number}> = ({x, y, r, color, t, seed}) => {
  const pts = Array.from({length: 8}).map((_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const rr = r * (0.82 + 0.18 * Math.sin(t * 0.6 + seed + i * 1.7));
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
  });
  const d = pts.map((p, i) => {
    const n = pts[(i + 1) % pts.length];
    const mx = (p[0] + n[0]) / 2;
    const my = (p[1] + n[1]) / 2;
    return `${i === 0 ? `M ${mx} ${my}` : ''} Q ${n[0]} ${n[1]} ${(n[0] + pts[(i + 2) % pts.length][0]) / 2} ${(n[1] + pts[(i + 2) % pts.length][1]) / 2}`;
  });
  return <path d={d.join(' ')} fill={color} />;
};

export const Recap: React.FC<{shots: RecapShot[]; per?: number; thanks?: string; at?: number}> = ({shots, per = 1.4, thanks = '谢谢观看', at = 0}) => {
  const t = useSec() - at;
  const {fps} = useVideoConfig();
  const n = shots.length;
  const thumbW = Math.min(300, (W - 200) / n - 20);
  const thumbH = (thumbW * 9) / 16;
  const rowY = H - thumbH - 120;
  const endAt = n * per + 0.3;
  return (
    <AbsoluteFill style={{background: '#E9EEE8', overflow: 'hidden'}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <Blob x={260} y={180} r={300} color="#9CC9A7" t={t} seed={1} />
        <Blob x={1700} y={160} r={260} color="#2F3E4E" t={t} seed={2} />
        <Blob x={1500} y={980} r={360} color="#9CC9A7" t={t} seed={3} />
        <Blob x={180} y={960} r={280} color="#2F3E4E" t={t} seed={4} />
        <Blob x={980} y={560} r={180} color={rgba(C.yellow, 0.35)} t={t} seed={5} />
      </svg>
      <div style={noiseLayer(0.12)} />
      {shots.map((s, i) => {
        const s0 = i * per;
        const big = prog(t, s0, 0.5, E.out);
        const toRow = prog(t, s0 + per - 0.25, 0.6, E.inOut);
        if (big <= 0) return null;
        const bigW = 1100;
        const bigH = (bigW * 9) / 16;
        const fx = (W - bigW) / 2;
        const fy = 120;
        const rx = 100 + i * (thumbW + 20) + ((W - 200) - n * (thumbW + 20)) / 2;
        const x = mix(fx, rx, toRow);
        const y = mix(fy, rowY, toRow);
        const w = mix(bigW, thumbW, toRow);
        const h = mix(bigH, thumbH, toRow);
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: big, transform: `rotate(${mix(0, (i % 2 ? 2 : -2), toRow)}deg) scale(${mix(0.9, 1, big)})`}}>
            <div style={{width: '100%', height: '100%', borderRadius: mix(20, 10, toRow), overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.35)', border: `${mix(8, 5, toRow)}px solid #fff`}}>
              <Img src={staticFile(s.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, top: '100%', marginTop: mix(18, 8, toRow), textAlign: 'center', fontFamily: F.display, fontSize: mix(40, 20, toRow), color: '#2F3E4E', whiteSpace: 'nowrap'}}>{tight(s.label)}</div>
          </div>
        );
      })}
      {t >= endAt
        ? Array.from(thanks).map((ch, i) => {
            const p = springAt(t, endAt + i * 0.12, fps, SPR.bouncy);
            const bounce = Math.max(0, Math.sin((t - endAt - i * 0.12) * 5)) * 18 * Math.exp(-(t - endAt) * 0.4);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: W / 2 - (thanks.length * 150) / 2 + i * 150,
                  top: 250 - bounce,
                  width: 150,
                  textAlign: 'center',
                  fontFamily: F.display,
                  fontSize: 150,
                  color: i % 2 ? C.yellow : '#F49AB0',
                  WebkitTextStroke: `8px #2F3E4E`,
                  paintOrder: 'stroke fill',
                  transform: `scale(${p})`,
                  textShadow: '0 12px 0 rgba(47,62,78,0.25)',
                }}
              >
                {ch}
              </div>
            );
          })
        : null}
    </AbsoluteFill>
  );
};
