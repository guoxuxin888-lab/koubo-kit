// 竖版 Studio 总入口：只注册动效库和新片模板。每条片有自己的入口 src/films/<slug>/entry.tsx（npm run film -- dev <slug>），不注册到这里，一条片出错不影响别的片。
import React from 'react';
import {Composition, Folder} from 'remotion';
import {ClaudeKitCompositions} from './claude-kit/Compositions';
import {FontCompare, FONTCMP_FRAMES} from './claude-kit/demos/FontCompare';
import {PortraitNewVideo, FILM_FRAMES} from './_template/PortraitNewVideo';

export const RemotionRoot: React.FC = () => (
  <>
    <Folder name="Template">
      <Composition id="Portrait-New-Video" component={PortraitNewVideo} durationInFrames={FILM_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Tool-CK52-FontCompare" component={FontCompare} durationInFrames={FONTCMP_FRAMES} fps={30} width={1080} height={1920} />
    </Folder>
    <ClaudeKitCompositions />
  </>
);
