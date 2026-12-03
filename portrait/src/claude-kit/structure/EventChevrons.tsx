// CK98 事件时间线卡——2026-12-01 从竖版不露脸参考片 v3《11 月 AI 大事》4:14–4:22 吸收（只学动作、版式和场合，颜色字体走品牌）。
// 拆解和场合表：library/gallery/analysis/ref-20261129-portrait-faceless/分析.md（R43）。
// 参考片实测（每秒 3 帧细拆 v3_timeline 253–262）：标题“11 天极限反转时间线”下面先摆出 3 个空的箭头槽（只有描边），
//   口播讲到哪段就把哪一格填上：上沿小日期 + 一句事 + 一个数，好事金、坏事红、中性蓝；新的一格落下时略冲过头再回落，前面的格子稍压暗。
//   CK87 竖向年份尺只是一根尺，横版 CK94 是大时钟；这个是“几段起伏 + 好坏颜色”的经过。
// 场合：一段有起伏的经过——“本来 / 最后 / 回去”“开业 → 出事 → 翻身”“2018 单干 → 半年做到… → 一周决定…”。2–3 段，多了拆成两张。
// 用法：整屏放 Presenter 的 under；人物镜头 chevronShots(spec)（缩成右上或左上圆头像）；音效 chevronSfx(spec, fps)。
// 版式（作者 2026-11-29 竖版留白）：左右各留 90，标题在 y 270 起，箭头格 900×210、格间 70（日期签半压在格上沿），最后一格不低于 y 1250；字离格边 56。
// 字：全部得意黑；标题 80，日期签 64，格里一句话 72（≤ 9 字）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import {LightBackdrop, useKitTheme} from '../core/kitTheme';
import {rundownAvatarBox} from './RundownGrid';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

/** up 好事（金）、down 坏事（红）、turn 中性 / 转折（青） */
export type ChevronTone = 'up' | 'down' | 'turn';
export type ChevronEvent = {
  at: number;
  /** 上沿小签：日期或阶段（“11月12日”“本来”“2018年”），≤ 6 字 */
  date: string;
  /** 格里一句话，≤ 9 字 */
  text: string;
  tone?: ChevronTone;
};
export type ChevronSpec = {
  /** 空格子摆出来的时间 */
  at: number;
  /** 收走 */
  until?: number;
  /** 标题 ≤ 8 字（头像在右上时右边留给头像），可不写 */
  title?: string;
  /** 2–3 段 */
  events: ChevronEvent[];
};

const X = 90;
const CW = 900;
const CH = 210;
const TIP = 26; // 箭头尖的高度（含在 CH 里）
const GAP = 70;
const TAB_H = 84;
const TITLE_Y = 270;
const BOTTOM = 1250;

const toneStyle = (tone: ChevronTone | undefined) =>
  tone === 'up' ? {fill: C.yellow, ink: C.ink} : tone === 'down' ? {fill: C.red, ink: C.cream} : {fill: C.teal, ink: C.cream};

/** 每格的上沿 y：从下往上排，最后一格底边落在 BOTTOM；放不下 3 格时标题让位 */
export const chevronTops = (n: number, hasTitle: boolean) => {
  const k = Math.max(1, Math.min(3, n));
  const total = k * CH + (k - 1) * GAP;
  const top0 = Math.max(hasTitle ? TITLE_Y + 80 + GAP + TAB_H / 2 : TITLE_Y + TAB_H / 2, BOTTOM - total);
  return Array.from({length: k}, (_, i) => top0 + i * (CH + GAP));
};

const clip = `polygon(0 0, 100% 0, 100% ${100 - (TIP / CH) * 100}%, 50% 100%, 0 ${100 - (TIP / CH) * 100}%)`;

export const EventChevrons: React.FC<{spec: ChevronSpec}> = ({spec}) => {
  const t = useSec();
  const lt = useKitTheme().light;
  const until = spec.until ?? Infinity;
  if (t < spec.at || t >= until + 0.4) return null;
  const fg = lt ? C.ink : C.cream;
  const events = [...spec.events].sort((a, b) => a.at - b.at).slice(0, 3);
  const tops = chevronTops(events.length, !!spec.title);
  const outK = t >= until ? E.in(clamp01((t - until) / 0.4)) : 0;
  const titleK = E.out(clamp01((t - spec.at) / 0.3));
  const lastOn = events.filter((e) => t >= e.at).length - 1;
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
      {spec.title ? (
        <div style={{position: 'absolute', left: X, top: TITLE_Y, fontFamily: F.smiley, fontSize: 80, lineHeight: 1, color: fg, whiteSpace: 'nowrap', opacity: titleK, transform: `translateY(${(1 - titleK) * -30}px)`}}>
          {spec.title}
        </div>
      ) : null}
      {events.map((e, i) => {
        const y = tops[i];
        const slotK = E.out(clamp01((t - spec.at - 0.15 - i * 0.08) / 0.3));
        const on = t >= e.at;
        const fillK = on ? E.back(clamp01((t - e.at) / 0.38)) : 0;
        const tabK = on ? E.back(clamp01((t - e.at - 0.12) / 0.3)) : 0;
        const textK = on ? E.out(clamp01((t - e.at - 0.18) / 0.3)) : 0;
        const st = toneStyle(e.tone);
        // 后面那格亮起后，前面的稍压暗
        const dimK = i < lastOn ? E.out(clamp01((t - events[lastOn].at) / 0.3)) : 0;
        return (
          <React.Fragment key={i}>
            {/* 空槽：描边箭头（SVG，clip-path 画不出描边） */}
            <svg width={CW} height={CH} style={{position: 'absolute', left: X, top: y, opacity: slotK * (1 - fillK * 0.9)}}>
              <path
                d={`M 3 3 H ${CW - 3} V ${CH - TIP} L ${CW / 2} ${CH - 3} L 3 ${CH - TIP} Z`}
                fill={lt ? rgba(C.ink, 0.03) : rgba(C.cream, 0.03)}
                stroke={rgba(fg, 0.28)}
                strokeWidth={3}
                strokeDasharray="14 10"
              />
            </svg>
            {/* 填进去的格子：从上面落下、略冲过头 */}
            {on ? (
              <div
                style={{
                  position: 'absolute',
                  left: X,
                  top: y,
                  width: CW,
                  height: CH,
                  transform: `translateY(${(1 - fillK) * -50}px)`,
                  opacity: clamp01(fillK * 3),
                  filter: lt ? 'drop-shadow(0 14px 22px rgba(20,20,20,0.16))' : 'drop-shadow(0 18px 30px rgba(0,0,0,0.5))',
                }}
              >
                <div style={{position: 'absolute', inset: 0, clipPath: clip, background: st.fill}} />
                <div style={{position: 'absolute', inset: 0, clipPath: clip, background: rgba(lt ? '#FFFFFF' : '#000000', (lt ? 0.35 : 0.38) * dimK)}} />
                <div
                  style={{
                    position: 'absolute',
                    left: 56,
                    right: 56,
                    top: 56,
                    height: CH - TIP - 56 - 30,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: F.smiley,
                    fontSize: 72,
                    lineHeight: 1,
                    color: st.ink,
                    whiteSpace: 'nowrap',
                    opacity: textK * (1 - 0.3 * dimK),
                    transform: `translateY(${(1 - textK) * 16}px)`,
                  }}
                >
                  {e.text}
                </div>
              </div>
            ) : null}
            {/* 日期签：半压在格子上沿 */}
            {on ? (
              <div
                style={{
                  position: 'absolute',
                  left: X + 56,
                  top: y - TAB_H / 2,
                  height: TAB_H,
                  lineHeight: `${TAB_H}px`,
                  padding: '0 26px',
                  borderRadius: 14,
                  background: lt ? C.ink : C.cream,
                  color: lt ? C.cream : C.ink,
                  fontFamily: F.smiley,
                  fontSize: 64,
                  whiteSpace: 'nowrap',
                  transform: `scale(${mix(0.6, 1, tabK)})`,
                  transformOrigin: '0% 50%',
                  opacity: clamp01(tabK * 2.5) * (1 - 0.25 * dimK),
                  boxShadow: lt ? '0 8px 18px rgba(20,20,20,0.14)' : '0 8px 18px rgba(0,0,0,0.4)',
                }}
              >
                {e.date}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物机位：格子出来时 0.45 秒缩成右上（或左上）圆头像，收走时回满屏 */
export const chevronShots = (spec: ChevronSpec, o: {person?: 'tr' | 'tl'; zoom?: number} = {}): Shot[] => {
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}, {at: spec.at, mode: 'circle', box: rundownAvatarBox(o.person ?? 'tr'), zoom: o.zoom ?? 2.2, dur: spec.at > 0 ? 0.9 : 0.001}];
  if (spec.until !== undefined && Number.isFinite(spec.until)) out.push({at: spec.until, mode: 'full', dur: 0.9});
  return out;
};

/** 音效：空槽摆出来一声气声；每格落下 land，再按好坏补一声（好事 success、坏事 subdrop、转折 pop） */
export const chevronSfx = (spec: ChevronSpec, fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [{at: f(spec.at), name: 'whoosh-soft', volume: 0.22}];
  for (const e of [...spec.events].sort((a, b) => a.at - b.at).slice(0, 3)) {
    hits.push({at: f(e.at + 0.12), name: 'land', volume: 0.28});
    if (e.tone === 'up') hits.push({at: f(e.at + 0.3), name: 'success', volume: 0.24});
    else if (e.tone === 'down') hits.push({at: f(e.at + 0.2), name: 'subdrop', volume: 0.3});
    else hits.push({at: f(e.at + 0.25), name: 'pop', volume: 0.2});
  }
  if (spec.until !== undefined && Number.isFinite(spec.until)) hits.push({at: f(spec.until), name: 'whoosh-fast', volume: 0.24});
  return hits;
};
