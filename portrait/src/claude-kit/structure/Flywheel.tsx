// CK17 飞轮：发光圆环带箭头转动，几个环节卡片分布在环上；中心词可以换。
// 讲到哪个环节，哪个发光，光点沿环跑到它；spin 关键帧控制转速（越讲越快）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {E, mix, prog, rgba, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Glass, Icon, IconName, tight, fitSize} from '../core/materials';

export type WheelNode = {id: string; zh: string; en?: string; icon?: IconName};

export const Flywheel: React.FC<{
  nodes: WheelNode[];
  cues: Cue[];
  hub: {at: number; zh: string; en?: string}[];
  /** 转速关键帧（圈/秒） */
  spin?: {at: number; v: number}[];
  cx?: number;
  cy?: number;
  r?: number;
  ringAt?: number;
  backdrop?: BackdropKind | null;
  accent?: string;
}> = ({nodes, cues, hub, spin = [{at: 0, v: 0.05}], cx = 540, cy = 800, r = 240, ringAt = 0, backdrop = 'stage', accent = C.yellow}) => {
  const t = useSec();
  const snap = useCues(
    cues,
    nodes.map((n) => n.id),
  );
  // 转角 = 转速对时间积分（按帧近似）
  let angle = 0;
  const step = 1 / 30;
  for (let x = 0; x < t; x += step) angle += track(x, spin, 0.8, E.inOut, spin[0].v) * 360 * step;
  const ring = prog(t, ringAt, 1.0, E.inOut);
  const n = nodes.length;
  const nodeAngle = (i: number) => -90 + (360 / n) * i;
  // 光点：跑向最近被聚焦的节点
  const focusIdx = nodes.map((nd) => snap(nd.id)).reduce((best, s, i, arr) => (s.focusAt !== Infinity && (best < 0 || s.focusAt > arr[best].focusAt) && s.focusAt <= t ? i : best), -1);
  const cometA = angle * 2.2;
  let hubIdx = 0;
  hub.forEach((h, i) => {
    if (t >= h.at) hubIdx = i;
  });
  const hubSwap = hubIdx > 0 ? prog(t, hub[hubIdx].at, 0.5) : 1;
  const H = hub[hubIdx];
  const arcGap = 360 / n;
  return (
    <AbsoluteFill>
      {backdrop ? <Backdrop kind={backdrop} /> : null}
      <div style={{position: 'absolute', left: cx - r - 200, top: cy - r - 200, width: 2 * r + 400, height: 2 * r + 400, transform: 'perspective(1600px) rotateX(14deg)'}}>
        <svg width={2 * r + 400} height={2 * r + 400} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <marker id="fw-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill={accent} />
            </marker>
            <radialGradient id="fw-glow">
              <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g transform={`translate(${r + 200} ${r + 200})`}>
            <circle r={r + 60} fill="url(#fw-glow)" opacity={ring * 0.6} />
            <circle r={r} fill="none" stroke={rgba(C.cream, 0.1)} strokeWidth={34} opacity={ring} />
            {/* 箭头弧段：跟着转 */}
            <g transform={`rotate(${angle})`}>
              {nodes.map((_, i) => {
                const a0 = ((nodeAngle(i) + arcGap * 0.2) * Math.PI) / 180;
                const a1 = ((nodeAngle(i) + arcGap * 0.8) * Math.PI) / 180;
                const p = ring;
                const a1p = a0 + (a1 - a0) * p;
                const d = `M ${Math.cos(a0) * r} ${Math.sin(a0) * r} A ${r} ${r} 0 0 1 ${Math.cos(a1p) * r} ${Math.sin(a1p) * r}`;
                return <path key={i} d={d} fill="none" stroke={accent} strokeWidth={10} strokeLinecap="round" markerEnd={p > 0.95 ? 'url(#fw-head)' : undefined} opacity={0.9} />;
              })}
            </g>
            {/* 光点 */}
            {ring > 0.9 ? (
              <g transform={`rotate(${cometA})`}>
                <circle cx={r} cy={0} r={12} fill={C.cream} />
                <circle cx={r} cy={0} r={30} fill={accent} opacity={0.35} />
              </g>
            ) : null}
          </g>
        </svg>
        {/* 中心 */}
        <div
          style={{
            position: 'absolute',
            left: r + 200 - 150,
            top: r + 200 - 150,
            width: 300,
            height: 300,
            borderRadius: 150,
            background: `radial-gradient(circle at 35% 30%, ${rgba(accent, 0.45)}, rgba(24,21,18,0.95) 70%)`,
            border: `2px solid ${rgba(accent, 0.7)}`,
            boxShadow: `0 0 80px ${rgba(accent, 0.35)}, inset 0 0 40px rgba(0,0,0,0.5)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            opacity: ring,
            transform: `scale(${mix(0.6, 1, ring)})`,
          }}
        >
          <div style={{opacity: hubSwap, transform: `scale(${mix(0.8, 1, hubSwap)})`}}>
            <div style={{fontFamily: F.display, fontSize: fitSize(H.zh, 240, 64, 34), color: C.cream, lineHeight: 1.1}}>{tight(H.zh)}</div>
            {H.en ? <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.22em', color: rgba(C.cream, 0.6)}}>{H.en.toUpperCase()}</div> : null}
          </div>
        </div>
        {/* 环节卡片（不跟着转，保证字是正的） */}
        {nodes.map((nd, i) => {
          const s = snap(nd.id);
          if (s.vis < 0.001) return null;
          const a = (nodeAngle(i) * Math.PI) / 180;
          // 左右两侧的卡片再往外推半张卡宽，免得压住圆环
          // 竖版：画面窄，左右两侧的节点不再往外推
          const x = r + 200 + Math.cos(a) * (r + 30 + Math.abs(Math.cos(a)) * 30);
          const y = r + 200 + Math.sin(a) * (r + 40);
          const hot = i === focusIdx ? s.foc : 0;
          return (
            <div
              key={nd.id}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                transform: `translate(-50%, -50%) scale(${mix(0.7, 1, s.vis) + 0.08 * s.foc})`,
                opacity: s.vis * (1 - 0.5 * s.dim),
              }}
            >
              <Glass w={260} h={112} accent={accent} glow={Math.max(hot, s.foc)} pad="0 22px" style={{display: 'flex', alignItems: 'center'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 16, height: '100%'}}>
                  <div style={{width: 58, height: 58, borderRadius: 16, background: rgba(accent, 0.2), border: `1.5px solid ${rgba(accent, 0.55)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none'}}>
                    <Icon name={nd.icon ?? 'spark'} size={32} color={C.cream} />
                  </div>
                  <div>
                    <div style={{fontFamily: F.display, fontSize: fitSize(nd.zh, 160, 38, 22), color: C.cream, whiteSpace: 'nowrap'}}>{tight(nd.zh)}</div>
                    {nd.en ? <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 12, letterSpacing: '0.18em', color: rgba(C.cream, 0.5)}}>{nd.en.toUpperCase()}</div> : null}
                  </div>
                </div>
              </Glass>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
