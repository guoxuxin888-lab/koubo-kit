// CK52 实拍用法（横版）：口播里的关键句换成花字，普通字幕让位。
// 原片：A-roll《AI 写脚本一股 AI 味》8.9–18.6 秒，字只用口播原话。
import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {SfxTrack} from '../core/sfx';
import {AROLL_LINES} from '../data/aroll-lines';
import {CaptionFX, fx, fxBox, fxMuteLines, fxSfx, fxWindow} from '../system/CaptionFX';
import {DemoLabel} from './DemoLabel';

const FROM = 8.9;
const BOX = fxBox('landscape-right'); // 人物坐左侧朝右看：花字放在视线方向
const B = {w: BOX.w, h: BOX.h};
// “我加到了十几页”（10.0–11.17 秒）：打字机打出前半句，说到“十几页”时长出来
const A = fx.typeGrow(B, {at: 10.0, t2: 10.6, until: 11.9, lead: '我加到了', key: '十几页'});
// “不是AI记不住”（16.23–18.27 秒）：后半句压粉色高亮色块
const Bp = fx.block(B, {at: 16.25, t2: 16.9, until: 18.4, text: '不是AI', key: '记不住'});
const PIECES = [...A, ...Bp];
const WINS = [fxWindow(A), fxWindow(Bp)];
export const CK52_CTX_FRAMES = Math.round((18.6 - FROM) * 30);

export const CK52ContextDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill>
      {/* 负的 from：内部时间轴就是原片时间，花字和字幕都直接写原片秒数 */}
      <Sequence from={-Math.round(FROM * fps)}>
        <Presenter shots={[{at: 0, mode: 'full'}]} />
        <CaptionFX box={BOX} pieces={PIECES} />
        <Captions lines={fxMuteLines(AROLL_LINES, WINS)} />
        <SfxTrack hits={fxSfx(PIECES, fps)} />
      </Sequence>
      <DemoLabel id="CK52" name="字幕动效 · 实拍用法" note="关键句换花字 + 普通字幕让位" />
    </AbsoluteFill>
  );
};
