// 竖版新片起步模板。npm run film -- new <slug> "<片名>" 会复制本文件到 src/films/<slug>/Film.tsx，然后按下面 4 步改：
//   1. 原片转 H.264（无声）和人声放到 public/projects/<slug>/，改 VIDEO / VOICE，量脸的位置改 FACE，SECONDS 改成原片秒数
//   2. SRT 生成字幕数据（格式见 src/claude-kit/data/portrait-lines.ts），改 LINES
//   3. 先列花字表（visual-plan.json 的 captionFxPlan，规则见 skill 的 portrait-kit.md），再把花字写进 FX：t2 对准说出关键词
//   4. 物件图优先用 VI / 汽后图标，找图标用 skill 的 vi-icon-find.mjs；竖版字幕和花字都是得意黑
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../claude-kit/core/captions';
import {C} from '../claude-kit/core/tokens';
import {Presenter, PORTRAIT_AROLL, Shot} from '../claude-kit/core/presenter';
import {SfxTrack} from '../claude-kit/core/sfx';
import {PortraitCaptions} from '../claude-kit/system/PortraitCaptions';
import {Punch, PunchZoom} from '../claude-kit/system/PunchZoom';
import {CaptionFX, fx, fxBox, fxMuteLines, fxSfx, fxWindow} from '../claude-kit/system/CaptionFX';
import {PORTRAIT_KEEP, PORTRAIT_LINES} from '../claude-kit/data/portrait-lines';

const VIDEO = PORTRAIT_AROLL.src; // ← 换成 'projects/<slug>/video.mp4'
const VOICE = PORTRAIT_AROLL.audio; // ← 换成 'projects/<slug>/voice.wav'
const FACE = PORTRAIT_AROLL.focus; // ← 原片里脸的中心（原片像素）
const LINES = PORTRAIT_LINES; // ← 本片字幕
const KEEP = PORTRAIT_KEEP; // ← 断行时不拆开的词
const SECONDS = Math.ceil(PORTRAIT_LINES[PORTRAIT_LINES.length - 1].to) + 1; // ← 原片秒数

const SHOTS: Shot[] = [{at: 0, mode: 'full'}];
const PUNCHES: Punch[] = [{at: 1.2, until: 3.2, zoom: 1.18}];
const BOX = fxBox();
const FX = [fx.leadKey({w: BOX.w, h: BOX.h}, {at: 4.0, t2: 4.66, until: 6.2, lead: '方圆', key: '5公里'})];
const FX_ALL = FX.flat();

export const PortraitNewVideo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <PunchZoom punches={PUNCHES} origin={FACE}>
        <Presenter src={VIDEO} audio={VOICE} native={PORTRAIT_AROLL.native} sourceFocus={FACE} shots={SHOTS} />
      </PunchZoom>
      <CaptionFX box={BOX} pieces={FX_ALL} />
      <PortraitCaptions lines={fxMuteLines(LINES, FX.map((p) => fxWindow(p)))} options={{keep: KEEP}} highlights={[]} />
      <SfxTrack hits={fxSfx(FX_ALL, fps)} />
    </AbsoluteFill>
  );
};

// npm run film 生成的 entry.tsx 读这三个
export const Film = PortraitNewVideo;
export const FILM_FRAMES = SECONDS * 30;
export const FILM_SIZE = {w: 1080, h: 1920};
