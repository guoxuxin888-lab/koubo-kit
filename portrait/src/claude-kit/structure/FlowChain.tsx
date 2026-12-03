// CK16 链路图：一串节点由流动的连线串起来，镜头沿链路走；当前节点发光，走过的打勾。
// 某一环出问题时节点变红（fails），可以从下方绕出一条旁路（bypass）。
// cue：show / focus / mark（打勾）。镜头默认跟随 focus。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {CamKey, Place, Stage3D, useCam} from '../core/camera';
import {Glass, Icon, IconName, tight, fitSize} from '../core/materials';

export type FlowNode = {id: string; zh: string; en?: string; sub?: string; icon?: IconName; accent?: string};

// 竖版：链路从上往下排（节点 440×220，靠左），旁路节点放在右侧
const N = {w: 440, h: 220};
const MAIN_X = 70;
const SIDE_X = W - 70 - N.w;

const NodeCard: React.FC<{n: FlowNode; s: ReturnType<ReturnType<typeof useCues>>; fail: number; t: number}> = ({n, s, fail, t}) => {
  const accent = fail > 0.5 ? C.red : n.accent ?? C.yellow;
  return (
    <div style={{width: N.w, height: N.h, transform: `scale(${mix(0.86, 1, s.vis) + 0.07 * s.foc})`, opacity: s.vis * (1 - 0.5 * s.dim)}}>
      <Glass w={N.w} h={N.h} accent={accent} glow={Math.max(s.foc, fail)} pad="26px 26px">
        <div style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div
              style={{
                width: 70,
                height: 70,
                borderRadius: 35,
                background: fail > 0.5 ? rgba(C.red, 0.3) : `radial-gradient(circle at 30% 25%, ${rgba(accent, 0.6)}, ${rgba(accent, 0.15)})`,
                border: `2px solid ${rgba(accent, 0.7)}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={fail > 0.5 ? 'warn' : n.icon ?? 'spark'} size={38} color={C.cream} />
            </div>
            {s.mark > 0.01 && fail < 0.5 ? (
              <div style={{width: 44, height: 44, borderRadius: 22, background: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s.mark})`}}>
                <Icon name="check" size={28} stroke={3.2} />
              </div>
            ) : null}
          </div>
          <div style={{marginTop: 'auto'}}>
            <div style={{fontFamily: F.display, fontSize: fitSize(n.zh, N.w - 52, 46, 26), color: C.cream, whiteSpace: 'nowrap'}}>{tight(n.zh)}</div>
            {n.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 13, letterSpacing: '0.2em', color: rgba(C.cream, 0.5)}}>{n.en.toUpperCase()}</div> : null}
            {n.sub ? <div style={{marginTop: 10, fontFamily: F.body, fontSize: 21, color: rgba(C.cream, 0.72)}}>{n.sub}</div> : null}
          </div>
        </div>
      </Glass>
      {/* 地面倒影光斑 */}
      <div style={{position: 'absolute', left: 30, right: 30, bottom: -40, height: 30, borderRadius: '50%', background: rgba(accent, 0.22 * (s.foc + fail)), filter: 'blur(14px)'}} />
    </div>
  );
};

const Link: React.FC<{x1: number; y1: number; x2: number; y2: number; p: number; t: number; broken?: number; color?: string; curve?: boolean}> = ({x1, y1, x2, y2, p, t, broken = 0, color = C.cream, curve}) => {
  const dx = (Math.sign(x2 - x1) || 1) * 120;
  const d = curve ? `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}` : `M ${x1} ${y1} L ${x2} ${y2}`;
  const len = Math.hypot(x2 - x1, y2 - y1) * (curve ? 1.25 : 1);
  const c = broken > 0.5 ? C.red : color;
  return (
    <g>
      <path d={d} fill="none" stroke={rgba(c, 0.18)} strokeWidth={10} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      {p > 0.99 ? (
        <path d={d} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 22" strokeDashoffset={broken > 0.5 ? 0 : -t * 60} opacity={0.95} />
      ) : (
        <path d={d} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      )}
      {broken > 0.01 ? (
        <g transform={`translate(${(x1 + x2) / 2} ${(y1 + y2) / 2}) scale(${broken})`}>
          <circle r={26} fill={C.red} />
          <path d="M-10 -10 L10 10 M10 -10 L-10 10" stroke={C.cream} strokeWidth={5} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
};

export const FlowChain: React.FC<{
  nodes: FlowNode[];
  cues: Cue[];
  gap?: number;
  y?: number;
  fails?: {at: number; id: string}[];
  bypass?: {at: number; from: string; to: string; node: FlowNode};
  cam?: CamKey[];
  backdrop?: BackdropKind;
  title?: {zh: string; en?: string; at: number};
}> = ({nodes, cues, gap = 290, y: yIn, fails = [], bypass, cam, backdrop = 'grid', title}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const ids = [...nodes.map((n) => n.id), ...(bypass ? [bypass.node.id] : [])];
  const bypassCue: Cue[] = bypass ? [{at: bypass.at, show: bypass.node.id}] : [];
  const snap = useCues([...cues, ...bypassCue], ids);
  const span = (nodes.length - 1) * gap;
  // y = 第一个节点的上沿；不给就让整条链居中在 y 820
  const y = yIn ?? 820 - (span + N.h) / 2;
  const ny = (i: number) => y + i * gap;
  const mainX = bypass ? MAIN_X : (W - N.w) / 2;
  const center = {x: W / 2, y: y + (span + N.h) / 2};
  const far = span + N.h > 1150;
  const keys: CamKey[] = [{at: 0, x: center.x, y: center.y, z: far ? -120 : 30, rx: 10, ry: -6}];
  cues.forEach((c) => {
    if (c.focus === undefined) return;
    const f = Array.isArray(c.focus) ? c.focus[0] : c.focus;
    const i = f ? nodes.findIndex((n) => n.id === f) : -1;
    if (i >= 0) keys.push({at: c.at, x: W / 2, y: ny(i) + N.h / 2, z: 160, rx: 8, ry: -6});
    else if (c.focus === null) keys.push({at: c.at, x: center.x, y: center.y, z: far ? -120 : 30, rx: 10, ry: -6});
  });
  if (bypass) keys.push({at: bypass.at, x: center.x, y: center.y, z: -60, rx: 10, ry: -6});
  const camera = useCam(cam ?? keys, 1.0);
  const failK = (id: string) => track(t, fails.filter((f) => f.id === id).map((f) => ({at: f.at, v: 1})), 0.4, E.out, 0);
  const bIdx = bypass ? [nodes.findIndex((n) => n.id === bypass.from), nodes.findIndex((n) => n.id === bypass.to)] : [-1, -1];
  const bx = SIDE_X;
  const by = bypass ? (ny(bIdx[0]) + ny(bIdx[1])) / 2 : 0;
  const titleP = title ? prog(t, title.at, 0.6) : 0;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <Stage3D cam={camera} drift={0.7}>
        <Place x={0} y={0} w={W} h={H} z={-2}>
          <svg width={W} height={H} style={{overflow: 'visible'}}>
            {nodes.slice(1).map((n, k) => {
              const a = snap(nodes[k].id);
              const b = snap(n.id);
              const p = prog(t, Math.max(a.shownAt, b.shownAt) - 0.1, 0.5, E.inOut);
              const broken = Math.max(failK(nodes[k].id), failK(n.id)) * (bypass && bypass.from === nodes[k].id ? 1 : 0);
              return <Link key={n.id} x1={mainX + N.w / 2} y1={ny(k) + N.h} x2={mainX + N.w / 2} y2={ny(k + 1)} p={p} t={t} broken={broken} />;
            })}
            {bypass
              ? (() => {
                  const s = snap(bypass.node.id);
                  const p1 = prog(t, s.shownAt + 0.2, 0.6, E.inOut);
                  const p2 = prog(t, s.shownAt + 0.6, 0.6, E.inOut);
                  return (
                    <>
                      <Link x1={mainX + N.w} y1={ny(bIdx[0]) + N.h / 2} x2={bx} y2={by + N.h * 0.35} p={p1} t={t} color={C.teal} curve />
                      <Link x1={bx} y1={by + N.h * 0.65} x2={mainX + N.w} y2={ny(bIdx[1]) + N.h / 2} p={p2} t={t} color={C.teal} curve />
                    </>
                  );
                })()
              : null}
          </svg>
        </Place>
        {nodes.map((n, i) => {
          const s = snap(n.id);
          if (s.vis < 0.001) return null;
          return (
            <Place key={n.id} x={mainX} y={ny(i)} w={N.w} h={N.h} z={40 * s.foc + mix(-200, 0, springAt(t, s.shownAt, fps, SPR.snappy))}>
              <NodeCard n={n} s={s} fail={failK(n.id)} t={t} />
            </Place>
          );
        })}
        {bypass && snap(bypass.node.id).vis > 0.001 ? (
          <Place x={bx} y={by} w={N.w} h={N.h} z={mix(-200, 0, springAt(t, snap(bypass.node.id).shownAt, fps, SPR.snappy))}>
            <NodeCard n={{accent: C.teal, ...bypass.node}} s={snap(bypass.node.id)} fail={0} t={t} />
          </Place>
        ) : null}
      </Stage3D>
      {title && titleP > 0 ? (
        <div style={{position: 'absolute', left: 64, top: 190, opacity: titleP}}>
          <div style={{fontFamily: F.display, fontSize: 56, color: C.cream}}>{tight(title.zh)}</div>
          {title.en ? <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 700, fontSize: 15, letterSpacing: '0.24em', color: rgba(C.cream, 0.55)}}>{title.en.toUpperCase()}</div> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
