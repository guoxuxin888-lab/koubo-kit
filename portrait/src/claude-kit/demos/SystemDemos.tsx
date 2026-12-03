// 系统层演示（竖版）：CK01 人物机位 · CK02 章节卡→签 · CK04 母题底
// 口播用竖拍实拍 sample/portrait-sample.mp4（作者《普洗精洗投放》前 22 秒）；画面上的字只取这段口播的原话。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {useBrandFonts} from '../core/captions';
import {Bi, Glass} from '../core/materials';
import {Presenter, Shot} from '../core/presenter';
import {C, F} from '../core/tokens';
import {rgba, useSec, window01} from '../core/time';
import {stepIndex} from '../core/cues';
import {Chapter} from '../system/Chapter';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {DemoLabel} from './DemoLabel';

const CAP = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];

// ── CK01 ────────────────────────────────────────────────
const SHOTS: (Shot & {label: string})[] = [
  {at: 0, mode: 'full', label: '全屏（半身）'},
  {at: 1.12, mode: 'push', label: '推近'},
  {at: 2.2, mode: 'full', label: '全屏'},
  {at: 3.3, mode: 'circle', anchor: 'tl', label: '圆窗 · 左上'},
  {at: 6.9, mode: 'rect', anchor: 'tr', label: '方窗 · 右上'},
  {at: 9.2, mode: 'side', label: '上半屏'},
  {at: 13.05, mode: 'push', label: '推近'},
  {at: 15.5, mode: 'full', label: '全屏'},
];

/** 人物缩小后露出来的画面：只用这段口播的原话 */
const Under: React.FC = () => {
  const t = useSec();
  const big = (s: string) => <div style={{fontFamily: F.display, fontSize: 104, lineHeight: 1.12, color: C.cream, whiteSpace: 'pre-line', letterSpacing: 2}}>{s}</div>;
  return (
    <AbsoluteFill>
      <Backdrop kind="grid" />
      {/* 圆窗在左上：内容放中间 */}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: window01(t, 3.5, 7.0)}}>
        <Glass w={940} pad={56}>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: C.yellow, marginBottom: 18}}>我们本来是想花Q</div>
          {big('让5公里的人\n记住我们这家店')}
        </Glass>
      </AbsoluteFill>
      {/* 方窗在右上：内容放左下 */}
      <div style={{position: 'absolute', left: 70, top: 760, width: 940, opacity: window01(t, 7.1, 9.3)}}>
        <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 34, color: rgba(C.cream, 0.7), marginBottom: 14}}>最后记住的是</div>
        {big('以后不要\n再来了')}
      </div>
      {/* 上半屏：内容放下半屏 */}
      <div style={{position: 'absolute', left: 70, right: 70, top: 900, opacity: window01(t, 9.4, 13.1)}}>
        {big('这里服务\n不是特别好')}
      </div>
    </AbsoluteFill>
  );
};

export const CK01Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const i = stepIndex(t, SHOTS.map((s) => s.at));
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={SHOTS} under={<Under />} />
      <PortraitCaptions lines={PORTRAIT_LINES} options={CAP} highlights={HL} />
      <DemoLabel id="CK01" name="人物机位" note={`当前：${SHOTS[Math.max(0, i)].label}`} />
    </AbsoluteFill>
  );
};
export const CK01_FRAMES = 22 * 30;

// ── CK02 ────────────────────────────────────────────────
export const CK02Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} />
      <Chapter index={1} zh="服务跟不上" en="service falls behind" at={0.25} hold={2.0} until={13.05} />
      <Chapter index={2} zh="全是不好的口碑" en="bad word of mouth" at={13.05} tagOnly />
      <PortraitCaptions lines={PORTRAIT_LINES} options={CAP} highlights={HL} />
      <DemoLabel id="CK02" name="章节卡 → 章节签" />
    </AbsoluteFill>
  );
};
export const CK02_FRAMES = Math.round(16 * 30);

// ── CK04 ────────────────────────────────────────────────
const KINDS: {kind: BackdropKind; zh: string; en: string}[] = [
  {kind: 'stage', zh: '暖黑舞台', en: 'stage'},
  {kind: 'motif', zh: '母题平铺', en: 'motif tile'},
  {kind: 'grid', zh: '点阵网格', en: 'dot grid'},
  {kind: 'binary', zh: '数字流', en: 'binary floor'},
  {kind: 'stars', zh: '星点', en: 'star field'},
  {kind: 'rings', zh: '圆环', en: 'ring tunnel'},
  {kind: 'watermark', zh: '水印大字', en: 'watermark'},
  {kind: 'paper', zh: '网格纸', en: 'paper grid'},
];
const SEG = 3;

export const CK04Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {KINDS.map((k, i) => (
        <Sequence key={k.kind} from={i * SEG * 30} durationInFrames={SEG * 30}>
          <Backdrop kind={k.kind} glyphs={['5公里', '口碑', '投放', '普洗', '精洗']} mark="口碑" />
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
            <Bi zh={k.zh} en={k.en} size={110} align="center" color={k.kind === 'paper' ? C.ink : C.cream} enColor={k.kind === 'paper' ? rgba(C.ink, 0.5) : undefined} />
          </AbsoluteFill>
        </Sequence>
      ))}
      <DemoLabel id="CK04" name="母题底" />
    </AbsoluteFill>
  );
};
export const CK04_FRAMES = KINDS.length * SEG * 30;
