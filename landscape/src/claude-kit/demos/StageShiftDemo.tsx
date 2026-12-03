// CK88 人物框变形 · 横版样片（库 Demo 口播《AI 写脚本一股 AI 味》前 23 秒）。
// 每出现一块新内容换一次框：讲话以圆为主，“一开口就是 AI 味”“都塞进同一个提示词里”这两句重点变大卡片看表情。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {SfxTrack} from '../core/sfx';
import {C, F, TITLE_GRADIENT_STYLE} from '../core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../core/time';
import {StageBeat, StageShape, StageShift, autoStage, stageFree, stageSfx} from '../system/StageShift';
import {DemoLabel} from './DemoLabel';

const BEATS: (StageBeat & {until: number})[] = [
  {at: 0, until: 2.2, content: 'none'},
  {at: 2.2, until: 5.566, content: 'left'}, // 提示词不够长
  {at: 5.566, until: 9.1, content: 'wide'}, // 身份、经历、语气、案例
  {at: 9.1, until: 11.2, content: 'right'}, // 一页 → 十几页
  {at: 11.2, until: 13.733, content: 'left', focus: true}, // 一开口就是 AI 味
  {at: 13.733, until: 16.233, content: 'none', focus: true}, // 为什么呢
  {at: 16.233, until: 18.5, content: 'right'}, // 不是 AI 记不住
  {at: 18.5, until: 23.4, content: 'right', focus: true}, // 都塞进了同一个提示词里
];
const KEYS = autoStage(BEATS);
const shapeAt = (t: number): StageShape => [...KEYS].reverse().find((k) => k.at <= t)?.shape ?? 'full';

/** 内容块：在框空出来的区域里进场，下一块内容来之前退场 */
const Slot: React.FC<{i: number; children: (p: number, t: number) => React.ReactNode}> = ({i, children}) => {
  const t = useSec();
  const b = BEATS[i];
  const key = KEYS.find((k) => Math.abs(k.at - b.at) < 0.2);
  const area = key ? stageFree(key.shape) : null;
  if (!area || t < b.at - 0.1 || t > b.until + 0.1) return null;
  const p = prog(t, b.at + 0.12, 0.4);
  const out = 1 - clamp01((t - (b.until - 0.18)) / 0.18);
  return (
    <div style={{position: 'absolute', left: area.x, top: area.y, width: area.w, height: area.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: p * out}}>
      {children(p, t)}
    </div>
  );
};

const Kicker: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 40, color: rgba(C.cream, 0.72), letterSpacing: 2, marginBottom: 18}}>{children}</div>
);
const Big: React.FC<{size?: number; children: React.ReactNode}> = ({size = 128, children}) => (
  <div style={{...TITLE_GRADIENT_STYLE, fontSize: size, lineHeight: 1.12}}>{children}</div>
);
const Chip: React.FC<{text: string; at: number; t: number}> = ({text, at, t}) => {
  const p = prog(t, at, 0.3, E.back);
  return (
    <div style={{padding: '18px 34px', borderRadius: 16, background: rgba(C.cream, 0.08), border: `2px solid ${rgba(C.yellow, 0.75 * p)}`, fontFamily: F.body, fontWeight: 800, fontSize: 56, color: C.cream, opacity: clamp01(p * 1.4), transform: `translateY(${(1 - p) * 30}px) scale(${0.85 + 0.15 * p})`}}>
      {text}
    </div>
  );
};

const CHIPS = [{text: '身份', at: 7.05}, {text: '经历', at: 7.6}, {text: '语气', at: 8.17}, {text: '案例', at: 8.72}];

const Content: React.FC = () => (
  <>
    <Slot i={1}>{() => (<><Kicker>以前以为</Kicker><Big>提示词<br />不够长</Big></>)}</Slot>
    <Slot i={2}>
      {(_, t) => (
        <>
          <Kicker>我就一直往里面加</Kicker>
          <div style={{display: 'flex', gap: 28, marginTop: 10}}>{CHIPS.map((c) => <Chip key={c.text} {...c} t={t} />)}</div>
        </>
      )}
    </Slot>
    <Slot i={3}>
      {(_, t) => {
        const n = t < 10 ? 1 : Math.min(12, 1 + Math.floor((t - 10) / 0.08));
        return (
          <>
            <Kicker>{t < 10 ? '一页还不够' : '我加到了'}</Kicker>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 18}}>
              <Big size={190}>{n >= 12 ? '十几' : n}</Big>
              <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 64, color: C.cream}}>页</span>
            </div>
          </>
        );
      }}
    </Slot>
    <Slot i={4}>{() => (<><Kicker>结果还是</Kicker><Big size={140}>一开口<br />就是 AI 味</Big></>)}</Slot>
    <Slot i={6}>
      {(_, t) => {
        const s = prog(t, 17.0, 0.35);
        return (
          <>
            <Kicker>不是</Kicker>
            <div style={{position: 'relative', display: 'inline-block', alignSelf: 'flex-start'}}>
              <Big size={150}>AI 记不住</Big>
              <div style={{position: 'absolute', left: -10, right: -10, top: '52%', height: 8, borderRadius: 4, background: C.red, transform: `scaleX(${s})`, transformOrigin: 'left'}} />
            </div>
          </>
        );
      }}
    </Slot>
    <Slot i={7}>
      {(_, t) => (
        <>
          <Kicker>是我把所有东西</Kicker>
          <div style={{position: 'relative', width: 900, height: 420, borderRadius: 24, border: `3px solid ${rgba(C.yellow, 0.8)}`, background: rgba(C.cream, 0.05)}}>
            <div style={{position: 'absolute', left: 32, top: 24, fontFamily: F.body, fontWeight: 800, fontSize: 40, color: C.yellow}}>同一个提示词</div>
            {CHIPS.map((c, k) => {
              const p = prog(t, 20.1 + k * 0.35, 0.45, E.back);
              return (
                <div key={c.text} style={{position: 'absolute', left: 40 + k * 210, top: 150 + (k % 2) * 110, padding: '14px 28px', borderRadius: 14, background: rgba(C.cream, 0.1), border: `2px solid ${rgba(C.cream, 0.4)}`, fontFamily: F.body, fontWeight: 800, fontSize: 46, color: C.cream, opacity: clamp01(p * 1.5), transform: `translateY(${(1 - p) * -260}px)`}}>
                  {c.text}
                </div>
              );
            })}
          </div>
        </>
      )}
    </Slot>
  </>
);

const Stage: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(120% 90% at 50% 40%, ${C.stage2} 0%, ${C.stage} 70%)`}}>
    <AbsoluteFill style={{backgroundImage: `radial-gradient(${rgba(C.cream, 0.08)} 1.5px, transparent 1.6px)`, backgroundSize: '34px 34px', opacity: 0.8}} />
    <Content />
  </AbsoluteFill>
);

export const CK88Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const pops = CHIPS.map((c) => ({at: Math.round(c.at * 30), name: 'pop' as const}));
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StageShift keys={KEYS} under={<Stage />} />
      <SfxTrack hits={[...stageSfx(KEYS), ...pops]} />
      <Captions lines={AROLL_LINES} />
      <DemoLabel id="CK88" name="人物框变形" note={shapeAt(t)} />
    </AbsoluteFill>
  );
};
export const CK88_FRAMES = Math.round(23.4 * 30);
