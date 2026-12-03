// Studio 文件夹「Claude版动效库」：每个模板一个演示合成。
import React from 'react';
import {Composition} from 'remotion';
import {DEMOS} from './registry';
import {ViVsReal, VIVSREAL_FRAMES} from './demos/ViVsReal';

export const ClaudeKitCompositions: React.FC = () => (
  <>
    {DEMOS.map((d) => (
      <Composition key={d.id} id={d.id} component={d.component} durationInFrames={d.frames} fps={30} width={1920} height={1080} />
    ))}
    {/* 工具：写实物件 vs VI 图标对比（2026-10-29） */}
    <Composition id="Tool-VI-vs-Real" component={ViVsReal} durationInFrames={VIVSREAL_FRAMES} fps={30} width={1920} height={1080} defaultProps={{vi: false}} />
    <Composition id="Tool-VI-vs-Real-VI" component={ViVsReal} durationInFrames={VIVSREAL_FRAMES} fps={30} width={1920} height={1080} defaultProps={{vi: true}} />
  </>
);
