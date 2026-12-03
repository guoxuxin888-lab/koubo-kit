// CK96 天平取舍：左盘先放“代价 / 少拿的那个”，右盘一件件砸下“换来什么”，每落一件天平往右沉一下、晃两下停住，最后给结论。
// 适合“它也有代价，但是…”“少赚一点换稳定”“贵在哪、省在哪”。比两列打勾更像在掂量。
// 来源：2026-11-29 不露脸参考片 v2「少拿一点，换账号安全」。
import React from 'react';
import {useVideoConfig} from 'remotion';
import {F} from '../core/tokens';
import {E, SPR, clamp01, prog, rgba, springAt, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {fitSize, tight} from '../core/materials';
import {ExStage, ExTitle, Flash, useEx} from './ex';

export type BalanceItem = {at: number; zh: string; sub?: string; weight?: number};
export type BalanceProps = {
  left: BalanceItem;
  rights: BalanceItem[];
  verdict?: {at: number; zh: string};
  title?: string;
  /** 每一份重量偏几度 */
  degPerWeight?: number;
};

const PIVOT = {x: 960, y: 300};
const ARM = 520;
const HANG = 330;
const CARD_H = 92;

export const Balance: React.FC<BalanceProps> = ({left, rights, verdict, title, degPerWeight = 7}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useVideoConfig();
  const sp = (at: number) => (t >= at ? springAt(t, at, fps, SPR.bouncy) : 0);
  const raw = -(left.weight ?? 1) * sp(left.at) + rights.reduce((a, r) => a + (r.weight ?? 1) * sp(r.at), 0);
  const deg = Math.max(-13, Math.min(13, raw * degPerWeight));
  const rad = (deg * Math.PI) / 180;
  const end = (side: -1 | 1) => ({x: PIVOT.x + side * ARM * Math.cos(rad), y: PIVOT.y + side * ARM * Math.sin(rad)});
  const p = prog(t, 0.1, 0.9);
  const pan = (side: -1 | 1, items: BalanceItem[], hi: boolean) => {
    const e = end(side);
    const py = e.y + HANG;
    return (
      <React.Fragment key={side}>
        <svg style={{position: 'absolute', left: 0, top: 0}} width={1920} height={1080}>
          <line x1={e.x} y1={e.y} x2={e.x - 190} y2={py} stroke={x.faint} strokeWidth={3} />
          <line x1={e.x} y1={e.y} x2={e.x + 190} y2={py} stroke={x.faint} strokeWidth={3} />
          <rect x={e.x - 220} y={py} width={440} height={18} rx={9} fill={x.ink} />
          <circle cx={e.x} cy={e.y} r={12} fill={x.accent} />
        </svg>
        {items.map((it, i) => {
          if (t < it.at - 0.3) return null;
          const fall = prog(t, it.at - 0.3, 0.6, E.in);
          const bounce = t >= it.at ? Math.sin(Math.min(1, (t - it.at) / 0.22) * Math.PI) * 10 : 0;
          const y = py - (i + 1) * (CARD_H + 8) + 2;
          return (
            <div key={it.zh} style={{position: 'absolute', left: e.x - 200, top: y - (1 - fall) * 260 - bounce, width: 400, height: CARD_H, borderRadius: 14, background: hi ? x.accent : x.card, border: `2px solid ${hi ? x.accent : x.line}`, boxShadow: x.shadow, opacity: clamp01(fall * 2.2), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
              <div style={{fontFamily: F.display, fontSize: fitSize(it.zh, 370, 44, 22), lineHeight: 1.1, color: hi ? x.onAccent : x.ink, whiteSpace: 'nowrap'}}>{tight(it.zh)}</div>
              {it.sub ? <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 19, color: hi ? rgba(x.onAccent, 0.75) : x.sub, whiteSpace: 'nowrap'}}>{it.sub}</div> : null}
              <Flash at={it.at} radius={14} />
            </div>
          );
        })}
      </React.Fragment>
    );
  };
  return (
    <ExStage>
      {title ? <ExTitle zh={title} at={0.1} /> : null}
      <div style={{position: 'absolute', inset: 0, opacity: p, transform: `translateY(${(1 - p) * 40}px)`}}>
        <svg style={{position: 'absolute', left: 0, top: 0}} width={1920} height={1080}>
          <rect x={PIVOT.x - 10} y={PIVOT.y} width={20} height={500} rx={6} fill={x.faint} />
          <rect x={PIVOT.x - 170} y={PIVOT.y + 492} width={340} height={22} rx={11} fill={x.ink} />
          <line x1={end(-1).x} y1={end(-1).y} x2={end(1).x} y2={end(1).y} stroke={x.ink} strokeWidth={16} strokeLinecap="round" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r={28} fill={x.accent} stroke={x.stage} strokeWidth={7} />
        </svg>
        {pan(-1, [left], false)}
        {pan(1, rights, true)}
      </div>
      {verdict ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 836, textAlign: 'center', fontFamily: F.display, fontSize: 60, color: x.accent, opacity: prog(t, verdict.at, 0.5), transform: `scale(${1.15 - 0.15 * prog(t, verdict.at, 0.5, E.out)})`}}>{tight(verdict.zh)}</div>
      ) : null}
    </ExStage>
  );
};

/** 音效：每件落盘一声（两种轮换），结论盖章。 */
export const balanceSfx = (p: BalanceProps, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [p.left, ...p.rights].map((it, i) => ({at: f(it.at), name: i % 2 ? 'toy-drop' : 'land', volume: i % 2 ? 0.26 : 0.34}) as SfxHit);
  if (p.verdict) hits.push({at: f(p.verdict.at + 0.08), name: 'stamp', volume: 0.38});
  return hits;
};
