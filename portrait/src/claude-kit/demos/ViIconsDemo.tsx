// VI 图标进老模板（2026-10-29 作者：图标用 VI，卡片保持原模板设定）。同一个模板，前半段原来的物件图，后半段换成 vi-xxx 图标，卡片样式不动。
import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F} from '../core/tokens';
import {useSec} from '../core/time';
import {SpotlightPair} from '../talk/FlankCompare';
import {TagLayout} from '../structure/TagLayout';
import {DemoLabel} from './DemoLabel';

const S = 3.4;
const CUES = [
  {at: 0.4, show: ['L']},
  {at: 0.9, show: ['R']},
];
const PARTS: {label: string; node: React.ReactNode}[] = [
  {label: 'CK06 聚光灯 · 原来的物件图', node: <SpotlightPair title="老板眼里" left={{kicker: '', zh: '你', object: 'laptop', tone: 'neutral'}} right={{kicker: '', zh: 'AI', object: 'robot', tone: 'neutral'}} cues={CUES} />},
  {label: 'CK06 聚光灯 · 换 VI 图标', node: <SpotlightPair title="老板眼里" left={{kicker: '', zh: '你', object: 'vi-laptop-computer', tone: 'neutral'}} right={{kicker: '', zh: 'AI', object: 'vi-service-robot', tone: 'neutral'}} cues={CUES} />},
  {
    label: 'CK54 圆图标列 · 换 VI 图标',
    node: <TagLayout arrange="icons" at={0.3} items={[{text: '选题', en: 'IDEA', obj: 'vi-content-idea-seed'}, {text: '脚本', en: 'SCRIPT', obj: 'vi-script-fountain-pen'}, {text: '剪辑', en: 'EDIT', obj: 'vi-timeline-spool'}]} />,
  },
  {
    label: 'CK54 物件横排 · 换 VI 图标',
    node: <TagLayout arrange="row" at={0.3} items={[{text: '电脑', obj: 'vi-laptop-computer'}, {text: 'AI', obj: 'vi-ai-model-brain'}, {text: '工具', obj: 'vi-ai-toolbox'}]} />,
  },
];
export const VI_ICONS_FRAMES = Math.round(PARTS.length * S * 30);
export const VI_ICONS_THUMB = Math.round((1 * S + 2.6) * 30);

export const ViIconsDemo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const {fps} = useVideoConfig();
  const idx = Math.min(PARTS.length - 1, Math.floor(t / S));
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {PARTS.map((p, i) => (
        <Sequence key={i} from={Math.round(i * S * fps)} durationInFrames={Math.round(S * fps)} layout="none">
          {p.node}
        </Sequence>
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1700, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 34, color: C.cream}}>{PARTS[idx].label}</div>
      <DemoLabel id="VI" name="VI 图标进老模板" note="卡片不变 · object / obj 写 vi-xxx" />
    </AbsoluteFill>
  );
};
