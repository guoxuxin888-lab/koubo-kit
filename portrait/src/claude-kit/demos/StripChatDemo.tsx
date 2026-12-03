// CK55 三条带点亮、CK56 对话气泡 演示（底图为即梦生成的汽后场景，对话为演示文案）。
import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {SfxTrack} from '../core/sfx';
import {OBJ} from '../core/materials';
import {StripItem, StripReveal, stripSfx} from '../structure/StripReveal';
import {ChatBubbles, ChatMsg, chatSfx} from '../talk/ChatBubbles';
import {DemoLabel} from './DemoLabel';

const SC = (n: string) => `claude-kit/objects-auto/scenes/${n}.jpg`;
const H_ITEMS: StripItem[] = [
  {text: '精洗', img: SC('D02-detail-hands')},
  {text: '贴膜', img: SC('D09-tint-install')},
  {text: '保养', img: SC('D06-workshop-lift')},
];
const V_ITEMS: StripItem[] = [
  {text: '洗车位', img: SC('D01-wash-bay')},
  {text: '休息区', img: SC('D05-lounge')},
  {text: '门头', img: SC('D03-shop-front')},
];
export const CK55_FRAMES = Math.round(9 * 30);
export const CK55_THUMB = Math.round(3.4 * 30);

export const CK55Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={Math.round(4.5 * fps)} layout="none">
        <StripReveal items={H_ITEMS} dir="h" at={0.2} gap={0.9} until={4.1} />
        <SfxTrack hits={stripSfx({items: H_ITEMS, dir: 'h', at: 0.2, gap: 0.9}, fps)} />
      </Sequence>
      <Sequence from={Math.round(4.5 * fps)} layout="none">
        <StripReveal items={V_ITEMS} dir="v" at={0.1} gap={0.7} until={4.1} />
        <SfxTrack hits={stripSfx({items: V_ITEMS, dir: 'v', at: 0.1, gap: 0.7}, fps)} />
      </Sequence>
      <DemoLabel id="CK55" name="三条带点亮" note="横条灰 → 彩色 · 竖条编号翻出" />
    </AbsoluteFill>
  );
};

const MSGS: ChatMsg[] = [
  {side: 'l', title: '客户', text: '洗个车要等多久？'},
  {side: 'r', title: '主播', text: '提前预约，到店就洗，二十分钟交车'},
  {side: 'l', title: '客户', text: '能顺便看看轮胎吗？'},
  {side: 'r', title: '主播', text: '免费检查，换不换你说了算'},
];
export const CK56_FRAMES = Math.round(7.5 * 30);
export const CK56_THUMB = Math.round(6.2 * 30);

export const CK56Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(circle at 50% 30%, rgba(255,197,51,0.07), transparent 60%)'}} />
      <ChatBubbles msgs={MSGS} at={0.3} gap={1.45} avatarL={OBJ.icStaff} />
      <SfxTrack hits={chatSfx(MSGS, 0.3, 1.45, fps)} />
      <DemoLabel id="CK56" name="对话气泡" note="左右交替 · 先弹框再打字" />
    </AbsoluteFill>
  );
};
