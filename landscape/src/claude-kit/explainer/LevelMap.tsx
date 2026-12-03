// CK90 母图楼层：一张图贯穿全片。上面几级台阶（发展阶段），下面几层楼（分层结构），每层几个房间（具体品类）。
// 讲到哪层，镜头推过去、那层亮、别的压暗；讲到哪个房间，房间点亮、图标弹进去；讲完退回全图。
// 总结段可以加：台阶上插旗“我们在这”、左侧上下箭头轴、右侧几个问题卡、楼层旁标签。
// cue id：台阶 's:id'（mark 点亮）、楼层 'f:id'（focus 聚焦）、房间 'r:id'（mark 点亮，图标弹出）、地基 'base'（focus）。
// 来源：2026-11-29 不露脸参考片 v4「AI 工具地图」，同一张母图回访十几次，是那条片子的骨架。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, SPR, clamp01, mix, prog, rgba, springAt, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import type {SfxHit} from '../core/sfx';
import {fitSize, tight} from '../core/materials';
import {ExStage, ExTitle, Flash, useEx} from './ex';

export type MapRoom = {id: string; zh: string; /** 点亮后弹出的图标：短文字（1–3 字）或 public 里的图片路径 */ icons?: string[]};
export type MapFloor = {id: string; tag: string; zh: string; sub?: string; rooms: MapRoom[]};
export type LevelMapProps = {
  /** 楼层，从上到下写 */
  floors: MapFloor[];
  /** 顶部台阶，从低到高写（可省） */
  steps?: {id: string; zh: string; sub?: string}[];
  /** 最下面的地基条（可省） */
  base?: {zh: string; sub?: string};
  cues: Cue[];
  /** 镜头：floor 给楼层 id（或 'base'）就推过去，null 退回全图 */
  cam?: {at: number; floor: string | null; scale?: number}[];
  appearAt?: number;
  flag?: {at: number; step: string; zh: string};
  axis?: {at: number; up: string; down: string};
  asks?: {at: number; zh: string; sub?: string}[];
  tags?: {at: number; floor: string; zh: string; until?: number}[];
  title?: {zh: string; en?: string; at: number; until?: number};
};

const FX = 300;
const FW = 1320;
const GAP = 14;
const LABEL = 250;

const layout = (n: number, hasSteps: boolean, hasBase: boolean) => {
  const top = hasSteps ? 300 : 190;
  const bottom = hasBase ? 866 : 920;
  const h = Math.min(176, (bottom - top - GAP * (n - 1)) / n);
  return {top, h, y: (i: number) => top + i * (h + GAP), bottom: top + n * h + (n - 1) * GAP};
};

export const LevelMap: React.FC<LevelMapProps> = ({floors, steps = [], base, cues, cam = [], appearAt = 0, flag, axis, asks = [], tags = [], title}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useVideoConfig();
  const L = layout(floors.length, steps.length > 0, !!base);
  const ids = [...steps.map((s) => `s:${s.id}`), ...floors.map((f) => `f:${f.id}`), ...floors.flatMap((f) => f.rooms.map((r) => `r:${r.id}`)), 'base'];
  const snap = useCues(cues, ids);
  // 镜头：把目标层中心放到画面 (960, 560)
  const target = (c: {floor: string | null; scale?: number}) => {
    if (!c.floor) return {s: 1, tx: 0, ty: 0};
    const i = floors.findIndex((f) => f.id === c.floor);
    const cy = c.floor === 'base' || i < 0 ? L.bottom + 36 : L.y(i) + L.h / 2;
    const s = c.scale ?? 1.32;
    return {s, tx: 960 - s * (FX + FW / 2), ty: 560 - s * cy};
  };
  const keys = [{at: 0, floor: null as string | null}, ...cam].map((c) => ({at: c.at, ...target(c)}));
  const camS = track(t, keys.map((k) => ({at: k.at, v: k.s})), 1.1, E.inOut, 1);
  const camX = track(t, keys.map((k) => ({at: k.at, v: k.tx})), 1.1, E.inOut, 0);
  const camY = track(t, keys.map((k) => ({at: k.at, v: k.ty})), 1.1, E.inOut, 0);
  const stepW = steps.length ? (FW - (steps.length - 1) * 14) / steps.length : 0;

  return (
    <ExStage>
      <AbsoluteFill style={{transform: `translate(${camX}px, ${camY}px) scale(${camS})`, transformOrigin: '0 0'}}>
        {/* 台阶 */}
        {steps.map((s, i) => {
          const q = snap(`s:${s.id}`);
          const on = q.mark;
          const h = 78 + i * 13;
          const p = prog(t, appearAt + 0.06 * i, 0.8);
          return (
            <div key={s.id} style={{position: 'absolute', left: FX + i * (stepW + 14), top: 270 - h, width: stepW, height: h, borderRadius: 12, background: on > 0.5 ? x.cardLit : x.cardOff, border: `2px solid ${on > 0.5 ? rgba(x.accent, 0.55) : x.line}`, opacity: p * (0.5 + 0.5 * on), transform: `translateY(${(1 - p) * 30}px)`, boxShadow: on > 0.5 ? x.shadow : undefined, overflow: 'hidden'}}>
              <div style={{position: 'absolute', left: 16, bottom: s.sub ? 30 : 14, fontFamily: F.display, fontSize: fitSize(s.zh, stepW - 30, 34, 20), color: x.ink}}>{tight(s.zh)}</div>
              {s.sub ? <div style={{position: 'absolute', left: 16, bottom: 10, fontFamily: F.body, fontWeight: 700, fontSize: 15, color: x.sub, whiteSpace: 'nowrap'}}>{s.sub}</div> : null}
              {Number.isFinite(q.markedAt) ? <Flash at={q.markedAt} radius={12} /> : null}
            </div>
          );
        })}
        {flag
          ? (() => {
              const i = steps.findIndex((s) => s.id === flag.step);
              const p = springAt(t, flag.at, fps, SPR.bouncy);
              if (i < 0 || t < flag.at) return null;
              const h = 78 + i * 13;
              const left = FX + i * (stepW + 14) + stepW / 2;
              return (
                <div style={{position: 'absolute', left, top: 270 - h - 74, height: 74, transform: `translateY(${(1 - p) * -60}px)`, opacity: clamp01(p * 2)}}>
                  <div style={{position: 'absolute', left: -2, top: 0, width: 4, height: 74, background: x.accent}} />
                  <div style={{position: 'absolute', left: 2, top: 2, padding: '6px 16px', background: x.accent, color: x.onAccent, fontFamily: F.body, fontWeight: 900, fontSize: 24, borderRadius: '0 10px 10px 0', whiteSpace: 'nowrap'}}>{flag.zh}</div>
                </div>
              );
            })()
          : null}
        {/* 楼层 */}
        {floors.map((f, i) => {
          const q = snap(`f:${f.id}`);
          const p = prog(t, appearAt + 0.1 * (floors.length - i), 0.8);
          const roomW = (FW - LABEL - 20 - (f.rooms.length - 1) * 12) / Math.max(1, f.rooms.length);
          return (
            <div key={f.id} style={{position: 'absolute', left: FX, top: L.y(i), width: FW, height: L.h, borderRadius: 18, background: q.foc > 0.5 ? x.cardLit : x.card, border: `2px solid ${q.foc > 0.02 ? rgba(x.accent, 0.35 + 0.55 * q.foc) : x.line}`, boxShadow: q.foc > 0.02 ? `${x.shadow}, 0 0 ${40 * q.foc}px ${rgba(x.accent, 0.22 * q.foc)}` : x.shadow, opacity: p * (1 - 0.62 * q.dim), transform: `translateY(${(1 - p) * 40}px)`}}>
              <div style={{position: 'absolute', left: 24, top: 0, bottom: 0, width: LABEL - 30, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                <div style={{display: 'flex', alignItems: 'baseline', gap: 12, whiteSpace: 'nowrap'}}>
                  <span style={{fontFamily: F.display, fontSize: 46, color: x.accent}}>{f.tag}</span>
                  <span style={{fontFamily: F.display, fontSize: fitSize(f.zh, LABEL - 30 - 80, 40, 22), color: x.ink}}>{tight(f.zh)}</span>
                </div>
                {f.sub ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 18, color: x.sub, whiteSpace: 'nowrap'}}>{f.sub}</div> : null}
              </div>
              {f.rooms.map((r, k) => {
                const s = snap(`r:${r.id}`);
                const on = s.mark;
                return (
                  <div key={r.id} style={{position: 'absolute', left: LABEL + k * (roomW + 12), top: 14, width: roomW, height: L.h - 28, borderRadius: 12, background: on > 0.5 ? (x.light ? '#FFF3E6' : '#3A3329') : x.cardOff, border: `1.5px solid ${on > 0.5 ? rgba(x.accent, 0.5) : x.line}`, overflow: 'hidden'}}>
                    <div style={{position: 'absolute', left: 12, top: 12, fontFamily: F.body, fontWeight: 800, fontSize: fitSize(r.zh, roomW - 20, 28, 17), color: on > 0.5 ? x.ink : x.faint, whiteSpace: 'nowrap'}}>{r.zh}</div>
                    <div style={{position: 'absolute', left: 12, bottom: 12, display: 'flex', gap: 8}}>
                      {(r.icons ?? []).map((ic, j) => {
                        const pop = Number.isFinite(s.markedAt) ? springAt(t, s.markedAt + 0.08 + j * 0.07, fps, SPR.bouncy) : 0;
                        const img = /\.(png|jpe?g|webp|svg)$/i.test(ic);
                        return (
                          <div key={ic + j} style={{height: 40, minWidth: 40, padding: img ? 0 : '0 8px', borderRadius: 20, background: '#FFFFFF', color: C.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.body, fontWeight: 900, fontSize: 18, transform: `scale(${pop * on})`, boxShadow: '0 4px 10px rgba(0,0,0,0.25)', overflow: 'hidden'}}>
                            {img ? <Img src={staticFile(ic)} style={{width: 40, height: 40, objectFit: 'contain'}} /> : ic}
                          </div>
                        );
                      })}
                    </div>
                    {Number.isFinite(s.markedAt) ? <Flash at={s.markedAt} radius={12} /> : null}
                  </div>
                );
              })}
              {Number.isFinite(q.focusAt) ? <Flash at={q.focusAt} radius={18} peak={0.16} /> : null}
            </div>
          );
        })}
        {base
          ? (() => {
              const q = snap('base');
              const p = prog(t, appearAt, 0.8);
              return (
                <div style={{position: 'absolute', left: FX, top: L.bottom + GAP, width: FW, height: 52, borderRadius: 12, border: `2px solid ${rgba(x.accent, 0.25 + 0.6 * q.foc)}`, background: q.foc > 0.5 ? rgba(x.accent, 0.18) : x.cardOff, opacity: p * (1 - 0.6 * q.dim), display: 'flex', alignItems: 'center', gap: 18, padding: '0 24px', boxSizing: 'border-box'}}>
                  <span style={{fontFamily: F.display, fontSize: 30, color: x.accent}}>{tight(base.zh)}</span>
                  {base.sub ? <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 18, color: x.sub}}>{base.sub}</span> : null}
                </div>
              );
            })()
          : null}
        {/* 楼层旁标签 */}
        {tags.map((g) => {
          const i = floors.findIndex((f) => f.id === g.floor);
          const p = prog(t, g.at, 0.6, E.back) * (1 - prog(t, g.until ?? Infinity, 0.4));
          if (i < 0 || p <= 0) return null;
          return (
            <div key={g.zh} style={{position: 'absolute', left: FX + FW + 14, top: L.y(i) + L.h / 2 - 24, padding: '10px 18px', borderRadius: 10, background: x.accent, color: x.onAccent, fontFamily: F.body, fontWeight: 900, fontSize: 24, whiteSpace: 'nowrap', opacity: clamp01(p), transform: `translateX(${(1 - p) * 30}px)`}}>
              {g.zh}
            </div>
          );
        })}
        {/* 左侧上下箭头轴 */}
        {axis
          ? (() => {
              const p = prog(t, axis.at, 1.4, E.inOut);
              if (p <= 0) return null;
              const mid = (L.top + L.bottom) / 2;
              const half = ((L.bottom - L.top) / 2 - 62) * p;
              const label = (text: string, y: number) => <div style={{position: 'absolute', left: 40, width: 220, top: y, textAlign: 'center', fontFamily: F.body, fontWeight: 900, fontSize: 25, color: x.ink, opacity: p}}>{text}</div>;
              return (
                <>
                  <svg style={{position: 'absolute', left: 0, top: 0}} width={1920} height={1080}>
                    <line x1={150} y1={mid - half} x2={150} y2={mid + half} stroke={x.accent} strokeWidth={4} />
                    <path d={`M136 ${mid - half + 16} L150 ${mid - half} L164 ${mid - half + 16}`} fill="none" stroke={x.accent} strokeWidth={4} />
                    <path d={`M136 ${mid + half - 16} L150 ${mid + half} L164 ${mid + half - 16}`} fill="none" stroke={x.accent} strokeWidth={4} />
                  </svg>
                  {label(axis.up, mid - half - 46)}
                  {label(axis.down, mid + half + 14)}
                </>
              );
            })()
          : null}
        {/* 右侧问题卡 */}
        {asks.map((a, i) => {
          const p = prog(t, a.at, 0.6, E.back);
          if (p <= 0) return null;
          const latest = !asks.some((b) => b.at > a.at && t >= b.at);
          return (
            <div key={a.zh} style={{position: 'absolute', left: FX + FW + 16, top: L.top + i * 132, width: 264, height: 116, borderRadius: 14, background: x.card, border: `2px solid ${latest ? x.accent : x.line}`, boxShadow: x.shadow, opacity: clamp01(p * 1.4), transform: `translateX(${mix(50, 0, p)}px)`, padding: '12px 18px', boxSizing: 'border-box'}}>
              <div style={{fontFamily: F.display, fontSize: 28, color: x.accent, lineHeight: 1}}>{i + 1}</div>
              <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 900, fontSize: fitSize(a.zh, 226, 27, 18), color: x.ink, whiteSpace: 'nowrap'}}>{a.zh}</div>
              {a.sub ? <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 16, color: x.sub, whiteSpace: 'nowrap'}}>{a.sub}</div> : null}
              <Flash at={a.at} radius={14} />
            </div>
          );
        })}
      </AbsoluteFill>
      {title && t < (title.until ?? Infinity) ? <ExTitle zh={title.zh} en={title.en} at={title.at} /> : null}
      {/* 底部压一层，推近时下面的楼层不和字幕打架 */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 200, background: `linear-gradient(180deg, ${rgba(x.light ? '#FCF6EC' : '#0A0908', 0)} 0%, ${x.light ? '#FCF6EC' : '#0A0908'} 34%)`}} />
    </ExStage>
  );
};

/** 音效：镜头推拉轻风声，房间点亮两种点击轮换，插旗落下，问题卡、标签各一声。 */
export const levelMapSfx = (p: Pick<LevelMapProps, 'cues' | 'cam' | 'flag' | 'asks' | 'tags' | 'appearAt'>, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [{at: f((p.appearAt ?? 0) + 0.2), name: 'whoosh-soft', volume: 0.22}];
  (p.cam ?? []).forEach((c) => hits.push({at: f(c.at + 0.25), name: 'whoosh-soft', volume: 0.18}));
  let k = 0;
  p.cues.forEach((c) => {
    const m = c.mark === undefined ? [] : Array.isArray(c.mark) ? c.mark : [c.mark];
    if (m.some((id) => id.startsWith('r:') || id.startsWith('s:'))) hits.push({at: f(c.at), name: k++ % 2 ? 'click2' : 'click', volume: 0.22});
  });
  if (p.flag) hits.push({at: f(p.flag.at + 0.12), name: 'land', volume: 0.36});
  (p.asks ?? []).forEach((a) => hits.push({at: f(a.at), name: 'pop', volume: 0.22}));
  (p.tags ?? []).forEach((a) => hits.push({at: f(a.at), name: 'pop', volume: 0.2}));
  return hits;
};
