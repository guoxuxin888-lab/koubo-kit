// CK37 马克笔划重点演示（竖版）：①纸面念原稿（示例口播原稿）②深色玻璃压在胸前（竖拍《普洗精洗投放》原句，念到哪刷到哪）——两种底都用同一种马克笔。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {liftShots} from '../system/SplitStage';
import {Backdrop} from '../core/backdrop';
import {useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {MarkLine} from '../talk/MarkLine';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);

export const CK37Demo: React.FC = () => {
  useBrandFonts();
  const off = 12.9; // 原片“花Q买来的，全是不好的口碑”
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={sec(5)}>
        <Backdrop kind="grid" />
        <MarkLine
          card="paper"
          kicker="口播原稿 · 原句"
          text="以前你做一个2分钟的知识动画，你找动画公司，起码一分钟要3到8千块钱。"
          marks={[
            {at: 1.1, phrase: '你找动画公司'},
            {at: 2.9, phrase: '起码一分钟要3到8千块钱'},
          ]}
          source="来源：示例口播原稿（节选）"
          enterAt={0.2}
          until={4.6}
        />
      </Sequence>
      <Sequence from={sec(5)}>
        <Presenter shots={liftShots([{at: 0.1, until: Infinity}])} from={off} />
        <MarkLine
          card="glass"
          text="花Q买来的，全是不好的口碑"
          marks={[{at: 14.1 - off, phrase: '不好的口碑'}]}
          y={1000}
          size={58}
          enterAt={0.3}
        />
        <PortraitCaptions lines={PORTRAIT_LINES} offset={off} options={{pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP}} />
      </Sequence>
      <DemoLabel id="CK37" name="马克笔划重点" />
    </AbsoluteFill>
  );
};
export const CK37_FRAMES = sec(8);
