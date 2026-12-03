// CK24 两侧大字 + 胸前横带。
// 两侧大字：头部左右各一个（或一组）超大字，像把一句话拆开放在人物两边（参考 V03“关 / 爱”、V13“合 作”、V22“宣传”）。
// 胸前横带：一条半透明玻璃横带压在人物胸前，写一句概念（参考 V05“资本账户的盈余”），不挡脸。
// 竖版：脸两侧没有地方放大字，L 放到头顶上方、R 放到胸前（上下大字）；横带仍在胸前。anchor 显式传入时以调用方为准。
import React from 'react';
import {C, F, FRAME, W} from '../core/tokens';
import {E, mix, prog, rgba, useSec} from '../core/time';
import {tight} from '../core/materials';

export type SideWord = {at: number; until?: number; text: string; side: 'L' | 'R'; color?: string; sub?: string; anchor?: {x: number; y: number}; size?: number};

export type SideWordStyle = {stroke?: number; shadowOffset?: {x: number; y: number}; shadowColor?: string};

export const SideWords: React.FC<{
  words?: SideWord[];
  wordStyle?: SideWordStyle;
  band?: {at: number; until?: number; zh: string; en?: string};
}> = ({words = [], band, wordStyle}) => {
  const t = useSec();
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {words.map((w, i) => {
        const p = prog(t, w.at, 0.45, E.out);
        const o = w.until ? prog(t, w.until, 0.3, E.in) : 0;
        if (p <= 0 || o >= 1) return null;
        const left = w.side === 'L';
        // 竖版：L = 头顶上方，R = 胸前
        const cx = w.anchor?.x ?? W / 2;
        const cy = w.anchor?.y ?? (left ? FRAME.face.y - 120 : FRAME.face.y + FRAME.face.h + 150);
        const color = w.color ?? (left ? C.cream : C.yellow);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: cx,
              top: cy,
              transform: `translate(-50%, -50%) translateY(${(left ? -1 : 1) * (1 - p) * 60}px) scale(${mix(1.25, 1, p)})`,
              opacity: p * (1 - o),
              filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined,
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            <div
              style={{
                fontFamily: F.display,
                fontSize: w.size ?? Math.min(w.text.length > 2 ? 150 : 210, Math.floor((W - 120) / Math.max(1, w.text.length))),
                lineHeight: 1,
                color,
                WebkitTextStroke: `${wordStyle?.stroke ?? 8}px ${rgba(C.ink, 0.85)}`,
                paintOrder: 'stroke fill',
                textShadow: wordStyle?.shadowOffset
                  ? `${wordStyle.shadowOffset.x}px ${wordStyle.shadowOffset.y}px 0px ${wordStyle.shadowColor ?? C.cream}`
                  : wordStyle?.shadowColor
                    ? `0 18px 50px ${wordStyle.shadowColor}, 0 0 60px ${wordStyle.shadowColor}`
                    : `0 18px 50px rgba(0,0,0,0.5), 0 0 60px ${rgba(color, 0.25)}`,
              }}
            >
              {tight(w.text)}
            </div>
            {w.sub ? <div style={{marginTop: 10, fontFamily: F.body, fontWeight: 800, fontSize: 26, letterSpacing: '0.2em', color: rgba(C.cream, 0.8)}}>{w.sub}</div> : null}
          </div>
        );
      })}
      {band
        ? (() => {
            const p = prog(t, band.at, 0.6, E.out);
            const o = band.until ? prog(t, band.until, 0.35, E.in) : 0;
            if (p <= 0 || o >= 1) return null;
            return (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  width: W,
                  top: FRAME.face.y + FRAME.face.h - 10,
                  height: 150,
                  opacity: 1 - o,
                  clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
                  background: 'linear-gradient(90deg, rgba(20,18,16,0) 0%, rgba(20,18,16,0.55) 12%, rgba(20,18,16,0.55) 88%, rgba(20,18,16,0) 100%)',
                  backdropFilter: 'blur(6px)',
                  borderTop: `1px solid ${rgba(C.cream, 0.18)}`,
                  borderBottom: `1px solid ${rgba(C.cream, 0.18)}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  flexDirection: 'column',
                }}
              >
                <div style={{fontFamily: F.display, fontSize: Math.min(92, Math.floor((W - 100) / Math.max(1, band.zh.length))), color: rgba(C.cream, 0.88), letterSpacing: 6, whiteSpace: 'nowrap'}}>{tight(band.zh)}</div>
                {band.en ? <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 20, letterSpacing: '0.3em', color: rgba(C.cream, 0.55)}}>{band.en.toUpperCase()}</div> : null}
              </div>
            );
          })()
        : null}
    </div>
  );
};
