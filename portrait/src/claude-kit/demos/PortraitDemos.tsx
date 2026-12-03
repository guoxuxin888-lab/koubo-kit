// CK47–CK51 竖版专属模板演示 + 22 秒竖版样片。
// 素材：sample/portrait-sample.mp4 + voice-clean.wav（作者 2026-10-18《普洗精洗投放与复购》定稿实拍前 22 秒），字幕 data/portrait-lines.ts。
// 画面里的数字只用作者口播里说的：昨天普洗和精洗投放出了 12 单，平时自然流每天 7 到 9 单。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F} from '../core/tokens';
import {Presenter} from '../core/presenter';
import {Glass} from '../core/materials';
import {countText} from '../core/text';
import {prog, useSec} from '../core/time';
import {SfxHit, SfxTrack} from '../core/sfx';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
const CAP_OPT = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
import {PortraitCaptions} from '../system/PortraitCaptions';
import {Punch, PunchZoom} from '../system/PunchZoom';
import {ChestPop, Pop} from '../talk/ChestPop';
import {TopTitle} from '../system/TopTitle';
import {BottomSheet, liftShots} from '../system/SplitStage';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const hit = (s: number, name: SfxHit['name'], volume?: number): SfxHit => ({at: sec(s), name, volume});
const HL = ['5公里', '12单', '7到9单'];

const PUNCHES: Punch[] = [
  {at: 1.12, until: 2.19, mode: 'snap'}, // 投放就是花Q（跳切 ×1.28）
  {at: 8.23, until: 9.36}, // 以后不要再来了（缓推 ×1.18）
  {at: 14.05, until: 15.45}, // 全是不好的口碑
];
const POPS: Pop[] = [
  {at: 2.24, until: 3.2, text: '快点倒闭', tone: 'red', size: 160},
  {at: 4.62, until: 5.85, text: '5公里', tone: 'yellow', size: 190},
  {at: 8.3, until: 9.2, text: '不要再来了', tone: 'white', size: 126},
  {at: 14.12, until: 15.4, text: '不好的口碑', tone: 'yellow', size: 140},
];

/** 下半屏数据面板：两个作者口播里的数，讲到哪个亮哪个 */
const OrderPanel: React.FC<{base: number}> = ({base}) => {
  const t = useSec() + base;
  const card = (at: number, label: string, sub: string, render: () => string, unit: string) => {
    const on = prog(t, at, 0.5);
    return (
      <Glass w={466} h={300} glow={on} pad={30} style={{opacity: 0.35 + 0.65 * on, transform: `translateY(${(1 - on) * 14}px)`}}>
        <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: C.cream}}>{label}</div>
        <div style={{fontFamily: F.body, fontSize: 22, color: 'rgba(255,248,239,0.55)', marginTop: 6}}>{sub}</div>
        <div style={{position: 'absolute', left: 30, bottom: 26, display: 'flex', alignItems: 'baseline', gap: 8}}>
          <span style={{fontFamily: F.display, fontSize: render().length > 2 ? 118 : 150, lineHeight: 1, color: on > 0.5 ? C.yellow : C.cream, whiteSpace: 'nowrap'}}>{render()}</span>
          <span style={{fontFamily: F.display, fontSize: 52, color: C.cream}}>{unit}</span>
        </div>
      </Glass>
    );
  };
  return (
    <div style={{display: 'flex', gap: 28}}>
      {card(17.84, '昨天投放', '普洗 + 精洗', () => (t < 17.84 ? '–' : countText(t, {to: 12, at: 17.84, dur: 0.6})), '单')}
      {card(20.76, '平时自然流', '每天', () => (t < 20.76 ? '–' : '7–9'), '单')}
    </div>
  );
};

// ── 22 秒竖版样片：五个竖版模板合在一起 ──
export const PortraitCase: React.FC<{from?: number}> = ({from = 0}) => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {/* 数据要细看：人物上移 + 底部托盘（C）；推镜包在人物层外 */}
      <PunchZoom punches={PUNCHES.map((x) => ({...x, at: x.at - from, until: x.until - from}))}>
        <Presenter shots={liftShots([{at: 15.5 - from, until: Infinity}])} from={from} />
      </PunchZoom>
      <BottomSheet at={15.5 - from} top={900} label="投放 vs 自然流">
        <div style={{position: 'absolute', left: 60, top: 96}}>
          <OrderPanel base={from} />
        </div>
      </BottomSheet>
      <TopTitle tag="普洗精洗投放" text={'服务跟不上\n投放就是加快倒闭'} mark="加快倒闭" at={0.1 - from} until={15.3 - from} />
      <ChestPop pops={POPS.map((p) => ({...p, at: p.at - from, until: p.until - from}))} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} offset={from} highlights={HL} />
      <SfxTrack
        hits={[
          hit(0.15, 'impact-deep', 0.3),
          hit(1.12, 'whoosh-fast'),
          hit(2.26, 'impact-deep', 0.32),
          hit(4.64, 'pop'),
          hit(8.25, 'whoosh-soft'),
          hit(14.14, 'pop', 0.2),
          hit(15.55, 'whoosh-cine'),
          {at: sec(17.84), name: 'tick'} as SfxHit,
          hit(18.5, 'ding'),
          hit(20.8, 'click'),
        ]
          .map((h) => ({...h, at: h.at - sec(from)}))
          .filter((h) => h.at >= 0)}
      />
    </AbsoluteFill>
  );
};
export const PortraitCaseDemo: React.FC = () => (
  <>
    <PortraitCase />
    <DemoLabel id="竖版样片" name="CK47–51 合用" note="22 秒" />
  </>
);
export const PORTRAIT_CASE_FRAMES = sec(22);

// ── 单个模板演示 ──
export const CK47Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <Presenter shots={[{at: 0, mode: 'full'}]} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} />
      <DemoLabel id="CK47" name="竖版字幕" />
    </AbsoluteFill>
  );
};
export const CK47_FRAMES = sec(9.2);

export const CK48Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <PunchZoom punches={PUNCHES}>
        <Presenter shots={[{at: 0, mode: 'full'}]} />
      </PunchZoom>
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} />
      <SfxTrack hits={[hit(1.12, 'whoosh-fast'), hit(8.25, 'whoosh-soft')]} />
      <DemoLabel id="CK48" name="节奏推镜" note="1.1s 跳切 · 8.2s 缓推" />
    </AbsoluteFill>
  );
};
export const CK48_FRAMES = sec(10);

export const CK49Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <Presenter shots={[{at: 0, mode: 'full'}]} />
      <ChestPop pops={POPS.slice(0, 3)} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} />
      <SfxTrack hits={[hit(2.26, 'impact-deep', 0.32), hit(4.64, 'pop'), hit(8.32, 'land', 0.3)]} />
      <DemoLabel id="CK49" name="胸前花字" />
    </AbsoluteFill>
  );
};
export const CK49_FRAMES = sec(9.4);

export const CK50Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <Presenter shots={[{at: 0, mode: 'full'}]} />
      <TopTitle tag="普洗精洗投放" text={'服务跟不上\n投放就是加快倒闭'} mark="加快倒闭" at={0.1} until={6.3} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} />
      <SfxTrack hits={[hit(0.15, 'impact-deep', 0.3)]} />
      <DemoLabel id="CK50" name="顶部标题条" />
    </AbsoluteFill>
  );
};
export const CK50_FRAMES = sec(7);

export const CK51Demo: React.FC = () => (
  <Sequence from={0}>
    <PortraitCase from={15} />
    <DemoLabel id="CK51" name="上人下图" note="原片 15–22 秒" />
  </Sequence>
);
export const CK51_FRAMES = sec(7);


