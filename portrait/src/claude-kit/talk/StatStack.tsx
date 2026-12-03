// CK08b 数字卡叠（CK08 巨数的竖版变体）——2026-11-29 从竖版不露脸参考片 4 条吸收（v3 用了 4 次、v4 2 次；只学动作和场合，颜色字体走品牌）。
// CK08 一次只管一个数；口播常常一口气说两三个数，这个把它们叠成一摞。
// 参考片实测（v3_statstack 196–208、v3 0:58–1:04、v4_bars 154–159）：一张数字卡（小标题 + 大数 + 单位）落下，数字滚到位；
//   下一张从下面进来，前面的往上挪、缩小变暗，一根细弧线把几张串起来；最后一张换成亮底；也可以每张带一根百分比条跟着数长。
// 场合：一口气说 2–4 个数——“昨天投放 12 单 / 平时自然流 7 到 9 单”“948 个漏洞 → 65.8% 检出率 → 35 个蛋白”“发行价 / 募资 / 估值”。数字只写真实、查得到的。
// 用法：真人片人物用 statShots(cards, until)：≤ 2 张默认人物上移（lift），3–4 张默认缩成右上圆头像（circle）；音效 statSfx(cards, fps)。
// 版式：卡宽 840（x 100–940，避开右侧按钮），从 bottom（默认 1240）往上叠，卡和卡隔 70；当前卡 250 高（有条 300），叠上去的缩成一行 128 高；字离卡边 56。
// 字：全部得意黑；小标题 64，当前卡的数 140，缩起来的数 88。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, lerpColor, mix, rgba, useSec} from '../core/time';
import {countText} from '../core/text';
import {useKitTheme} from '../core/kitTheme';
import {liftShots} from '../system/SplitStage';
import {rundownAvatarBox} from '../structure/RundownGrid';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type StatTone = 'accent' | 'red' | 'teal';
export type StatCard = {
  at: number;
  /** 小标题，≤ 8 字 */
  label: string;
  /** 数字会从 from 滚到 value；字符串（如 “7–9”）直接落下 */
  value: number | string;
  from?: number;
  decimals?: number;
  unit?: string;
  prefix?: string;
  /** 0–1：卡下面一根条跟着数一起长（百分比、占比） */
  bar?: number;
  tone?: StatTone;
};

const X = 100;
const CW = 840;
const GAP = 70;
const H_ACTIVE = 250;
const H_BAR = 50;
const H_SMALL = 128;
const SHRINK = 0.35;
const COUNT = {delay: 0.12, dur: 0.9};

const toneOf = (tone: StatTone | undefined, lt: boolean) => (tone === 'red' ? C.red : tone === 'teal' ? C.teal : lt ? C.red : C.yellow);

export const StatStack: React.FC<{
  cards: StatCard[];
  /** 整摞收走 */
  until?: number;
  /** 最后一张换亮底的时间（默认最后一张数完）；null 不换 */
  finalAt?: number | null;
  /** 左边细弧线串起来（默认开） */
  link?: boolean;
  bottom?: number;
}> = ({cards, until = Infinity, finalAt, link = true, bottom = 1240}) => {
  const t = useSec();
  const lt = useKitTheme().light;
  const fg = lt ? C.ink : C.cream;
  const list = [...cards].sort((a, b) => a.at - b.at).slice(0, 4);
  if (!list.length || t < list[0].at || t >= until + 0.35) return null;
  const last = list[list.length - 1];
  const fin = finalAt === null ? Infinity : finalAt ?? last.at + COUNT.delay + COUNT.dur + 0.15;
  const finK = E.out(clamp01((t - fin) / 0.3));
  const outK = t >= until ? E.in(clamp01((t - until) / 0.35)) : 0;
  const shown = list.filter((c) => t >= c.at);
  // 每张卡现在的高度：是最新一张就是大卡，否则在下一张进来时 0.35 秒缩成一行
  const heights = shown.map((c, k) => {
    const full = H_ACTIVE + (c.bar !== undefined ? H_BAR : 0);
    const nx = shown[k + 1];
    const s = nx ? E.out(clamp01((t - nx.at) / SHRINK)) : 0;
    return {h: mix(full, H_SMALL, s), s};
  });
  const tops: number[] = [];
  let y = bottom;
  for (let k = shown.length - 1; k >= 0; k--) {
    y -= heights[k].h;
    tops[k] = y;
    y -= GAP;
  }
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 1 - outK, transform: `translateY(${outK * 60}px)`}}>
      {link && shown.length > 1 ? (
        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, filter: lt ? undefined : 'drop-shadow(0 2px 3px rgba(0,0,0,0.7))'}}>
          {shown.slice(1).map((c, k) => {
            const a = tops[k] + heights[k].h / 2;
            const b = tops[k + 1] + heights[k + 1].h / 2;
            const draw = E.out(clamp01((t - c.at) / 0.4));
            const len = (b - a) * 1.4;
            return (
              <path
                key={k}
                d={`M ${X} ${a} C ${X - 56} ${a}, ${X - 56} ${b}, ${X} ${b}`}
                fill="none"
                stroke={rgba(lt ? C.ink : C.cream, 0.8)}
                strokeWidth={6}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
              />
            );
          })}
        </svg>
      ) : null}
      {shown.map((c, k) => {
        const {h, s} = heights[k];
        const inK = E.out(clamp01((t - c.at) / 0.3));
        const color = toneOf(c.tone, lt);
        const isFinal = c === last && finK > 0;
        const cp = clamp01((t - c.at - COUNT.delay) / COUNT.dur);
        const num =
          typeof c.value === 'number'
            ? countText(t, {to: c.value, from: c.from ?? 0, at: c.at + COUNT.delay, dur: COUNT.dur, decimals: c.decimals ?? 0})
            : c.value;
        const pop = typeof c.value === 'number' ? 1 : E.back(clamp01((t - c.at - COUNT.delay) / 0.3));
        const fk = isFinal ? finK : 0;
        const bg = lt ? '#FFFFFF' : 'linear-gradient(160deg, #2E2924, #141210)';
        const txt = lerpColor(fg, lt ? C.cream : C.ink, fk);
        const numColor = lerpColor(color, lt ? C.yellow : C.ink, fk);
        const bump = isFinal ? 1 + 0.04 * Math.sin(Math.PI * clamp01((t - fin) / 0.3)) : 1;
        const numLine = (size: number) => (
          <>
            {c.prefix ? <span style={{fontFamily: F.smiley, fontSize: 64, color: numColor}}>{c.prefix}</span> : null}
            <span style={{fontFamily: F.smiley, fontSize: size, lineHeight: 1, color: numColor}}>{num}</span>
            {c.unit ? <span style={{fontFamily: F.smiley, fontSize: 64, color: numColor}}>{c.unit}</span> : null}
          </>
        );
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: X,
              top: tops[k],
              width: CW,
              height: h,
              boxSizing: 'border-box',
              borderRadius: 26,
              padding: '0 56px',
              background: bg,
              border: lt ? `1.5px solid ${rgba(C.ink, 0.1)}` : `1.5px solid ${C.line}`,
              borderLeft: `10px solid ${color}`,
              boxShadow: lt ? '0 18px 40px rgba(20,20,20,0.14)' : '0 24px 56px rgba(0,0,0,0.5)',
              opacity: inK,
              transform: `translateY(${(1 - inK) * 110}px) scale(${mix(0.96, 1, inK) * bump})`,
              overflow: 'hidden',
            }}
          >
            {/* 最后一张换亮底 */}
            {fk > 0 ? <div style={{position: 'absolute', inset: 0, background: lt ? C.ink : C.yellow, opacity: fk}} /> : null}
            {/* 叠上去的旧卡压暗：卡本身不透明（压在实拍上不能透），只盖一层 */}
            {s > 0.001 && fk < 0.5 ? <div style={{position: 'absolute', inset: 0, background: lt ? rgba('#FFFFFF', 0.3 * s) : rgba('#000000', 0.18 * s)}} /> : null}
            {/* 大卡：标题在上、数在下（左对齐）；缩起来：标题在左、数在右——两种排法 0.35 秒交叉淡换 */}
            <div style={{position: 'absolute', left: 56, top: mix(34, (H_SMALL - 64) / 2, s), fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: fk > 0.001 ? txt : rgba(fg, 0.82), whiteSpace: 'nowrap'}}>{c.label}</div>
            {s < 0.999 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 56,
                  top: 108,
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 10,
                  whiteSpace: 'nowrap',
                  transform: `scale(${mix(1.4, 1, pop)})`,
                  transformOrigin: '0% 60%',
                  opacity: clamp01(pop * 3) * (1 - s),
                }}
              >
                {numLine(140)}
              </div>
            ) : null}
            {s > 0.001 ? (
              <div style={{position: 'absolute', right: 56, top: (H_SMALL - 88) / 2 - 2, display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap', opacity: s}}>
                {numLine(88)}
              </div>
            ) : null}
            {c.bar !== undefined ? (
              <div style={{position: 'absolute', left: 56, right: 56, bottom: 34, height: 18, borderRadius: 9, background: rgba(lt && fk < 0.5 ? C.ink : C.cream, 0.14), opacity: 1 - s}}>
                <div style={{width: `${clamp01(c.bar) * E.out(cp) * 100}%`, height: '100%', borderRadius: 9, background: numColor}} />
              </div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物机位：≤ 2 张默认上移（lift），3–4 张默认缩成右上圆头像（circle），整摞收走时回满屏 */
export const statShots = (cards: StatCard[], until = Infinity, mode?: 'lift' | 'circle', o: {person?: 'tr' | 'tl'; zoom?: number} = {}): Shot[] => {
  if (!cards.length) return [{at: 0, mode: 'full', dur: 0.001}];
  const at = Math.min(...cards.map((c) => c.at)) - 0.1;
  const m = mode ?? (cards.length <= 2 ? 'lift' : 'circle');
  if (m === 'lift') return liftShots([{at, until: Number.isFinite(until) ? until - 0.1 : Infinity}]);
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}, {at, mode: 'circle', box: rundownAvatarBox(o.person ?? 'tr'), zoom: o.zoom ?? 2.2, dur: 0.9}];
  if (Number.isFinite(until)) out.push({at: until - 0.1, mode: 'full', dur: 0.9});
  return out;
};

/** 音效：每张落下 land；数字滚时轻嘀嗒（红色的坏数用 fail）；最后一张换亮底叮一下 */
export const statSfx = (cards: StatCard[], fps: number, o: {finalAt?: number | null} = {}): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const list = [...cards].sort((a, b) => a.at - b.at).slice(0, 4);
  const hits: SfxHit[] = [];
  for (const c of list) {
    hits.push({at: f(c.at), name: 'land', volume: 0.24});
    if (c.tone === 'red') hits.push({at: f(c.at + COUNT.delay + COUNT.dur), name: 'fail', volume: 0.2});
    else if (typeof c.value === 'number') hits.push({at: f(c.at + COUNT.delay), name: 'tick', volume: 0.12});
  }
  const last = list[list.length - 1];
  if (last && o.finalAt !== null) hits.push({at: f(o.finalAt ?? last.at + COUNT.delay + COUNT.dur + 0.15), name: 'ding', volume: 0.28});
  return hits;
};
