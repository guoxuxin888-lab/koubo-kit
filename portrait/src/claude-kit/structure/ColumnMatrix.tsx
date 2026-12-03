// CK29 列 × 层矩阵（关系总图）· 竖版
// 横版是“层 = 横带、主体 = 竖列”；竖版画面窄，转置成“层 = 竖列（顶上写层名）、主体 = 横行”，一个主体占一行、
// 横着贯穿它涉及的几层。关系仍是两种线：粗管道（从左侧通道绕进目标行，带标签）、细发光线（两张卡之间的合作）。
// 讲到哪几行，那几行亮、其余压暗；可以整张图放倒成俯视看全貌。API 与横版一致（rows = 层，cols = 主体）。
// cue id：主体 'c:主体id'，管道 'p:序号'，细线 'l:序号'。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, prog, rgba, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {noiseLayer, tight, fitSize} from '../core/materials';

export type MRow = {id: string; zh: string; en?: string; color: string};
export type MCol = {id: string; name: string; color: string; cells: {row: string; text: string; span?: number}[]};

// 竖版网格：左侧留 120 给管道通道
const G = {left: 150, right: W - 60, top: 430, bottom: 1250, headH: 96, gap: 14};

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
  const nL = rows.length;
  const nS = cols.length;
  const layerW = (G.right - G.left - (nL - 1) * G.gap) / nL;
  const subH = Math.min(190, (G.bottom - G.top - (nS - 1) * G.gap) / nS);
  const layerX = (id: string) => G.left + rows.findIndex((r) => r.id === id) * (layerW + G.gap);
  const subY = (id: string) => G.top + cols.findIndex((c) => c.id === id) * (subH + G.gap);
  const tv = track(t, tilt, 0.9, E.inOut, 0);
  const anyFocus = cols.some((c) => snap(`c:${c.id}`).foc > 0.01);
  const cellRect = (colId: string, rowId: string) => {
    const col = cols.find((c) => c.id === colId)!;
    const cell = col.cells.find((c) => c.row === rowId);
    const span = cell?.span ?? 1;
    return {x: layerX(rowId), y: subY(colId), w: span * (layerW + G.gap) - G.gap, h: subH};
  };
  const gridBottom = G.top + nS * (subH + G.gap) - G.gap;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <AbsoluteFill style={{perspective: 2400}}>
        <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 55%', transform: `rotateX(${8 + 36 * tv}deg) scale(${1 - 0.12 * tv})`}}>
          {/* 层：竖列底带 + 顶上层名 */}
          {rows.map((r) => (
            <div key={r.id} style={{position: 'absolute', left: layerX(r.id), top: G.top - G.headH - 10, width: layerW, height: gridBottom - G.top + G.headH + 30, borderRadius: 16, background: `linear-gradient(180deg, ${rgba(r.color, 0.38)}, ${rgba(r.color, 0.12)} 18%, ${rgba(r.color, 0.06)})`, border: `1px solid ${rgba(r.color, 0.3)}`}}>
              <div style={noiseLayer(0.08)} />
              <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: G.headH, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
                <div style={{fontFamily: F.display, fontSize: fitSize(r.zh, layerW - 20, 40, 24), color: C.cream, whiteSpace: 'nowrap'}}>{tight(r.zh)}</div>
                {r.en ? <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.16em', color: rgba(C.cream, 0.5)}}>{r.en.toUpperCase()}</div> : null}
              </div>
            </div>
          ))}
          {/* 主体：横向卡片 */}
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
                    left: r.x + 10,
                    top: r.y,
                    width: r.w - 20,
                    height: r.h,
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
                  {k === 0 ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 22, letterSpacing: '0.08em', color: rgba(C.ink, 0.6), marginBottom: 6}}>{c.name}</div> : null}
                  <div style={{fontFamily: F.display, fontSize: fitSize(cell.text, r.w - 50, 40, 22), color: C.ink, lineHeight: 1.15}}>{tight(cell.text)}</div>
                </div>
              );
            });
          })}
          <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            {/* 细发光线：卡片中心之间的弧线 */}
            {links.map((l, i) => {
              const s = snap(`l:${i}`);
              if (s.vis < 0.001) return null;
              const a = cellRect(l.from[0], l.from[1]);
              const b = cellRect(l.to[0], l.to[1]);
              const ax = a.x + a.w - 24;
              const ay = a.y + a.h / 2;
              const bx = b.x + b.w - 24;
              const by = b.y + b.h / 2;
              const bulge = Math.max(ax, bx) + 90;
              const d = `M ${ax} ${ay} C ${bulge} ${ay}, ${bulge} ${by}, ${bx} ${by}`;
              const len = Math.abs(by - ay) * 1.4 + 260;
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
            {/* 粗管道：从左侧通道绕进目标行 */}
            {pipes.map((pp, i) => {
              const s = snap(`p:${i}`);
              if (s.vis < 0.001) return null;
              const fy = subY(pp.from) + subH / 2;
              const ty = subY(pp.to) + subH / 2;
              const lane = G.left - 34 - (i % 3) * 30;
              const sg = Math.sign(ty - fy) || 1;
              const d = `M ${G.left + 6} ${fy} L ${lane + 20} ${fy} Q ${lane} ${fy} ${lane} ${fy + sg * 20} L ${lane} ${ty - sg * 20} Q ${lane} ${ty} ${lane + 20} ${ty} L ${G.left - 4} ${ty}`;
              const len = Math.abs(ty - fy) + (G.left - lane) * 2 + 40;
              const p = prog(t, s.shownAt, 1.0, E.inOut);
              return (
                <g key={i}>
                  <path d={d} stroke="#8E6BD8" strokeWidth={18} fill="none" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
                  <path d={d} stroke="#B79CF0" strokeWidth={5} fill="none" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} opacity={0.8} />
                  {p > 0.6 ? (
                    <text x={lane - 16} y={(fy + ty) / 2} textAnchor="middle" fill={C.cream} transform={`rotate(-90 ${lane - 16} ${(fy + ty) / 2})`} style={{fontFamily: F.display, fontSize: 26}} opacity={(p - 0.6) / 0.4}>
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
        <div style={{position: 'absolute', left: 64, top: 180}}>
          <div style={{fontFamily: F.display, fontSize: 56, color: C.cream}}>{tight(title.zh)}</div>
          {title.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 16, letterSpacing: '0.24em', color: rgba(C.cream, 0.5)}}>{title.en.toUpperCase()}</div> : null}
        </div>
      ) : null}
      {legend ? (
        <div style={{position: 'absolute', left: 64, top: gridBottom + 50, display: 'flex', gap: 16, flexWrap: 'wrap'}}>
          {legend.pipe ? <span style={{padding: '8px 16px', borderRadius: 8, background: '#8E6BD8', color: C.cream, fontFamily: F.body, fontWeight: 800, fontSize: 22}}>━ {legend.pipe}</span> : null}
          {legend.link ? <span style={{padding: '8px 16px', borderRadius: 8, background: 'rgba(124,242,184,0.18)', border: '1.5px solid #7CF2B8', color: '#7CF2B8', fontFamily: F.body, fontWeight: 800, fontSize: 22}}>┄ {legend.link}</span> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
