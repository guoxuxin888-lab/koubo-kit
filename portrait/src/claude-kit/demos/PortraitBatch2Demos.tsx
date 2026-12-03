// 竖版第二批演示（2026-11-09，“小Lin说” + 两条竖版字幕参考片）：CK86 人群汇聚、CK87 竖向年份尺，
// CK19 点阵巨数、CK59 照片挂标签、CK52 人名条带照片、CK53 居中圆角卡 / 顶部标题卡夹人、CK54 特写条 / 竖卡三连 / 城市竖条。
// 口播：sample/portrait-sample.mp4（作者《普洗精洗投放与复购》定稿实拍前 22 秒），字幕 data/portrait-lines.ts。
// 画面上的字只取这段口播原话（人名条除外：主播 / 汽后代运营是说话人自己的身份）。图都是即梦生成的汽后场景，挂 CK33。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {Presenter} from '../core/presenter';
import {SfxTrack} from '../core/sfx';
import {useSec} from '../core/time';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {AIBadge} from '../system/AIBadge';
import {BandSeg, BandStage, bandSfx} from '../system/BandStage';
import {liftShots} from '../system/SplitStage';
import {CrowdGather, CrowdStat, CrowdStep, crowdShots, crowdSfx} from '../structure/CrowdGather';
import {YearRuler, RulerStep, rulerSfx} from '../system/YearRuler';
import {DotField, DotStep, dotShots, dotSfx} from '../structure/DotField';
import {PhotoPin, PhotoTags, photoTagShots, photoTagSfx} from '../evidence/PhotoTags';
import {Nameplate, PhotoNameplate, nameplateSfx} from '../talk/PhotoNameplate';
import {CardBackdrop, CardCaption, CardTilt, TitleFlank, TitleFlankSpec, TwoLine, cardCaptionSfx, cardShots, titleFlankSfx} from '../system/CardStage';
import {CardTrio, CityStrip, CityStrips, Closeup, CloseupStrips, StripBackdrop, TrioCard, cityShots, citySfx, closeupSfx, stripShots, trioSfx} from '../talk/StripSets';
import {DemoLabel} from './DemoLabel';

const CAP_OPT = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];
const SC = (n: string) => `claude-kit/objects-auto/scenes/${n}.jpg`;
const Caps: React.FC<{off?: number}> = ({off = 0}) => <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} offset={off} />;
/** 某段时间里不出普通字幕（那段字由模板自己写） */
const HideIn: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const t = useSec();
  return t >= from && t < to ? null : <>{children}</>;
};

// ── CK86 人群汇聚 ──
const CROWD_WIN = [{at: 4.58, until: 14.9}];
const CROWD_STATS: CrowdStat[] = [
  {side: 'l', label: '想让他们', value: '记住', at: 5.88}, // 记住我们这家店
  {side: 'r', label: '不好的', value: '口碑', at: 14.1}, // 全是不好的口碑
];
const CROWD_STEPS: CrowdStep[] = [
  {at: 9.21, beams: 'out', beamLabel: '到处说'}, // 回去就跟身边的人到处说
  {at: 11.3, tint: 'red'}, // 这里服务不是特别好
];
export const CK86_FRAMES = Math.round(15.5 * 30);
export const CK86_THUMB = Math.round(12.4 * 30);
export const CK86Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={crowdShots(CROWD_WIN)} under={<CrowdGather stats={CROWD_STATS} steps={CROWD_STEPS} windows={CROWD_WIN} />} />
      <Caps />
      <SfxTrack hits={crowdSfx(CROWD_STEPS, CROWD_WIN, CROWD_STATS, fps)} />
      <DemoLabel id="CK86" name="人群汇聚" note="人物缩成中间头像 · 光束传出去 · 人群染红" />
    </AbsoluteFill>
  );
};

// ── CK87 竖向年份尺（配 CK80 中带） ──
const RULER_SEGS: BandSeg[] = [
  {at: 0},
  {at: 3.28, clip: {src: SC('D03-shop-front')}}, // 我们本来是想花Q
  {at: 4.58, clip: {src: SC('D08-neighborhood')}},
  {at: 5.88, clip: {src: SC('D01-wash-bay')}},
  {at: 6.9, clip: {src: SC('D16-reception-counter')}}, // 最后记住的是
  {at: 8.28, clip: {src: SC('D04-intake-area')}}, // 以后不要再来了
  {at: 9.21},
];
const RULER_LABELS = ['本来', '最后', '以后'];
const RULER_STEPS: RulerStep[] = [
  {at: 3.28, i: 0},
  {at: 6.9, i: 1},
  {at: 8.28, i: 2},
];
const RULER_WIN = [{at: 3.28, until: 9.21}];
export const CK87_FRAMES = Math.round(10 * 30);
export const CK87_THUMB = Math.round(7.4 * 30);
export const CK87Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <BandStage segs={RULER_SEGS}>
        <YearRuler labels={RULER_LABELS} steps={RULER_STEPS} windows={RULER_WIN} />
        <Caps />
      </BandStage>
      <AIBadge at={3.28} until={9.21} />
      <SfxTrack hits={[...bandSfx({segs: RULER_SEGS}, fps), ...rulerSfx(RULER_STEPS, fps)]} />
      <DemoLabel id="CK87" name="竖向年份尺" note="配中带 · 指针 0.35 秒滑到当前格" />
    </AbsoluteFill>
  );
};

// ── CK19 变体：点阵巨数 ──
const DOT_WIN = [{at: 4.58, until: 11.3}];
const DOT_STEPS: DotStep[] = [
  {at: 4.9, callout: {big: '5公里', sub: '的人', below: true}}, // 让5公里的人
  {at: 9.21, lit: {count: 230, color: C.red, order: 'center', dur: 1.6}, callout: null}, // 回去就跟身边的人到处说
  {at: 9.9, callout: {big: '到处说', sub: '回去就'}},
];
export const CK19B_FRAMES = Math.round(12 * 30);
export const CK19B_THUMB = Math.round(10.6 * 30);
export const CK19bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={dotShots(DOT_WIN)} under={<DotField steps={DOT_STEPS} windows={DOT_WIN} />} />
      <Caps />
      <SfxTrack hits={dotSfx(DOT_STEPS, DOT_WIN, fps)} />
      <DemoLabel id="CK19" name="点阵巨数" note="点阵从上往下铺 · 一部分从中间亮开" />
    </AbsoluteFill>
  );
};

// ── CK59 变体：照片人物挂标签 ──
const PHOTO_WIN = [{at: 0.25, until: 3.28}];
const PHOTO_PINS: PhotoPin[] = [
  {at: 0.5, x: 340, y: 880, text: '服务', badge: '跟不上'}, // 如果你服务跟不上
  {at: 2.19, x: 752, y: 1180, text: '快点倒闭', side: 'l'}, // 让自己快点倒闭
];
export const CK59B_FRAMES = Math.round(4.2 * 30);
export const CK59B_THUMB = Math.round(2.7 * 30);
export const CK59bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={photoTagShots(PHOTO_WIN)} under={<PhotoTags src={SC('D14-morning-meeting')} pins={PHOTO_PINS} windows={PHOTO_WIN} />} />
      <Caps />
      <AIBadge at={0.25} until={3.28} />
      <SfxTrack hits={photoTagSfx(PHOTO_PINS, PHOTO_WIN, fps)} />
      <DemoLabel id="CK59" name="照片挂标签" note="签 0.13 秒虚进 · 角标晚 2 帧弹出" />
    </AbsoluteFill>
  );
};

// ── CK52 变体：人名条带照片 ──
const PLATES: Nameplate[] = [{at: 0.3, until: 3.1, name: '主播', title: '汽后代运营', photo: 'claude-kit/objects-auto/people/kit-face.jpg'}];
export const CK52D_FRAMES = Math.round(4 * 30);
export const CK52D_THUMB = Math.round(2 * 30);
export const CK52dDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full', dur: 0.001}]} />
      <PhotoNameplate plates={PLATES} />
      <Caps />
      <SfxTrack hits={nameplateSfx(PLATES, fps)} />
      <DemoLabel id="CK52" name="人名条带照片" note="胸前 500×176 · 人物不上移" />
    </AbsoluteFill>
  );
};

// ── CK53 变体①：居中圆角卡 + 两行字幕 ──
const CARD_OFF = 6.0;
const CARD_WIN = [{at: 6.9 - CARD_OFF, until: 9.21 - CARD_OFF}];
const CARD_LINES: TwoLine[] = [{at: 6.9 - CARD_OFF, until: 9.21 - CARD_OFF, line1: '最后记住的是', line2: '以后不要再来了', line2At: 8.28 - CARD_OFF}];
export const CK53B_FRAMES = Math.round(4 * 30);
export const CK53B_THUMB = Math.round(2.9 * 30);
export const CK53bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <CardBackdrop windows={CARD_WIN} />
      <CardTilt windows={CARD_WIN}>
        <Presenter shots={cardShots(CARD_WIN)} from={CARD_OFF} />
      </CardTilt>
      <CardCaption lines={CARD_LINES} />
      <HideIn from={CARD_WIN[0].at} to={CARD_WIN[0].until}>
        <Caps off={CARD_OFF} />
      </HideIn>
      <SfxTrack hits={cardCaptionSfx(CARD_LINES, CARD_WIN, fps)} />
      <DemoLabel id="CK53" name="居中圆角卡" note="人物缩成卡 · 第二行红字擦出" />
    </AbsoluteFill>
  );
};

// ── CK53 变体②：顶部标题卡 + 两侧巨字夹人 ──
const TF_OFF = 8.6;
const TF: TitleFlankSpec[] = [{at: 9.21 - TF_OFF, until: 13.05 - TF_OFF, title: '口碑', sub: '跟身边的人到处说', subAt: 9.6 - TF_OFF, flank: {at: 11.3 - TF_OFF, left: '服务', right: '不好'}}];
export const CK53C_FRAMES = Math.round(5 * 30);
export const CK53C_THUMB = Math.round(3.4 * 30);
export const CK53cDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full', dur: 0.001}]} from={TF_OFF} />
      <TitleFlank specs={TF} />
      <Caps off={TF_OFF} />
      <SfxTrack hits={titleFlankSfx(TF, fps)} />
      <DemoLabel id="CK53" name="标题卡 + 巨字夹人" note="卡从上滑下 · 两列金字冲进来" />
    </AbsoluteFill>
  );
};

// ── CK54 变体①：局部特写条 ──
const CU_OFF = 14.6;
const CU_WIN = [{at: 15.5 - CU_OFF, until: 21.4 - CU_OFF}];
const CU: Closeup[] = [
  {at: 16.67 - CU_OFF, src: SC('D01-wash-bay'), label: '普洗', pos: '50% 58%', zoom: 1.1}, // 普洗
  {at: 17.37 - CU_OFF, src: SC('D02-detail-hands'), label: '精洗', pos: '50% 52%', zoom: 1.1}, // 精洗
  {at: 17.84 - CU_OFF, src: SC('D03-shop-front'), label: '投放', pos: '50% 72%', zoom: 1.1}, // 投放出了12单
];
export const CK54B_FRAMES = Math.round((22 - CU_OFF) * 30);
export const CK54B_THUMB = Math.round((19.5 - CU_OFF) * 30);
export const CK54bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={stripShots(CU_WIN)} from={CU_OFF} under={<StripBackdrop windows={CU_WIN} />} />
      <CloseupStrips items={CU} windows={CU_WIN} />
      <Caps off={CU_OFF} />
      <AIBadge at={16.67 - CU_OFF} until={21.4 - CU_OFF} />
      <SfxTrack hits={closeupSfx(CU, CU_WIN, fps)} />
      <DemoLabel id="CK54" name="局部特写条" note="人物往下让 · 新条从顶上滑下" />
    </AbsoluteFill>
  );
};

// ── CK54 变体②：竖卡三连 ──
const TRIO: TrioCard[] = [
  {at: 1.15, src: SC('D03-shop-front'), title: '投放'}, // 投放就是花Q
  {at: 4.58, src: SC('D08-neighborhood'), title: '5公里'}, // 让5公里的人
  {at: 5.88, src: SC('D01-wash-bay'), title: '这家店'}, // 记住我们这家店
];
export const CK54C_FRAMES = Math.round(7.6 * 30);
export const CK54C_THUMB = Math.round(6.3 * 30);
export const CK54cDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={liftShots([{at: 0.95, until: 6.9}])} />
      <CardTrio cards={TRIO} until={6.9} />
      <Caps />
      <AIBadge at={1.15} until={6.9} />
      <SfxTrack hits={[...trioSfx(TRIO, fps), {at: Math.round(0.95 * fps), name: 'whoosh-soft', volume: 0.18}]} />
      <DemoLabel id="CK54" name="竖卡三连" note="卡从下面弹上来 · 人物上移" />
    </AbsoluteFill>
  );
};

// ── CK54 变体③：城市竖条 ──
const CITY_OFF = 4.0;
const CITY_WIN = [{at: 4.58 - CITY_OFF, until: 11.3 - CITY_OFF}];
const CITY: CityStrip[] = [
  {at: 4.58 - CITY_OFF, src: SC('D08-neighborhood'), label: '5公里'}, // 让5公里的人
  {at: 5.88 - CITY_OFF, src: SC('D03-shop-front'), label: '这家店'}, // 记住我们这家店
  {at: 9.21 - CITY_OFF, src: SC('D16-reception-counter'), label: '到处说'}, // 回去就跟身边的人到处说
];
export const CK54D_FRAMES = Math.round((11.9 - CITY_OFF) * 30);
export const CK54D_THUMB = Math.round((10.2 - CITY_OFF) * 30);
export const CK54dDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={cityShots(CITY_WIN)} from={CITY_OFF} under={<CityStrips strips={CITY} windows={CITY_WIN} />} />
      <Caps off={CITY_OFF} />
      <AIBadge at={CITY_WIN[0].at} until={CITY_WIN[0].until} />
      <SfxTrack hits={citySfx(CITY, CITY_WIN, fps)} />
      <DemoLabel id="CK54" name="城市竖条" note="新条从右边挤进来 · 人物左下小窗" />
    </AbsoluteFill>
  );
};

