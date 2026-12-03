// 配音片外壳：按片表摆场景（虚化叠化换场 + 垫底图）、字幕、配音、配乐、音效。横竖两个合成用同一份片表。
import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import {BlurSwap, C, Captions, KitThemeProvider, Line, SfxTrack, SlotDock, useBrandFonts} from '../kit';
import {TallCaptions, useBox} from './layout';
import {Panels} from './panels';
import {CtaScene, FlowScene, IconScene, NumbersScene, ProofScene, ReelScene, TitleScene, VersusScene, WallScene} from './scenes';
import {sheetSfx} from './sfx';
import type {Scene, Sheet} from './types';

const SceneView: React.FC<{s: Scene}> = ({s}) => {
  switch (s.type) {
    case 'title':
      return <TitleScene s={s} />;
    case 'wall':
      return <WallScene s={s} />;
    case 'numbers':
      return <NumbersScene s={s} />;
    case 'versus':
      return <VersusScene s={s} />;
    case 'slots':
      return (
        <SlotDock title={s.title} slots={s.slots} drops={s.drops} note={s.note} dockAt={s.dockAt} active={s.active}>
          <Panels panels={s.panels} />
        </SlotDock>
      );
    case 'flow':
      return <FlowScene s={s} />;
    case 'proof':
      return <ProofScene s={s} />;
    case 'reel':
      return <ReelScene s={s} />;
    case 'icon':
      return <IconScene s={s} />;
    case 'cta':
      return <CtaScene s={s} />;
  }
};

const Body: React.FC<{sheet: Sheet; lines: Line[]}> = ({sheet, lines}) => {
  const {portrait} = useBox();
  const {fps} = useVideoConfig();
  const music = sheet.music;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <BlurSwap scenes={sheet.scenes.map((s) => ({at: s.from, node: <SceneView s={s} />, bed: s.bed ? {src: s.bed, dim: s.bedDim ?? 0.8, blur: 22} : undefined}))} end={sheet.end} />
      {portrait ? <TallCaptions lines={lines} /> : <Captions lines={lines} ink={[{from: -1, to: 99999}]} />}
      <Audio src={staticFile(sheet.voice.src)} volume={sheet.voice.gain} />
      {music ? (
        <Audio
          src={staticFile(music.src)}
          trimBefore={Math.round((music.trim ?? 0) * fps)}
          volume={(fr) => interpolate(fr / fps, music.volume.map((v) => v[0]), music.volume.map((v) => v[1]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
        />
      ) : null}
      <SfxTrack hits={sheetSfx(sheet, fps)} gain={1.5} />
    </AbsoluteFill>
  );
};

export const NarrationFilm: React.FC<{sheet: Sheet; lines: Line[]}> = (props) => {
  useBrandFonts();
  return (
    <KitThemeProvider theme={props.sheet.theme ?? 'dark'}>
      <Body {...props} />
    </KitThemeProvider>
  );
};
