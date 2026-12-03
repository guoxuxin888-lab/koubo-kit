// CK74 刻度阈值轴（2026-11-08 从 AI 教程参考片 B 4:02–4:22 吸收）。
// 一根横向刻度轴，先画出来；讲到“至少 580”时一根竖线从上落下，线外那段淡淡标出“够格区”；
// 当前值是一个带数字的小牌子，沿轴滑动：在线的好的一边是绿/黄，滑到另一边变红并抖一下；
// 轴下方可以挂几张小卡说明原因或后果（“Windows 更新装回旧驱动”“打不开 RuntimeError”）。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {C, F, R} from '../core/tokens';
import {E, clamp01, lerpColor, prog, rgba, track, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type AxisCard = {at: number; until?: number; title: string; sub?: string; tone?: 'bad' | 'info' | 'good'; side?: 'left' | 'right' | 'center'};

export const ThresholdAxis: React.FC<{
  min: number;
  max: number;
  /** 刻度间隔 */
  step: number;
  threshold: {value: number; label: string; at: number};
  /** 值大于等于阈值算好（默认）；false = 越小越好（比如油耗） */
  higherIsBetter?: boolean;
  /** 当前值的轨迹：at 时刻移动到 value，label 不传就显示数值 */
  marker: {at: number; value: number; label?: string}[];
  cards?: AxisCard[];
  title?: string;
  tag?: string;
  unit?: string;
  decimals?: number;
  appearAt?: number;
  hideAt?: number;
  x?: number;
  y?: number;
  width?: number;
}> = ({min, max, step, threshold, higherIsBetter = true, marker, cards = [], title, tag, unit = '', decimals = 0, appearAt = 0, hideAt = Infinity, x = 160, y = 200, width = 1600}) => {
  const t = useSec();
  const a = prog(t, appearAt, 0.6, E.out);
  const out = prog(t, hideAt, 0.6, E.in);
  if (a <= 0.001 || out >= 1) return null;
  const pad = 70;
  const axisW = width - pad * 2;
  const px = (v: number) => pad + ((v - min) / (max - min)) * axisW;
  const draw = prog(t, appearAt + 0.15, 1.2, E.inOut);
  const thP = prog(t, threshold.at, 0.6, E.back);
  const axisY = 230;
  // 当前值：沿轴滑
  const shown = marker.filter((m) => t >= m.at);
  const mVis = marker.length ? prog(t, marker[0].at, 0.5, E.out) : 0;
  const v = track(t, marker.map((m) => ({at: m.at, v: m.value})), 1.0, E.inOut, marker[0]?.value ?? min);
  const ok = higherIsBetter ? v >= threshold.value : v <= threshold.value;
  const thVisible = t >= threshold.at;
  const bad = thVisible && !ok ? 1 : 0;
  const lastCross = shown.length ? shown[shown.length - 1].at : 0;
  // 刚滑到坏的一边：滑完（约 0.5 秒）后抖 0.4 秒
  const since = t - lastCross;
  const shake = bad && since > 0.45 && since < 0.85 ? Math.sin(since * 60) * 6 * (1 - (since - 0.45) / 0.4) : 0;
  const tone = lerpColor(C.green, C.red, bad);
  const label = shown.length && shown[shown.length - 1].label ? shown[shown.length - 1].label! : v.toFixed(decimals) + unit;
  const ticks: number[] = [];
  for (let k = min; k <= max + 1e-9; k += step) ticks.push(Math.round(k * 1000) / 1000);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height: 560,
        borderRadius: R.card,
        background: 'rgba(30,26,22,0.88)',
        border: `1.5px solid ${rgba(C.cream, 0.12)}`,
        boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
        opacity: a * (1 - out),
        transform: `translateY(${(1 - a) * 30}px)`,
      }}
    >
      {title ? (
        <div style={{position: 'absolute', left: 44, top: 34, display: 'flex', alignItems: 'center', gap: 18}}>
          <div style={{fontFamily: F.display, fontSize: 44, color: C.cream}}>{title}</div>
          {tag ? <div style={{padding: '6px 16px', borderRadius: 10, background: rgba(C.cream, 0.1), fontFamily: F.body, fontWeight: 700, fontSize: 22, color: rgba(C.cream, 0.8)}}>{tag}</div> : null}
        </div>
      ) : null}
      {/* 够格区 */}
      {thVisible ? (
        <div
          style={{
            position: 'absolute',
            top: axisY - 3,
            height: 6,
            left: higherIsBetter ? px(threshold.value) : pad,
            width: (higherIsBetter ? axisW + pad - px(threshold.value) : px(threshold.value) - pad) * thP,
            background: rgba(C.green, 0.8),
            borderRadius: 3,
          }}
        />
      ) : null}
      {/* 轴线 */}
      <div style={{position: 'absolute', left: pad, top: axisY - 2, width: axisW * draw, height: 4, borderRadius: 2, background: rgba(C.cream, 0.28)}} />
      {ticks.map((k, i) => {
        const p = clamp01(draw * ticks.length - i);
        return (
          <div key={k} style={{position: 'absolute', left: px(k), top: axisY + 14, transform: 'translateX(-50%)', opacity: p, textAlign: 'center'}}>
            <div style={{width: 2, height: 12, margin: '-14px auto 6px', background: rgba(C.cream, 0.3)}} />
            <div style={{fontFamily: F.mono, fontSize: 20, color: rgba(C.cream, 0.5)}}>{k}</div>
          </div>
        );
      })}
      {/* 阈值竖线：从上落下 */}
      {thVisible ? (
        <div style={{position: 'absolute', left: px(threshold.value), top: axisY - 120, transform: 'translateX(-50%)', textAlign: 'center', opacity: Math.min(1, thP)}}>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 26, color: C.yellow, whiteSpace: 'nowrap', marginBottom: 8}}>{threshold.label}</div>
          <div style={{width: 6, height: 150 * thP, margin: '0 auto', borderRadius: 3, background: C.yellow, boxShadow: `0 0 18px ${rgba(C.yellow, 0.6)}`}} />
        </div>
      ) : null}
      {/* 当前值牌子 */}
      {mVis > 0.01 ? (
        <div style={{position: 'absolute', left: px(v) + shake, top: axisY - 74, transform: 'translateX(-50%)', opacity: mVis, textAlign: 'center'}}>
          <div style={{padding: '6px 16px', borderRadius: 10, background: tone, fontFamily: F.mono, fontWeight: 700, fontSize: 28, color: bad ? C.cream : C.ink, whiteSpace: 'nowrap', boxShadow: `0 6px 20px ${rgba(bad ? C.red : C.green, 0.4)}`}}>{label}</div>
          <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '9px solid transparent', borderRight: '9px solid transparent', borderTop: `10px solid ${tone}`}} />
          <div style={{width: 14, height: 14, margin: '20px auto 0', borderRadius: 7, background: tone, border: `3px solid ${C.stage}`}} />
        </div>
      ) : null}
      {/* 说明卡 */}
      {cards.map((c, i) => {
        if (t < c.at || t > (c.until ?? Infinity) + 0.4) return null;
        const p = Math.min(prog(t, c.at, 0.5, E.out), 1 - prog(t, c.until ?? Infinity, 0.5, E.in));
        const side = c.side ?? 'right';
        const pos: React.CSSProperties = side === 'left' ? {left: 44} : side === 'right' ? {right: 44} : {left: '50%', marginLeft: -300};
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: 360,
              width: 600,
              ...pos,
              padding: '18px 24px',
              borderRadius: 14,
              background: c.tone === 'bad' ? rgba(C.red, 0.22) : c.tone === 'good' ? rgba(C.green, 0.2) : rgba(C.cream, 0.08),
              border: `2px solid ${c.tone === 'bad' ? C.red : c.tone === 'good' ? C.green : rgba(C.cream, 0.2)}`,
              opacity: p,
              transform: `translateY(${(1 - p) * 20}px)`,
            }}
          >
            <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: C.cream}}>{c.title}</div>
            {c.sub ? <div style={{marginTop: 6, fontFamily: F.mono, fontSize: 22, color: rgba(C.cream, 0.6)}}>{c.sub}</div> : null}
          </div>
        );
      })}
    </div>
  );
};

/** 阈值轴音效：竖线落下、牌子滑动、过线变红/回到好的一边、说明卡弹出 */
export const thresholdSfx = (
  {threshold, marker, cards = [], higherIsBetter = true}: {threshold: {value: number; at: number}; marker: {at: number; value: number}[]; cards?: AxisCard[]; higherIsBetter?: boolean},
  fps: number,
): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const okOf = (v: number) => (higherIsBetter ? v >= threshold.value : v <= threshold.value);
  const hits: SfxHit[] = [{at: f(threshold.at + 0.1), name: 'land'}];
  marker.forEach((m, i) => {
    if (i === 0) return hits.push({at: f(m.at), name: 'pop'});
    const was = okOf(marker[i - 1].value);
    const now = okOf(m.value);
    hits.push({at: f(m.at), name: 'whoosh-fast', volume: 0.2});
    if (was && !now) hits.push({at: f(m.at + 0.45), name: 'fail'});
    if (!was && now) hits.push({at: f(m.at + 0.45), name: 'success'});
  });
  cards.forEach((c) => hits.push({at: f(c.at), name: c.tone === 'bad' ? 'glitch' : 'pop', volume: c.tone === 'bad' ? 0.18 : undefined}));
  return hits;
};
