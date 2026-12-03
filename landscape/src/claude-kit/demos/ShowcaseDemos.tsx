// CK78 音乐卡点作品秀的三种样式演示（2026-11-09）。拆解见 gallery/analysis/ref-20261109-beat-showcase。
// 音乐都用 vibe-studio 原创曲《好奇》的高潮段（第 24 拍起，底鼓落在第 1、3 拍）。PPT 页是《WorkBuddy 做 PPT》的已打码安全图；
// works/ 是已发布横版片的截图；grid 的计数是演示数字。
import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {SfxTrack} from '../core/sfx';
import {BeatShowcase, ShowItem, beatCuts, showcaseSfx} from '../structure/BeatShowcase';
import {WorksWall3D, worksWallSfx} from '../structure/WorksWall3D';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const BEAT = 60 / 104;
const MUSIC_FROM = 24 * BEAT;

const Music: React.FC<{len: number}> = ({len}) => {
  const {fps} = useVideoConfig();
  return (
    <Audio
      src={staticFile('claude-kit/showcase/music-curious.mp3')}
      trimBefore={Math.round(MUSIC_FROM * fps)}
      volume={(fr) => interpolate(fr / fps, [0, 0.06, len - 0.4, len], [0, 0.85, 0.85, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
    />
  );
};

const PPT = (n: string) => `claude-kit/showcase/ppt-p${n}.png`;

// ── CK78 全屏卡点快切：先看清（2 拍）→ 加快 → 停住（4 拍） ──
const CUT = beatCuts(0.3, BEAT, [2, 1, 1, 0.5, 0.5, 1, 4]);
const CUT_ITEMS: ShowItem[] = [
  {src: PPT('02'), title: '第 2 页 · 目录'},
  {src: PPT('08'), title: '第 8 页 · 招商获客总体架构'},
  {src: PPT('18'), title: '第 18 页 · 五天线上课'},
  {src: PPT('08'), title: '第 8 页 · 五条流水线', zoom: 1.6, focus: [0.08, 0.34]},
  {src: PPT('18'), title: '第 18 页 · 每天一份产出', zoom: 1.7, focus: [0.45, 0.42]},
  {src: PPT('25'), title: '第 25 页 · 接诊五步', zoom: 1.6, focus: [0.9, 0.36]},
  {src: PPT('25'), title: '第 25 页 · 门店标准化交付 SOP'},
];
export const CK78Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <BeatShowcase items={CUT_ITEMS} cuts={CUT.cuts} end={CUT.end} label="WORKBUDDY · 生成的 PPT" />
      <Music len={CUT.end + 0.3} />
      <SfxTrack hits={showcaseSfx({cuts: CUT.cuts, end: CUT.end}, 30)} />
      <DemoLabel id="CK78" name="音乐卡点作品秀 · 全屏快切" />
    </AbsoluteFill>
  );
};
export const CK78_FRAMES = sec(CUT.end + 0.6);

// ── CK78b 窗口播放器：视频加速播，窗下写名字和标签，每件 2 拍 ──
const WIN = beatCuts(0.3, BEAT, [3, 3, 3, 3, 4]);
const WIN_ITEMS: ShowItem[] = [
  {src: 'claude-kit/rec-final.mp4', title: '成片录屏', tags: ['横版', '录屏'], speed: 12, from: 2},
  {src: 'claude-kit/works/agent-pick.jpg', title: '已发布作品', tags: ['横版', '口播']},
  {src: 'claude-kit/rec-ai-draft.mp4', title: 'AI 写稿过程', tags: ['录屏', '实操'], speed: 16},
  {src: 'claude-kit/works/codex-3min.jpg', title: '已发布作品', tags: ['横版', '口播']},
  {src: 'projects/vibe-oss/aroll.mp4', title: '口播原片', tags: ['真人出镜'], speed: 6, from: 30},
];
export const CK78bDemo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <BeatShowcase variant="window" items={WIN_ITEMS} cuts={WIN.cuts} end={WIN.end} label="主播 · 作品" ticker={{tag: '作品', text: '横版口播 · 录屏实操 · AI 工具 · 汽后门店'}} />
      <Music len={WIN.end + 0.3} />
      <SfxTrack hits={showcaseSfx({cuts: WIN.cuts, end: WIN.end, variant: 'window'}, 30)} />
      <DemoLabel id="CK78" name="音乐卡点作品秀 · 窗口播放器" />
    </AbsoluteFill>
  );
};
export const CK78b_FRAMES = sec(WIN.end + 0.6);

// ── CK78c 网格爆发：每拍加一级网格，计数一路涨，最后回到一件主作品 ──
const GRID = beatCuts(0.3, BEAT, [2, 1, 1, 1, 1, 4]);
const GRID_ITEMS: ShowItem[] = [
  ...['agent-pick', 'cc-ban', 'codex-3min', 'xiu-closed', 'xiu-ruined', 'xiu-topics'].map((n) => ({src: `claude-kit/works/${n}.jpg`})),
  ...['aroll', 'draft', 'final', 'layers', 'matrix', 'token-count', 'token-split'].map((n) => ({src: `claude-kit/wall/${n}.jpg`})),
  ...['02', '08', '18', '25'].map((n) => ({src: PPT(n)})),
];
export const CK78cDemo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <BeatShowcase variant="grid" items={GRID_ITEMS} cuts={GRID.cuts} end={GRID.end} heroIndex={0} counter={{total: 120, unit: '条作品', plus: true}} label="主播 · 作品" />
      <Music len={GRID.end + 0.3} />
      <SfxTrack hits={showcaseSfx({cuts: GRID.cuts, end: GRID.end, variant: 'grid', heroIndex: 0}, 30)} />
      <DemoLabel id="CK78" name="音乐卡点作品秀 · 网格爆发" note="计数为演示" />
    </AbsoluteFill>
  );
};
export const CK78c_FRAMES = sec(GRID.end + 0.6);

// ── CK79 3D 作品墙：按原 Demo 0:04.65–0:10.78 复刻，配乐 drive-100 第一次进鼓（4.8 秒）起 ──
const WALL_ITEMS = [
  ...['agent-pick', 'cc-ban', 'codex-3min', 'xiu-closed', 'xiu-ruined', 'xiu-topics'].map((n) => ({src: `claude-kit/works/${n}.jpg`})),
  ...['final', 'draft', 'layers', 'matrix', 'token-count', 'token-split', 'aroll'].map((n) => ({src: `claude-kit/wall/${n}.jpg`})),
  ...['02', '08', '18', '25'].map((n) => ({src: PPT(n)})),
];
const DriveMusic: React.FC<{len: number}> = ({len}) => {
  const {fps} = useVideoConfig();
  return (
    <Audio
      src={staticFile('claude-kit/showcase/drive-100.mp3')}
      trimBefore={Math.round(4.8 * fps)}
      volume={(fr) => interpolate(fr / fps, [0, len - 0.5, len], [0.68, 0.68, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
    />
  );
};
export const CK79Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <WorksWall3D items={WALL_ITEMS} at={0.3} unit={0.3} counter={{total: WALL_ITEMS.length, caption: '张作品图', sub: '主播 · 横版口播'}} tagLabel="PLAYING ALL" />
      <DriveMusic len={6.6} />
      <SfxTrack hits={worksWallSfx(0.3, 0.3, 30)} />
      <DemoLabel id="CK79" name="3D 作品墙" />
    </AbsoluteFill>
  );
};
export const CK79_FRAMES = sec(6.6);
