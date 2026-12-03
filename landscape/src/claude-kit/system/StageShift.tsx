// CK88 人物框变形（横版 1920×1080）：口播时人物框在“全屏 / 大卡片 / 各处圆头像”之间换位变形。
// 从三条参考片拆出来（2026-11-09：Eva 风格合集、MotionGit 产品宣传、.motion 开源发布）：
// 一路口播视频贯穿全程，换的只是装它的框；圆角卡缩成圆约 0.2–0.3 秒、到位轻弹一下，不淡入淡出也不硬切。
// 作者定（2026-11-09）：讲话时以圆为主；讲重点、要看清表情时变大卡片；有新内容才换；边框用我们自己的白边红圈 / VI 软边；
// 圆不放右下（DY 账号头像、点赞按钮在右下）。竖版是另一份：portrait/src/claude-kit/system/StageShift.tsx。
import React from 'react';
import {AbsoluteFill, Easing, OffthreadVideo, interpolate, staticFile, useVideoConfig} from 'remotion';
import {C, FRAME, H, W} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import {viRimShadow} from '../core/vi';
import {AROLL} from '../core/presenter';
import type {SfxHit} from '../core/sfx';
import {lightRim, useKitTheme} from '../core/kitTheme';

/** 框的形状。没有右下（br）的圆和卡片。 */
export type StageShape =
  | 'full' // 全屏
  | 'push' // 全屏推近（看表情）
  | 'card-r' | 'card-l' // 竖长大卡片，右 / 左（讲重点、看表情）
  | 'card-s-tr' | 'card-s-tl' // 小卡片，右上 / 左上
  | 'circle-tr' | 'circle-tl' | 'circle-bl' // 角上小圆
  | 'circle-r' | 'circle-l' // 中间偏右 / 偏左的大圆
  | 'circle-c' // 正中大圆（周围画圆环、地球、雷达这类“嵌进去”的图）
  | 'hidden';

export type StageFeel = 'snap' | 'glide';
export type StageKey = {at: number; shape: StageShape; feel?: StageFeel; /** 框里人物再放大的倍数（相对形状默认值） */ zoom?: number; box?: Box};
type Box = {x: number; y: number; w: number; h: number};

type Spec = Box & {r: number; zoom: number; tx: number; ty: number; frame: number; op: number};

const CIRCLE_S = 250;
const CIRCLE_L = 460;
const CIRCLE_C = 560;
const M = 60;

/** 形状 → 框的位置、圆角、人物放大倍数（相对“刚好铺满框”）、脸在框里的位置（0–1）。 */
const SPECS: Record<StageShape, Spec> = {
  full: {x: 0, y: 0, w: W, h: H, r: 0, zoom: 1, tx: 0.5, ty: 0.5, frame: 0, op: 1},
  push: {x: 0, y: 0, w: W, h: H, r: 0, zoom: 1.22, tx: 0.5, ty: 0.48, frame: 0, op: 1},
  'card-r': {x: W - 100 - 570, y: 100, w: 570, h: 760, r: 30, zoom: 1.15, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'card-l': {x: 100, y: 100, w: 570, h: 760, r: 30, zoom: 1.15, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'card-s-tr': {x: W - M - 280, y: M, w: 280, h: 360, r: 22, zoom: 1.5, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'card-s-tl': {x: M, y: M, w: 280, h: 360, r: 22, zoom: 1.5, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'circle-tr': {x: W - M - CIRCLE_S, y: M, w: CIRCLE_S, h: CIRCLE_S, r: CIRCLE_S / 2, zoom: 2.0, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-tl': {x: M, y: M, w: CIRCLE_S, h: CIRCLE_S, r: CIRCLE_S / 2, zoom: 2.0, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-bl': {x: M, y: H - 120 - M - CIRCLE_S, w: CIRCLE_S, h: CIRCLE_S, r: CIRCLE_S / 2, zoom: 2.0, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-r': {x: W - 150 - CIRCLE_L, y: 220, w: CIRCLE_L, h: CIRCLE_L, r: CIRCLE_L / 2, zoom: 1.7, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-l': {x: 150, y: 220, w: CIRCLE_L, h: CIRCLE_L, r: CIRCLE_L / 2, zoom: 1.7, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-c': {x: (W - CIRCLE_C) / 2, y: 190, w: CIRCLE_C, h: CIRCLE_C, r: CIRCLE_C / 2, zoom: 1.6, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  hidden: {x: W - M - CIRCLE_S / 2, y: M + CIRCLE_S / 2, w: 0, h: 0, r: 0, zoom: 2.0, tx: 0.5, ty: 0.5, frame: 1, op: 0},
};

/** 人物框占了哪里以后，内容放得下的区域（给调用方摆标题、卡片用）。全屏 / 推近 / 正中大圆返回 null。 */
export const stageFree = (shape: StageShape): Box | null => {
  switch (shape) {
    case 'card-r':
    case 'circle-r':
      return {x: 110, y: 130, w: 1040, h: 740};
    case 'card-l':
    case 'circle-l':
      return {x: 770, y: 130, w: 1040, h: 740};
    case 'card-s-tr':
    case 'circle-tr':
      return {x: 120, y: 150, w: 1360, h: 720};
    case 'card-s-tl':
    case 'circle-tl':
      return {x: 440, y: 150, w: 1360, h: 720};
    case 'circle-bl':
      return {x: 440, y: 120, w: 1360, h: 760};
    default:
      return null;
  }
};

/** 换框的手感：snap 0.3 秒快起慢停到位，再轻弹一下（参考片手感，默认）；glide 0.45 秒顺滑（慢段落） */
/** 起步稍缓、收尾干脆：参考片圆角卡缩成圆约 6 帧走完，前两帧不能就到位 */
const SNAP_EASE = Easing.bezier(0.33, 0, 0.2, 1);
const FEEL: Record<StageFeel, {dur: number; ease: (x: number) => number; bump: number}> = {
  snap: {dur: 0.3, ease: SNAP_EASE, bump: 0.045},
  glide: {dur: 0.45, ease: E.inOut, bump: 0},
};
/** 到位轻弹：框按自己中心放大 bump 再回来，0.22 秒。回弹按框的最终大小算，不按变化距离算（距离大时会先缩没再弹回）。 */
const BUMP_AT = 0.2;
const BUMP_DUR = 0.22;
const bumpAt = (keys: StageKey[], t: number) => {
  const i = lastIndex(keys, t);
  if (i <= 0) return 1;
  const k = keys[i];
  const q = (t - k.at - BUMP_AT) / BUMP_DUR;
  return q > 0 && q < 1 ? 1 + FEEL[k.feel ?? 'snap'].bump * Math.sin(Math.PI * q) : 1;
};

/** 句内微动：到位后框里的人物在 6 秒里慢慢放大 2.5%，换框时连续接上 */
const DRIFT = 0.025;
const DRIFT_SEC = 6;

const specOf = (k: StageKey): Spec => {
  const s = SPECS[k.shape];
  const b = k.box ?? s;
  const round = k.shape.startsWith('circle');
  return {...s, ...b, r: round ? Math.min(b.w, b.h) / 2 : s.r, zoom: s.zoom * (k.zoom ?? 1)};
};

const LERP_KEYS: (keyof Spec)[] = ['x', 'y', 'w', 'h', 'r', 'zoom', 'tx', 'ty', 'frame', 'op'];

/** 某一时刻的框（递归取上一次换框开始那一刻的状态做起点，中途再换也连续）。 */
const geoAt = (keys: StageKey[], t: number, i = lastIndex(keys, t)): Spec & {drift: number} => {
  if (i < 0) return {...specOf(keys[0]), drift: 1};
  const k = keys[i];
  const target = specOf(k);
  const settled = (drift: number) => ({...target, drift});
  const driftAt = (since: number) => 1 + DRIFT * clamp01((t - since) / DRIFT_SEC);
  if (i === 0) return settled(driftAt(k.at));
  const feel = FEEL[k.feel ?? 'snap'];
  const p = (t - k.at) / feel.dur;
  if (p >= 1) return settled(driftAt(k.at + feel.dur));
  const from = geoAt(keys, k.at, i - 1);
  const e = feel.ease(clamp01(p));
  const out = {} as Spec & {drift: number};
  for (const f of LERP_KEYS) out[f] = mix(from[f], target[f], f === 'op' || f === 'frame' ? clamp01(e) : e);
  out.drift = mix(from.drift, 1, clamp01(e));
  return out;
};

const lastIndex = (keys: StageKey[], t: number) => {
  let i = -1;
  for (let j = 0; j < keys.length; j++) if (keys[j].at <= t) i = j;
  return i;
};

export type StageRim = 'classic' | 'vi';

/**
 * 口播视频在形状之间变形。一个视频实例贯穿全程，声音不断。
 * keys 按时间排；at 是相对秒。under 垫在人物下面（人物缩小后露出来），over 盖在上面。
 */
export const StageShift: React.FC<{
  keys: StageKey[];
  src?: string;
  /** 从原片第几秒开始 */
  from?: number;
  muted?: boolean;
  /** 原片尺寸，默认 1920×1080 */
  native?: {w: number; h: number};
  /** 原片里脸的中心（原片像素坐标）；不传按库 Demo 老机位 */
  sourceFocus?: {x: number; y: number};
  /** 人说话时晃得多就给动态脸中心：at 是原片秒（不随 Sequence 清零），按时间递增，线性插值 */
  sourceFocusTrack?: {at: number; x: number; y: number}[];
  rim?: StageRim;
  ring?: string;
  under?: React.ReactNode;
  over?: React.ReactNode;
}> = ({keys, src = AROLL, from = 0, muted = false, native = {w: 1920, h: 1080}, sourceFocus: focus0 = FRAME.focus, sourceFocusTrack, rim = 'classic', ring = C.red, under, over}) => {
  const th = useKitTheme();
  const t = useSec();
  const {fps} = useVideoConfig();
  const tr = sourceFocusTrack ?? [];
  const axis = (k: 'x' | 'y') => (tr.length < 2 ? (tr[0] ?? focus0)[k] : interpolate(t + from, tr.map((q) => q.at), tr.map((q) => q[k]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const sourceFocus = {x: axis('x'), y: axis('y')};
  const raw = geoAt(keys, t);
  // 全屏不弹（会露边），小窗、卡片才弹
  const bump = 1 + (bumpAt(keys, t) - 1) * clamp01(raw.frame);
  const g = {...raw, x: raw.x + (raw.w * (1 - bump)) / 2, y: raw.y + (raw.h * (1 - bump)) / 2, w: raw.w * bump, h: raw.h * bump, r: raw.r * bump};
  const s = Math.max(g.w / native.w, g.h / native.h) * g.zoom * g.drift;
  const vw = native.w * s;
  const vh = native.h * s;
  const left = Math.min(0, Math.max(g.w - vw, g.w * g.tx - sourceFocus.x * s));
  const top = Math.min(0, Math.max(g.h - vh, g.h * g.ty - sourceFocus.y * s));
  const pip = g.frame;
  return (
    <AbsoluteFill>
      {under ? <AbsoluteFill>{under}</AbsoluteFill> : null}
      <div
        style={{
          position: 'absolute',
          left: g.x,
          top: g.y,
          width: Math.max(0, g.w),
          height: Math.max(0, g.h),
          borderRadius: Math.max(0, g.r),
          overflow: 'hidden',
          opacity: clamp01(g.op),
          background: th.stage,
          boxShadow:
            rim === 'vi'
              ? viRimShadow(pip)
              : th.light
                ? lightRim(pip, ring)
                : pip > 0.01
                ? `0 0 0 ${5 * pip}px ${rgba(C.cream, 0.95)}, 0 0 0 ${10 * pip}px ${rgba(ring, 0.85 * pip)}, 0 24px 60px rgba(0,0,0,${0.5 * pip})`
                : undefined,
        }}
      >
        {/* 框完全隐藏（0×0、不透明度 0）时不取视频帧：0 尺寸取帧会让渲染报 No frame found（ai-design 2026-11-10）。静音时才跳过，不影响声音 */}
        {!muted || (g.w >= 2 && g.h >= 2 && g.op > 0.01) ? (
          <div style={{position: 'absolute', left, top, width: vw, height: vh}}>
            <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(from * fps)} muted={muted} style={{width: '100%', height: '100%'}} />
          </div>
        ) : null}
      </div>
      {over ? <AbsoluteFill>{over}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/** 每次换框挂一声：缩小 / 甩到角上用 whoosh-fast，放大成卡片、回全屏用 whoosh-soft（帧号相对同一个 Sequence）。 */
export const stageSfx = (keys: StageKey[], fps = 30): SfxHit[] =>
  keys.slice(1).map((k, i) => {
    const a = specOf(keys[i]);
    const b = specOf(k);
    const shrink = b.w * b.h < a.w * a.h;
    return {at: Math.round(k.at * fps), name: shrink ? 'whoosh-fast' : 'whoosh-soft', volume: shrink ? 0.26 : 0.24};
  });

/**
 * 按“新内容”排框（作者定：有新内容才换，讲话以圆为主，重点 / 看表情用大卡片）。
 * beats：每出现一块新内容写一条；content 说内容要占哪边，focus = 这句要看清表情。
 * 同一侧的圆轮流换位置，相邻两次不重复同一形状；圆不进右下。
 */
export type StageBeat = {at: number; content?: 'none' | 'left' | 'right' | 'wide' | 'center'; focus?: boolean; shape?: StageShape};
export const autoStage = (beats: StageBeat[], lead = 0.08): StageKey[] => {
  const pools: Record<string, StageShape[]> = {
    none: ['full'],
    left: ['circle-r', 'circle-tr'], // 内容在左 → 人在右
    right: ['circle-l', 'circle-tl', 'circle-bl'], // 内容在右 → 人在左
    wide: ['circle-tr', 'circle-tl', 'circle-bl'], // 内容要大半屏 → 角上小圆
    center: ['circle-c'],
  };
  const used: Record<string, number> = {};
  const keys: StageKey[] = [];
  for (const b of beats) {
    const prev = keys[keys.length - 1]?.shape;
    let shape: StageShape;
    if (b.shape) shape = b.shape;
    else if (b.focus) shape = b.content === 'none' || !b.content ? (prev === 'push' ? 'full' : 'push') : b.content === 'left' ? 'card-r' : 'card-l';
    else {
      const pool = pools[b.content ?? 'none'];
      let n = used[b.content ?? 'none'] ?? 0;
      shape = pool[n % pool.length];
      if (shape === prev && pool.length > 1) shape = pool[++n % pool.length];
      used[b.content ?? 'none'] = n + 1;
    }
    if (shape === prev) continue;
    keys.push({at: Math.max(0, b.at - (keys.length ? lead : 0)), shape});
  }
  return keys;
};
