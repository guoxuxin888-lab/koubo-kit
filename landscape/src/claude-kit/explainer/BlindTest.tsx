// CK95 同台盲测：2–4 个选手并排放同一题的成片，先只写“选手 A / B / C”，看完公布名字、打分数、过检查。
// 适合工具 / 模型 / 方案横评、两版话术对比。分数、名字只写作者真测出来的。
// 来源：2026-11-29 不露脸参考片 v3「三个模型盲测做视频」：先藏名字，观众会跟着猜，公布那一下是全片最大的钩子。
import React from 'react';
import {useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, SPR, clamp01, prog, rgba, springAt, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {Icon, fitSize, tight} from '../core/materials';
import {ExMedia, ExStage, ExTitle, Flash, MediaFill, roll, useEx} from './ex';

export type BlindColumn = {id: string; media: ExMedia; blind: string; name: string; score?: number; note?: string};
export type BlindTestProps = {
  columns: BlindColumn[];
  /** 公布名字的秒数；一个数 = 依次公布（间隔 stagger），数组 = 每列单独给 */
  revealAt: number | number[];
  stagger?: number;
  scoreAt?: number | number[];
  scoreLabel?: string;
  pass?: {at: number; zh: string};
  /** 开场把同一份题目纸盖在几列上面 */
  prompt?: {at: number; until: number; title: string; lines: string[]};
  title?: string;
};

const atOf = (v: number | number[] | undefined, i: number, stagger: number) => (v === undefined ? Infinity : Array.isArray(v) ? v[i] ?? Infinity : v + i * stagger);

export const BlindTest: React.FC<BlindTestProps> = ({columns, revealAt, stagger = 0.8, scoreAt, scoreLabel = '打分', pass, prompt, title}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useVideoConfig();
  const n = columns.length;
  const gap = 36;
  const w = Math.min(760, (1800 - gap * (n - 1)) / n);
  const h = Math.round((w * 9) / 16);
  const left0 = (1920 - (w * n + gap * (n - 1))) / 2;
  const top = 330 - Math.max(0, h - 330) / 2;
  const scores = columns.map((c) => c.score).filter((s): s is number => s !== undefined);
  const best = Math.max(...scores, -Infinity);
  const worst = Math.min(...scores, Infinity);
  return (
    <ExStage>
      {title ? <ExTitle zh={title} at={0.1} /> : null}
      {columns.map((c, i) => {
        const left = left0 + i * (w + gap);
        const p = prog(t, 0.1 + i * 0.12, 0.8);
        const r = atOf(revealAt, i, stagger);
        const flip = prog(t, r, 0.5, E.inOut);
        const shown = flip > 0.5;
        const sa = atOf(scoreAt, i, stagger);
        const sp = t >= sa ? springAt(t, sa, fps, SPR.snappy) : 0;
        const color = c.score === best ? x.accent : c.score === worst && n > 2 ? C.red : x.ink;
        const tabW = Math.min(w, 520);
        return (
          <div key={c.id} style={{position: 'absolute', left, top: 0, width: w, opacity: p, transform: `translateY(${(1 - p) * 50}px)`}}>
            <div style={{position: 'absolute', left: (w - tabW) / 2, top: top - 100, width: tabW, height: 74, borderRadius: 37, background: shown ? x.accent : x.card, border: `2px solid ${shown ? x.accent : x.line}`, boxShadow: x.shadow, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scaleY(${Math.max(0.04, Math.abs(1 - 2 * flip))})`}}>
              <span style={{fontFamily: F.display, fontSize: fitSize(shown ? c.name : c.blind, tabW - 50, 44, 24), color: shown ? x.onAccent : x.ink, whiteSpace: 'nowrap'}}>{tight(shown ? c.name : c.blind)}</span>
            </div>
            <div style={{position: 'absolute', left: 0, top, width: w, height: h, borderRadius: 18, overflow: 'hidden', background: '#0C0B0A', border: `2px solid ${c.score === best && t >= sa ? x.accent : x.line}`, boxShadow: x.shadow}}>
              <MediaFill {...c.media} />
              {Number.isFinite(r) ? <Flash at={r + 0.12} radius={18} peak={0.35} /> : null}
            </div>
            {c.score !== undefined && t >= sa ? (
              <div style={{position: 'absolute', left: 0, top: top + h + 24, width: w, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 14, opacity: clamp01(sp * 1.6), transform: `scale(${0.7 + 0.3 * sp})`}}>
                <span style={{fontFamily: F.display, fontSize: 112, lineHeight: 1, color, fontVariantNumeric: 'tabular-nums'}}>{roll(t, c.score, sa, 1.2)}</span>
                <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 26, color: x.sub}}>分 · {scoreLabel}</span>
              </div>
            ) : null}
            {c.note && t >= sa ? <div style={{position: 'absolute', left: 0, width: w, top: top + h + 150, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 26, color: x.sub, opacity: prog(t, sa + 0.4, 0.6)}}>{c.note}</div> : null}
            {pass && t >= pass.at ? (
              <div style={{position: 'absolute', left: w - 34, top: top - 24, width: 58, height: 58, borderRadius: 29, background: C.green, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${springAt(t, pass.at + i * 0.12, fps, SPR.bouncy)})`, boxShadow: '0 8px 18px rgba(0,0,0,0.3)'}}>
                <Icon name="check" size={34} color="#FFFFFF" stroke={3.8} />
              </div>
            ) : null}
          </div>
        );
      })}
      {pass ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 836, display: 'flex', justifyContent: 'center', opacity: prog(t, pass.at + 0.3, 0.6)}}>
          <div style={{padding: '12px 34px', borderRadius: 40, background: x.light ? C.ink : rgba(C.cream, 0.95), color: x.light ? C.cream : C.ink, fontFamily: F.body, fontWeight: 900, fontSize: 30}}>{pass.zh}</div>
        </div>
      ) : null}
      {prompt
        ? (() => {
            const p = prog(t, prompt.at, 0.7, E.back) * (1 - prog(t, prompt.until, 0.5, E.in));
            if (p <= 0) return null;
            return (
              <div style={{position: 'absolute', left: 560, top: 280, width: 800, padding: '44px 56px', borderRadius: 18, background: '#FFFDF8', color: C.ink, boxShadow: '0 40px 90px rgba(0,0,0,0.5)', opacity: clamp01(p * 1.4), transform: `rotate(${-1.6 * p}deg) scale(${0.86 + 0.14 * p})`, boxSizing: 'border-box'}}>
                <div style={{fontFamily: F.display, fontSize: 46}}>{tight(prompt.title)}</div>
                {prompt.lines.map((l) => <div key={l} style={{marginTop: 18, fontFamily: F.body, fontWeight: 700, fontSize: 28, lineHeight: 1.5, color: '#3A342E'}}>{l}</div>)}
              </div>
            );
          })()
        : null}
    </ExStage>
  );
};

/** 音效：题目纸翻出来，公布名字短促一刺，打分滴答 + 叮，全部通过成功音。 */
export const blindTestSfx = (p: BlindTestProps, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  if (p.prompt) hits.push({at: f(p.prompt.at + 0.12), name: 'page', volume: 0.34});
  p.columns.forEach((c, i) => {
    const r = atOf(p.revealAt, i, p.stagger ?? 0.8);
    if (Number.isFinite(r)) hits.push({at: f(r + 0.15), name: 'stinger', volume: 0.22});
    const s = atOf(p.scoreAt, i, p.stagger ?? 0.8);
    if (c.score !== undefined && Number.isFinite(s)) hits.push({at: f(s), name: 'tick', volume: 0.16}, {at: f(s + 0.6), name: 'ding', volume: 0.24});
  });
  if (p.pass) hits.push({at: f(p.pass.at + 0.1), name: 'success', volume: 0.3});
  return hits;
};
