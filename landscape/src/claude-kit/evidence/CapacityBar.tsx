// CK73 容量条：装得下装不下（2026-11-08 从 AI 教程参考片 B 0:37–0:47、3:25–3:37、5:35 吸收）。
// 每行一根条：左边名字，右边“剩 36 G / 200 G”读数跟着滚。新内容是一块带名字的色块，从上面掉进条里，读数往下扣；
// 装满了整根条变红，右边跳“空间不足！”；也能把一块拿走（removeAt），读数回升——做“清掉缓存前后”的对比。
// 某行可以描边 + 挂一个小签（“空间最大的盘”），某行旁边可以写一句结论（“顶上 ✓”“不够用！”）。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {C, F, R} from '../core/tokens';
import {E, lerpColor, mix, prog, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type CapRow = {
  id: string;
  label: string;
  /** 名字下面的小字 */
  sub?: string;
  capacity: number;
  /** 一开始已经占了多少 */
  used?: number;
  /** 什么时候出现，默认和整块一起 */
  at?: number;
};

export type CapChunk = {
  id: string;
  row: string;
  size: number;
  label?: string;
  at: number;
  /** 拿走的时间（清掉、卸载） */
  removeAt?: number;
  /** 默认黄；可传品牌色 */
  color?: string;
};

export type CapNote = {at: number; row: string; text: string; tone?: 'good' | 'bad' | 'info'; until?: number};
export type CapHighlight = {at: number; row: string; badge?: string; until?: number};

export const CapacityBar: React.FC<{
  rows: CapRow[];
  chunks?: CapChunk[];
  notes?: CapNote[];
  highlights?: CapHighlight[];
  title?: string;
  unit?: string;
  /** 满了以后右边跳的字 */
  overText?: string;
  appearAt?: number;
  hideAt?: number;
  x?: number;
  y?: number;
  width?: number;
}> = ({rows, chunks = [], notes = [], highlights = [], title, unit = 'G', overText = '空间不足！', appearAt = 0, hideAt = Infinity, x = 200, y = 230, width = 1520}) => {
  const t = useSec();
  const a = prog(t, appearAt, 0.6, E.out);
  const out = prog(t, hideAt, 0.6, E.in);
  if (a <= 0.001 || out >= 1) return null;
  const labelW = 210;
  const readW = 330;
  const barW = width - labelW - readW - 80;
  const rowH = 118;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        padding: '34px 40px 30px',
        boxSizing: 'border-box',
        borderRadius: R.card,
        background: 'rgba(30,26,22,0.9)',
        border: `1.5px solid ${rgba(C.cream, 0.12)}`,
        boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
        opacity: a * (1 - out),
        transform: `translateY(${(1 - a) * 30}px)`,
      }}
    >
      {title ? <div style={{fontFamily: F.display, fontSize: 46, color: C.cream, marginBottom: 26}}>{title}</div> : null}
      {rows.map((r) => {
        const ra = prog(t, r.at ?? appearAt + 0.1, 0.6, E.out);
        const mine = chunks.filter((c) => c.row === r.id);
        const base = r.used ?? 0;
        // 每块当前占的量：掉进来时长出来，拿走时缩回去
        const sizes = mine.map((c) => c.size * prog(t, c.at + 0.1, 0.7, E.out) * (1 - (c.removeAt != null ? prog(t, c.removeAt, 0.8, E.inOut) : 0)));
        const total = base + sizes.reduce((s, v) => s + v, 0);
        const over = total > r.capacity + 1e-6;
        const fullP = Math.min(1, Math.max(0, (total - r.capacity * 0.999) * 50));
        const red = over ? 1 : fullP;
        const scale = barW / r.capacity;
        const hl = highlights.filter((h) => h.row === r.id && t >= h.at && t < (h.until ?? Infinity)).pop();
        const hlP = hl ? prog(t, hl.at, 0.5, E.out) : 0;
        const note = notes.filter((n) => n.row === r.id && t >= n.at && t < (n.until ?? Infinity)).pop();
        const noteP = note ? prog(t, note.at, 0.5, E.back) : 0;
        const left = Math.max(0, r.capacity - total);
        let cursor = Math.min(base, r.capacity);
        return (
          <div key={r.id} style={{position: 'relative', height: rowH, display: 'flex', alignItems: 'center', opacity: ra}}>
            <div style={{width: labelW}}>
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 34, color: C.cream}}>{r.label}</div>
              {r.sub ? <div style={{marginTop: 2, fontFamily: F.body, fontSize: 18, color: rgba(C.cream, 0.5)}}>{r.sub}</div> : null}
            </div>
            <div
              style={{
                position: 'relative',
                width: barW,
                height: 40,
                borderRadius: 20,
                background: rgba(C.cream, 0.08),
                outline: hlP > 0.01 ? `3px solid ${rgba(C.yellow, hlP)}` : undefined,
                outlineOffset: 6,
              }}
            >
              {/* 原来就占着的 */}
              <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.min(base, r.capacity) * scale, borderRadius: 20, background: lerpColor('#8C857A', C.red, red)}} />
              {/* 新放进来的块 */}
              {mine.map((c, i) => {
                const s = sizes[i];
                const drop = prog(t, c.at, 0.6, E.back);
                if (drop <= 0.001 || s <= 0.001) return null;
                const w = Math.max(0, Math.min(s, r.capacity - cursor)) * scale;
                const l = cursor * scale;
                cursor += s;
                return (
                  <div
                    key={c.id}
                    style={{
                      position: 'absolute',
                      left: l,
                      top: 0,
                      bottom: 0,
                      width: w,
                      borderRadius: 20,
                      background: lerpColor(c.color ?? C.yellow, C.red, red),
                      boxShadow: 'inset -3px 0 0 rgba(0,0,0,0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      transform: `translateY(${(1 - drop) * -70}px)`,
                    }}
                  >
                    {c.label ? <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 18, color: C.ink, whiteSpace: 'nowrap'}}>{c.label}</span> : null}
                  </div>
                );
              })}
              {/* 描边小签 */}
              {hl?.badge && hlP > 0.01 ? (
                <div style={{position: 'absolute', left: '50%', top: 54, transform: `translate(-50%, ${(1 - hlP) * -8}px)`, opacity: hlP, padding: '4px 16px', borderRadius: 999, background: C.yellow, fontFamily: F.body, fontWeight: 800, fontSize: 20, color: C.ink, whiteSpace: 'nowrap'}}>
                  {hl.badge}
                </div>
              ) : null}
            </div>
            {/* 读数 */}
            <div style={{marginLeft: 30, width: readW, fontFamily: F.mono, fontSize: 30, color: over ? C.red : rgba(C.cream, 0.75), whiteSpace: 'nowrap'}}>
              剩 <b style={{fontSize: 36, color: over ? C.red : C.cream}}>{Math.round(left)}</b> {unit} / {r.capacity} {unit}
            </div>
            {over ? (
              <div style={{position: 'absolute', left: labelW + barW + 30, top: -4, padding: '4px 14px', borderRadius: 8, background: C.red, fontFamily: F.body, fontWeight: 800, fontSize: 22, color: C.cream, opacity: mix(0.7, 1, Math.sin(t * 9) * 0.5 + 0.5)}}>
                {overText}
              </div>
            ) : null}
            {note && noteP > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  right: -10,
                  top: rowH / 2 - 26,
                  transform: `translateX(100%) scale(${0.8 + 0.2 * noteP})`,
                  opacity: Math.min(1, noteP),
                  padding: '6px 18px',
                  borderRadius: 10,
                  background: note.tone === 'bad' ? C.red : note.tone === 'good' ? C.yellow : rgba(C.cream, 0.15),
                  fontFamily: F.body,
                  fontWeight: 800,
                  fontSize: 26,
                  color: note.tone === 'info' ? C.cream : C.ink,
                  whiteSpace: 'nowrap',
                }}
              >
                {note.text}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/** 容量条音效：块掉进来落地、拿走甩出、装满时失败提示、描边签和结论弹出 */
export const capacitySfx = (
  {chunks = [], notes = [], highlights = [], overAt}: {chunks?: CapChunk[]; notes?: CapNote[]; highlights?: CapHighlight[]; overAt?: number},
  fps: number,
): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  return [
    ...chunks.flatMap((c) => [{at: f(c.at + 0.15), name: 'land' as const, volume: 0.3}, ...(c.removeAt != null ? [{at: f(c.removeAt), name: 'whoosh-fast' as const}] : [])]),
    ...highlights.map((h) => ({at: f(h.at), name: 'pop' as const})),
    ...notes.map((n) => ({at: f(n.at), name: n.tone === 'bad' ? ('fail' as const) : n.tone === 'good' ? ('ding' as const) : ('pop' as const)})),
    ...(overAt != null ? [{at: f(overAt), name: 'fail' as const}] : []),
  ];
};
