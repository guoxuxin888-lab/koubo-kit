// CK06c 上下对比巨数（CK06 两侧对照的竖版变体）——2026-12-01 从竖版不露脸参考片 v3《11 月 AI 大事》0:23–0:29 吸收
// （只学动作、版式和场合，颜色字体走品牌）。拆解和场合表：library/gallery/analysis/ref-20261129-portrait-faceless/分析.md（R29）。
// 参考片实测：上面一张“上一代 · 100%”，中间一个 VS 小圆标，下面“新版”的数从 30% 滚到 33% 变金。
//   竖版左右分屏太挤（横版 CK65 是左右），这里改成上下一对数；数完下面那张换亮底，可以再压一句结论。
// 场合：“砍到上一代三分之一”“以前一条外包 ¥X，现在 ¥Y”“A 号最高 2.0W，B 号最高 5.4W”——两个数一比就有结论的时候。数字只写真实、查得到的。
// 用法：整屏放 Presenter 的 under；人物镜头 versusShots(spec)（缩成右上或左上圆头像）；音效 versusSfx(spec, fps)。
// 版式（作者 2026-11-29 竖版留白）：左右各留 90，两张卡 900×300、隔 100（VS 圆标放在缝里），结论条在下面隔 70，都在 y 1250 以上；字离卡边 56。
// 字：全部得意黑；小标题 64，数 120，VS 64，结论 72（≤ 10 字）。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, lerpColor, mix, rgba, springAt, SPR, useSec} from '../core/time';
import {countText} from '../core/text';
import {LightBackdrop, useKitTheme} from '../core/kitTheme';
import {rundownAvatarBox} from '../structure/RundownGrid';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type VersusSide = {
  /** 小标题，≤ 8 字（“上一代”“以前外包”“AI 账号最高”） */
  label: string;
  /** 数字会滚；字符串（“7–9”）直接落 */
  value: number | string;
  from?: number;
  decimals?: number;
  unit?: string;
  prefix?: string;
};
export type VersusTone = 'accent' | 'red' | 'teal';
export type VersusSpec = {
  /** 上面那张出来 */
  at: number;
  top: VersusSide;
  /** 下面那张出来（口播说到第二个数） */
  bottomAt: number;
  bottom: VersusSide & {tone?: VersusTone};
  /** VS 圆标弹出，默认 bottomAt − 0.25 */
  vsAt?: number;
  /** 数完压一句结论（≤ 10 字）；at 默认下面数完后 0.2 秒 */
  verdict?: {text: string; at?: number};
  until?: number;
};
export type VersusPerson = 'tr' | 'tl' | 'none';

const X = 90;
const CW = 900;
const CH = 300;
const COUNT = {delay: 0.12, dur: 0.9};

const geo = (person: VersusPerson) => {
  const y0 = person === 'none' ? 290 : 380;
  return {top: y0, vsY: y0 + CH + 50, bottom: y0 + CH + 100, verdict: y0 + CH * 2 + 100 + 70};
};
const timesOf = (s: VersusSpec) => {
  const counted = s.bottomAt + COUNT.delay + (typeof s.bottom.value === 'number' ? COUNT.dur : 0.3);
  return {vs: s.vsAt ?? s.bottomAt - 0.25, lit: counted + 0.1, verdict: s.verdict?.at ?? counted + 0.3};
};
const toneOf = (tone: VersusTone | undefined, lt: boolean) => (tone === 'red' ? C.red : tone === 'teal' ? C.teal : lt ? C.red : C.yellow);

const NumLine: React.FC<{side: VersusSide; t: number; at: number; color: string}> = ({side, t, at, color}) => {
  const num = typeof side.value === 'number' ? countText(t, {to: side.value, from: side.from ?? 0, at: at + COUNT.delay, dur: COUNT.dur, decimals: side.decimals ?? 0}) : side.value;
  const pop = typeof side.value === 'number' ? 1 : E.back(clamp01((t - at - COUNT.delay) / 0.3));
  return (
    <div style={{position: 'absolute', left: 56, top: 132, display: 'flex', alignItems: 'baseline', gap: 12, whiteSpace: 'nowrap', transform: `scale(${mix(1.4, 1, pop)})`, transformOrigin: '0% 60%', opacity: clamp01(pop * 3)}}>
      {side.prefix ? <span style={{fontFamily: F.smiley, fontSize: 64, color}}>{side.prefix}</span> : null}
      <span style={{fontFamily: F.smiley, fontSize: 120, lineHeight: 1, color}}>{num}</span>
      {side.unit ? <span style={{fontFamily: F.smiley, fontSize: 64, color}}>{side.unit}</span> : null}
    </div>
  );
};

export const VersusNumber: React.FC<{spec: VersusSpec; person?: VersusPerson}> = ({spec, person = 'tr'}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const lt = useKitTheme().light;
  const until = spec.until ?? Infinity;
  if (t < spec.at || t >= until + 0.4) return null;
  const g = geo(person);
  const tm = timesOf(spec);
  const fg = lt ? C.ink : C.cream;
  const card = lt ? '#FFFFFF' : 'linear-gradient(160deg, #2E2924, #141210)';
  const outK = t >= until ? E.in(clamp01((t - until) / 0.4)) : 0;
  const topIn = E.out(clamp01((t - spec.at) / 0.3));
  const botIn = E.out(clamp01((t - spec.bottomAt) / 0.3));
  const topDim = t >= spec.bottomAt ? E.out(clamp01((t - spec.bottomAt) / 0.3)) : 0;
  const vsK = springAt(t, tm.vs, fps, SPR.bouncy);
  const litK = E.out(clamp01((t - tm.lit) / 0.3));
  const verK = spec.verdict ? E.out(clamp01((t - tm.verdict) / 0.32)) : 0;
  const tone = toneOf(spec.bottom.tone, lt);
  const botTxt = lerpColor(fg, lt ? C.cream : C.ink, litK);
  const botNum = lerpColor(tone, lt ? C.yellow : C.ink, litK);
  const bump = 1 + 0.035 * Math.sin(Math.PI * clamp01((t - tm.lit) / 0.3));
  const shadow = lt ? '0 18px 40px rgba(20,20,20,0.14)' : '0 24px 56px rgba(0,0,0,0.5)';
  return (
    <AbsoluteFill style={{overflow: 'hidden', opacity: 1 - outK}}>
      {lt ? (
        <LightBackdrop />
      ) : (
        <>
          <AbsoluteFill style={{background: C.stage}} />
          <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
        </>
      )}
      {/* 上面那张：第二个数出来后压暗 */}
      <div
        style={{
          position: 'absolute',
          left: X,
          top: g.top,
          width: CW,
          height: CH,
          borderRadius: 28,
          background: card,
          border: lt ? `1.5px solid ${rgba(C.ink, 0.1)}` : `1.5px solid ${C.line}`,
          boxShadow: shadow,
          overflow: 'hidden',
          opacity: topIn,
          transform: `translateY(${(1 - topIn) * -60}px)`,
        }}
      >
        <div style={{position: 'absolute', left: 56, top: 52, fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: rgba(fg, 0.8), whiteSpace: 'nowrap'}}>{spec.top.label}</div>
        <NumLine side={spec.top} t={t} at={spec.at} color={fg} />
        <div style={{position: 'absolute', inset: 0, background: lt ? rgba('#FFFFFF', 0.45 * topDim) : rgba('#000000', 0.38 * topDim)}} />
      </div>
      {/* VS 圆标 */}
      {t >= tm.vs ? (
        <div
          style={{
            position: 'absolute',
            left: X + CW / 2 - 55,
            top: g.vsY - 55,
            width: 110,
            height: 110,
            borderRadius: 55,
            background: lt ? C.ink : C.stage,
            border: `5px solid ${tone}`,
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: F.smiley,
            fontSize: 64,
            color: C.cream,
            transform: `scale(${mix(0.3, 1, vsK)})`,
            opacity: clamp01(vsK * 3),
            boxShadow: `0 0 ${30 * vsK}px ${rgba(tone, 0.4)}`,
            zIndex: 2,
          }}
        >
          VS
        </div>
      ) : null}
      {/* 下面那张：数完换亮底 */}
      {t >= spec.bottomAt ? (
        <div
          style={{
            position: 'absolute',
            left: X,
            top: g.bottom,
            width: CW,
            height: CH,
            borderRadius: 28,
            background: card,
            border: lt ? `1.5px solid ${rgba(C.ink, 0.1)}` : `1.5px solid ${C.line}`,
            borderLeft: `10px solid ${tone}`,
            boxShadow: shadow,
            overflow: 'hidden',
            opacity: botIn,
            transform: `translateY(${(1 - botIn) * 80}px) scale(${bump})`,
          }}
        >
          {litK > 0 ? <div style={{position: 'absolute', inset: 0, background: lt ? C.ink : C.yellow, opacity: litK}} /> : null}
          <div style={{position: 'absolute', left: 56, top: 52, fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: litK > 0.001 ? botTxt : rgba(fg, 0.85), whiteSpace: 'nowrap'}}>{spec.bottom.label}</div>
          <NumLine side={spec.bottom} t={t} at={spec.bottomAt} color={botNum} />
        </div>
      ) : null}
      {/* 结论条 */}
      {spec.verdict && t >= tm.verdict ? (
        <div style={{position: 'absolute', left: X, top: g.verdict, height: 96, display: 'flex'}}>
          <div
            style={{
              height: 96,
              lineHeight: '96px',
              padding: '0 32px',
              borderRadius: 14,
              background: lt ? C.ink : rgba(C.cream, 0.95),
              color: lt ? C.cream : C.ink,
              borderLeft: `10px solid ${tone}`,
              fontFamily: F.smiley,
              fontSize: 72,
              whiteSpace: 'nowrap',
              clipPath: `inset(0 ${(1 - verK) * 100}% 0 0)`,
            }}
          >
            {spec.verdict.text}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** 人物机位：上面那张出来时 0.45 秒缩成右上（或左上）圆头像，收走时回满屏 */
export const versusShots = (spec: VersusSpec, o: {person?: 'tr' | 'tl'; zoom?: number} = {}): Shot[] => {
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}, {at: spec.at - 0.1, mode: 'circle', box: rundownAvatarBox(o.person ?? 'tr'), zoom: o.zoom ?? 2.2, dur: spec.at > 0.1 ? 0.9 : 0.001}];
  if (spec.until !== undefined && Number.isFinite(spec.until)) out.push({at: spec.until, mode: 'full', dur: 0.9});
  return out;
};

/** 音效：上卡落下 land（滚数轻嘀嗒）→ VS snap → 下卡落下 land + 嘀嗒 → 换亮底叮 → 结论马克笔 */
export const versusSfx = (spec: VersusSpec, fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const tm = timesOf(spec);
  const hits: SfxHit[] = [{at: f(spec.at), name: 'land', volume: 0.24}];
  if (typeof spec.top.value === 'number') hits.push({at: f(spec.at + COUNT.delay), name: 'tick', volume: 0.12});
  hits.push({at: f(tm.vs), name: 'snap', volume: 0.28}, {at: f(spec.bottomAt), name: 'land', volume: 0.26});
  if (typeof spec.bottom.value === 'number') hits.push({at: f(spec.bottomAt + COUNT.delay), name: 'tick', volume: 0.12});
  hits.push({at: f(tm.lit), name: 'ding', volume: 0.28});
  if (spec.verdict) hits.push({at: f(tm.verdict), name: 'marker', volume: 0.22});
  if (spec.until !== undefined && Number.isFinite(spec.until)) hits.push({at: f(spec.until), name: 'whoosh-fast', volume: 0.24});
  return hits;
};
