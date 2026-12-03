// CK52 实拍用法（竖版）：口播里的关键句换成花字，人物上移，普通字幕让位。
// 原片：sample/portrait-sample.mp4 前 8.5 秒（作者《普洗精洗投放与复购》定稿实拍），字只用口播原话。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {SfxTrack} from '../core/sfx';
import {PORTRAIT_LINES, PORTRAIT_KEEP} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {liftShots} from '../system/SplitStage';
import {CaptionFX, fx, fxBox, fxMuteLines, fxSfx, fxWindow} from '../system/CaptionFX';
import {DemoLabel} from './DemoLabel';

const BOX = fxBox('portrait-chest');
const B = {w: BOX.w, h: BOX.h};
// “投放就是花Q”（1.15–2.19 秒）：打字机打出前半句，说到“花Q”时关键词长出来
const A = fx.typeGrow(B, {at: 1.15, t2: 1.75, until: 2.95, lead: '投放就是', key: '花Q'});
// “让5公里的人 / 记住我们这家店”（4.58–6.90 秒）：错位两行，第二行对准第二句开口
const Bp = fx.stagger2(B, {at: 4.6, bottomAt: 5.88, until: 7.1, top: '让5公里的人', bottom: '记住我们这家店'});
const PIECES = [...A, ...Bp];
const WINS = [fxWindow(A), fxWindow(Bp)];
export const CK52_CTX_FRAMES = Math.round(8.5 * 30);

export const CK52ContextDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill>
      <Presenter shots={liftShots(WINS.map((w) => ({at: w.at - 0.1, until: w.until - 0.2})))} />
      <CaptionFX box={BOX} pieces={PIECES} />
      <PortraitCaptions lines={fxMuteLines(PORTRAIT_LINES, WINS)} options={{keep: PORTRAIT_KEEP}} highlights={['5公里']} />
      <SfxTrack hits={fxSfx(PIECES, fps)} />
      <DemoLabel id="CK52" name="字幕动效 · 实拍用法" note="关键句换花字 + 人物上移 + 普通字幕让位" />
    </AbsoluteFill>
  );
};
