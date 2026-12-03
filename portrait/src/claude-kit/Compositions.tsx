// Studio 文件夹「Claude版动效库」：每个模板一个演示合成。
import React from 'react';
import {Composition} from 'remotion';
import {DEMOS} from './registry';
import {H, W} from './core/tokens';

export const ClaudeKitCompositions: React.FC = () => (
  <>
    {DEMOS.map((d) => (
      <Composition key={d.id} id={d.id} component={d.component} durationInFrames={d.frames} fps={30} width={W} height={H} />
    ))}
  </>
);
