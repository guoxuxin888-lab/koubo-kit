// 新视频起步模板（Claude 版动效库）。npm run film -- new <slug> "<片名>" 会复制本文件到 src/films/<slug>/Film.tsx，然后按下面 3 步改：
//   1. 原片转 H.264 放到 public/projects/<slug>/aroll.mp4，改 SRC，KIT_NEW_VIDEO_SECONDS 改成原片秒数
//   2. 用 SRT 生成字幕数据（参考 src/claude-kit/data/aroll-lines.ts 的格式），改 LINES
//   3. 按口播在 Over / Under 里放模板：时间都写“原片第几秒”，从 SRT 里抄
// 物件图默认用 VI 图标（object: 'vi-xxx'，找图标用 skill 的 vi-icon-find.mjs）。
// 新横屏大标题：导入 TITLE_GRADIENT_STYLE（优设400、奶油金渐变、无白色偏移阴影）。
// 自定义标题 style={{...TITLE_GRADIENT_STYLE, fontSize: 96}}；逐字动画放在 charStyle。
// 完整示例：src/claude-kit/demos/Reel.tsx（《AI 写脚本一股 AI 味》60 秒）。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../claude-kit/data/aroll-lines';
import {Backdrop, C, Captions, Chapter, HoldCard, Presenter, TITLE_GRADIENT_STYLE, useBrandFonts} from '../claude-kit';

const SRC = 'projects/vibe-oss/aroll.mp4'; // ← 换成本期原片
const LINES = AROLL_LINES; // ← 换成本期字幕
export const KIT_NEW_VIDEO_SECONDS = 60.48; // ← 原片时长

/** 秒 → Sequence 的 from / durationInFrames */
const S = (a: number, b: number) => ({from: Math.round(a * 30), durationInFrames: Math.round((b - a) * 30)});

/** 人物缩小后露出来的图形场景 */
const Under: React.FC = () => (
  <AbsoluteFill>
    <Backdrop kind="motif" glyphs={['AI', '¶', '{ }']} />
    {/* 例：<Sequence {...S(30.5, 40.4)}><LayerStack … /></Sequence> */}
  </AbsoluteFill>
);

/** 压在人物画面上的东西：章节签、手持卡、两侧对照…… */
const Over: React.FC = () => (
  <AbsoluteFill>
    <Chapter index={1} zh="第一章标题" en="chapter one" at={14.6} hold={1.4} titleStyle={TITLE_GRADIENT_STYLE} />
    <Sequence {...S(16.2, 18.5)}>
      <HoldCard items={[{at: 0.1, kicker: '小标签', zh: '关键词', object: 'vi-ai-model-brain'}]} until={2.2} />
    </Sequence>
  </AbsoluteFill>
);

export const KitNewVideo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        src={SRC}
        under={<Under />}
        shots={[
          {at: 0, mode: 'full'},
          // {at: 30.5, mode: 'circle', anchor: 'tr'},  // 讲图时人物缩成圆窗
          // {at: 40.2, mode: 'full'},
        ]}
      />
      <Over />
      <Captions lines={LINES} />
    </AbsoluteFill>
  );
};

// npm run film 生成的 entry.tsx 读这三个
export const Film = KitNewVideo;
export const FILM_FRAMES = Math.round(KIT_NEW_VIDEO_SECONDS * 30);
export const FILM_SIZE = {w: 1920, h: 1080};
