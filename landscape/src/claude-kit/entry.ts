// 只注册 Claude 版动效库的入口：渲染缩略图 / 检查帧时用，比全量入口快得多。
// Studio 里正常从 src/index.ts 进入，在「Claude版动效库」文件夹下。
import React from 'react';
import {Folder, registerRoot} from 'remotion';
import {ClaudeKitCompositions} from './Compositions';

const Root: React.FC = () =>
  React.createElement(Folder, {name: 'Claude版动效库'}, React.createElement(ClaudeKitCompositions));

registerRoot(Root);
