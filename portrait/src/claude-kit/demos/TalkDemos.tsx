// 讲述层演示（竖版）：CK08 巨数 · CK09 点名快切 · CK10 彩条梗
// 口播用竖拍实拍 sample/portrait-sample.mp4（作者《普洗精洗投放》前 22 秒），画面上的字和数字只取这段口播。
// CK09 的工具名单是横版演示内容（这段口播里没有点名），人物静音、不配字幕。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {BigNumber} from '../talk/BigNumber';
import {RollCall} from '../talk/RollCall';
import {GlitchBeat} from '../talk/GlitchBeat';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {liftShots} from '../system/SplitStage';
import {DemoLabel} from './DemoLabel';

const CAP = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];

// ── CK08 巨数（原片 15.4–22：投放出了 12 单）──
export const CK08Demo: React.FC = () => {
  useBrandFonts();
  const off = 15.4;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={liftShots([{at: 17.84 - off - 0.3, until: Infinity}])} from={off} />
      <BigNumber cy={1110} value={12} unit="单" label="昨天投放 · 普洗 + 精洗" note="平时自然流每天 7–9 单" at={17.84 - off} countDur={1.0} noteAt={19.02 - off} scrim={false} />
      <PortraitCaptions lines={PORTRAIT_LINES} offset={off} options={CAP} highlights={HL} />
      <DemoLabel id="CK08" name="巨数" />
    </AbsoluteFill>
  );
};
export const CK08_FRAMES = Math.round(6.6 * 30);

// ── CK09 点名快切（名单沿用横版演示）──
export const CK09Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} muted />
      <RollCall at={0.3} per={0.48} names={['ChatGPT', 'Claude', 'DeepSeek', 'Kimi', '豆包']} final={{zh: '写不出像我？', en: "can't write like me?", hold: 2.3}} />
      <DemoLabel id="CK09" name="点名快切" note="名单沿用横版演示 · 只用文字名" />
    </AbsoluteFill>
  );
};
export const CK09_FRAMES = Math.round(5.2 * 30);

// ── CK10 彩条梗（原片 0–4：让自己快点倒闭）──
export const CK10Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        shots={[
          {at: 0, mode: 'full'},
          {at: 2.2, mode: 'push', dur: 0.25},
          {at: 3.3, mode: 'full', dur: 0.5},
        ]}
      />
      <GlitchBeat at={2.19} text="快点倒闭" textHold={0.95} textColor={C.yellow} />
      <PortraitCaptions lines={PORTRAIT_LINES} options={CAP} highlights={HL} />
      <DemoLabel id="CK10" name="彩条梗" />
    </AbsoluteFill>
  );
};
export const CK10_FRAMES = Math.round(4 * 30);
