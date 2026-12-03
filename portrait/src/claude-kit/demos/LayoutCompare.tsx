// CK51 版式对比（2026-10-19）：图不挡人的三种做法放在一起比——
//   A 上人下图（带边框的人物窗，现在的做法） · B 人物上移（全屏不加框，画面上推） · C 底部托盘（人物上移 + 底部圆角面板）
// 同一段口播各演一遍：手持卡（原片 0.9–6.9）、数据图（原片 15.6–21.8，只用口播里说的 12 单 / 7–9 单）。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {PORTRAIT_KEEP, PORTRAIT_LINES} from '../data/portrait-lines';
import {useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C, F} from '../core/tokens';
import {Glass} from '../core/materials';
import {countText} from '../core/text';
import {prog, rgba, useSec} from '../core/time';
import {SfxHit, SfxTrack} from '../core/sfx';
import {HoldCard} from '../talk/HoldCard';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {BottomSheet, liftShots, splitShots, SplitGround} from '../system/SplitStage';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const HL = ['5公里', '12单', '7到9单'];
const SEG = 6.2;
type Kind = 'split' | 'lift' | 'sheet';
const NAME: Record<Kind, string> = {split: 'A 上人下图（现在）', lift: 'B 人物上移', sheet: 'C 底部托盘'};

/** 两条横条：投放 12 单 vs 自然流每天 7–9 单（数字只取口播） */
const MiniBars: React.FC<{base: number; glass?: boolean}> = ({base, glass = true}) => {
  const t = useSec() + base;
  const row = (at: number, label: string, sub: string, lo: number, hi: number, text: () => string, color: string) => {
    const p = prog(t, at, 0.9);
    const maxW = 470;
    return (
      <div style={{display: 'flex', alignItems: 'center', gap: 20, height: 110, opacity: 0.35 + 0.65 * Math.min(1, p * 2)}}>
        <div style={{width: 210}}>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 32, color: C.cream}}>{label}</div>
          <div style={{fontFamily: F.body, fontSize: 22, color: rgba(C.cream, 0.55)}}>{sub}</div>
        </div>
        <div style={{position: 'relative', width: maxW, height: 44, borderRadius: 10, background: rgba(C.cream, 0.08)}}>
          {lo < hi ? <div style={{position: 'absolute', left: 0, top: 0, height: 44, width: (maxW * hi * p) / 12, borderRadius: 10, background: rgba(color, 0.35)}} /> : null}
          <div style={{position: 'absolute', left: 0, top: 0, height: 44, width: (maxW * lo * p) / 12, borderRadius: 10, background: color}} />
        </div>
        <div style={{width: 120, fontFamily: F.display, fontSize: 56, color, whiteSpace: 'nowrap'}}>{t < at ? '' : text()}</div>
      </div>
    );
  };
  const body = (
    <div style={{padding: '26px 34px'}}>
      {row(17.84, '昨天投放', '普洗 + 精洗', 12, 12, () => countText(t, {to: 12, at: 17.84, dur: 0.6}), C.yellow)}
      {row(19.02, '平时自然流', '每天', 7, 9, () => '7–9', C.teal)}
    </div>
  );
  return glass ? (
    <Glass w={960} pad={0} glow={0.3} over>
      {body}
    </Glass>
  ) : (
    body
  );
};

const HAND_ITEMS = [
  {at: 1.15, kicker: '服务跟不上', zh: '投放就是花Q', en: 'ads = burning money', object: 'bill' as const, accent: C.red},
  {at: 3.28, kicker: '本来是想', zh: '让5公里的人记住', en: 'be remembered within 5 km', object: 'phone' as const, accent: C.yellow},
];

const Hand: React.FC<{kind: Kind}> = ({kind}) => {
  const off = 0.9;
  const seg = [{at: 0.1, until: SEG - 0.4}];
  const shots = kind === 'split' ? splitShots(seg) : liftShots(seg);
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={shots} from={off} under={kind === 'split' ? <SplitGround /> : undefined} />
      {kind === 'sheet' ? <BottomSheet at={0.1} until={SEG - 0.4} top={940}>{null}</BottomSheet> : null}
      <HoldCard items={HAND_ITEMS.map((x) => ({...x, at: x.at - off}))} until={SEG - 0.4} y={kind === 'split' ? 920 : kind === 'lift' ? 1000 : 1010} />
      <PortraitCaptions lines={PORTRAIT_LINES} offset={off} options={{keep: PORTRAIT_KEEP}} highlights={HL} />
      <SfxTrack hits={[{at: sec(0.15), name: 'whoosh-soft'} as SfxHit]} />
      <DemoLabel id="手持卡" name={NAME[kind]} />
    </AbsoluteFill>
  );
};

const Chart: React.FC<{kind: Kind}> = ({kind}) => {
  const off = 15.6;
  const seg = [{at: 0.1, until: Infinity}];
  const shots = kind === 'split' ? splitShots(seg) : liftShots(seg);
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={shots} from={off} under={kind === 'split' ? <SplitGround /> : undefined} />
      {kind === 'split' ? (
        <div style={{position: 'absolute', left: 60, top: 930, opacity: prog(useSec(), 0.3, 0.8)}}>
          <MiniBars base={off} />
        </div>
      ) : kind === 'lift' ? (
        <div style={{position: 'absolute', left: 60, top: 1000, opacity: prog(useSec(), 0.3, 0.8)}}>
          <MiniBars base={off} />
        </div>
      ) : (
        <BottomSheet at={0.1} top={940} label="投放 vs 自然流">
          <div style={{position: 'absolute', left: 60, top: 90}}>
            <MiniBars base={off} glass={false} />
          </div>
        </BottomSheet>
      )}
      <PortraitCaptions lines={PORTRAIT_LINES} offset={off} options={{keep: PORTRAIT_KEEP}} highlights={HL} />
      <SfxTrack hits={[{at: sec(0.15), name: 'whoosh-soft'} as SfxHit, {at: sec(17.84 - off), name: 'tick'} as SfxHit]} />
      <DemoLabel id="数据图" name={NAME[kind]} />
    </AbsoluteFill>
  );
};

export const LayoutCompareDemo: React.FC = () => {
  useBrandFonts();
  const kinds: Kind[] = ['split', 'lift', 'sheet'];
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {kinds.map((k, i) => (
        <Sequence key={`h${k}`} from={sec(i * SEG)} durationInFrames={sec(SEG)}>
          <Hand kind={k} />
        </Sequence>
      ))}
      {kinds.map((k, i) => (
        <Sequence key={`c${k}`} from={sec((3 + i) * SEG)} durationInFrames={sec(SEG)}>
          <Chart kind={k} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
export const LAYOUT_COMPARE_FRAMES = sec(6 * SEG);
