// Studio 总入口：只注册动效库和新片模板。每条片有自己的入口 src/films/<slug>/entry.tsx（npm run film -- dev <slug>），不注册到这里，一条片出错不影响别的片。
import React from 'react';
import {Composition, Folder} from 'remotion';
import {ClaudeKitCompositions} from './claude-kit/Compositions';
import {KitNewVideo, KIT_NEW_VIDEO_SECONDS} from './_template/KitNewVideo';

export const Root: React.FC = () => (
  <>
    <Folder name="Template">
      <Composition id="Kit-New-Video-Kit" component={KitNewVideo} durationInFrames={Math.round(KIT_NEW_VIDEO_SECONDS * 30)} fps={30} width={1920} height={1080} />
    </Folder>
    <ClaudeKitCompositions />
  </>
);
