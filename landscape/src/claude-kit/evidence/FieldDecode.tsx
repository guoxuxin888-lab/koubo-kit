// CK76 字段拆读（2026-11-08 从 AI 教程参考片 B 6:32–6:42 吸收，见 gallery/analysis/ref-20261108-two-refs）。
// 一串编码（轮胎规格、机油标号、文件名、车架号）放在深色窗口里；讲到哪段，那段底下刷一层黄，
// 同时在窗口底部弹出一个解读签“cp313 = Python 3.13”，签按讲的顺序往右排。讲过的高亮保留，方便最后一眼看全。
// 可选：讲之前先把镜头推近到要读的那几行，其余行压暗。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {C, F, R} from '../core/tokens';
import {E, lerpColor, prog, rgba, track, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type DecodeField = {
  id: string;
  /** 行里要高亮的原文片段 */
  match: string;
  /** 签上“=”左边写什么，默认就是 match */
  code?: string;
  /** 签上“=”右边的解读 */
  label: string;
  /** 只在这些行里找（行号从 0 起），默认所有行 */
  rows?: number[];
  /** 一行里出现多次时高亮第几次（从 0 起），默认 0；'all' 全部 */
  nth?: number | 'all';
};

export type DecodeCue = {at: number; field: string};

type Seg = {text: string; field?: string};

const segment = (row: string, ri: number, fields: DecodeField[]): Seg[] => {
  const marks: {start: number; end: number; field: string}[] = [];
  for (const f of fields) {
    if (f.rows && !f.rows.includes(ri)) continue;
    let from = 0;
    let k = 0;
    for (;;) {
      const i = row.indexOf(f.match, from);
      if (i < 0) break;
      if (f.nth === 'all' || (f.nth ?? 0) === k) marks.push({start: i, end: i + f.match.length, field: f.id});
      k++;
      from = i + f.match.length;
    }
  }
  marks.sort((a, b) => a.start - b.start);
  const out: Seg[] = [];
  let pos = 0;
  for (const m of marks) {
    if (m.start < pos) continue; // 重叠的跳过
    if (m.start > pos) out.push({text: row.slice(pos, m.start)});
    out.push({text: row.slice(m.start, m.end), field: m.field});
    pos = m.end;
  }
  if (pos < row.length) out.push({text: row.slice(pos)});
  return out;
};

export const FieldDecode: React.FC<{
  rows: string[];
  fields: DecodeField[];
  cues: DecodeCue[];
  /** 窗口标题，比如“轮胎侧面”“发布页 · Releases” */
  title?: string;
  appearAt?: number;
  /** 要读的行（其余在 dimAt 压暗）；默认全读 */
  readRows?: number[];
  dimAt?: number;
  /** 推近：at 时刻放大到 scale，originX/Y 是窗口内的像素 */
  zoom?: {at: number; scale: number; originX: number; originY: number};
  x?: number;
  y?: number;
  width?: number;
  rowSize?: number;
  /** 解读签那一排的上沿（画面坐标），默认 820，留出字幕带 */
  chipsTop?: number;
}> = ({rows, fields, cues, title, appearAt = 0, readRows, dimAt, zoom, x = 140, y = 120, width = 1640, rowSize = 46, chipsTop = 820}) => {
  const t = useSec();
  const a = prog(t, appearAt, 0.6, E.out);
  if (a <= 0.001) return null;
  const fieldAt = (id: string) => cues.find((c) => c.field === id)?.at ?? Infinity;
  const dim = dimAt != null ? prog(t, dimAt, 0.6, E.inOut) : 0;
  const z = zoom ? track(t, [{at: zoom.at, v: zoom.scale}], 0.9, E.inOut, 1) : 1;
  const order = [...cues].sort((p, q) => p.at - q.at);
  return (
    <>
      <div style={{position: 'absolute', left: x, top: y, width, opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>
        <div
          style={{
            borderRadius: R.card,
            overflow: 'hidden',
            background: '#121722',
            border: `1.5px solid ${rgba(C.cream, 0.12)}`,
            boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
          }}
        >
          {/* 标题栏 */}
          <div style={{height: 52, display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px', background: '#1A202C', borderBottom: `1px solid ${rgba(C.cream, 0.08)}`}}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
              <div key={c} style={{width: 14, height: 14, borderRadius: 7, background: c}} />
            ))}
            {title ? <div style={{marginLeft: 14, fontFamily: F.body, fontWeight: 700, fontSize: 20, color: rgba(C.cream, 0.75)}}>{title}</div> : null}
          </div>
          <div style={{overflow: 'hidden'}}>
            <div style={{padding: '18px 0', transform: `scale(${z})`, transformOrigin: zoom ? `${zoom.originX}px ${zoom.originY}px` : 'center'}}>
              {rows.map((row, ri) => {
                const read = !readRows || readRows.includes(ri);
                return (
                  <div
                    key={ri}
                    style={{
                      padding: '14px 34px',
                      borderBottom: ri < rows.length - 1 ? `1px solid ${rgba(C.cream, 0.07)}` : 'none',
                      fontFamily: F.mono,
                      fontSize: rowSize,
                      whiteSpace: 'pre',
                      color: rgba(C.cream, read ? 0.92 : 0.92 - 0.6 * dim),
                    }}
                  >
                    {segment(row, ri, fields).map((s, si) => {
                      if (!s.field) return <span key={si}>{s.text}</span>;
                      const h = prog(t, fieldAt(s.field), 0.5, E.out);
                      return (
                        <span
                          key={si}
                          style={{
                            borderRadius: 8,
                            padding: '0 3px',
                            margin: '0 -3px',
                            backgroundImage: `linear-gradient(90deg, ${rgba(C.yellow, 0.3)} ${h * 100}%, transparent ${h * 100}%)`,
                            color: read ? lerpColor('#F4ECDF', C.yellow, h) : undefined,
                          }}
                        >
                          {s.text}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {/* 解读签：按讲的顺序往右排 */}
      <div style={{position: 'absolute', left: x, top: chipsTop, display: 'flex', gap: 16, flexWrap: 'wrap', width}}>
        {order.map((c) => {
          const f = fields.find((ff) => ff.id === c.field);
          if (!f) return null;
          const p = prog(t, c.at + 0.12, 0.55, E.out);
          if (p <= 0.001) return null;
          return (
            <div
              key={c.field}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 14,
                padding: '12px 24px',
                borderRadius: 14,
                background: 'rgba(22,19,16,0.92)',
                border: `2px solid ${rgba(C.yellow, 0.75)}`,
                boxShadow: '0 12px 30px rgba(0,0,0,0.4)',
                opacity: p,
                transform: `translateX(${(1 - p) * -36}px)`,
              }}
            >
              <span style={{fontFamily: F.mono, fontWeight: 700, fontSize: 34, color: C.yellow}}>{f.code ?? f.match}</span>
              <span style={{fontFamily: F.body, fontSize: 30, color: rgba(C.cream, 0.5)}}>=</span>
              <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 34, color: C.cream, whiteSpace: 'nowrap'}}>{f.label}</span>
            </div>
          );
        })}
      </div>
    </>
  );
};

/** 字段拆读音效：推近一声风，每个字段高亮时马克笔刷过、签弹出 */
export const fieldDecodeSfx = (cues: DecodeCue[], fps: number, zoomAt?: number): SfxHit[] => [
  ...(zoomAt != null ? [{at: Math.round(zoomAt * fps), name: 'whoosh-soft' as const}] : []),
  ...cues.flatMap((c) => [
    {at: Math.round(c.at * fps), name: 'marker' as const, volume: 0.22},
    {at: Math.round((c.at + 0.2) * fps), name: 'pop' as const},
  ]),
];
