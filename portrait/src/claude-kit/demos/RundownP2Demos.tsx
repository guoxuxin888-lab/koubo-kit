// CK98 / CK83b / CK06c 演示（2026-12-01 竖版不露脸参考片 4 条吸收，P2 三项）。
// 素材：
//   CK98：竖版口播样片 sample/portrait-sample.mp4（作者《普洗精洗投放与复购》定稿实拍 3–12.6 秒），格子里的字是口播原话的缩写（本来想让 5 公里的人记住 / 最后记住的是以后不要再来了 / 回去到处说服务不好）；
//   CK83b、CK06c：作者两个号作品的真实封面和播放数（同 CK36 演示，取自 2026-10-09 主页截图）；5.4 ÷ 2.0 = 2.7。人物静音，只看版式。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {Presenter} from '../core/presenter';
import {SfxTrack} from '../core/sfx';
import {useKitTheme} from '../core/kitTheme';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {ChevronSpec, EventChevrons, chevronSfx, chevronShots} from '../structure/EventChevrons';
import {HeadlineSpec, HeadlineStack, headSfx, headShots} from '../talk/HeadlineStack';
import {VersusNumber, VersusSpec, versusSfx, versusShots} from '../talk/VersusNumber';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const CAP_OPT = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];
const W_ = (n: string) => `claude-kit/works/${n}.jpg`;

// ── CK98 事件时间线卡：口播 3.0–12.6 秒 ──
const EV_OFF = 3.0;
const EV: ChevronSpec = {
  at: 3.35 - EV_OFF, // 我们本来是想花Q
  title: '投放之后',
  events: [
    {at: 4.75 - EV_OFF, date: '本来', text: '想让5公里记住', tone: 'turn'}, // 让5公里的人 / 记住我们这家店
    {at: 8.35 - EV_OFF, date: '最后', text: '以后不要再来了', tone: 'down'}, // 最后记住的是 / 以后不要再来了
    {at: 10.5 - EV_OFF, date: '回去', text: '到处说服务不好', tone: 'down'}, // 回去就跟身边的人到处说 / 这里服务不是特别好
  ],
};
export const CK98_FRAMES = sec(12.6 - EV_OFF);
export const CK98_THUMB = sec(12.2 - EV_OFF);
export const CK98Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  const lt = useKitTheme().light;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={chevronShots(EV)} from={EV_OFF} under={<EventChevrons spec={EV} />} />
      {/* 亮色片：人物缩成圆这段字幕落在奶油舞台上，换墨黑字（ink 时段是原片时间） */}
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} offset={EV_OFF} ink={lt ? [{at: EV.at + EV_OFF, until: Infinity}] : []} />
      <SfxTrack hits={chevronSfx(EV, fps)} />
      <DemoLabel id="CK98" name="事件时间线卡" note="空槽先摆 · 讲到哪段落哪格 · 好坏两色" />
    </AbsoluteFill>
  );
};

// ── CK83b 编号标题堆叠 + 配图：作者作品封面 ──
const HS: HeadlineSpec = {
  intro: {at: 0.4, text: '两个号的\n3 条作品'},
  items: [
    {at: 1.9, title: '封号风险', img: W_('cc-ban')},
    {at: 3.9, title: '行业喊冤', img: W_('xiu-ruined')},
    {at: 5.9, title: '选题方法', img: W_('xiu-topics')},
  ],
  until: 8.3,
};
export const CK83B_FRAMES = sec(8.8);
export const CK83B_THUMB = sec(7.4);
export const CK83bDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter muted shots={headShots(HS)} under={<HeadlineStack spec={HS} />} />
      <SfxTrack hits={headSfx(HS, fps)} />
      <DemoLabel id="CK83b" name="编号标题堆叠" note="当前条大 · 讲过的缩成空心编号 · 配图跟着换 · 人物静音只看版式" />
    </AbsoluteFill>
  );
};

// ── CK06c 上下对比巨数：两个号播得最高的一条 ──
const VS: VersusSpec = {
  at: 0.5,
  top: {label: 'AI 账号最高', value: 2.0, decimals: 1, unit: 'W'},
  bottomAt: 2.5,
  bottom: {label: '汽后号最高', value: 5.4, decimals: 1, unit: 'W'},
  verdict: {text: '汽后号是它的2.7倍'},
};
export const CK06C_FRAMES = sec(6.4);
export const CK06C_THUMB = sec(5.8);
export const CK06cDemo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter muted shots={versusShots(VS)} under={<VersusNumber spec={VS} />} />
      <SfxTrack hits={versusSfx(VS, fps)} />
      <DemoLabel id="CK06c" name="上下对比巨数" note="上卡 · VS · 下卡滚数换亮底 · 结论条 · 人物静音只看版式" />
    </AbsoluteFill>
  );
};
