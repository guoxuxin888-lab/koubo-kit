// CK36 作品数据墙演示：封面是作者六条作品的真实封面，播放数取自 2026-10-09 主页截图（与《用 AI 做自媒体》成片同源）。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {Work, WorksWall} from '../evidence/WorksWall';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);

const WORKS: Work[] = [
  {id: 'codex-3min', cover: 'claude-kit/works/codex-3min.jpg', plays: 1.1, unit: '万', tag: {text: 'AI', color: C.teal}, topic: '自动剪辑'},
  {id: 'cc-ban', cover: 'claude-kit/works/cc-ban.jpg', plays: 2.0, unit: '万', tag: {text: 'AI', color: C.teal}, topic: '封号风险'},
  {id: 'agent-pick', cover: 'claude-kit/works/agent-pick.jpg', plays: 1.1, unit: '万', tag: {text: 'AI', color: C.teal}, topic: '工具选择'},
  {id: 'xiu-ruined', cover: 'claude-kit/works/xiu-ruined.jpg', plays: 5.4, unit: '万', tag: {text: '汽后', color: C.red}, topic: '行业喊冤'},
  {id: 'xiu-closed', cover: 'claude-kit/works/xiu-closed.jpg', plays: 1.0, unit: '万', tag: {text: '汽后', color: C.red}, topic: '自带配件'},
  {id: 'xiu-topics', cover: 'claude-kit/works/xiu-topics.jpg', plays: 9703, unit: '', tag: {text: '汽后', color: C.red}, topic: '选题方法'},
];
const NOTE = '两个Z号 · B放数取自作者Z号主页截图（10月9日）';

// ── CK36 作品数据墙：先数播放（wins），再回访“每条都不一样”（differ）──
export const CK36Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={sec(5)}>
        <WorksWall items={WORKS} wanLabel="W" note={NOTE} countAt={0.7} until={4.7} />
      </Sequence>
      <Sequence from={sec(5)}>
        <WorksWall items={WORKS} wanLabel="W" note={NOTE} countAt={0.2} mode="differ" differAt={1.2} />
      </Sequence>
      <DemoLabel id="CK36" name="作品数据墙" />
    </AbsoluteFill>
  );
};
export const CK36_FRAMES = sec(10);
