// CK12 倾斜表格：表格卡 3D 转入，按口播逐行出现；行 / 列 / 十字高亮；后加的列从右侧滑入。
// cue id 约定：行用 'r:行id'，列用 'c:列id'。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {CamKey, Place, Stage3D, useCam} from '../core/camera';
import {Paper, tight} from '../core/materials';

export type Col = {id: string; label: string; w: number; align?: 'left' | 'center'};
export type Row = {id: string; cells: React.ReactNode[]};

export const TiltTable: React.FC<{
  title: string;
  source?: string;
  columns: Col[];
  rows: Row[];
  cues: Cue[];
  /** 这些列一开始不显示，需要 show: 'c:id' */
  lateCols?: string[];
  cam?: CamKey[];
  enterAt?: number;
  backdrop?: BackdropKind;
  rowH?: number;
  x?: number;
  y?: number;
}> = ({title, source, columns: colsIn, rows, cues, lateCols = [], cam, enterAt = 0, backdrop = 'motif', rowH = 112, x, y = 360}) => {
  // 竖版：列宽合计超过画面可用宽度时等比缩窄
  const fit = Math.min(1, (W - 180) / Math.max(1, colsIn.reduce((a, c) => a + c.w, 0)));
  const columns = colsIn.map((c) => ({...c, w: c.w * fit}));
  const t = useSec();
  const {fps} = useVideoConfig();
  const ids = [...rows.map((r) => `r:${r.id}`), ...columns.map((c) => `c:${c.id}`)];
  const autoShow: Cue[] = [{at: enterAt, show: columns.filter((c) => !lateCols.includes(c.id)).map((c) => `c:${c.id}`)}];
  const snap = useCues([...autoShow, ...cues], ids);
  const tableW = columns.reduce((a, c) => a + c.w, 0);
  const cardW = tableW + 100;
  const headH = 76;
  const cardH = 150 + headH + rows.length * rowH + (source ? 70 : 40);
  const left = x ?? (W - cardW) / 2;
  const camera = useCam(cam ?? [{at: 0, x: W / 2, y: y + cardH / 2 - 30, z: 90, rx: 8, ry: -8}]);
  const enter = springAt(t, enterAt, fps, SPR.soft);
  // 列的 x 偏移：后加的列在出现前宽度为 0
  const colVis = columns.map((c) => snap(`c:${c.id}`).vis);
  const colX: number[] = [];
  let acc = 0;
  columns.forEach((c, i) => {
    colX.push(acc);
    acc += c.w * (lateCols.includes(c.id) ? colVis[i] : 1);
  });
  const liveW = acc + 100;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} glyphs={['表', '⌗', '%', '¶', 'AI']} />
      <Stage3D cam={camera} drift={0.8}>
        <Place x={left} y={y} w={liveW} h={cardH} rx={mix(55, 0, enter)} ry={mix(-35, 0, enter)} z={mix(-500, 0, enter)} opacity={Math.min(1, enter * 1.5)} origin="50% 100%">
          <Paper w={liveW} h={cardH} pad="44px 50px">
            <div style={{display: 'flex', alignItems: 'center', gap: 16, height: 64}}>
              <div style={{width: 12, height: 44, borderRadius: 3, background: C.red}} />
              <div style={{fontFamily: F.display, fontSize: 48, color: C.ink, whiteSpace: 'nowrap'}}>{tight(title)}</div>
            </div>
            <div style={{position: 'relative', marginTop: 30, height: headH + rows.length * rowH}}>
              {/* 列高亮 */}
              {columns.map((c, i) => {
                const s = snap(`c:${c.id}`);
                return s.foc > 0.01 ? (
                  <div key={c.id} style={{position: 'absolute', left: colX[i] - 6, top: -8, width: c.w * colVis[i] + 12, height: headH + rows.length * rowH + 16, borderRadius: 12, background: rgba(C.yellow, 0.3 * s.foc), border: `2px solid ${rgba(C.yellow, 0.9 * s.foc)}`}} />
                ) : null;
              })}
              {/* 表头 */}
              <div style={{position: 'absolute', left: 0, top: 0, height: headH, width: acc, background: C.ink, borderRadius: 10}} />
              {columns.map((c, i) => (
                <div
                  key={c.id}
                  style={{
                    position: 'absolute',
                    left: colX[i],
                    top: 0,
                    width: c.w,
                    height: headH,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: c.align === 'left' ? 'flex-start' : 'center',
                    paddingLeft: c.align === 'left' ? 26 : 0,
                    boxSizing: 'border-box',
                    fontFamily: F.body,
                    fontWeight: 800,
                    fontSize: 26,
                    color: snap(`c:${c.id}`).foc > 0.5 ? C.yellow : C.cream,
                    opacity: colVis[i],
                    clipPath: lateCols.includes(c.id) ? `inset(0 ${(1 - colVis[i]) * 100}% 0 0)` : undefined,
                  }}
                >
                  {c.label}
                </div>
              ))}
              {/* 行 */}
              {rows.map((r, ri) => {
                const s = snap(`r:${r.id}`);
                const top = headH + ri * rowH;
                return (
                  <div key={r.id} style={{position: 'absolute', left: 0, top, width: acc, height: rowH, opacity: s.vis, transform: `translateY(${(1 - s.vis) * 24}px)`}}>
                    <div
                      style={{
                        position: 'absolute',
                        inset: '6px -6px',
                        borderRadius: 10,
                        background: s.foc > 0.01 ? rgba(C.yellow, 0.55 * s.foc) : ri % 2 ? rgba(C.khaki, 0.08) : 'transparent',
                        boxShadow: s.foc > 0.01 ? `0 10px 26px ${rgba(C.yellow, 0.35 * s.foc)}` : undefined,
                      }}
                    />
                    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 1.5, background: rgba(C.ink, 0.1)}} />
                    {r.cells.map((cell, ci) => {
                      const col = columns[ci];
                      if (!col) return null;
                      const cs = snap(`c:${col.id}`);
                      const dimmed = Math.max(s.dim, cs.dim) * (s.foc > 0.5 || cs.foc > 0.5 ? 0 : 1);
                      return (
                        <div
                          key={ci}
                          style={{
                            position: 'absolute',
                            left: colX[ci],
                            top: 0,
                            width: col.w,
                            height: rowH,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: col.align === 'left' ? 'flex-start' : 'center',
                            paddingLeft: col.align === 'left' ? 26 : 0,
                            boxSizing: 'border-box',
                            fontFamily: ci === 0 ? F.display : F.body,
                            fontWeight: ci === 0 ? 400 : 600,
                            fontSize: ci === 0 ? 38 : 32,
                            color: C.ink,
                            opacity: colVis[ci] * (1 - 0.6 * dimmed),
                            clipPath: lateCols.includes(col.id) ? `inset(0 ${(1 - colVis[ci]) * 100}% 0 0)` : undefined,
                          }}
                        >
                          {cell}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            {source ? (
              <div style={{position: 'absolute', left: 0, bottom: 0, fontFamily: F.body, fontSize: 18, color: rgba(C.ink, 0.5), opacity: prog(t, enterAt + 0.6, 0.5)}}>来源：{source}</div>
            ) : null}
          </Paper>
        </Place>
      </Stage3D>
    </AbsoluteFill>
  );
};

/** 表格里常用的小记号 */
export const Tick: React.FC<{ok: boolean; label?: string}> = ({ok, label}) => (
  <span style={{display: 'inline-flex', alignItems: 'center', gap: 10, color: ok ? C.teal : C.red, fontWeight: 800}}>
    <span style={{width: 34, height: 34, borderRadius: 17, background: ok ? C.teal : C.red, color: C.cream, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 22}}>{ok ? '✓' : '✕'}</span>
    {label}
  </span>
);

