// CK94 流水时间轴：大时钟跳时间，时间线一段段走过去，每到一站亮出一张做出来的东西（缩略图 + 名字 + 时间戳），
// 最后用括号框出总时长。适合“发一句话就去睡了，几点做完什么”“一天 / 一单的流程用了多久”。时间只写真实记录。
// 来源：2026-11-29 不露脸参考片 v6「23:29 开工 → 01:23 剪完 → 02:17 发布」，用时间戳当证据。
import React from 'react';
import {useVideoConfig} from 'remotion';
import {F} from '../core/tokens';
import {E, SPR, clamp01, prog, rgba, springAt, track, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {Icon, IconName, fitSize, tight} from '../core/materials';
import {ExStage, Flash, MediaFill, useEx} from './ex';

export type ClockNode = {at: number; clock: string; zh: string; thumb?: string; icon?: IconName};
export type ClockTimelineProps = {
  nodes: ClockNode[];
  bracket?: {at: number; from: number; to: number; zh: string; sub?: string};
  note?: {at: number; zh: string};
};

const toMin = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

export const ClockTimeline: React.FC<ClockTimelineProps> = ({nodes, bracket, note}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useVideoConfig();
  const n = nodes.length;
  // 跨过午夜时分钟数继续往上加
  const mins: number[] = [];
  nodes.forEach((nd, i) => {
    let m = toMin(nd.clock);
    while (i > 0 && m < mins[i - 1]) m += 1440;
    mins.push(m);
  });
  const now = track(t, nodes.map((nd, i) => ({at: nd.at, v: mins[i]})), 1.2, E.inOut, mins[0]);
  const hh = Math.floor((Math.round(now) % 1440) / 60);
  const mm = Math.round(now) % 60;
  const X0 = 200;
  const X1 = 1720;
  const xs = (i: number) => (n === 1 ? 960 : X0 + ((X1 - X0) * i) / (n - 1));
  const head = track(t, nodes.map((nd, i) => ({at: nd.at - 0.2, v: xs(i)})), 0.9, E.inOut, X0);
  const LY = 650;
  const tw = Math.min(236, (X1 - X0) / Math.max(1, n - 1) - 24);
  return (
    <ExStage>
      <div style={{position: 'absolute', left: 0, right: 0, top: 110, textAlign: 'center', fontFamily: F.display, fontSize: 190, lineHeight: 1, color: x.ink, fontVariantNumeric: 'tabular-nums', opacity: prog(t, nodes[0].at - 0.3, 0.6)}}>
        {String(hh).padStart(2, '0')}
        <span style={{color: x.accent}}>:</span>
        {String(mm).padStart(2, '0')}
      </div>
      {note ? <div style={{position: 'absolute', left: 0, right: 0, top: 318, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 34, color: x.sub, opacity: prog(t, note.at, 0.6)}}>{note.zh}</div> : null}
      <div style={{position: 'absolute', left: X0, top: LY - 3, width: X1 - X0, height: 6, borderRadius: 3, background: x.line}} />
      <div style={{position: 'absolute', left: X0, top: LY - 3, width: Math.max(0, head - X0), height: 6, borderRadius: 3, background: x.accent}} />
      {nodes.map((nd, i) => {
        if (t < nd.at) return null;
        const q = springAt(t, nd.at, fps, SPR.snappy);
        return (
          <React.Fragment key={nd.zh + i}>
            <div style={{position: 'absolute', left: xs(i) - 15, top: LY - 15, width: 30, height: 30, borderRadius: 15, background: x.accent, border: `5px solid ${x.stage}`, boxSizing: 'border-box', transform: `scale(${q})`}} />
            <div style={{position: 'absolute', left: xs(i) - tw / 2, top: 420, width: tw, height: 150, borderRadius: 14, overflow: 'hidden', background: x.card, border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: clamp01(q * 1.6), transform: `translateY(${(1 - q) * 40}px) scale(${0.85 + 0.15 * q})`}}>
              {nd.thumb ? (
                <MediaFill src={nd.thumb} />
              ) : (
                <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Icon name={nd.icon ?? 'doc'} size={72} color={x.accent} stroke={2} />
                </div>
              )}
              <Flash at={nd.at} radius={14} />
            </div>
            <div style={{position: 'absolute', left: xs(i) - 140, width: 280, top: LY + 28, textAlign: 'center', fontFamily: F.body, fontWeight: 900, fontSize: fitSize(nd.zh, 260, 32, 20), color: x.ink, opacity: clamp01(q * 1.6), whiteSpace: 'nowrap'}}>{nd.zh}</div>
            <div style={{position: 'absolute', left: xs(i) - 140, width: 280, top: LY + 74, textAlign: 'center', fontFamily: F.body, fontWeight: 700, fontSize: 22, color: x.sub, opacity: clamp01(q * 1.6), fontVariantNumeric: 'tabular-nums'}}>{nd.clock}</div>
          </React.Fragment>
        );
      })}
      {bracket
        ? (() => {
            const p = prog(t, bracket.at, 1.0, E.inOut);
            if (p <= 0) return null;
            const a = xs(bracket.from);
            const b = xs(bracket.to);
            const w = (b - a) * p;
            const mid = (a + b) / 2;
            return (
              <>
                <div style={{position: 'absolute', left: mid - w / 2, top: LY + 112, width: w, height: 18, borderLeft: `4px solid ${rgba(x.accent, 0.9)}`, borderRight: `4px solid ${rgba(x.accent, 0.9)}`, borderBottom: `4px solid ${rgba(x.accent, 0.9)}`, borderRadius: '0 0 10px 10px'}} />
                <div style={{position: 'absolute', left: mid - 500, width: 1000, top: LY + 146, textAlign: 'center', opacity: prog(t, bracket.at + 0.35, 0.6), whiteSpace: 'nowrap'}}>
                  {bracket.sub ? <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 26, color: x.sub, marginRight: 18}}>{bracket.sub}</span> : null}
                  <span style={{fontFamily: F.display, fontSize: 66, color: x.accent}}>{tight(bracket.zh)}</span>
                </div>
              </>
            );
          })()
        : null}
    </ExStage>
  );
};

/** 音效：每到一站一声点击（时钟滚动配滴答），总时长落一声叮。 */
export const clockTimelineSfx = (p: ClockTimelineProps, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  p.nodes.forEach((n, i) => {
    if (i > 0) hits.push({at: f(n.at), name: 'tick', volume: 0.12});
    hits.push({at: f(n.at), name: i % 2 ? 'click2' : 'click', volume: 0.26});
  });
  if (p.bracket) hits.push({at: f(p.bracket.at + 0.45), name: 'ding', volume: 0.32});
  return hits;
};
