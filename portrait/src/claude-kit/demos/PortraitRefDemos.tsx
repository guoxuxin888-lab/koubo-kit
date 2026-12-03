// CK80–CK83 演示（2026-11-09 竖版参考片“小Lin说”吸收）。
// 口播：sample/portrait-sample.mp4 + voice-clean.wav（作者《普洗精洗投放与复购》定稿实拍前 22 秒），字幕 data/portrait-lines.ts。
// 画面上的字只取这段口播原话；数字只用口播里说的（昨天投放 12 单、平时自然流每天 7 到 9 单）。中带底图是即梦生成的汽后场景。
import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {Presenter, Shot} from '../core/presenter';
import {SfxTrack} from '../core/sfx';
import type {SfxHit} from '../core/sfx';
import {ICON_AUTO} from '../core/materials';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {AIBadge} from '../system/AIBadge';
import {BandSeg, BandStage, BandTag, bandSfx} from '../system/BandStage';
import {MapLink, MapNode, MapNote, MapStep, MotherMap, mapSfx} from '../structure/MotherMap';
import {GrowRow, GrowStep, GrowTable, growSfx} from '../evidence/GrowTable';
import {SlotCard, SlotItem, SlotStep, slotAvatarBox, slotSfx} from '../talk/SlotCard';
import {ChestPair, ChestPairSpec, ChestTag, ChestTagItem, chestPairSfx, chestTagSfx} from '../talk/ChestTag';
import {FloatCard, FloatChart, FloatStep, floatSfx, floatShots} from '../evidence/FloatCard';
import {DemoLabel} from './DemoLabel';

const CAP_OPT = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];
const SC = (n: string) => `claude-kit/objects-auto/scenes/${n}.jpg`;
const Caps: React.FC = () => <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} />;
/** 硬切机位：dur 极小，同一帧换完（只用在片头第 0 秒） */
const cut = (at: number, s: Omit<Shot, 'at' | 'dur'>): Shot => ({at, dur: 0.001, ...s});
/** 平滑机位：人物 ↔ 图 0.45 秒过渡（dur 0.9 × PACE 0.5）。作者 2026-11-09 定不照参考片硬切 */
const glide = (at: number, s: Omit<Shot, 'at' | 'dur'>): Shot => ({at, dur: 0.9, ...s});
/** 人物缩放、模板自己没出声的那几下：一层轻气声挂在动作上 */
const moveSfx = (ats: number[], fps: number): SfxHit[] => ats.map((a) => ({at: Math.round(a * fps), name: 'whoosh-soft', volume: 0.18}));
const AV_TR = {x: 790, y: 150, w: 230, h: 230};

// ── CK80 中带素材 ──
const BAND_SEGS: BandSeg[] = [
  {at: 0},
  {at: 3.28, clip: {src: SC('D03-shop-front')}}, // 我们本来是想花Q
  {at: 4.58, clip: {src: SC('D08-neighborhood')}}, // 让5公里的人
  {at: 5.88, clip: {src: SC('D01-wash-bay')}}, // 记住我们这家店
  {at: 6.9}, // 最后记住的是 / 以后不要再来了
  {at: 9.21, clip: {src: SC('D16-reception-counter')}}, // 回去就跟身边的人到处说
  {at: 11.3, clip: {src: SC('D04-intake-area')}}, // 这里服务不是特别好
  {at: 13.05}, // 花Q买来的 / 全是不好的口碑
];
const BAND_TAGS: BandTag[] = [
  {at: 0.2, text: '投放'},
  {at: 9.21, text: '口碑'},
];
export const CK80_FRAMES = Math.round(15.5 * 30);
export const CK80_THUMB = Math.round(5.2 * 30);
export const CK80Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <BandStage segs={BAND_SEGS} tags={BAND_TAGS}>
        <Caps />
      </BandStage>
      <AIBadge at={3.28} until={6.9} />
      <AIBadge at={9.21} until={13.05} />
      <SfxTrack hits={bandSfx({tags: BAND_TAGS}, fps)} />
      <DemoLabel id="CK80" name="中带素材" note="人物 ↔ 中带平滑过渡 · 常驻头像和章节签" />
    </AbsoluteFill>
  );
};

// ── CK81 竖向母图 ──
const MAP_NODES: MapNode[] = [
  {id: 'shop', label: '门店', x: 540, y: 330, kind: 'icon', icon: ICON_AUTO.icShop, color: C.yellow},
  {id: 'crowd', label: '5公里的人', x: 540, y: 880, kind: 'crowd', color: C.teal},
  {id: 'rep', label: '口碑', x: 540, y: 1250, kind: 'plate', color: C.red},
];
const MAP_LINKS: MapLink[] = [
  {id: 'L1', from: 'shop', to: 'crowd', label: '花Q', color: C.yellow},
  {id: 'L2', from: 'crowd', to: 'rep', label: '到处说', color: C.red},
];
const MAP_NOTES: MapNote[] = [{id: 'N1', node: 'rep', text: '服务不好', side: 'l', dy: 0}];
const MAP_STEPS: MapStep[] = [
  {at: 3.28, show: ['shop', 'crowd', 'L1']}, // 我们本来是想花Q
  {at: 4.58, focus: ['crowd']}, // 让5公里的人
  {at: 5.88, relabel: {L1: '记住'}, flow: {L1: 'back'}, focus: null}, // 记住我们这家店
  {at: 9.21, show: ['rep', 'L2']}, // 回去就跟身边的人到处说（回访：回来是上次的样子，再加一处）
  {at: 11.3, show: ['N1']}, // 这里服务不是特别好
  {at: 14.1, relabel: {rep: '不好的口碑'}, focus: ['rep', 'L2', 'N1'], flow: {L1: 'stop'}}, // 全是不好的口碑
];
const MAP_WIN = [
  {at: 3.28, until: 6.9},
  {at: 9.21, until: 15.5},
];
export const CK81_FRAMES = Math.round(15.5 * 30);
export const CK81_THUMB = Math.round(14.6 * 30);
export const CK81Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  const shots: Shot[] = [cut(0, {mode: 'full'}), glide(3.28, {mode: 'circle', box: AV_TR, zoom: 2.2}), glide(6.9, {mode: 'full'}), glide(9.21, {mode: 'circle', box: AV_TR, zoom: 2.2})];
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={shots} under={<MotherMap nodes={MAP_NODES} links={MAP_LINKS} notes={MAP_NOTES} steps={MAP_STEPS} windows={MAP_WIN} bg={SC('D07-shop-night')} />} />
      <Caps />
      <SfxTrack hits={[...mapSfx(MAP_STEPS, fps), ...moveSfx([3.28, 6.9, 9.21], fps)]} />
      <DemoLabel id="CK81" name="竖向母图" note="回访是上次的状态 · 每次只改一处" />
    </AbsoluteFill>
  );
};

// ── CK82 累积对比表 ──
const TABLE_COLS = ['花Q', '到店', '口碑'];
const TABLE_ROWS: GrowRow[] = [
  {label: '服务跟不上', cells: ['yes', 'yes', 'no']},
  {label: '昨天投放', cells: ['yes', '12单', '?']},
  {label: '自然流', cells: ['no', '7到9单', '?']},
];
const TABLE_STEPS: GrowStep[] = [
  {at: 1.15, mode: 'full', rows: 1, reveal: [[0, 0]]}, // 投放就是花Q
  {at: 3.28, mode: 'dock', focus: 0}, // 我们本来是想花Q：缩成胸前一条，人物上移
  {at: 4.58, reveal: [[0, 1]]}, // 让5公里的人（到店）
  {at: 14.1, reveal: [[0, 2]], lit: [0, 2]}, // 全是不好的口碑
  {at: 15.5, mode: 'full', rows: 2, focus: -1, lit: null}, // 昨天我就给普洗和精洗
  {at: 16.4, reveal: [[1, 0]]},
  {at: 17.84, reveal: [[1, 1]], lit: [1, 1]}, // 投放出了12单
  {at: 19.02, rows: 3, reveal: [[2, 0]], lit: null}, // 平时我们每天自然流
  {at: 20.76, reveal: [[2, 1]], lit: [2, 1]}, // 也有7到9单
];
export const CK82_FRAMES = Math.round(22 * 30);
export const CK82_THUMB = Math.round(20.5 * 30);
export const CK82Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  const shots: Shot[] = [cut(0, {mode: 'full'}), glide(1.15, {mode: 'circle', box: AV_TR, zoom: 2.2}), glide(3.28, {mode: 'lift'}), glide(15.5, {mode: 'circle', box: AV_TR, zoom: 2.2})];
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={shots} under={<GrowTable layer="full" cols={TABLE_COLS} rows={TABLE_ROWS} steps={TABLE_STEPS} />} />
      <GrowTable layer="over" cols={TABLE_COLS} rows={TABLE_ROWS} steps={TABLE_STEPS} />
      <Caps />
      <SfxTrack hits={growSfx(TABLE_STEPS, fps)} />
      <DemoLabel id="CK82" name="累积对比表" note="整表斜展开 · 平时缩成胸前一条" />
    </AbsoluteFill>
  );
};

// ── CK83 竖排清单卡 ──
const SLOT_ITEMS: SlotItem[] = [{text: '5公里的人'}, {text: '记住这家店'}, {text: '不好的口碑', tone: 'bad'}];
const SLOT_STEPS: SlotStep[] = [
  {at: 3.28, mode: 'full'}, // 我们本来是想花Q：空卡落下
  {at: 4.58, reveal: 0}, // 让5公里的人
  {at: 5.88, reveal: 1}, // 记住我们这家店
  {at: 6.9, mode: 'hide'}, // 最后记住的是：人物满屏
  {at: 9.21, mode: 'side'}, // 回去就跟身边的人到处说：讲过的两条挂在胸前左边
  {at: 13.05, mode: 'full', next: 2}, // 花Q买来的：回到卡，第三个先亮
  {at: 14.1, reveal: 2}, // 全是不好的口碑
  {at: 15.5, mode: 'hide'},
];
export const CK83_FRAMES = Math.round(16.5 * 30);
export const CK83_THUMB = Math.round(14.6 * 30);
export const CK83Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  const av = slotAvatarBox();
  const shots: Shot[] = [cut(0, {mode: 'full'}), glide(3.28, {mode: 'circle', box: av, zoom: 2.2}), glide(6.9, {mode: 'full'}), glide(9.21, {mode: 'lift'}), glide(13.05, {mode: 'circle', box: av, zoom: 2.2}), glide(15.5, {mode: 'full'})];
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence layout="none">
        <Presenter shots={shots} under={<SlotCard layer="full" title="花Q买来的" items={SLOT_ITEMS} steps={SLOT_STEPS} />} />
        <SlotCard layer="over" title="花Q买来的" items={SLOT_ITEMS} steps={SLOT_STEPS} />
        <Caps />
        <SfxTrack hits={[...slotSfx(SLOT_ITEMS, SLOT_STEPS, fps), ...moveSfx([6.9, 15.5], fps)]} />
      </Sequence>
      <DemoLabel id="CK83" name="竖排清单卡" note="讲到哪翻哪 · 回访先亮下一个" />
    </AbsoluteFill>
  );
};

// ── CK49 变体：小玻璃签（人物不上移，作者 2026-11-09 定） ──
const GLASS_TAGS: ChestTagItem[] = [
  {at: 1.15, until: 2.19, text: '投放', icon: ICON_AUTO.icMegaphone, tone: 'teal'}, // 投放就是花Q
  {at: 4.58, until: 5.88, text: '5公里', icon: ICON_AUTO.icNearby}, // 让5公里的人
  {at: 5.88, until: 6.9, text: '记住这家店', tone: 'teal'}, // 记住我们这家店（紧接着换签：旧签同一帧消失）
  {at: 8.28, until: 9.21, text: '不要再来了', tone: 'red'}, // 以后不要再来了
];
export const CK49B_FRAMES = Math.round(9.6 * 30);
export const CK49B_THUMB = Math.round(5.3 * 30);
export const CK49bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[cut(0, {mode: 'full'})]} />
      <ChestTag tags={GLASS_TAGS} />
      <Caps />
      <SfxTrack hits={chestTagSfx(GLASS_TAGS, fps)} />
      <DemoLabel id="CK49" name="小玻璃签" note="胸前 ≤500×200 · 人物不上移 · 0.15 秒虚进" />
    </AbsoluteFill>
  );
};

// ── CK06 变体：胸前 logo 对 ──
const PAIR_OFF = 4.6;
const PAIRS: ChestPairSpec[] = [
  {
    left: {at: 5.88 - PAIR_OFF, text: '这家店', icon: ICON_AUTO.icShop, tone: 'teal'}, // 记住我们这家店
    right: {at: 8.28 - PAIR_OFF, text: '不要再来了'}, // 以后不要再来了
    pick: {at: 9.21 - PAIR_OFF, side: 'r', tone: 'red'}, // 回去就跟身边的人到处说：记住的是坏的那块
    until: 11.3 - PAIR_OFF,
  },
];
export const CK06B_FRAMES = Math.round((11.6 - PAIR_OFF) * 30);
export const CK06B_THUMB = Math.round((9.9 - PAIR_OFF) * 30);
export const CK06bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[cut(0, {mode: 'full'})]} from={PAIR_OFF} />
      <ChestPair pairs={PAIRS} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} offset={PAIR_OFF} />
      <SfxTrack hits={chestPairSfx(PAIRS, fps)} />
      <DemoLabel id="CK06" name="胸前 logo 对" note="说到哪出哪 · 隔一句选定" />
    </AbsoluteFill>
  );
};

// ── CK84 3D 浮卡 ──
const FC_OFF = 14.6;
const FC_CHARTS: FloatChart[] = [{kind: 'bars', title: '每天单量', labels: ['自然流', '投放'], values: [9, 12], unit: '单'}];
const FC_STEPS: FloatStep[] = [
  {at: 15.5 - FC_OFF, angle: 'r', show: 0, hold: true}, // 昨天我就给普洗和精洗：人物缩成头像、卡进来，先只有空坐标轴
  {at: 17.84 - FC_OFF, grow: true}, // 投放出了12单：柱子长出来
  {at: 18.56 - FC_OFF, lit: 1}, // 12单：点亮
  {at: 19.02 - FC_OFF, angle: 'flat', lit: null}, // 平时我们每天自然流：0.5 秒平滑转到正放缩小
  {at: 20.76 - FC_OFF, note: {i: 0, text: '7到9单'}}, // 也有7到9单
  {at: 21.4 - FC_OFF, hide: true}, // 掉出 + 人物 0.5 秒放大回来，片尾前收完
];
export const CK84_FRAMES = Math.round((22 - FC_OFF) * 30);
export const CK84_THUMB = Math.round((18.9 - FC_OFF) * 30);
export const CK84Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={floatShots(FC_STEPS)} from={FC_OFF} under={<FloatCard charts={FC_CHARTS} steps={FC_STEPS} />} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} offset={FC_OFF} />
      <SfxTrack hits={floatSfx(FC_STEPS, FC_CHARTS, fps)} />
      <DemoLabel id="CK84" name="3D 浮卡" note="进来转斜 · 空轴先出 · 点亮一个数" />
    </AbsoluteFill>
  );
};
