// CK92 素材大字 + 读数侧栏：配音片放官方演示 / 录屏 / 实拍的主力版式。
// full：素材铺满，中间大标题（可有一段高亮字），左下参数胶囊讲到哪个亮哪个；
// split：左素材、右读数卡（环形百分比 / 对比条 / 清单）。左下角固定标来源。
// 亮色片注意：full 版画面是素材铺满，这一段字幕照旧用奶油字深底板（给 Captions 的 ink 时段要跳过它）。
// 来源：2026-11-29 不露脸参考片 v5「一周 AI 大事」：每条新闻就是这两种版式交替，12–15 秒一条。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {Icon, fitSize, tight} from '../core/materials';
import {ExMedia, ExStage, Flash, MediaFill, roll, useEx} from './ex';

export type SpecPill = {at: number; big: string; small: string};
export type SpecSide =
  | {kind: 'ring'; at: number; title: string; value: number; label: string; note?: string}
  | {kind: 'bars'; at: number; title: string; rows: {zh: string; v: number; hi?: boolean}[]; suffix?: string; note?: string}
  | {kind: 'list'; at: number; title: string; items: {at: number; zh: string}[]};

export type MediaSpecProps = {
  media: ExMedia;
  layout?: 'full' | 'split';
  kicker?: string;
  title?: string;
  /** 标题里要高亮的那几个字 */
  accent?: string;
  titleAt?: number;
  /** full 版：大标题到几秒收掉（让素材露出来） */
  titleUntil?: number;
  pills?: SpecPill[];
  side?: SpecSide;
  /** 来源：只写真实出处 */
  source?: string;
};

const Hi: React.FC<{text: string; accent?: string; color: string}> = ({text, accent, color}) => {
  if (!accent || !text.includes(accent)) return <>{tight(text)}</>;
  const [a, ...rest] = text.split(accent);
  return (
    <>
      {tight(a)}
      <span style={{color}}>{tight(accent)}</span>
      {tight(rest.join(accent))}
    </>
  );
};

const Side: React.FC<{s: SpecSide}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const p = prog(t, s.at, 0.8);
  const max = s.kind === 'bars' ? Math.max(...s.rows.map((r) => r.v), 1) : 1;
  return (
    <div style={{position: 'absolute', left: 1236, top: 200, width: 604, height: 610, borderRadius: 22, background: x.card, border: `1.5px solid ${x.line}`, boxShadow: x.shadow, opacity: p, transform: `translateX(${(1 - p) * 60}px)`, padding: '34px 40px', boxSizing: 'border-box'}}>
      <div style={{fontFamily: F.display, fontSize: fitSize(s.title, 524, 42, 26), color: x.ink, whiteSpace: 'nowrap'}}>{tight(s.title)}</div>
      {s.kind === 'ring' ? (
        <>
          <svg width={524} height={370} viewBox="0 0 524 370" style={{marginTop: 18}}>
            <circle cx={262} cy={185} r={150} fill="none" stroke={x.line} strokeWidth={28} />
            <circle cx={262} cy={185} r={150} fill="none" stroke={x.accent} strokeWidth={28} strokeLinecap="round" pathLength={100} strokeDasharray={`${prog(t, s.at + 0.3, 2.2) * s.value} 100`} transform="rotate(-90 262 185)" />
            <text x={262} y={205} textAnchor="middle" fontFamily={F.display} fontSize={110} fill={x.ink}>
              {roll(t, s.value, s.at + 0.3, 2.2)}
              <tspan fontSize={50} fill={x.accent}>%</tspan>
            </text>
            <text x={262} y={258} textAnchor="middle" fontFamily={F.body} fontWeight={700} fontSize={24} fill={x.sub}>
              {s.label}
            </text>
          </svg>
          {s.note ? <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 24, color: x.sub, textAlign: 'center'}}>{s.note}</div> : null}
        </>
      ) : null}
      {s.kind === 'bars' ? (
        <>
          {s.rows.map((r, i) => {
            const at = s.at + 0.35 + i * 0.35;
            const q = prog(t, at, 1.4);
            return (
              <div key={r.zh} style={{marginTop: 38, opacity: clamp01(prog(t, at, 0.4) * 1.4)}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: F.body, fontWeight: 800, fontSize: 28, color: r.hi ? x.accent : x.ink}}>
                  <span>{r.zh}</span>
                  <span style={{fontFamily: F.display, fontSize: 52}}>
                    {roll(t, r.v, at, 1.4)}
                    <span style={{fontSize: 26}}>{s.suffix}</span>
                  </span>
                </div>
                <div style={{marginTop: 10, height: 24, borderRadius: 12, background: x.line}}>
                  <div style={{height: '100%', width: `${(r.v / max) * 100 * q}%`, borderRadius: 12, background: r.hi ? x.accent : x.sub}} />
                </div>
              </div>
            );
          })}
          {s.note ? <div style={{marginTop: 34, fontFamily: F.body, fontWeight: 700, fontSize: 22, color: x.sub}}>{s.note}</div> : null}
        </>
      ) : null}
      {s.kind === 'list'
        ? s.items.map((it) => {
            const q = prog(t, it.at, 0.6, E.back);
            const lit = t >= it.at;
            return (
              <div key={it.zh} style={{position: 'relative', marginTop: 24, display: 'flex', alignItems: 'center', gap: 18, padding: '18px 20px', borderRadius: 14, background: lit ? x.cardLit : x.cardOff, border: `1.5px solid ${lit ? rgba(x.accent, 0.5) : x.line}`, opacity: lit ? 1 : 0.45, boxSizing: 'border-box'}}>
                <div style={{width: 44, height: 44, borderRadius: 22, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: lit ? x.accent : x.line, transform: `scale(${lit ? 0.7 + 0.3 * q : 0.8})`}}>
                  <Icon name="check" size={28} color={x.onAccent} stroke={3.4} />
                </div>
                <div style={{fontFamily: F.body, fontWeight: 900, fontSize: fitSize(it.zh, 420, 32, 20), color: x.ink, whiteSpace: 'nowrap'}}>{it.zh}</div>
                <Flash at={it.at} radius={14} />
              </div>
            );
          })
        : null}
    </div>
  );
};

export const MediaSpec: React.FC<MediaSpecProps> = ({media, layout = 'full', kicker, title, accent, titleAt = 0.3, titleUntil = Infinity, pills = [], side, source}) => {
  const t = useSec();
  const x = useEx();
  const full = layout === 'full';
  const tp = prog(t, titleAt, 0.7);
  const tOut = prog(t, titleUntil, 0.6, E.in);
  const zoom = 1.02 + 0.03 * clamp01(t / 12);
  return (
    <ExStage>
      {full ? (
        <AbsoluteFill style={{overflow: 'hidden', background: C.ink}}>
          <AbsoluteFill style={{transform: `scale(${zoom})`}}>
            <MediaFill {...media} />
          </AbsoluteFill>
          <AbsoluteFill style={{background: `rgba(8,7,6,${0.34 * tp * (1 - tOut)})`}} />
          <AbsoluteFill style={{background: 'linear-gradient(180deg, transparent 52%, rgba(8,7,6,0.78) 100%)'}} />
        </AbsoluteFill>
      ) : (
        <div style={{position: 'absolute', left: 80, top: 200, width: 1124, height: 610, borderRadius: 22, overflow: 'hidden', background: '#0C0B0A', boxShadow: x.shadow, border: `1.5px solid ${x.line}`}}>
          <MediaFill {...media} fit={media.fit ?? 'contain'} />
        </div>
      )}
      {title && tp > 0 && tOut < 1 ? (
        full ? (
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 90, opacity: tp * (1 - tOut), transform: `scale(${1.1 - 0.1 * tp})`, filter: tp < 0.98 ? `blur(${(1 - tp) * 10}px)` : undefined}}>
            {kicker ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 38, color: C.cream, textShadow: '0 4px 18px rgba(0,0,0,0.8)'}}>{kicker}</div> : null}
            <div style={{fontFamily: F.display, fontSize: fitSize(title, 1640, 150, 70), lineHeight: 1.15, color: C.cream, whiteSpace: 'nowrap', textShadow: '0 8px 30px rgba(0,0,0,0.75)'}}>
              <Hi text={title} accent={accent} color={C.yellow} />
            </div>
          </AbsoluteFill>
        ) : (
          <div style={{position: 'absolute', left: 80, top: 84, opacity: tp * (1 - tOut), transform: `translateY(${(1 - tp) * 16}px)`}}>
            <div style={{fontFamily: F.display, fontSize: fitSize(title, 1500, 66, 36), color: x.ink, whiteSpace: 'nowrap'}}>
              <Hi text={title} accent={accent} color={x.accent} />
              {kicker ? <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 26, color: x.sub, marginLeft: 22}}>{kicker}</span> : null}
            </div>
          </div>
        )
      ) : null}
      {pills.length ? (
        <div style={{position: 'absolute', left: 80, top: full ? 760 : 836, display: 'flex', gap: 16}}>
          {pills.map((p) => {
            const lit = t >= p.at;
            const q = prog(t, pills[0].at - 0.25, 0.6);
            return (
              <div key={p.big + p.small} style={{position: 'relative', minWidth: 190, padding: '12px 24px 14px', borderRadius: 14, background: full ? 'rgba(14,12,10,0.82)' : x.card, border: `2px solid ${lit ? (full ? C.yellow : x.accent) : full ? rgba(C.cream, 0.2) : x.line}`, boxShadow: full ? undefined : x.shadow, opacity: q * (lit ? 1 : 0.38), transform: `translateY(${(1 - q) * 20 - (lit ? 6 * prog(t, p.at, 0.5) : 0)}px)`}}>
                <div style={{fontFamily: F.display, fontSize: 48, lineHeight: 1.1, color: lit ? (full ? C.yellow : x.accent) : full ? C.cream : x.ink, whiteSpace: 'nowrap'}}>{tight(p.big)}</div>
                <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 20, color: full ? rgba(C.cream, 0.7) : x.sub, whiteSpace: 'nowrap'}}>{p.small}</div>
                <Flash at={p.at} radius={14} />
              </div>
            );
          })}
        </div>
      ) : null}
      {side && !full ? <Side s={side} /> : null}
      {source ? <div style={{position: 'absolute', left: 40, bottom: 26, fontFamily: F.body, fontWeight: 600, fontSize: 19, color: full ? rgba(C.cream, 0.72) : x.sub}}>来源：{source}</div> : null}
    </ExStage>
  );
};

/** 音效：标题落位一声大风声，胶囊两种点击轮换，环形读数滴答 + 叮，清单逐项点击。 */
export const mediaSpecSfx = (p: MediaSpecProps, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  if (p.title) hits.push({at: f((p.titleAt ?? 0.3) + 0.15), name: 'whoosh-cine', volume: 0.24});
  (p.pills ?? []).forEach((q, i) => hits.push({at: f(q.at), name: i % 2 ? 'click2' : 'click', volume: 0.24}));
  const s = p.layout === 'split' ? p.side : undefined;
  if (s?.kind === 'ring') hits.push({at: f(s.at + 0.3), name: 'tick', volume: 0.18}, {at: f(s.at + 1.35), name: 'ding', volume: 0.26});
  if (s?.kind === 'bars') s.rows.forEach((_, i) => hits.push({at: f(s.at + 0.35 + i * 0.35), name: 'pop', volume: 0.2}));
  if (s?.kind === 'list') s.items.forEach((it, i) => hits.push({at: f(it.at), name: i % 2 ? 'click2' : 'click', volume: 0.24}));
  return hits;
};
