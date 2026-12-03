// CK55 三条带点亮（2026-10-20 从参考片第二批 04“火锅 / 烧烤 / 龙虾”、09“三段式 01 02 03”吸收；颜色字体不学）。
//   h（横条）：屏幕分 2–4 条横带一起滑进来、全是灰的；说到哪个，那条变彩色 + 大字落下，讲过的保持彩色      音效 whoosh-soft → snap ×N
//   v（竖条）：2–4 条竖卡依次翻出来，上面编号 01 02 03，底下白条写名字                                      音效 page ×N
// 场合：列举 2–4 个有画面的东西（三种项目、三类车、三个门店场景），要“讲到哪个亮哪个”。画面要是真实素材。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, clamp01, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type StripItem = {text: string; img: string};
const ats = (n: number, at: number, gap: number, given?: number[]) => Array.from({length: n}, (_, i) => given?.[i] ?? at + 0.6 + i * gap);
export const stripSfx = (o: {items: StripItem[]; dir?: 'h' | 'v'; at: number; gap?: number; ats?: number[]}, fps: number): SfxHit[] => {
  const A = ats(o.items.length, o.at, o.gap ?? 0.8, o.ats);
  return o.dir === 'v' ? A.map((s) => ({at: Math.round(s * fps), name: 'page' as const})) : [{at: Math.round(o.at * fps), name: 'whoosh-soft' as const}, ...A.map((s) => ({at: Math.round(s * fps), name: 'snap' as const}))];
};

export const StripReveal: React.FC<{items: StripItem[]; dir?: 'h' | 'v'; at: number; gap?: number; ats?: number[]; until?: number; top?: number; bottom?: number}> = ({items, dir = 'h', at, gap = 0.8, ats: given, until, top = 0, bottom = H}) => {
  const t = useSec();
  const list = items.slice(0, 4);
  const n = list.length;
  const A = ats(n, at, gap, given);
  const out = until !== undefined ? E.in(clamp01((t - until) / 0.35)) : 0;
  if (t < at || out >= 1) return null;
  if (dir === 'h') {
    const bh = (bottom - top - (n - 1) * 8) / n;
    return (
      <AbsoluteFill style={{opacity: 1 - out}}>
        {list.map((it, i) => {
          const inK = E.out(clamp01((t - at - i * 0.08) / 0.45));
          const lit = E.inOut(clamp01((t - A[i]) / 0.4));
          const txt = E.out(clamp01((t - A[i] - 0.1) / 0.35));
          return (
            <div key={i} style={{position: 'absolute', left: 0, top: top + i * (bh + 8), width: W, height: bh, overflow: 'hidden', transform: `translateX(${(1 - inK) * (i % 2 ? 1 : -1) * W}px)`}}>
              <Img src={staticFile(it.img)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: `grayscale(${1 - lit}) brightness(${0.55 + 0.45 * lit})`, transform: `scale(${1.08 - 0.06 * lit})`}} />
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <span style={{fontFamily: F.smiley, fontWeight: 400, fontSize: Math.min(180, bh * 0.42), color: C.cream, letterSpacing: '0.12em', textShadow: '0 8px 24px rgba(0,0,0,0.75)', opacity: txt, transform: `scale(${1.35 - 0.35 * txt})`}}>{it.text}</span>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }
  // v：竖卡
  const cw = Math.min(310, (W - 120 - (n - 1) * 24) / n);
  const total = n * cw + (n - 1) * 24;
  const x0 = (W - total) / 2;
  const y0 = 380;
  const ch = 1150;
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      {list.map((it, i) => {
        const k = E.out(clamp01((t - A[i]) / 0.5));
        if (k <= 0) return null;
        return (
          <div key={i} style={{position: 'absolute', left: x0 + i * (cw + 24), top: y0, width: cw}}>
            <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 84, color: C.cream, textAlign: 'left', opacity: k, textShadow: '0 4px 12px rgba(0,0,0,0.6)'}}>{String(i + 1).padStart(2, '0')}</div>
            <div style={{marginTop: 14, width: cw, height: ch, borderRadius: 14, overflow: 'hidden', background: C.cream, transform: `perspective(1200px) rotateY(${(1 - k) * 85}deg)`, transformOrigin: '0% 50%', boxShadow: '0 20px 50px rgba(0,0,0,0.5)'}}>
              <Img src={staticFile(it.img)} style={{width: '100%', height: ch - 120, objectFit: 'cover'}} />
              <div style={{height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.smiley, fontWeight: 400, fontSize: Math.min(72, (cw - 30) / Math.max(1, [...it.text].length)), color: C.ink}}>{it.text}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
