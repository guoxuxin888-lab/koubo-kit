// 系统层演示：CK01 人物机位 · CK02 章节卡→签 · CK03 步骤轨 · CK04 母题底
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Captions, useBrandFonts} from '../core/captions';
import {Bi, Glass, Chip} from '../core/materials';
import {Presenter, Shot} from '../core/presenter';
import {C} from '../core/tokens';
import {prog, rgba, useSec, window01} from '../core/time';
import {stepIndex} from '../core/cues';
import {Chapter} from '../system/Chapter';
import {StepRail} from '../system/StepRail';
import {DemoLabel} from './DemoLabel';

// ── CK01 ────────────────────────────────────────────────
const SHOTS: (Shot & {label: string})[] = [
  {at: 0, mode: 'full', label: '全屏'},
  {at: 4.9, mode: 'push', zoom: 1.2, label: '推近'},
  {at: 5.6, mode: 'circle', anchor: 'bl', label: '圆窗 · 左下'},
  {at: 9.1, mode: 'rect', anchor: 'br', label: '方窗 · 右下'},
  {at: 11.2, mode: 'side', label: '侧窗'},
  {at: 13.7, mode: 'push', zoom: 1.32, label: '推近'},
  {at: 14.6, mode: 'full', label: '全屏'},
  {at: 18.5, mode: 'circle', anchor: 'tr', label: '圆窗 · 右上'},
  {at: 21.4, mode: 'full', label: '全屏'},
];

const PromptItems: React.FC = () => {
  const t = useSec();
  const items = ['身份', '经历', '语气', '案例'];
  return (
    <AbsoluteFill>
      <Backdrop kind="motif" glyphs={['提示词', '¶', 'AI', '{ }', '口吻']} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: window01(t, 5.7, 11.4)}}>
        <Glass w={980} pad={48}>
          <Bi zh="往提示词里一直加" en="keep adding to one prompt" size={60} />
          <div style={{display: 'flex', gap: 22, marginTop: 40}}>
            {items.map((x, i) => {
              const p = prog(t, 6.1 + i * 0.55, 0.45);
              return (
                <div key={x} style={{opacity: p, transform: `translateY(${(1 - p) * 30}px)`}}>
                  <Chip size={34} bg={i % 2 ? C.cream : C.yellow}>
                    {x}
                  </Chip>
                </div>
              );
            })}
          </div>
        </Glass>
      </AbsoluteFill>
      <AbsoluteFill style={{justifyContent: 'center', paddingLeft: 900, opacity: window01(t, 11.4, 13.8)}}>
        <Bi zh={'一开口\n就是 AI 味'} en="still sounds like AI" size={110} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const CK01Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const i = stepIndex(t, SHOTS.map((s) => s.at));
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={SHOTS} under={<PromptItems />} />
      <Captions lines={AROLL_LINES} />
      <DemoLabel id="CK01" name="人物机位" note={`当前：${SHOTS[Math.max(0, i)].label}`} />
    </AbsoluteFill>
  );
};
export const CK01_FRAMES = 24 * 30;

// ── CK02 ────────────────────────────────────────────────
export const CK02Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} from={30.5} />
      <Chapter index={1} zh="拆成三层" en="three layers" at={0.25} hold={2.0} until={9.85} />
      <Chapter index={2} zh="给标准，不让猜" en="rules, not guesses" at={9.85} tagOnly />
      <Captions lines={AROLL_LINES} offset={30.5} />
      <DemoLabel id="CK02" name="章节卡 → 章节签" />
    </AbsoluteFill>
  );
};
export const CK02_FRAMES = Math.round(16.4 * 30);

// ── CK04 ────────────────────────────────────────────────
const KINDS: {kind: BackdropKind; zh: string; en: string}[] = [
  {kind: 'stage', zh: '暖黑舞台', en: 'stage'},
  {kind: 'motif', zh: '母题平铺', en: 'motif tile'},
  {kind: 'grid', zh: '点阵网格', en: 'dot grid'},
  {kind: 'binary', zh: '数字流', en: 'binary floor'},
  {kind: 'stars', zh: '星点', en: 'star field'},
  {kind: 'rings', zh: '圆环', en: 'ring tunnel'},
  {kind: 'watermark', zh: '水印大字', en: 'watermark'},
  {kind: 'paper', zh: '网格纸', en: 'paper grid'},
];
const SEG = 3;

export const CK04Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {KINDS.map((k, i) => (
        <Sequence key={k.kind} from={i * SEG * 30} durationInFrames={SEG * 30}>
          <Backdrop kind={k.kind} glyphs={['提示词', '¶', 'AI', '{ }', '口吻']} mark="AI味" />
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
            <Bi zh={k.zh} en={k.en} size={96} align="center" color={k.kind === 'paper' ? C.ink : C.cream} enColor={k.kind === 'paper' ? rgba(C.ink, 0.5) : undefined} />
          </AbsoluteFill>
        </Sequence>
      ))}
      <DemoLabel id="CK04" name="母题底" />
    </AbsoluteFill>
  );
};
export const CK04_FRAMES = KINDS.length * SEG * 30;

