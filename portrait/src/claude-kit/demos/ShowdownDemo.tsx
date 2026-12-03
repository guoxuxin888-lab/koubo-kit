// CK89 对决场景 · 样片（作者《还没用Codex就是大砍刀对机关枪》前 7.2 秒，claude-kit/showdown-demo.mp4 + .wav，scripts/make-showdown-sfx.mjs 重出）。
// 画面上的字只取这段口播原话：“现在还没有用上Codex的 / 就相当于以前的 / 大砍刀对于机关枪 / 真的如果你有Codex / 你可以做什么事情”。
// 比喻演出来：拿砍刀的 = 还没用Codex，系头巾端机关枪的 = 用上Codex；武器不写字。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {SfxTrack} from '../core/sfx';
import {C} from '../core/tokens';
import {rgba} from '../core/time';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {StageKey, StageShift, stageFree} from '../system/StageShift';
import {SHOWDOWN, Showdown, ShowdownSpec, showdownSfx} from '../talk/Showdown';
import {DemoLabel} from './DemoLabel';

const LINES = [
  {from: 0.0, to: 1.75, text: '现在还没有用上Codex的'},
  {from: 1.75, to: 2.9, text: '就相当于以前的'},
  {from: 3.02, to: 4.55, text: '大砍刀对于机关枪'},
  {from: 4.62, to: 6.25, text: '真的如果你有Codex'},
  {from: 6.31, to: 6.98, text: '你可以做什么事情'},
];
const FREE = stageFree('card')!;
// 时间卡在字上，也卡在这条片配乐（104 拍）的半拍上
const DUEL: ShowdownSpec = {
  at: 1.73,
  charge: 3.17,
  reveal: 4.04,
  fire: 4.33,
  until: 6.15,
  shots: 9,
  shotEvery: 60 / 104 / 6,
  stickAt: 5.77,
  left: {label: '还没用Codex', labelAt: 1.15, labelFrom: {x: 540, y: FREE.y + FREE.h / 2}},
  right: {label: '用上Codex', litAt: 5.48},
};
const KEYS: StageKey[] = [
  {at: 0, shape: 'card', zoom: 0.6},
  {at: DUEL.at, shape: 'card', box: SHOWDOWN.cardBox, zoom: 0.575, feel: 'glide'},
  {at: 6.35, shape: 'card', zoom: 0.6, feel: 'glide'},
];

export const CK89_FRAMES = Math.round(7.2 * 30);
export const CK89_THUMB = Math.round(4.47 * 30);
export const CK89Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StageShift
        keys={KEYS}
        src="claude-kit/showdown-demo.mp4"
        audio="claude-kit/showdown-demo.wav"
        sourceFocus={{x: 500, y: 1060}}
        under={
          <>
            <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, ${rgba(C.yellow, 0.1)}, transparent 60%)`}} />
            <Showdown spec={DUEL} layer="under" />
          </>
        }
      />
      <Showdown spec={DUEL} layer="over" />
      <PortraitCaptions lines={LINES} options={{keep: ['Codex', '大砍刀', '机关枪']}} highlights={['大砍刀', '机关枪']} />
      <SfxTrack hits={showdownSfx(DUEL, fps)} />
      <DemoLabel id="CK89" name="对决场景 · 砍刀对机关枪" note="比喻演出来 · 逐发枪声对火光 · 砍刀飞出去插地" />
    </AbsoluteFill>
  );
};
