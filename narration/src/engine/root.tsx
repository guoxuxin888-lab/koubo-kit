// 每条片的入口都用它：横版 Film（1920×1080）和竖版 FilmV（1080×1920）同一份片表。
// 入口文件里要写 registerRoot(makeRoot(...))，Remotion 打包时按文件内容查这个词。
import React from 'react';
import {Composition} from 'remotion';
import type {Line} from '../kit';
import {NarrationFilm} from './NarrationFilm';
import type {Sheet} from './types';

export const makeRoot = (sheet: Sheet, lines: Line[]): React.FC => {
  const frames = Math.round(sheet.end * 30);
  const Film: React.FC = () => <NarrationFilm sheet={sheet} lines={lines} />;
  const Root: React.FC = () => (
    <>
      <Composition id="Film" component={Film} durationInFrames={frames} fps={30} width={1920} height={1080} />
      <Composition id="FilmV" component={Film} durationInFrames={frames} fps={30} width={1080} height={1920} />
    </>
  );
  return Root;
};
