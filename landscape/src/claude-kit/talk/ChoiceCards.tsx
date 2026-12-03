// CK72 二选一选项卡（2026-11-08 从 AI 教程参考片 B 0:22–0:31 吸收）。
// 两三张选项卡并排：讲到哪个哪个亮边（hover），选定后那张亮黄边、右上角弹出勾，其余变灰；
// 没选的可以盖一个歪着的红章（“按积分收费”），选中的卡上可以数一个大数字（¥72 → ¥0）把结论钉住。盖章时整组轻轻推近。
// 时间都是相对所在 Sequence 的秒。音效用 choiceSfx(...)。
import React from 'react';
import {C, F, R} from '../core/tokens';
import {E, prog, rgba, springAt, track, useSec} from '../core/time';
import {Icon} from '../core/materials';
import {countText} from '../core/text';
import {useVideoConfig} from 'remotion';
import type {SfxHit} from '../core/sfx';

export type ChoiceOption = {id: string; title: string; desc?: string; tag?: string; icon?: string};

export type ChoicePlan = {
  /** 讲到哪个，哪个亮边（选定之前） */
  hovers?: {at: number; id: string}[];
  pick?: {at: number; id: string};
  /** 盖在没选的那张上的章 */
  stamp?: {at: number; id: string; text: string};
  /** 选中卡上数的大数字 */
  value?: {at: number; id: string; from: number; to: number; prefix?: string; suffix?: string; dur?: number};
};

export const ChoiceCards: React.FC<{
  options: ChoiceOption[];
  plan: ChoicePlan;
  /** 顶上一句问题，比如“你想怎么跑？” */
  title?: string;
  appearAt?: number;
  hideAt?: number;
  x?: number;
  y?: number;
  width?: number;
  cardH?: number;
}> = ({options, plan, title, appearAt = 0, hideAt = Infinity, x = 260, y = 250, width = 1400, cardH = 340}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const out = prog(t, hideAt, 0.6, E.in);
  if (t < appearAt || out >= 1) return null;
  const pickP = plan.pick ? prog(t, plan.pick.at, 0.5, E.out) : 0;
  const push = plan.stamp ? track(t, [{at: plan.stamp.at - 0.05, v: 1}], 1.4, E.inOut, 0) : 0;
  const gap = 36;
  const cardW = (width - gap * (options.length - 1)) / options.length;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, opacity: 1 - out, transform: `scale(${1 + 0.05 * push})`, transformOrigin: '50% 60%'}}>
      {title ? (
        <div style={{textAlign: 'center', marginBottom: 34, opacity: prog(t, appearAt, 0.6), fontFamily: F.display, fontSize: 56, color: C.cream}}>{title}</div>
      ) : null}
      <div style={{display: 'flex', gap}}>
        {options.map((o, i) => {
          const a = prog(t, appearAt + 0.1 + i * 0.08, 0.6, E.out);
          const hov = track(t, [{at: -1, v: 0}, ...(plan.hovers ?? []).map((h) => ({at: h.at, v: h.id === o.id ? 1 : 0})), ...(plan.pick ? [{at: plan.pick.at, v: 0}] : [])], 0.4, E.out, 0);
          const picked = plan.pick?.id === o.id ? pickP : 0;
          const lost = plan.pick && plan.pick.id !== o.id ? pickP : 0;
          const check = plan.pick?.id === o.id ? springAt(t, plan.pick.at + 0.05, fps) : 0;
          const stamp = plan.stamp?.id === o.id ? plan.stamp : undefined;
          const sP = stamp ? prog(t, stamp.at, 0.35, E.in) : 0;
          const val = plan.value?.id === o.id ? plan.value : undefined;
          const vP = val ? prog(t, val.at, 0.5, E.back) : 0;
          const edge = picked > 0.01 ? rgba(C.yellow, 0.4 + 0.6 * picked) : hov > 0.01 ? rgba(C.yellow, 0.25 + 0.5 * hov) : rgba(C.cream, 0.12);
          return (
            <div
              key={o.id}
              style={{
                position: 'relative',
                width: cardW,
                height: cardH,
                borderRadius: R.card,
                background: picked > 0.01 ? `linear-gradient(160deg, ${rgba(C.yellow, 0.16 * picked)}, rgba(30,26,22,0.92))` : 'rgba(30,26,22,0.88)',
                border: `2px solid ${edge}`,
                boxShadow: picked > 0.01 ? `0 0 ${40 * picked}px ${rgba(C.yellow, 0.3 * picked)}, 0 24px 60px rgba(0,0,0,0.45)` : '0 24px 60px rgba(0,0,0,0.45)',
                opacity: a,
                transform: `translateY(${(1 - a) * 40 - 6 * hov}px)`,
              }}
            >
              {/* 没选的只压暗卡里的内容，章和数字不跟着变灰 */}
              <div style={{position: 'absolute', inset: 0, padding: '34px 38px', opacity: 1 - 0.55 * lost, filter: lost > 0.01 ? `saturate(${1 - 0.8 * lost})` : undefined}}>
                {o.icon ? <Icon name={o.icon} size={46} color={picked > 0.5 ? C.yellow : rgba(C.cream, 0.8)} /> : null}
                <div style={{marginTop: o.icon ? 22 : 0, fontFamily: F.display, fontSize: 52, color: C.cream, lineHeight: 1.15}}>{o.title}</div>
                {o.desc ? <div style={{marginTop: 12, fontFamily: F.body, fontSize: 26, lineHeight: 1.45, color: rgba(C.cream, 0.6)}}>{o.desc}</div> : null}
                {o.tag ? (
                  <div style={{position: 'absolute', left: 38, bottom: 30, padding: '6px 16px', borderRadius: 999, background: rgba(C.cream, 0.1), fontFamily: F.body, fontWeight: 700, fontSize: 20, color: rgba(C.cream, 0.75)}}>{o.tag}</div>
                ) : null}
              </div>
              {/* 选中的勾 */}
              {check > 0.01 ? (
                <div style={{position: 'absolute', right: 24, top: 24, width: 52, height: 52, borderRadius: 26, background: C.yellow, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${check})`}}>
                  <Icon name="check" size={32} color={C.ink} stroke={3.4} />
                </div>
              ) : null}
              {/* 章：从大往下砸，歪着停住 */}
              {stamp && sP > 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '58%',
                    padding: '10px 26px',
                    borderRadius: 10,
                    border: `4px solid ${C.red}`,
                    background: rgba(C.red, 0.16),
                    fontFamily: F.display,
                    fontSize: 44,
                    color: C.red,
                    whiteSpace: 'nowrap',
                    opacity: Math.min(1, sP * 1.5),
                    transform: `translate(-50%, -50%) rotate(-9deg) scale(${1.9 - 0.9 * sP})`,
                  }}
                >
                  {stamp.text}
                </div>
              ) : null}
              {/* 大数字 */}
              {val && vP > 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    right: 40,
                    bottom: 22,
                    fontFamily: F.display,
                    fontSize: 120,
                    lineHeight: 1,
                    color: C.yellow,
                    textShadow: `0 0 30px ${rgba(C.yellow, 0.55)}`,
                    opacity: Math.min(1, vP),
                    transform: `scale(${0.7 + 0.3 * vP})`,
                    transformOrigin: 'right bottom',
                  }}
                >
                  {val.prefix ?? ''}
                  {countText(t, {from: val.from, to: val.to, at: val.at, dur: val.dur ?? 0.8})}
                  {val.suffix ?? ''}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 二选一音效：亮边轻点、选定点击、盖章砸实、数字滚动到位叮一声 */
export const choiceSfx = (plan: ChoicePlan, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  (plan.hovers ?? []).forEach((h, i) => hits.push({at: f(h.at), name: i % 2 ? 'click2' : 'click', volume: 0.18}));
  if (plan.pick) hits.push({at: f(plan.pick.at), name: 'mouse'}, {at: f(plan.pick.at + 0.08), name: 'pop'});
  if (plan.stamp) hits.push({at: f(plan.stamp.at + 0.17), name: 'stamp'}, {at: f(plan.stamp.at + 0.17), name: 'impact-deep', volume: 0.2});
  if (plan.value) {
    hits.push({at: f(plan.value.at), name: 'tick'}, {at: f(plan.value.at + (plan.value.dur ?? 0.8)), name: 'ding'});
  }
  return hits;
};
