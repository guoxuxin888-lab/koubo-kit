// 讲述层演示：全部压在《AI 写脚本一股 AI 味》原片对应的那几句上。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {HoldCard} from '../talk/HoldCard';
import {FlankCompare} from '../talk/FlankCompare';
import {MysterySlots} from '../talk/MysterySlots';
import {BigNumber} from '../talk/BigNumber';
import {RollCall} from '../talk/RollCall';
import {GlitchBeat} from '../talk/GlitchBeat';
import {DemoLabel} from './DemoLabel';

const RightScrim: React.FC<{strength?: number}> = ({strength = 0.7}) => (
  <AbsoluteFill style={{background: `linear-gradient(90deg, transparent 45%, rgba(10,9,8,${strength * 0.75}) 62%, rgba(10,9,8,${strength}) 100%)`}} />
);

// ── CK08 巨数（原片 4.9–13.9）──
export const CK08Demo: React.FC = () => {
  useBrandFonts();
  const off = 4.9;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} from={off} />
      <BigNumber value={10} from={1} tail="+" unit="页" label="提示词页数" note="还是一开口就是 AI 味" at={4.2} countDur={1.8} noteAt={6.6} cx={1400} cy={430} />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK08" name="巨数" />
    </AbsoluteFill>
  );
};
export const CK08_FRAMES = Math.round(9 * 30);

// ── CK09 点名快切（原片 0–5）──
export const CK09Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} from={0} />
      <RollCall at={0.3} per={0.48} names={['ChatGPT', 'Claude', 'DeepSeek', 'Kimi', '豆包']} final={{zh: '写不出像我？', en: "can't write like me?", hold: 2.3}} />
      <Captions lines={AROLL_LINES} />
      <DemoLabel id="CK09" name="点名快切" note="只用文字名，不放品牌标志" />
    </AbsoluteFill>
  );
};
export const CK09_FRAMES = Math.round(5.2 * 30);

// ── CK10 彩条梗（原片 11.2–16.4）──
export const CK10Demo: React.FC = () => {
  useBrandFonts();
  const off = 11.2;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        shots={[
          {at: 0, mode: 'full'},
          {at: 2.5, mode: 'push', zoom: 1.32, dur: 0.25},
          {at: 3.45, mode: 'full', dur: 0.5},
        ]}
        from={off}
      />
      <GlitchBeat at={1.55} text="AI 味" textHold={0.95} textColor={C.yellow} />
      <GlitchBeat at={2.5} bars={3 / 30} text="为什么？" textHold={0.9} textColor={C.cream} cx={1380} cy={360} />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK10" name="彩条梗" />
    </AbsoluteFill>
  );
};
export const CK10_FRAMES = Math.round(5.2 * 30);
