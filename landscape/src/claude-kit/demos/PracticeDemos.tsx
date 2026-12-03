// 实操层 + 插入层演示。录屏来自 03_screen-recordings（03-AI错误初稿 / 04-修改后成稿）。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {ScreenFocus, ResultSplit} from '../practice/ScreenFocus';
import {PaperStack} from '../practice/PaperStack';
import {PauseInsert, PauseInsertProps, pauseInsertSeconds} from '../insert/PauseInsert';
import {DemoLabel} from './DemoLabel';

export const REC_DRAFT = 'claude-kit/rec-ai-draft.mp4';
export const REC_FINAL = 'claude-kit/rec-final.mp4';

// ── CK20 录屏聚焦 ──
export const CK20Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={13 * 30}>
        <ScreenFocus
          src={REC_DRAFT}
          dur={13}
          title="让 AI 写一份口播稿"
          shots={[
            {at: 0, from: 0, play: false},
            {at: 1.2, from: 0.3, play: false, region: {x: 1270, y: 116, w: 330, h: 50}, label: '我的要求'},
            {at: 3.4, from: 0.3, play: false, region: {x: 600, y: 268, w: 520, h: 44}, label: 'AI 给的标题', note: '数字没口径'},
            {at: 6.0, from: 0.3, play: false, region: {x: 600, y: 344, w: 990, h: 64}, label: '开场白', note: '模板化钩子'},
            {at: 8.6, from: 4.6, play: false, region: {x: 600, y: 300, w: 545, h: 470}, label: 'AI 味鉴定'},
            {at: 11.6, from: 4.6, play: false},
          ]}
        />
      </Sequence>
      <Sequence from={13 * 30} durationInFrames={6 * 30}>
        <ResultSplit
          before={{src: REC_DRAFT, from: 0.3, label: 'AI 初稿', crop: {x: 590, y: 250, w: 1010, h: 760}}}
          after={{src: REC_FINAL, from: 0.5, label: '我改过的稿', dark: true, crop: {x: 740, y: 40, w: 640, h: 560}}}
          focus={[
            {at: 0.6, side: 'L'},
            {at: 2.4, side: 'R'},
            {at: 4.8, side: null},
          ]}
        />
      </Sequence>
      <DemoLabel id="CK20" name="录屏聚焦" note="后 6 秒：结果对比" />
    </AbsoluteFill>
  );
};
export const CK20_FRAMES = 19 * 30;

// ── CK21 稿纸堆（原片 4.9–14.6）──
export const PROMPT_SHEETS = (t0: number) => [
  {at: t0 + 1.0, label: '身份'},
  {at: t0 + 1.7, label: '经历'},
  {at: t0 + 2.4, label: '语气'},
  {at: t0 + 3.1, label: '案例'},
  ...Array.from({length: 8}).map((_, i) => ({at: t0 + 4.3 + i * 0.27})),
];

export const CK21Demo: React.FC = () => {
  useBrandFonts();
  const off = 4.9;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 0.4, mode: 'side'},
        ]}
        under={<AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 80% at 72% 55%, #2B251F 0%, #12100E 70%)'}} />}
      />
      <PaperStack sheets={PROMPT_SHEETS(0)} plusAfter={10} wobbleAt={6.6} crossAt={7.6} crossText="还是 AI 味" cx={1300} baseY={880} />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK21" name="稿纸堆" />
    </AbsoluteFill>
  );
};
export const CK21_FRAMES = Math.round(9.7 * 30);

// ── CK22 暂停插评（原片 9.1 起，停在 13.73「一开口就是 AI 味」之后，插原片 53.4–57.9 的结论）──
export const PAUSE_DEMO: PauseInsertProps = {
  from: 9.1,
  pauseAt: 13.733 - 9.1,
  after: 16.3 - 13.733,
  comment: {kind: 'clip', from: 53.366, dur: 57.9 - 53.366, label: '先剧透答案'},
  lines: AROLL_LINES,
};

export const CK22Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <PauseInsert {...PAUSE_DEMO} />
      <DemoLabel id="CK22" name="暂停插评" />
    </AbsoluteFill>
  );
};
export const CK22_FRAMES = Math.round(pauseInsertSeconds(PAUSE_DEMO) * 30);
