// 时间工具：所有模板都用“秒”说话，时间零点 = 所在 <Sequence> 的起点。
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const useSec = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps;
};

export const E = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // 进场：快起慢停
  inOut: Easing.bezier(0.65, 0, 0.35, 1), // 机位移动
  in: Easing.bezier(0.7, 0, 0.84, 0), // 退场
  back: Easing.bezier(0.34, 1.56, 0.64, 1), // 轻微回弹
  linear: (x: number) => x,
} as const;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/**
 * 节奏系数。逐帧实测参考视频（拆解笔记“第四遍”）：卡片进场 2–4 帧、机位变化 0.2–0.3s、镜头移动 0.3–0.45s，
 * 比初版快一倍。所有 prog / track / springAt 的时长都乘这个系数；调整整库节奏只改这里。
 */
export const PACE = 0.5;

/** 从 at 开始、持续 dur 秒（乘 PACE）的 0→1 进度。 */
export const prog = (t: number, at: number, dur = 0.6, ease: (x: number) => number = E.out) =>
  ease(clamp01((t - at) / Math.max(dur * PACE, 1e-6)));

/** 进场 + 退场合成的可见度：[at, until) 区间内为 1。 */
export const window01 = (t: number, at: number, until: number, inDur = 0.45, outDur = 0.35) =>
  Math.min(prog(t, at, inDur), 1 - prog(t, until - outDur, outDur, E.in));

export type Key = {at: number; v: number; dur?: number; ease?: (x: number) => number};

/**
 * 关键帧轨道：每个关键帧从“当时的值”过渡到 v。
 * 中途被下一个关键帧打断也是连续的，所以母图“回访”时不会跳。
 */
export const track = (t: number, keys: Key[], dur = 0.55, ease: (x: number) => number = E.out, init?: number) => {
  if (keys.length === 0) return init ?? 0;
  let v = init ?? keys[0].v;
  for (const k of keys) {
    if (t < k.at) break;
    v = mix(v, k.v, (k.ease ?? ease)(clamp01((t - k.at) / Math.max((k.dur ?? dur) * PACE, 1e-6))));
  }
  return v;
};

export const SPR = {
  snappy: {damping: 15, stiffness: 190, mass: 0.9},
  soft: {damping: 22, stiffness: 90, mass: 1},
  bouncy: {damping: 10, stiffness: 170, mass: 0.8},
} as const;

/** 以秒为单位触发的 spring（at 之前为 0）。pace=1 表示不按 PACE 提速（胸前主卡这类“慢进场”用）。 */
export const springAt = (
  t: number,
  at: number,
  fps: number,
  config: {damping: number; stiffness: number; mass: number} = SPR.snappy,
  pace: number = PACE,
) => (t < at ? 0 : spring({frame: ((t - at) * fps) / pace, fps, config}));

export const lerpColor = (a: string, b: string, p: number) => {
  const pa = hex(a);
  const pb = hex(b);
  const c = pa.map((x, i) => Math.round(mix(x, pb[i], clamp01(p))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

const hex = (h: string) => {
  const s = h.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((x) => x + x).join('') : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const rgba = (h: string, a: number) => {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
};

export const ramp = (t: number, inputs: number[], outputs: number[], ease: (x: number) => number = E.inOut) =>
  interpolate(t, inputs, outputs, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
