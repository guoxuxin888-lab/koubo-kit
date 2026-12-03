// CK37 马克笔划重点演示：①纸面念原稿（示例口播原稿）②深色玻璃压在口播一侧（库样片原口播句，念到哪刷到哪）——两种底都用同一种马克笔。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Backdrop} from '../core/backdrop';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {MarkLine} from '../talk/MarkLine';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
/** 某句口播里某个词的大致时刻（按字数插值），换成相对 off 的秒 */
const say = (phrase: string, off: number) => {
  const l = AROLL_LINES.find((x) => x.text.includes(phrase))!;
  return l.from + (l.text.indexOf(phrase) / l.text.length) * (l.to - l.from) - off;
};

export const CK37Demo: React.FC = () => {
  useBrandFonts();
  const off = 12.1; // 示例口播“我把这套东西直接开源，你免费拿去用”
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
        <Presenter shots={[{at: 0, mode: 'full'}]} from={off} />
        <MarkLine
          card="glass"
          text="我把这套东西直接开源，你免费拿去用"
          marks={[{at: say('直接开源', off), phrase: '直接开源'}]}
          x={1060}
          y={250}
          w={780}
          size={46}
          enterAt={0.3}
        />
        <Captions lines={AROLL_LINES} offset={off} />
      </Sequence>
      <DemoLabel id="CK37" name="马克笔划重点" />
    </AbsoluteFill>
  );
};
export const CK37_FRAMES = sec(12);
