// CK60 发光小人舞台：暗场 + 一条发亮的地平线 + 红色地面，主角是不画五官的发光小人，靠姿势和位置讲话。
// 《什么道理都懂》2026-10-31 入库（语法来自参考片 13437875489375103）。坐标以脚下地面为原点，向上为负，身高约 240px（s=1）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C} from '../core/tokens';
import {clamp01, E, lerpColor, mix} from '../core/time';

type P = [number, number];
export type FigPose = {head: P; neck: P; hip: P; le: P; lh: P; re: P; rh: P; lk: P; lf: P; rk: P; rf: P};

export const FIG_GROUND = 770;
export const FIG_WHITE = '#F4EEE4';
export const FIG_DARK = '#0B0A0A';

const STAND: FigPose = {head: [0, -214], neck: [0, -186], hip: [0, -104], le: [-22, -152], lh: [-28, -112], re: [22, -152], rh: [28, -112], lk: [-12, -54], lf: [-24, 0], rk: [12, -54], rf: [24, 0]};
const CROUCH: FigPose = {head: [26, -118], neck: [14, -92], hip: [-22, -40], le: [18, -60], lh: [34, -36], re: [26, -62], rh: [42, -40], lk: [28, -36], lf: [10, 0], rk: [36, -30], rf: [-14, 0]};

/** 姿势都朝右；要朝左用 GlowMan 的 flip */
export const FIG = {
  stand: STAND,
  /** 蜷坐：路边的人 */
  crouch: CROUCH,
  /** 蜷坐着抬手：请求、拒绝 */
  ask: {...CROUCH, head: [24, -126], re: [52, -84], rh: [84, -112]} as FigPose,
  /** 弯腰探身：询问 */
  lean: {...STAND, head: [20, -206], neck: [14, -180], le: [30, -146], lh: [50, -116], re: [34, -146], rh: [58, -112]} as FigPose,
  /** 整个人压上去：坚持 */
  insist: {...STAND, head: [34, -196], neck: [24, -170], hip: [0, -104], le: [52, -150], lh: [92, -132], re: [58, -148], rh: [112, -126]} as FigPose,
  /** 平躺：伤者、摔倒 */
  lie: {head: [-104, -18], neck: [-78, -16], hip: [0, -13], le: [-52, -22], lh: [-28, -10], re: [-50, -8], rh: [-22, -6], lk: [52, -12], lf: [104, -8], rk: [50, -6], rf: [100, -5]} as FigPose,
  /** 大步跨越 */
  step: {head: [14, -226], neck: [10, -198], hip: [0, -116], le: [-18, -160], lh: [-44, -126], re: [38, -164], rh: [66, -138], lk: [62, -112], lf: [112, -76], rk: [-30, -66], rf: [-84, -18]} as FigPose,
  /** 向身后递东西（flip 后朝右） */
  give: {head: [-6, -212], neck: [-4, -184], hip: [0, -104], le: [-34, -164], lh: [-68, -160], re: [22, -150], rh: [26, -110], lk: [-12, -54], lf: [-24, 0], rk: [12, -54], rf: [24, 0]} as FigPose,
  /** 伸手 */
  reach: {head: [6, -212], neck: [4, -184], hip: [0, -104], le: [-22, -150], lh: [-26, -110], re: [36, -166], rh: [72, -164], lk: [-12, -54], lf: [-24, 0], rk: [12, -54], rf: [24, 0]} as FigPose,
};

export const figLerp = (a: FigPose, b: FigPose, p: number): FigPose => {
  const q = E.inOut(clamp01(p));
  const o = {} as FigPose;
  (Object.keys(a) as (keyof FigPose)[]).forEach((k) => (o[k] = [mix(a[k][0], b[k][0], q), mix(a[k][1], b[k][1], q)]));
  return o;
};

/** 姿势轨道：[[秒, 姿势], ...]，每次切换用 dur 秒过渡 */
export const figAt = (t: number, keys: [number, FigPose][], dur = 0.45) => {
  let cur = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, p] = keys[i];
    if (t < at) break;
    cur = figLerp(cur, p, (t - at) / dur);
  }
  return cur;
};

/** 走路循环：ph 传 t * 7 是走，t * 15 + run 1.3 是赶路 */
export const figWalk = (ph: number, run = 1): FigPose => {
  const w = Math.sin(ph);
  const b = -Math.abs(Math.cos(ph)) * 5;
  const s = STAND;
  const up = (p: P): P => [p[0] + 4 + (run - 1) * 10, p[1] + b];
  return {head: up(s.head), neck: up(s.neck), hip: [s.hip[0], s.hip[1] + b], le: up([-w * 16 * run, -150]), lh: [-w * 38 * run, -106 + b], re: up([w * 16 * run, -150]), rh: [w * 38 * run, -106 + b], lk: [w * 26 * run, -54], lf: [w * 46 * run, -Math.max(0, -w) * 16 * run], rk: [-w * 26 * run, -54], rf: [-w * 46 * run, -Math.max(0, w) * 16 * run]};
};

/** glow=0 就是纸面墨线小人 */
export const GlowMan: React.FC<{pose: FigPose; x: number; y?: number; s?: number; color?: string; flip?: boolean; a?: number; glow?: number}> = ({pose: p, x, y = FIG_GROUND, s = 1, color = FIG_WHITE, flip, a = 1, glow = 1}) => {
  const seg = (pts: P[]) => 'M' + pts.map((q) => q.join(' ')).join(' L');
  return (
    <svg width={1} height={1} style={{position: 'absolute', left: x, top: y, overflow: 'visible', opacity: a, filter: glow ? `drop-shadow(0 0 ${6 * glow}px ${color}) drop-shadow(0 0 ${20 * glow}px ${color}66)` : undefined}}>
      <g transform={`scale(${(flip ? -1 : 1) * s} ${s})`} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
        <path d={seg([p.neck, p.le, p.lh])} strokeWidth={10} opacity={0.62} />
        <path d={seg([p.hip, p.lk, p.lf])} strokeWidth={13} opacity={0.62} />
        <path d={seg([p.hip, p.rk, p.rf])} strokeWidth={13} />
        <path d={seg([p.neck, p.hip])} strokeWidth={17} />
        <path d={seg([p.neck, p.re, p.rh])} strokeWidth={10} />
        <circle cx={p.head[0]} cy={p.head[1]} r={21} fill={color} stroke="none" />
      </g>
    </svg>
  );
};

/** 地面：light 光源 x，lit 0→1 由暗到亮 */
export const GlowRoad: React.FC<{light?: number; lit?: number; ground?: number; color?: string}> = ({light = 880, lit = 1, ground = FIG_GROUND, color = C.red}) => (
  <AbsoluteFill>
    <AbsoluteFill style={{background: `radial-gradient(900px 620px at ${light}px ${ground - 40}px, ${lerpColor('#141211', '#4A4441', clamp01(lit))} 0%, #1C1817 55%, ${FIG_DARK} 100%)`}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: ground, bottom: 0, background: `linear-gradient(180deg, ${color}88 0%, ${color}33 55%, #120C0B 100%)`}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: ground - 3, height: 6, background: '#FFF8EC', boxShadow: '0 0 18px #FFF0D8, 0 0 44px #FFD9A888'}} />
  </AbsoluteFill>
);

/** 门洞：draw 0→1 描出来。x 是门的左边 */
export const GlowDoor: React.FC<{draw?: number; x?: number; ground?: number}> = ({draw = 1, x = 640, ground = FIG_GROUND}) => (
  <svg width={1920} height={Math.max(1080, ground)} style={{position: 'absolute'}}>
    <path d={`M${x} ${ground - 2} V${ground - 372} H${x + 220} V${ground - 2}`} fill="#0C0A0A" fillOpacity={draw} stroke="#BDB5A8" strokeWidth={5} strokeDasharray={1000} strokeDashoffset={1000 * (1 - draw)} />
    <rect x={x - 18} y={ground - 390} width={256} height={18} fill="#BDB5A8" opacity={draw} />
  </svg>
);

/** 声波圈：at 里每个时刻从 (x,y) 往外扩一圈。说话、咳嗽、发令都能用 */
export const SoundRings: React.FC<{t: number; at: number[]; x: number; y: number; big?: boolean; color?: string}> = ({t, at, x, y, big, color = C.red}) => (
  <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
    {at.map((a, i) => {
      const q = (t - a) / 1.25;
      if (q < 0 || q >= 1) return null;
      return <circle key={i} cx={x} cy={y} r={24 + E.out(q) * (big ? 300 : 190)} fill="none" stroke={color} strokeWidth={4} opacity={(1 - q) * 0.85} />;
    })}
  </svg>
);

/** 人身后的一团光：英雄时刻、落地闪一下 */
export const GlowHalo: React.FC<{x: number; a: number; color?: string; ground?: number}> = ({x, a, color = C.yellow, ground = FIG_GROUND}) =>
  a <= 0 ? null : <div style={{position: 'absolute', left: x - 340, top: ground - 520, width: 680, height: 680, borderRadius: '50%', opacity: a, background: `radial-gradient(circle, ${color}66, ${color}00 68%)`}} />;
