// CK28 环形读数（HUD）：中间一个总量，外环按口播一段一段“扣出来”。
// 实测 V05：引线标签先出（1 帧），扇段再扫 0.6–0.8s（ease-out）；被讲到的段亮，旧段保留。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {clamp01, E, prog, rgba, useSec} from '../core/time';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {tight} from '../core/materials';
import {countText} from '../core/text';

export type Seg = {at: number; v: number; label: string; sub?: string; color?: string};

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
};
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

export const RingGauge: React.FC<{
  total: number;
  unit?: string;
  title: string;
  segments: Seg[];
  enterAt?: number;
  cx?: number;
  cy?: number;
  r?: number;
  source?: string;
  backdrop?: BackdropKind | null;
}> = ({total, unit = '', title, segments, enterAt = 0, cx = 1180, cy = 500, r = 250, source, backdrop = 'stage'}) => {
  const t = useSec();
  const enter = prog(t, enterAt, 0.6);
  const sum = segments.reduce((a, s) => a + s.v, 0);
  let a0 = 0;
  const lastAt = segments.reduce((m, s) => (t >= s.at ? Math.max(m, s.at) : m), -Infinity);
  return (
    <AbsoluteFill>
      {backdrop ? <Backdrop kind={backdrop} /> : null}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: enter}}>
        {/* HUD 装饰环 */}
        {[1.55, 1.38, 1.22].map((k, i) => (
          <circle key={i} cx={cx} cy={cy} r={r * k} fill="none" stroke={rgba(C.cream, 0.08 + i * 0.03)} strokeWidth={i === 1 ? 10 : 1.5} strokeDasharray={i === 0 ? '2 10' : undefined} transform={`rotate(${t * (i % 2 ? -8 : 6)} ${cx} ${cy})`} />
        ))}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={rgba(C.cream, 0.12)} strokeWidth={56} />
        {segments.map((s, i) => {
          const span = (s.v / Math.max(sum, total)) * 360;
          const start = a0;
          a0 += span;
          const p = clamp01((t - s.at - 0.1) / 0.7);
          if (p <= 0) return null;
          const c = s.color ?? C.teal;
          const cur = s.at === lastAt;
          return <path key={i} d={arc(cx, cy, r, start + 0.6, start + 0.6 + (span - 1.2) * E.out(p))} stroke={c} strokeWidth={cur ? 62 : 52} fill="none" opacity={cur ? 1 : 0.65} />;
        })}
      </svg>
      {/* 中心 */}
      <div style={{position: 'absolute', left: cx - r + 40, top: cy - 110, width: (r - 40) * 2, textAlign: 'center', opacity: enter}}>
        <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 24, color: rgba(C.cream, 0.6)}}>{title}</div>
        <div style={{fontFamily: F.display, fontSize: 140, lineHeight: 1.05, color: C.cream, textShadow: `0 0 40px ${rgba(C.teal, 0.5)}`}}>
          {countText(t, {to: total, at: enterAt, dur: 0.8})}
          <span style={{fontSize: 40, marginLeft: 6}}>{unit}</span>
        </div>
      </div>
      {/* 引线标签：先于扇段出现 */}
      {(() => {
        let b0 = 0;
        return segments.map((s, i) => {
          const span = (s.v / Math.max(sum, total)) * 360;
          const mid = b0 + span / 2;
          b0 += span;
          if (t < s.at) return null;
          const lp = prog(t, s.at, 0.2);
          const [ex, ey] = polar(cx, cy, r + 40, mid);
          const right = ex >= cx;
          const lx = right ? ex + 70 : ex - 70;
          const c = s.color ?? C.teal;
          return (
            <React.Fragment key={i}>
              <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
                <path d={`M ${ex} ${ey} L ${lx} ${ey}`} stroke={rgba(C.cream, 0.6)} strokeWidth={2} opacity={lp} />
                <circle cx={ex} cy={ey} r={7} fill="none" stroke={C.cream} strokeWidth={2} opacity={lp} />
              </svg>
              <div style={{position: 'absolute', top: ey - 40, left: right ? lx + 10 : undefined, right: right ? undefined : 1920 - lx + 10, opacity: lp, textAlign: right ? 'left' : 'right'}}>
                <div style={{fontFamily: F.display, fontSize: 54, lineHeight: 1, color: c}}>
                  {s.v}
                  <span style={{fontSize: 22, marginLeft: 4, color: rgba(C.cream, 0.7)}}>{unit}</span>
                </div>
                <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 22, color: C.cream, whiteSpace: 'nowrap'}}>{tight(s.label)}</div>
                {s.sub ? <div style={{fontFamily: F.body, fontSize: 17, color: rgba(C.cream, 0.55), whiteSpace: 'nowrap'}}>{s.sub}</div> : null}
              </div>
            </React.Fragment>
          );
        });
      })()}
      {source ? <div style={{position: 'absolute', left: 60, bottom: 160, fontFamily: F.body, fontSize: 19, color: rgba(C.cream, 0.45)}}>来源：{source}</div> : null}
    </AbsoluteFill>
  );
};
