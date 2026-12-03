// CK97 / CK14b / CK38b / CK08b / CK05b 演示（2026-11-29 竖版不露脸参考片 4 条吸收，P1 五项）。
// 素材：
//   CK97、CK14b：作者两个号六条作品的真实封面和播放数（同 CK36 演示，取自 2026-10-09 主页截图），名字用 CK36 的题材词；
//   CK08b、CK05b：竖版口播样片 sample/portrait-sample.mp4（作者《普洗精洗投放与复购》定稿实拍前 22 秒），画面上的字只取口播原话、数字只用口播里说的；
//   CK38b：“评论区打 skill”是作者 2026-10-02 一条片子收尾用过的话。
// CK97、CK38b 的人物是静音的，只看版式（真人片里人物缩到哪、框放哪）；CK14b 是不露脸片的样子。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import {LightBackdrop, useKitTheme} from '../core/kitTheme';
import {Presenter} from '../core/presenter';
import {SfxTrack} from '../core/sfx';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {liftShots} from '../system/SplitStage';
import {RundownGrid, RundownItem, RundownStep, rundownSfx, rundownShots} from '../structure/RundownGrid';
import {RankPlate, RankPlateItem, rankSfx} from '../evidence/RankPlate';
import {CommentBox, CommentCue, commentSfx, commentShots} from '../talk/CommentBox';
import {StatCard, StatStack, statSfx, statShots} from '../talk/StatStack';
import {StampLayer, StampMark, stampSfx} from '../talk/StampLayer';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const CAP_OPT = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];
const W_ = (n: string) => `claude-kit/works/${n}.jpg`;

/** 不露脸片的舞台底：跟明暗主题走 */
const StageBg: React.FC = () =>
  useKitTheme().light ? (
    <LightBackdrop />
  ) : (
    <>
      <AbsoluteFill style={{background: C.stage}} />
      <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
    </>
  );

// ── CK97 盘点母图：汇聚 → 按号聚光 → 进入播得最高的一条（配 CK14b 名牌）→ 退回 → 每格盖号名 → 收走 ──
const WORKS: RundownItem[] = [
  {img: W_('codex-3min'), label: '自动剪辑'},
  {img: W_('cc-ban'), label: '封号风险'},
  {img: W_('agent-pick'), label: '工具选择'},
  {img: W_('xiu-ruined'), label: '行业喊冤'},
  {img: W_('xiu-closed'), label: '自带配件'},
  {img: W_('xiu-topics'), label: '选题方法'},
];
const RD_STEPS: RundownStep[] = [
  {at: 0.5, show: true},
  {at: 1.8, spot: [0, 1, 2]}, // AI 账号的三条
  {at: 2.8, spot: [3, 4, 5]}, // 汽后号的三条
  {at: 3.8, spot: [3]}, // 最高的一条
  {at: 4.5, enter: 3},
  {at: 8.9, back: true},
  {at: 9.6, spot: null},
  {at: 9.9, mark: {i: 0, text: 'AI', tone: 'teal'}},
  {at: 10.35, mark: {i: 1, text: 'AI', tone: 'teal'}},
  {at: 10.8, mark: {i: 2, text: 'AI', tone: 'teal'}},
  {at: 11.4, mark: {i: 3, text: '汽后', tone: 'red'}},
  {at: 11.85, mark: {i: 4, text: '汽后', tone: 'red'}},
  {at: 12.3, mark: {i: 5, text: '汽后', tone: 'red'}},
  {at: 13.6, hide: true},
];
const RD_PLATE: RankPlateItem[] = [{at: 5.0, until: 8.7, rank: 1, name: '行业喊冤', stat: {label: 'B放', value: 5.4, decimals: 1, unit: 'W'}, tag: '汽后号 · 最高一条'}];
export const CK97_FRAMES = sec(14.6);
export const CK97_THUMB = sec(7.2);
export const CK97Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter muted shots={rundownShots(RD_STEPS)} under={<RundownGrid items={WORKS} steps={RD_STEPS} title="6 条作品" />} />
      <RankPlate items={RD_PLATE} />
      <SfxTrack hits={[...rundownSfx(RD_STEPS, fps), ...rankSfx(RD_PLATE, fps)]} />
      <DemoLabel id="CK97" name="盘点母图" note="汇聚 · 聚光 · 放大进入 · 回访盖词 · 人物静音只看版式" />
    </AbsoluteFill>
  );
};

// ── CK14b 名次名牌（不露脸片）：第二名 → 第一名，主图自己出 ──
const PLATES: RankPlateItem[] = [
  {at: 0.3, until: 4.4, rank: 2, name: '封号风险', stat: {label: 'B放', value: 2.0, decimals: 1, unit: 'W'}, tag: 'AI 账号', img: W_('cc-ban')},
  {at: 4.6, rank: 1, name: '行业喊冤', stat: {label: 'B放', value: 5.4, decimals: 1, unit: 'W'}, tag: '汽后号 · 最高一条', img: W_('xiu-ruined')},
];
export const CK14B_FRAMES = sec(8.8);
export const CK14B_THUMB = sec(6.6);
export const CK14bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill>
      <StageBg />
      <RankPlate items={PLATES} />
      <SfxTrack hits={rankSfx(PLATES, fps)} />
      <DemoLabel id="CK14b" name="名次名牌" note="名次弹出 · 名字写出 · 数字滚 · 短签刷出" />
    </AbsoluteFill>
  );
};

// ── CK38b 评论区输入框（真人片，人物上移）──
const CMT: CommentCue[] = [{at: 0.5, keyword: 'skill', big: '评论区打 {k}'}];
export const CK38B_FRAMES = sec(5);
export const CK38B_THUMB = sec(4.2);
export const CK38bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter muted shots={commentShots(CMT)} />
      <CommentBox cues={CMT} />
      <SfxTrack hits={commentSfx(CMT, fps)} />
      <DemoLabel id="CK38b" name="评论区输入框" note="打字 · 发送 · 换大字 · 人物静音只看版式" />
    </AbsoluteFill>
  );
};

// ── CK08b 数字卡叠：口播 15.3–22 秒“昨天…投放出了12单 / 平时我们每天自然流 也有7到9单” ──
const SS_OFF = 15.3;
const STATS: StatCard[] = [
  {at: 18.3 - SS_OFF, label: '昨天投放', value: 12, unit: '单'},
  {at: 21.15 - SS_OFF, label: '平时自然流', value: '7–9', unit: '单/天', tone: 'teal'},
];
export const CK08B_FRAMES = sec(22 - SS_OFF);
export const CK08B_THUMB = sec(21.9 - SS_OFF);
export const CK08bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={statShots(STATS)} from={SS_OFF} />
      <StatStack cards={STATS} finalAt={null} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} offset={SS_OFF} />
      <SfxTrack hits={statSfx(STATS, fps, {finalAt: null})} />
      <DemoLabel id="CK08b" name="数字卡叠" note="新卡从下面进 · 旧卡缩成一行 · 左边细线串起来" />
    </AbsoluteFill>
  );
};

// ── CK05b 通用盖章：口播 10.9–15.6 秒“这里服务不是特别好 / 花Q买来的 / 全是不好的口碑” ──
const SP_OFF = 10.9;
const QUOTE = {x: 120, y: 880, w: 840, h: 230, text: '这里服务不是特别好', size: 72};
const QUOTE_TEXT_X = QUOTE.x + 56;
const STAMPS: StampMark[] = [
  {
    at: 14.25 - SP_OFF,
    text: '坏口碑',
    x: QUOTE.x + QUOTE.w - 150,
    y: QUOTE.y + 10,
    size: 80,
    // 划线对准说到“服务不是特别好”：从“这里”后面开始，7 个字
    underline: {x: QUOTE_TEXT_X + QUOTE.size * 2, y: QUOTE.y + QUOTE.h / 2 + QUOTE.size / 2 + 14, w: QUOTE.size * 7, at: 11.75 - SP_OFF},
  },
];
/** 演示用的原话卡（人物上移后 0.3 秒落下） */
const QuoteCard: React.FC = () => {
  const k = E.out(clamp01((useSec() - 0.4) / 0.3));
  return (
    <div
      style={{
        position: 'absolute',
        left: QUOTE.x,
        top: QUOTE.y,
        width: QUOTE.w,
        height: QUOTE.h,
        borderRadius: 26,
        background: C.paper,
        boxShadow: '0 26px 60px rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        paddingLeft: QUOTE_TEXT_X - QUOTE.x,
        boxSizing: 'border-box',
        opacity: k,
        transform: `translateY(${(1 - k) * 60}px)`,
      }}
    >
      <span style={{fontFamily: F.smiley, fontSize: QUOTE.size, lineHeight: 1, color: C.ink, whiteSpace: 'nowrap'}}>{QUOTE.text}</span>
    </div>
  );
};
export const CK05B_FRAMES = sec(15.6 - SP_OFF);
export const CK05B_THUMB = sec(15.0 - SP_OFF);
export const CK05bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={liftShots([{at: 0.1, until: Infinity}])} from={SP_OFF} />
      <QuoteCard />
      <StampLayer marks={STAMPS} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} offset={SP_OFF} />
      <SfxTrack hits={stampSfx(STAMPS, fps)} />
      <DemoLabel id="CK05b" name="通用盖章" note="先划线 · 章砸下来歪着落定 · 冲击圈" />
    </AbsoluteFill>
  );
};
