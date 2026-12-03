// CK88 人物框变形（竖版 1080×1920）：口播时人物框在“全屏 / 上半屏大卡片 / 各处圆头像”之间换位变形。
// 从三条参考片拆出来（2026-11-09：Eva 风格合集、MotionGit 产品宣传、.motion 开源发布）：
// 一路口播视频贯穿全程，换的只是装它的框；圆角卡缩成圆约 0.2–0.3 秒、到位轻弹一下，不淡入淡出也不硬切。
// 作者定（2026-11-09）：讲话时以圆为主；讲重点、要看清表情变大卡片；有新内容才换；边框用我们自己的白边红圈 / VI 软边；
// 横竖分开两份（横版在 landscape/src/claude-kit/system/StageShift.tsx）。
// 竖版安全区：框和内容都在字幕带上沿 y 1300 以上；右侧 x 940 以右、y 1000–1640 是平台按钮，不放圆和内容；人物默认用原片颜色。
// 2026-11-12 自动取景：传 sourceFace（备料量出来的脸框，media.json 的 face）就不用再填 zoom——每种形状里“脸高占框高的几成”是定好的
// （按库样片上作者确认过的默认倍数反推），近景原片自动退到刚好铺满。旧片不传 sourceFace，行为不变。
import React, {useId} from 'react';
import {AbsoluteFill, Easing, Audio, OffthreadVideo, interpolate, staticFile, useVideoConfig} from 'remotion';
import {C, H, W} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import {viRimShadow} from '../core/vi';
import {GradeFilter, GradeKind} from '../core/grade';
import {PORTRAIT_AROLL} from '../core/presenter';
import type {SfxHit} from '../core/sfx';
import {useLayoutProbe} from '../core/probe';
import {lightRim, useKitTheme} from '../core/kitTheme';

/** 框的形状 */
export type StageShape =
  | 'full' // 全屏（半身）
  | 'full-nat' // 全屏、人物按原片的位置不往上提（脸在哪就在哪）：脸上面或下面腾出一块放真画面，不挡脸（2026-11-15 作者要求）
  | 'push' // 全屏推近（看表情）
  | 'card' // 上半屏大卡片（讲重点、看表情），下面留一行字
  | 'card-s-tl' | 'card-s-tr' // 头顶小卡片
  | 'circle-tl' | 'circle-tr' // 头顶小圆
  | 'circle-l' | 'circle-r' // 左中 / 右中大圆（右中在按钮区上方）
  | 'circle-c' // 正中大圆（周围画圆环、人群这类“嵌进去”的图）
  | 'hidden';

export type StageFeel = 'snap' | 'glide';
type Box = {x: number; y: number; w: number; h: number};
export type StageKey = {at: number; shape: StageShape; feel?: StageFeel; /** 框里人物再放大的倍数（相对形状默认值）；传了 sourceFace 就不用写，写了是在自动取景上再微调 */ zoom?: number; box?: Box; /** 内部用：自动取景算出的倍数、脸在框里的竖直位置 */ _z?: number; _ty?: number};
/** 脸框（成片像素）：中心 x y、高 h（额头到下巴）、宽 w。rough-cut 的 face 命令量出来写在 media.json */
export type StageFace = {x: number; y: number; h: number; w?: number};

type Spec = Box & {r: number; zoom: number; tx: number; ty: number; frame: number; op: number};

const TOP = 170; // 头顶留给标题条
const M = 60;
const CS = 300;
const CL = 420;
const CC = 480;
/** 全屏时脸落在画面 y 720（和 CK01 竖版一致） */
const FULL_TY = 720 / H;

const SPECS: Record<StageShape, Spec> = {
  full: {x: 0, y: 0, w: W, h: H, r: 0, zoom: 1.38, tx: 0.5, ty: FULL_TY, frame: 0, op: 1},
  'full-nat': {x: 0, y: 0, w: W, h: H, r: 0, zoom: 1, tx: 0.5, ty: 0.5, frame: 0, op: 1},
  push: {x: 0, y: 0, w: W, h: H, r: 0, zoom: 1.7, tx: 0.5, ty: FULL_TY, frame: 0, op: 1},
  card: {x: 70, y: TOP, w: W - 140, h: 880, r: 36, zoom: 1.75, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'card-s-tl': {x: M, y: TOP, w: 320, h: 420, r: 26, zoom: 2.3, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'card-s-tr': {x: W - M - 320, y: TOP, w: 320, h: 420, r: 26, zoom: 2.3, tx: 0.5, ty: 0.42, frame: 1, op: 1},
  'circle-tl': {x: M, y: TOP, w: CS, h: CS, r: CS / 2, zoom: 3.3, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-tr': {x: W - M - CS, y: TOP, w: CS, h: CS, r: CS / 2, zoom: 3.3, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-l': {x: M, y: 600, w: CL, h: CL, r: CL / 2, zoom: 2.7, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-r': {x: W - M - CL, y: 520, w: CL, h: CL, r: CL / 2, zoom: 2.7, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  'circle-c': {x: (W - CC) / 2, y: 380, w: CC, h: CC, r: CC / 2, zoom: 2.6, tx: 0.5, ty: 0.5, frame: 1, op: 1},
  hidden: {x: M + CS / 2, y: TOP + CS / 2, w: 0, h: 0, r: 0, zoom: 2.6, tx: 0.5, ty: 0.5, frame: 1, op: 0},
};

/** 人物框占了哪里以后，内容放得下的区域（都在字幕带上沿以上、避开右侧按钮）。全屏 / 推近返回 null。 */
export const stageFree = (shape: StageShape): Box | null => {
  switch (shape) {
    case 'card':
      return {x: 70, y: 1080, w: 940, h: 200};
    case 'card-s-tl':
    case 'card-s-tr':
      return {x: 70, y: 640, w: 940, h: 620};
    case 'circle-tl':
    case 'circle-tr':
      return {x: 70, y: 540, w: 940, h: 720};
    case 'circle-l':
      return {x: 530, y: 520, w: 410, h: 600};
    case 'circle-r':
      return {x: 70, y: 480, w: 470, h: 600};
    case 'circle-c':
      return {x: 70, y: 920, w: 940, h: 340};
    default:
      return null;
  }
};

/** 起步稍缓、收尾干脆：参考片圆角卡缩成圆约 6 帧走完，前两帧不能就到位 */
const SNAP_EASE = Easing.bezier(0.33, 0, 0.2, 1);
const FEEL: Record<StageFeel, {dur: number; ease: (x: number) => number; bump: number}> = {
  snap: {dur: 0.3, ease: SNAP_EASE, bump: 0.045},
  glide: {dur: 0.45, ease: E.inOut, bump: 0},
};
const BUMP_AT = 0.2;
const BUMP_DUR = 0.22;
const DRIFT = 0.025;
const DRIFT_SEC = 6;

const specOf = (k: StageKey): Spec => {
  const s = SPECS[k.shape];
  const b = k.box ?? s;
  return {...s, ...b, r: k.shape.startsWith('circle') ? Math.min(b.w, b.h) / 2 : s.r, zoom: k._z ?? s.zoom * (k.zoom ?? 1), ty: k._ty ?? s.ty};
};

/** 脸高占框高的几成（库样片：脸高 153 px，用各形状原来的默认倍数量出来的） */
const FACE_FILL: Record<StageShape, number> = {
  full: 0.11, 'full-nat': 0.11, push: 0.135, card: 0.265, 'card-s-tl': 0.25, 'card-s-tr': 0.25,
  'circle-tl': 0.47, 'circle-tr': 0.47, 'circle-l': 0.4, 'circle-r': 0.4, 'circle-c': 0.4, hidden: 0.4,
};
/**
 * 'full-nat' 的取景：全屏铺满、脸水平居中（够不着就放大到够着），竖直方向不提——脸在原片哪里就在哪里。
 * 返回倍数（相对原片像素）、脸中心落在画面高度的几成，和脸在成片里的上沿、下沿（像素），排真画面的位置用。
 */
export const naturalFrame = (face: StageFace, native: {w: number; h: number}) => {
  const fx = face.x ?? native.w / 2;
  const side = Math.max((W * 0.5) / Math.max(1, fx), (W * 0.5) / Math.max(1, native.w - fx));
  const sc = Math.max(W / native.w, H / native.h, (FACE_FILL['full-nat'] * H) / face.h, side * 1.04);
  const off = (native.h * sc - H) / 2;
  const cy = face.y * sc - off;
  return {sc, ty: cy / H, top: cy - (face.h * sc) / 2, bottom: cy + (face.h * sc) / 2};
};

/** 按脸框算每个关键帧的倍数：脸占到定好的比例；原片铺不满框就退到刚好铺满；推近至少比全屏近两成 */
export const autoFrame = (keys: StageKey[], face: StageFace | undefined, native: {w: number; h: number}): StageKey[] => {
  if (!face || !(face.h > 0)) return keys;
  // 三个下限取最大：铺满框；脸占到定好的比例；脸能挪到这个形状规定的位置（tx / ty）——原片刚好铺满时上下左右都挪不动，
  // 近景原片的脸会停在原处、下巴压到字幕，所以要再放大到“挪得动”为止（留 4% 余量给说话时的晃动）
  const scaleFor = (shape: StageShape, b: Box) => {
    const sp = SPECS[shape];
    const reach = Math.max((b.w * sp.tx) / face.x, (b.w * (1 - sp.tx)) / (native.w - face.x), (b.h * sp.ty) / face.y, (b.h * (1 - sp.ty)) / (native.h - face.y));
    return Math.max(Math.max(b.w / native.w, b.h / native.h), (FACE_FILL[shape] * b.h) / face.h, reach * 1.04);
  };
  // 全屏时的近景原片：照规定位置（脸在 y 720）摆要放大很多，脸会占掉半屏。改成“放到下巴刚好不压字幕为止”，脸的位置顺势往下放——
  // 需要的最小倍数 = (画面高 − 字幕上沿) ÷ (原片里脸中心到底边的距离 − 半张脸)
  const CAP_TOP = 1250;
  const fullFit = () => {
    const b = SPECS.full;
    const plain = Math.max(b.w / native.w, b.h / native.h, (FACE_FILL.full * b.h) / face.h);
    const reachDefault = scaleFor('full', b);
    if (b.h <= b.w || reachDefault <= plain * 1.001) return {sc: reachDefault, ty: SPECS.full.ty};
    const den = native.h - face.y - face.h / 2;
    const need = den > 10 ? (b.h - CAP_TOP) / den : reachDefault;
    const side = Math.max((b.w * 0.5) / face.x, (b.w * 0.5) / (native.w - face.x));
    const sc = Math.min(reachDefault, Math.max(plain, need * 1.03, side * 1.04));
    return {sc, ty: Math.max(SPECS.full.ty, Math.min(0.5, (CAP_TOP - (face.h * sc) / 2) / b.h))};
  };
  return keys.map((k) => {
    const b = k.box ?? SPECS[k.shape];
    if (b.w < 2 || b.h < 2) return k;
    const cover = Math.max(b.w / native.w, b.h / native.h);
    let sc = scaleFor(k.shape, b);
    let ty: number | undefined;
    if (k.shape === 'full-nat' && !k.box) {
      const n = naturalFrame(face, native);
      return {...k, _z: (n.sc / cover) * (k.zoom ?? 1), _ty: n.ty};
    }
    if ((k.shape === 'full' || k.shape === 'push') && !k.box) {
      const fit = fullFit();
      sc = fit.sc;
      ty = fit.ty;
      // 推近：比全屏近两成；但近景原片全屏时脸已经很大，再放两成会切掉额头——脸高封顶在画面的 56%，同时至少比全屏近 8%
      if (k.shape === 'push') sc = Math.max(sc, Math.min(fit.sc * 1.2, Math.max(fit.sc * 1.08, (0.56 * b.h) / face.h)));
    }
    return {...k, _z: (sc / cover) * (k.zoom ?? 1), ...(ty !== undefined ? {_ty: ty} : {})};
  });
};

const lastIndex = (keys: StageKey[], t: number) => {
  let i = -1;
  for (let j = 0; j < keys.length; j++) if (keys[j].at <= t) i = j;
  return i;
};

const LERP_KEYS: (keyof Spec)[] = ['x', 'y', 'w', 'h', 'r', 'zoom', 'tx', 'ty', 'frame', 'op'];

const geoAt = (keys: StageKey[], t: number, i = lastIndex(keys, t)): Spec & {drift: number} => {
  if (i < 0) return {...specOf(keys[0]), drift: 1};
  const k = keys[i];
  const target = specOf(k);
  const driftAt = (since: number) => 1 + DRIFT * clamp01((t - since) / DRIFT_SEC);
  if (i === 0) return {...target, drift: driftAt(k.at)};
  const feel = FEEL[k.feel ?? 'snap'];
  const p = (t - k.at) / feel.dur;
  if (p >= 1) return {...target, drift: driftAt(k.at + feel.dur)};
  const from = geoAt(keys, k.at, i - 1);
  const e = feel.ease(clamp01(p));
  const out = {} as Spec & {drift: number};
  for (const f of LERP_KEYS) out[f] = mix(from[f], target[f], e);
  out.drift = mix(from.drift, 1, e);
  return out;
};

const bumpAt = (keys: StageKey[], t: number) => {
  const i = lastIndex(keys, t);
  if (i <= 0) return 1;
  const k = keys[i];
  const q = (t - k.at - BUMP_AT) / BUMP_DUR;
  return q > 0 && q < 1 ? 1 + FEEL[k.feel ?? 'snap'].bump * Math.sin(Math.PI * q) : 1;
};

export type StageRim = 'classic' | 'vi';

/** 推镜（2026-11-23，接回 CK48 节奏推镜）：at 推近、until 拉回；snap 两帧到位带一点过冲，ease 0.8 秒缓推 */
export type StagePunch = {at: number; until: number; zoom: number; mode?: 'snap' | 'ease'; out?: 'snap' | 'ease'};
const SNAP_IN = 2 / 30;
export const punchScale = (punches: StagePunch[] | undefined, t: number) => {
  if (!punches?.length) return 1;
  for (const p of punches) {
    if (t < p.at || t > p.until + 0.6) continue;
    const z = p.zoom;
    let v: number;
    if ((p.mode ?? 'snap') === 'snap') {
      // 两帧推到位，冲过一点（×1.035）再在 0.2 秒里落稳：像镜头“砸”进去
      const a = t - p.at;
      v = a < SNAP_IN ? 1 + (z * 1.035 - 1) * (a / SNAP_IN) : z * (1 + 0.035 * Math.max(0, 1 - (a - SNAP_IN) / 0.2));
    } else {
      const q = clamp01((t - p.at) / 0.8);
      v = 1 + (z - 1) * (q * q * (3 - 2 * q));
    }
    if (t >= p.until) {
      const b = t - p.until;
      if ((p.out ?? 'snap') === 'snap') v = b < SNAP_IN ? v + (1 - v) * (b / SNAP_IN) : 1;
      else {
        const q = clamp01(b / 0.5);
        v = v + (1 - v) * (q * q * (3 - 2 * q));
      }
    }
    return v;
  }
  return 1;
};

/**
 * 竖版口播在形状之间变形。默认用库里的竖拍样片（视频无声 + 同步降噪人声）。
 * keys 按时间排；at 是相对秒。under 垫在人物下面，over 盖在上面。
 */
export const StageShift: React.FC<{
  keys: StageKey[];
  src?: string;
  from?: number;
  muted?: boolean;
  /** 原片尺寸，默认竖拍 1080×1920 */
  native?: {w: number; h: number};
  /** 完整原画：固定整幅 contain，不跟脸、不漂移、不裁切、不调色；忽略取景 keys 和 grade */
  preserveSource?: boolean;
  /** 原片里脸的中心（原片像素坐标） */
  sourceFocus?: {x: number; y: number};
  /** 脸的轨迹（原片秒 + 原片像素，按时间递增；手持晃得多时用，按头巾跟脸的脚本出）。给了就优先用它 */
  sourceFocusTrack?: {at: number; x: number; y: number}[];
  /** 脸框（media.json 的 face）：给了就自动取景，keys 里不用写 zoom；没给 sourceFocus 时也拿它的中心当焦点 */
  sourceFace?: StageFace;
  /** 视频没声音时的同步人声；用库样片时自动带上 */
  audio?: string;
  rim?: StageRim;
  ring?: string;
  grade?: GradeKind;
  gradeStrength?: number;
  under?: React.ReactNode;
  over?: React.ReactNode;
  /** 推镜：框不动，框里的人以脸为中心推近 / 拉回 */
  punches?: StagePunch[];
}> = ({keys: rawKeys, src = PORTRAIT_AROLL.src, from = 0, muted = false, native = PORTRAIT_AROLL.native, preserveSource = false, sourceFocus, sourceFocusTrack, sourceFace, audio, rim = 'classic', ring = C.red, grade = 'none', gradeStrength = 1, under, over, punches}) => {
  const keys = React.useMemo(() => preserveSource ? rawKeys : autoFrame(rawKeys, sourceFace, native), [rawKeys, sourceFace, native, preserveSource]);
  const gid = 'stage' + useId().replace(/:/g, '');
  const th = useKitTheme();
  const t = useSec();
  const {fps} = useVideoConfig();
  const isSample = src === PORTRAIT_AROLL.src;
  const track = sourceFocusTrack && sourceFocusTrack.length > 1 ? sourceFocusTrack : null;
  const st = t + from;
  const focus = preserveSource ? {x: native.w / 2, y: native.h / 2} : track
    ? {
        x: interpolate(st, track.map((p) => p.at), track.map((p) => p.x), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        y: interpolate(st, track.map((p) => p.at), track.map((p) => p.y), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      }
    : sourceFocus ?? (sourceFace ? {x: sourceFace.x, y: sourceFace.y} : PORTRAIT_AROLL.focus);
  const voice = audio ?? (isSample ? PORTRAIT_AROLL.audio : undefined);
  const raw = preserveSource ? {...SPECS['full-nat'], drift: 1} : geoAt(keys, t);
  const bump = preserveSource ? 1 : 1 + (bumpAt(keys, t) - 1) * clamp01(raw.frame);
  const g = {...raw, x: raw.x + (raw.w * (1 - bump)) / 2, y: raw.y + (raw.h * (1 - bump)) / 2, w: raw.w * bump, h: raw.h * bump, r: raw.r * bump};
  const s = preserveSource ? Math.min(g.w / native.w, g.h / native.h) : Math.max(g.w / native.w, g.h / native.h) * g.zoom * g.drift * punchScale(punches, t);
  const vw = native.w * s;
  const vh = native.h * s;
  const left = preserveSource ? (g.w - vw) / 2 : Math.min(0, Math.max(g.w - vw, g.w * g.tx - focus.x * s));
  const top = preserveSource ? (g.h - vh) / 2 : Math.min(0, Math.max(g.h - vh, g.h * g.ty - focus.y * s));
  const pip = g.frame;
  const effectiveGrade = preserveSource ? 'none' : grade;
  // 版面探针：检查工具渲帧时上报人物框和脸在画面上的位置（平时不开）
  const probeRoot = useLayoutProbe(() => {
    const fw = sourceFace ? (sourceFace.w ?? sourceFace.h * 0.74) * s : 0;
    const fh = sourceFace ? sourceFace.h * s : 0;
    const shape = keys[Math.max(0, lastIndex(keys, t))]?.shape ?? 'full';
    return {
      shape: preserveSource ? 'full' : shape,
      ...(preserveSource ? {preserveSource: true} : {}),
      box: {x: g.x, y: g.y, w: g.w, h: g.h, r: g.r},
      map: {ox: g.x + left, oy: g.y + top, s, from},
      face: sourceFace && !preserveSource ? {x: g.x + left + focus.x * s - fw / 2, y: g.y + top + focus.y * s - fh / 2, w: fw, h: fh} : null,
    };
  }, W);
  return (
    <AbsoluteFill ref={probeRoot}>
      {under ? <AbsoluteFill data-koubo-under="">{under}</AbsoluteFill> : null}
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
        <GradeFilter id={gid} kind={effectiveGrade} strength={gradeStrength} />
        {/* 框完全隐藏（0×0、不透明度 0）时不取视频帧：0 尺寸取帧会让渲染报 No frame found（横版 ai-design 2026-11-10）。视频静音时才跳过，不影响声音 */}
        {!(muted || !!voice) || (g.w >= 2 && g.h >= 2 && g.op > 0.01) ? (
          <div style={{position: 'absolute', left, top, width: vw, height: vh, filter: effectiveGrade === 'none' ? undefined : `url(#${gid})`}}>
            <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(from * fps)} muted={muted || !!voice} style={{width: '100%', height: '100%'}} />
          </div>
        ) : null}
      </div>
      {over ? <AbsoluteFill>{over}</AbsoluteFill> : null}
      {voice && !muted ? <Audio src={staticFile(voice)} trimBefore={Math.round(from * fps) || undefined} /> : null}
    </AbsoluteFill>
  );
};

/** 每次换框挂一声：缩小用 whoosh-fast，放大用 whoosh-soft（帧号相对同一个 Sequence）。 */
export const stageSfx = (keys: StageKey[], fps = 30): SfxHit[] =>
  keys.slice(1).map((k, i) => {
    const a = specOf(keys[i]);
    const b = specOf(k);
    const shrink = b.w * b.h < a.w * a.h;
    return {at: Math.round(k.at * fps), name: shrink ? 'whoosh-fast' : 'whoosh-soft', volume: shrink ? 0.26 : 0.24};
  });

/**
 * 按“新内容”排框：content = 内容占哪里（below 头顶小圆、下面大片放内容；left / right 内容在一侧；center 圆嵌在图中间），
 * focus = 这句要看清表情（有内容 → 上半屏大卡片，没内容 → 推近）。同类圆轮流换位置，相邻两次不重复。
 */
export type StageBeat = {at: number; content?: 'none' | 'below' | 'left' | 'right' | 'center'; focus?: boolean; shape?: StageShape};
export const autoStage = (beats: StageBeat[], lead = 0.08): StageKey[] => {
  const pools: Record<string, StageShape[]> = {
    none: ['full'],
    below: ['circle-tl', 'circle-tr'],
    left: ['circle-r'],
    right: ['circle-l'],
    center: ['circle-c'],
  };
  const used: Record<string, number> = {};
  const keys: StageKey[] = [];
  for (const b of beats) {
    const prev = keys[keys.length - 1]?.shape;
    const c = b.content ?? 'none';
    let shape: StageShape;
    if (b.shape) shape = b.shape;
    else if (b.focus) shape = c === 'none' ? (prev === 'push' ? 'full' : 'push') : 'card';
    else {
      const pool = pools[c];
      let n = used[c] ?? 0;
      shape = pool[n % pool.length];
      if (shape === prev && pool.length > 1) shape = pool[++n % pool.length];
      used[c] = n + 1;
    }
    if (shape === prev) continue;
    keys.push({at: Math.max(0, b.at - (keys.length ? lead : 0)), shape});
  }
  return keys;
};
