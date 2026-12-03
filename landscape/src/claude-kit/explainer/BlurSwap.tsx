// CK91 虚化叠化换场：配音片的换场骨架。每一幕垫一层压暗、虚掉的实拍（还在动），换幕时旧画面虚掉放大淡出，
// 新画面从虚到实浮上来（约 0.3 秒，不弹不滑）。每一幕里的组件时间从 0 算起（本幕开始 = 0 秒）。
// 来源：2026-11-29 不露脸参考片 v1 / v4：图表和卡片后面一直垫着实拍，换场全部用模糊叠化，片子不“像 PPT”主要靠这个。
import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {E, clamp01, prog, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {ExMedia, ExStage, MediaFill, useEx} from './ex';

export type SwapScene = {
  /** 这一幕从第几秒开始 */
  at: number;
  node: React.ReactNode;
  /** 垫底实拍 / 图（可省 = 只用舞台底色）。dim 0–1 越大越暗 */
  bed?: ExMedia & {dim?: number; blur?: number};
};

const Bed: React.FC<{bed: NonNullable<SwapScene['bed']>; len: number}> = ({bed, len}) => {
  const t = useSec();
  const x = useEx();
  const {dim = 0.68, blur = 14, ...m} = bed;
  const z = 1.08 + 0.05 * clamp01(t / Math.max(1, len));
  return (
    <AbsoluteFill style={{overflow: 'hidden', opacity: x.light ? 0.13 : 1}}>
      <AbsoluteFill style={{transform: `scale(${z})`, filter: x.light ? `blur(${blur + 6}px) saturate(0.7)` : `blur(${blur}px) brightness(${1 - dim}) saturate(0.85)`}}>
        <MediaFill {...m} />
      </AbsoluteFill>
      {x.light ? null : <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,9,8,0.35) 0%, rgba(10,9,8,0.05) 40%, rgba(10,9,8,0.75) 100%)'}} />}
    </AbsoluteFill>
  );
};

const Layer: React.FC<{s: SwapScene; len: number; first: boolean}> = ({s, len, first}) => {
  const t = useSec();
  const pin = first ? 1 : prog(t, 0, 0.7);
  // 旧画面提前 0.18 秒开始虚出，新画面浮上来时旧字已经认不出，不会两层字叠着读
  const pout = prog(t, len - 0.18, 0.62, E.inOut);
  const op = pin * (1 - pout);
  if (op <= 0.001) return null;
  const blur = (1 - pin) * 14 + Math.min(1, pout * 1.6) * 24;
  const scale = 0.985 + 0.015 * pin + 0.045 * pout;
  return (
    <AbsoluteFill style={{opacity: op}}>
      {s.bed ? <Bed bed={s.bed} len={len} /> : null}
      <AbsoluteFill style={{filter: blur > 0.3 ? `blur(${blur}px)` : undefined, transform: `scale(${scale})`}}>{s.node}</AbsoluteFill>
    </AbsoluteFill>
  );
};

export const BlurSwap: React.FC<{scenes: SwapScene[]; /** 最后一幕结束的秒数 */ end: number}> = ({scenes, end}) => {
  const {fps} = useVideoConfig();
  return (
    <ExStage>
      {scenes.map((s, i) => {
        const next = scenes[i + 1]?.at ?? end;
        const len = next - s.at;
        return (
          <Sequence key={i} from={Math.round(s.at * fps)} durationInFrames={Math.max(1, Math.round((len + 0.35) * fps))}>
            <Layer s={s} len={len} first={i === 0} />
          </Sequence>
        );
      })}
    </ExStage>
  );
};

/** 音效：每次换场一声很轻的风声（第一幕不配）。 */
export const blurSwapSfx = (scenes: SwapScene[], fps: number): SfxHit[] => scenes.slice(1).map((s) => ({at: Math.round((s.at + 0.1) * fps), name: 'whoosh-soft', volume: 0.14}));
