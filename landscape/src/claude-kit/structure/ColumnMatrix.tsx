// CK29 列 × 层矩阵（关系总图）：横向是层（左侧层名），纵向每一列是一个主体，主体的卡片竖着贯穿它涉及的几层。
// 关系用两种线叠上去：粗管道（从图外顶部弯进目标列，带金额 / 比例标签）、细发光线（两张卡之间的合作）。
// 讲到哪几列，那几列亮、其余压暗；可以整张图放倒成俯视看全貌（实测 V13：母图贯穿 19 分钟）。
// cue id：列 'c:列id'，管道 'p:序号'，细线 'l:序号'。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, prog, rgba, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {noiseLayer, tight, fitSize} from '../core/materials';

export type MRow = {id: string; zh: string; en?: string; color: string};
export type MCol = {id: string; name: string; color: string; cells: {row: string; text: string; span?: number}[]};

const G = {left: 250, top: 250, rowH: 150, gap: 14, colW: 220, colGap: 26, labelW: 220};

export const ColumnMatrix: React.FC<{
  rows: MRow[];
  cols: MCol[];
  cues: Cue[];
  pipes?: {from: string; to: string; label: string}[];
  links?: {from: [string, string]; to: [string, string]; label?: string}[];
  /** 俯视程度关键帧：0 = 正面略斜，1 = 放倒成俯视全景 */
  tilt?: {at: number; v: number}[];
  legend?: {pipe?: string; link?: string};
  backdrop?: BackdropKind;
  title?: {zh: string; en?: string};
}> = ({rows, cols, cues, pipes = [], links = [], tilt = [], legend, backdrop = 'grid', title}) => {
  const t = useSec();
  const ids = [...cols.map((c) => `c:${c.id}`), ...pipes.map((_, i) => `p:${i}`), ...links.map((_, i) => `l:${i}`)];
  const snap = useCues(cues, ids);
  const rowY = (id: string) => G.top + rows.findIndex((r) => r.id === id) * (G.rowH + G.gap);
  const totalW = G.labelW + cols.length * (G.colW + G.colGap);
  const x0 = (W - totalW) / 2 + G.labelW;
  const colX = (id: string) => x0 + cols.findIndex((c) => c.id === id) * (G.colW + G.colGap);
  const tv = track(t, tilt, 0.9, E.inOut, 0);
  const anyFocus = cols.some((c) => snap(`c:${c.id}`).foc > 0.01);
  const cellRect = (colId: string, rowId: string) => {
    const col = cols.find((c) => c.id === colId)!;
    const cell = col.cells.find((c) => c.row === rowId)!;
    const y = rowY(rowId);
    return {x: colX(colId), y, w: G.colW, h: (cell?.span ?? 1) * (G.rowH + G.gap) - G.gap};
  };
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <AbsoluteFill style={{perspective: 2200}}>
        <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 58%', transform: `rotateX(${10 + 38 * tv}deg) rotateY(${-6 * (1 - tv)}deg) scale(${1 - 0.12 * tv})`}}>
          {/* 层带 */}
          {rows.map((r) => (
            <div key={r.id} style={{position: 'absolute', left: x0 - G.labelW - 30, top: rowY(r.id), width: totalW + 60, height: G.rowH, borderRadius: 14, background: `linear-gradient(90deg, ${rgba(r.color, 0.38)}, ${rgba(r.color, 0.12)} 30%, ${rgba(r.color, 0.06)})`, border: `1px solid ${rgba(r.color, 0.3)}`}}>
              <div style={noiseLayer(0.08)} />
              <div style={{position: 'absolute', left: 28, top: 0, height: G.rowH, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                <div style={{fontFamily: F.display, fontSize: 38, color: C.cream, whiteSpace: 'nowrap'}}>{tight(r.zh)}</div>
                {r.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 13, letterSpacing: '0.2em', color: rgba(C.cream, 0.5)}}>{r.en.toUpperCase()}</div> : null}
              </div>
            </div>
          ))}
          {/* 列卡片 */}
          {cols.map((c) => {
            const s = snap(`c:${c.id}`);
            const dim = anyFocus ? 1 - s.foc : 0;
            return c.cells.map((cell, k) => {
              const r = cellRect(c.id, cell.row);
              const vis = s.vis > 0.001 ? s.vis : 1;
              return (
                <div
                  key={`${c.id}-${k}`}
                  style={{
                    position: 'absolute',
                    left: r.x,
                    top: r.y + 10,
                    width: r.w,
                    height: r.h - 20,
                    borderRadius: 14,
                    background: `linear-gradient(170deg, ${c.color} 0%, ${rgba(c.color, 0.85)} 100%)`,
                    boxShadow: s.foc > 0.01 ? `0 0 0 3px ${C.cream}, 0 0 40px ${rgba(c.color, 0.6)}` : '0 14px 30px rgba(0,0,0,0.35)',
                    opacity: vis * (1 - 0.6 * dim),
                    filter: dim > 0.05 ? `saturate(${1 - 0.8 * dim}) brightness(${1 - 0.35 * dim})` : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: 12,
                    boxSizing: 'border-box',
                  }}
                >
                  {k === 0 ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 18, letterSpacing: '0.1em', color: rgba(C.ink, 0.55), marginBottom: 6}}>{c.name}</div> : null}
                  <div style={{fontFamily: F.display, fontSize: fitSize(cell.text, G.colW - 30, 34, 20), color: C.ink, lineHeight: 1.15}}>{tight(cell.text)}</div>
                </div>
              );
            });
          })}
          {/* 细发光线 */}
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            {links.map((l, i) => {
              const s = snap(`l:${i}`);
              if (s.vis < 0.001) return null;
              const a = cellRect(l.from[0], l.from[1]);
              const b = cellRect(l.to[0], l.to[1]);
              const ax = a.x + a.w / 2;
              const ay = a.y + 10;
              const bx = b.x + b.w / 2;
              const by = b.y + b.h - 10;
              const midY = Math.min(ay, by) - 60;
              const d = `M ${ax} ${ay} C ${ax} ${midY}, ${bx} ${midY + 120}, ${bx} ${by}`;
              const len = Math.hypot(bx - ax, by - ay) * 1.6 + 200;
              const p = prog(t, s.shownAt, 1.2, E.inOut);
              return (
                <g key={i}>
                  <path d={d} stroke={rgba('#7CF2B8', 0.25)} strokeWidth={10} fill="none" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
                  <path d={d} stroke="#7CF2B8" strokeWidth={3} fill="none" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
                  <circle cx={ax} cy={ay} r={7} fill="#7CF2B8" opacity={p} />
                  <circle cx={bx} cy={by} r={7} fill="#7CF2B8" opacity={p > 0.95 ? 1 : 0} />
                </g>
              );
            })}
            {/* 粗管道：从顶上弯进目标列 */}
            {pipes.map((pp, i) => {
              const s = snap(`p:${i}`);
              if (s.vis < 0.001) return null;
              const fx = colX(pp.from) + G.colW / 2;
              const tx = colX(pp.to) + G.colW / 2;
              const topY = G.top - 70 - (i % 3) * 34;
              const d = `M ${fx} ${G.top + 6} L ${fx} ${topY + 20} Q ${fx} ${topY} ${fx + Math.sign(tx - fx) * 20} ${topY} L ${tx - Math.sign(tx - fx) * 20} ${topY} Q ${tx} ${topY} ${tx} ${topY + 20} L ${tx} ${G.top - 4}`;
              const len = Math.abs(tx - fx) + (G.top - topY) * 2 + 40;
              const p = prog(t, s.shownAt, 1.0, E.inOut);
              return (
                <g key={i}>
                  <path d={d} stroke="#8E6BD8" strokeWidth={22} fill="none" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
                  <path d={d} stroke="#B79CF0" strokeWidth={6} fill="none" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} opacity={0.8} />
                  {p > 0.6 ? (
                    <text x={(fx + tx) / 2} y={topY - 18} textAnchor="middle" fill={C.cream} style={{fontFamily: F.display, fontSize: 30}} opacity={(p - 0.6) / 0.4}>
                      {pp.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        </div>
      </AbsoluteFill>
      {title ? (
        <div style={{position: 'absolute', left: 64, top: 60}}>
          <div style={{fontFamily: F.display, fontSize: 50, color: C.cream}}>{tight(title.zh)}</div>
          {title.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.24em', color: rgba(C.cream, 0.5)}}>{title.en.toUpperCase()}</div> : null}
        </div>
      ) : null}
      {legend ? (
        <div style={{position: 'absolute', right: 60, top: 70, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end'}}>
          {legend.pipe ? <span style={{padding: '6px 14px', borderRadius: 8, background: '#8E6BD8', color: C.cream, fontFamily: F.body, fontWeight: 800, fontSize: 18}}>━ {legend.pipe}</span> : null}
          {legend.link ? <span style={{padding: '6px 14px', borderRadius: 8, background: 'rgba(124,242,184,0.18)', border: '1.5px solid #7CF2B8', color: '#7CF2B8', fontFamily: F.body, fontWeight: 800, fontSize: 18}}>┄ {legend.link}</span> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
