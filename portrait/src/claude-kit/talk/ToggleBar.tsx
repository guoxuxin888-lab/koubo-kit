// CK25 双选项状态条：画面下方一条横带，两端是两个状态，中间的滑块按口播在两端之间滑动。
// 跨镜头常驻（参考 V10“健康无害 ⇄ 适度疯癫”），适合“到底是 A 还是 B”这种来回讨论。
// 竖版：默认放在字幕上方（y 1180），宽 960。
import React from 'react';
import {C, F, W} from '../core/tokens';
import {E, lerpColor, prog, rgba, track, useSec} from '../core/time';
import {Icon, IconName, tight} from '../core/materials';

export const ToggleBar: React.FC<{
  left: {zh: string; en?: string; color?: string; icon?: IconName};
  right: {zh: string; en?: string; color?: string; icon?: IconName};
  /** v: 0 = 左, 1 = 右, 0.5 = 中间（还没定） */
  keys: {at: number; v: number}[];
  at?: number;
  until?: number;
  y?: number;
  width?: number;
  /** 两侧标签区宽度；标签长时加宽，轨道和刻度跟着缩 */
  labelW?: number;
}> = ({left, right, keys, at = 0, until = Infinity, y = 1180, width = 960, labelW = 250}) => {
  const t = useSec();
  const enter = prog(t, at, 0.5);
  const out = prog(t, until, 0.35, E.in);
  if (enter <= 0 || out >= 1) return null;
  const v = track(t, keys, 0.5, E.inOut, keys[0]?.v ?? 0.5);
  const lc = left.color ?? C.red;
  const rc = right.color ?? C.teal;
  const x0 = (W - width) / 2;
  const trackL = labelW;
  const trackW = width - trackL * 2;
  const knobX = x0 + trackL + v * trackW;
  const knobC = lerpColor(lc, rc, v);
  const side = (s: typeof left, c: string, active: number, align: 'left' | 'right') => (
    <div style={{width: trackL - 20, textAlign: align, opacity: 0.45 + 0.55 * active, transform: `scale(${0.94 + 0.08 * active})`, transformOrigin: align === 'left' ? '0% 50%' : '100% 50%'}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 10, flexDirection: align === 'left' ? 'row' : 'row-reverse'}}>
        {s.icon ? <Icon name={s.icon} size={30} color={c} stroke={2.6} /> : null}
        <span style={{fontFamily: F.display, fontSize: 36, color: active > 0.5 ? c : C.cream, whiteSpace: 'nowrap'}}>{tight(s.zh)}</span>
      </div>
      {s.en ? <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 13, letterSpacing: '0.2em', color: rgba(C.cream, 0.55)}}>{s.en.toUpperCase()}</div> : null}
    </div>
  );
  return (
    <div style={{position: 'absolute', left: x0, top: y, width, height: 92, opacity: enter * (1 - out), transform: `translateY(${(1 - enter) * 20}px)`}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 46, background: 'rgba(16,14,12,0.72)', backdropFilter: 'blur(10px)', border: `1.5px solid ${rgba(C.cream, 0.16)}`}} />
      <div style={{position: 'absolute', left: 22, top: 0, height: 92, display: 'flex', alignItems: 'center'}}>{side(left, lc, 1 - v, 'left')}</div>
      <div style={{position: 'absolute', right: 22, top: 0, height: 92, display: 'flex', alignItems: 'center'}}>{side(right, rc, v, 'right')}</div>
      {/* 轨道 */}
      <div style={{position: 'absolute', left: trackL, width: trackW, top: 42, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${rgba(lc, 0.7)}, ${rgba(C.cream, 0.2)} 50%, ${rgba(rc, 0.7)})`}} />
      {[0, 0.25, 0.5, 0.75, 1].map((k) => (
        <div key={k} style={{position: 'absolute', left: trackL + k * trackW - 1, top: 34, width: 2, height: 24, background: rgba(C.cream, 0.25)}} />
      ))}
      {/* 滑块 */}
      <div
        style={{
          position: 'absolute',
          left: knobX - x0 - 30,
          top: 16,
          width: 60,
          height: 60,
          borderRadius: 30,
          background: `radial-gradient(circle at 35% 30%, ${rgba(C.cream, 0.95)}, ${knobC} 70%)`,
          boxShadow: `0 0 0 4px ${rgba(C.ink, 0.6)}, 0 0 30px ${knobC}`,
        }}
      />
    </div>
  );
};
