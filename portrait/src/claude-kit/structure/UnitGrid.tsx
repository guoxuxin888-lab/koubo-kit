// CK19 方格单位图：一行一组吉祥物，一块一块蹦出来，右边计数。
// 适合“拆成多少块”“占多少份”这类可数的量。块分两种：whole（完整单位，实心）和 part（碎片，虚线斜纹）。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Bi, tight} from '../core/materials';

export type URow = {id: string; label: string; sub?: string; color: string; units: {t: string; whole?: boolean}[]};

// 竖版：每行先一行“名称 + 计数”，方块整宽排在下面
const U = {size: 56, gap: 8, labelW: 0, maxW: 940, head: 92};

export const UnitGrid: React.FC<{
  rows: URow[];
  cues: Cue[];
  title?: {zh: string; en?: string; at: number};
  source?: string;
  unitName?: string;
  per?: number;
  backdrop?: BackdropKind;
  y0?: number;
}> = ({rows, cues, title, source, unitName = '块', per = 0.05, backdrop = 'stage', y0 = 400}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const snap = useCues(
    cues,
    rows.map((r) => r.id),
  );
  let y = y0;
  const titleP = title ? prog(t, title.at, 0.6) : 0;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      {title && titleP > 0 ? (
        <div style={{position: 'absolute', left: 70, top: 190, opacity: titleP, transform: `translateY(${(1 - titleP) * 16}px)`}}>
          <Bi zh={title.zh} en={title.en} size={58} />
        </div>
      ) : null}
      {rows.map((r) => {
        const s = snap(r.id);
        // 按实际宽度排：两个字的整词块更宽
        const layout: {lx: number; ly: number}[] = [];
        let lineX = 0;
        let line = 0;
        r.units.forEach((u) => {
          const w = u.whole && u.t.length > 1 ? U.size * 1.6 : U.size;
          if (lineX + w > U.maxW) {
            lineX = 0;
            line += 1;
          }
          layout.push({lx: lineX, ly: U.head + line * (U.size + U.gap)});
          lineX += w + U.gap;
        });
        const lines = line + 1;
        const top = y;
        y += U.head + lines * (U.size + U.gap) + 56;
        if (s.vis < 0.001) return null;
        const shown = r.units.filter((_, k) => t >= s.shownAt + 0.25 + k * per).length;
        return (
          <div key={r.id} style={{position: 'absolute', left: 70, top, opacity: s.vis * (1 - 0.55 * s.dim)}}>
            <div style={{position: 'absolute', left: 0, top: 0, width: U.maxW - 240}}>
              <div style={{fontFamily: F.display, fontSize: 40, color: r.color, whiteSpace: 'nowrap'}}>{tight(r.label)}</div>
              {r.sub ? <div style={{marginTop: 8, fontFamily: F.body, fontSize: 20, color: rgba(C.cream, 0.6), lineHeight: 1.4}}>{r.sub}</div> : null}
            </div>
            {r.units.map((u, k) => {
              const p = springAt(t, s.shownAt + 0.25 + k * per, fps, SPR.bouncy);
              if (p <= 0.001) return null;
              const {lx, ly} = layout[k];
              const whole = !!u.whole;
              return (
                <div
                  key={k}
                  style={{
                    position: 'absolute',
                    left: lx,
                    top: ly,
                    width: whole && u.t.length > 1 ? U.size * 1.6 : U.size,
                    height: U.size,
                    marginLeft: 0,
                    borderRadius: 10,
                    boxSizing: 'border-box',
                    border: whole ? `2px solid ${C.green}` : `2px dashed ${rgba(C.red, 0.75)}`,
                    background: whole
                      ? `linear-gradient(160deg, ${rgba(C.green, 0.35)}, ${rgba(C.green, 0.12)})`
                      : `repeating-linear-gradient(135deg, ${rgba(C.red, 0.22)} 0 6px, ${rgba(C.red, 0.08)} 6px 12px)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: whole ? F.display : F.mono,
                    fontWeight: 700,
                    fontSize: whole ? 30 : 15,
                    color: whole ? '#9FE8C6' : '#FF8A80',
                    transform: `scale(${p}) translateY(${(1 - Math.min(1, p)) * -20}px)`,
                    boxShadow: s.foc > 0.01 && whole ? `0 0 ${24 * s.foc}px ${rgba(C.green, 0.5)}` : undefined,
                  }}
                >
                  {u.t}
                </div>
              );
            })}
            <div style={{position: 'absolute', left: U.maxW - 220, top: -10, width: 220, textAlign: 'right', whiteSpace: 'nowrap'}}>
              <span style={{fontFamily: F.display, fontSize: 84, lineHeight: 1, color: s.foc > 0.5 ? C.yellow : C.cream}}>{shown}</span>
              <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 26, marginLeft: 8, color: rgba(C.cream, 0.6)}}>{unitName}</span>
            </div>
            {s.foc > 0.01 ? (
              <div style={{position: 'absolute', left: -24, top: -18, width: U.maxW + 48, height: U.head + lines * (U.size + U.gap) + 28, borderRadius: 18, border: `2px solid ${rgba(C.yellow, 0.7 * s.foc)}`, background: rgba(C.yellow, 0.05 * s.foc), transform: `scale(${mix(0.98, 1, s.foc)})`}} />
            ) : null}
          </div>
        );
      })}
      {source ? <div style={{position: 'absolute', left: 70, right: 70, top: 1300, fontFamily: F.body, fontSize: 22, color: rgba(C.cream, 0.45)}}>来源：{source}</div> : null}
    </AbsoluteFill>
  );
};
