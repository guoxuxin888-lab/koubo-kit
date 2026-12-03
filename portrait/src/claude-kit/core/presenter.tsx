// CK01 人物机位：口播画面在“全屏 / 圆窗 / 方窗 / 侧窗 / 推近”之间连续变形。
// 一个视频实例贯穿全程，所以声音不会断；缩小时以脸为中心裁切。
// 竖版（2026-10-18）：画布 1080×1920。原片可以是竖拍（native 传 1080×1920）或横版 aroll（默认 1920×1080，按脸裁成竖条）。
// side = 上半屏人物窗（人在上、图在下）；圆窗 / 方窗默认放头顶左上，避开字幕带和平台底栏。
import React, {useId} from 'react';
import {GradeFilter, GradeKind} from './grade';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, FRAME, H, W} from './tokens';
import {E, rgba, track, useSec} from './time';
import {viRimShadow} from './vi';

export const AROLL = 'claude-kit/aroll.mp4';
/** 横版口播原片的尺寸与脸的位置 */
export const AROLL_NATIVE = {w: 1920, h: 1080};
export const AROLL_FOCUS = {x: 930, y: 480};
/** 竖版演示默认口播：竖拍实拍（视频无声，声音是同步的降噪人声） */
export const PORTRAIT_AROLL = {src: 'sample/portrait-sample.mp4', audio: 'sample/voice-clean.wav', native: {w: 1080, h: 1920}, focus: {x: 523, y: 926}};
/** 竖拍全身机位的全屏底倍数：放大到半身，人物成为画面核心（2026-10-18 作者：人物要成为画面核心） */
export const PORTRAIT_FULL_ZOOM = 1.38;

/** lift = 人物上移：仍然全屏，脸推到 y≈480，空出下半屏放卡片（2026-10-19） */
export type ShotMode = 'full' | 'push' | 'lift' | 'circle' | 'rect' | 'side' | 'hidden';
/** 人物上移时脸在画面里的高度 */
export const LIFT_FACE_Y = 540; // 2026-10-19：480 时头顶会碰到全程挂着的顶部标题条，改 540
export type Anchor = 'tl' | 'tr' | 'bl' | 'br';
/** 当前源人物中心，用原片自己的像素坐标（横版 aroll 是 1920×1080，竖拍是 1080×1920）。 */
export type SourceFocus = {x: number; y: number};
/** at 是原片秒；采样按时间严格递增，用线性插值避免小窗内人物跳位。 */
export type SourceFocusKey = SourceFocus & {at: number};
export type PresenterFocusOptions = {
  sourceFocus?: SourceFocus;
  sourceFocusTrack?: SourceFocusKey[];
  /** 原片时间偏移，与 Presenter.from 一致；只在直接调用 usePresenterGeo 时提供。 */
  sourceFrom?: number;
};
export type Shot = {
  at: number;
  mode: ShotMode;
  anchor?: Anchor;
  /** 自定义窗口（覆盖 mode 的默认几何） */
  box?: {x: number; y: number; w: number; h: number};
  zoom?: number;
  dur?: number;
  /** 覆盖窗口圆角 / 白边红圈（0 = 不要边框；上下分屏时用）。2026-10-20 CK53 加 */
  radius?: number;
  ring?: number;
};

type Geo = {x: number; y: number; w: number; h: number; r: number; zoom: number; fx: number; fy: number; tx: number; ty: number; frame: number; op: number};

/** 竖版全屏 / 推近时脸落在画面的这个位置（上三分之一偏下、水平居中）：人物是画面核心，头顶留给标题条 */
export const FACE_TO = {x: 540, y: 720};

const PIP = {circle: 300, rectW: 420, rectH: 520, m: 56};

const anchorXY = (a: Anchor, w: number, h: number) => ({
  x: a === 'tl' || a === 'bl' ? PIP.m : W - PIP.m - w,
  y: a === 'tl' || a === 'tr' ? 180 : FRAME.captionTop - 40 - h,
});

const geoOf = (s: Shot, face: SourceFocus = FRAME.focus): Geo => {
  const g = geoBase(s, face);
  return s.radius === undefined && s.ring === undefined ? g : {...g, r: s.radius ?? g.r, frame: s.ring ?? g.frame};
};

const geoBase = (s: Shot, face: SourceFocus = FRAME.focus): Geo => {
  switch (s.mode) {
    case 'full':
      return {x: 0, y: 0, w: W, h: H, r: 0, zoom: s.zoom ?? 1, fx: face.x, fy: face.y, tx: FACE_TO.x, ty: FACE_TO.y, frame: 0, op: 1};
    case 'lift':
      return {x: 0, y: 0, w: W, h: H, r: 0, zoom: s.zoom ?? 1, fx: face.x, fy: face.y, tx: FACE_TO.x, ty: LIFT_FACE_Y, frame: 0, op: 1};
    case 'push':
      return {x: 0, y: 0, w: W, h: H, r: 0, zoom: s.zoom ?? 1.22, fx: face.x, fy: face.y, tx: FACE_TO.x, ty: FACE_TO.y, frame: 0, op: 1};
    case 'circle': {
      const d = s.box?.w ?? PIP.circle;
      const p = s.box ?? {...anchorXY(s.anchor ?? 'tl', d, d), w: d, h: d};
      return {x: p.x, y: p.y, w: d, h: d, r: d / 2, zoom: s.zoom ?? 1.9, fx: face.x, fy: face.y, tx: d / 2, ty: d / 2, frame: 1, op: 1};
    }
    case 'rect': {
      const b = s.box ?? {...anchorXY(s.anchor ?? 'tl', PIP.rectW, PIP.rectH), w: PIP.rectW, h: PIP.rectH};
      return {...b, r: 22, zoom: s.zoom ?? 1.25, fx: face.x, fy: face.y + 40, tx: b.w / 2, ty: b.h / 2, frame: 1, op: 1};
    }
    case 'side': {
      const b = s.box ?? {x: 40, y: 90, w: W - 80, h: 760};
      return {...b, r: 28, zoom: s.zoom ?? 1.0, fx: face.x, fy: face.y + 60, tx: b.w / 2, ty: b.h / 2, frame: 1, op: 1};
    }
    case 'hidden':
    default: {
      const d = PIP.circle;
      const p = anchorXY(s.anchor ?? 'tl', d, d);
      return {x: p.x + d / 2, y: p.y + d / 2, w: 0, h: 0, r: 0, zoom: 1.9, fx: face.x, fy: face.y, tx: 0, ty: 0, frame: 1, op: 0};
    }
  }
};

/** 镜头关键帧 → 当前几何。 */
export const usePresenterGeo = (shots: Shot[], dur = 0.75, options: PresenterFocusOptions = {}): Geo => {
  const t = useSec();
  const sourceT = t + (options.sourceFrom ?? 0);
  const points = options.sourceFocusTrack ?? [];
  const sample = (axis: keyof SourceFocus) => {
    if (points.length === 0) return (options.sourceFocus ?? FRAME.focus)[axis];
    if (points.length === 1) return points[0][axis];
    return interpolate(sourceT, points.map((p) => p.at), points.map((p) => p[axis]), {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  };
  const face = {x: sample('x'), y: sample('y')};
  const geos = shots.map((s) => ({at: s.at, g: geoOf(s, face), dur: s.dur}));
  const pick = (f: keyof Geo) =>
    track(
      t,
      geos.map((x) => ({at: x.at, v: x.g[f], dur: x.dur})),
      dur,
      E.inOut,
      geos[0]?.g[f],
    );
  return {
    x: pick('x'),
    y: pick('y'),
    w: pick('w'),
    h: pick('h'),
    r: pick('r'),
    zoom: pick('zoom'),
    fx: pick('fx'),
    fy: pick('fy'),
    tx: pick('tx'),
    ty: pick('ty'),
    frame: pick('frame'),
    op: pick('op'),
  };
};

/**
 * 口播视频（相对 public/）。from = 从原片第几秒开始。
 * 一个 <Presenter> 只放一个视频实例，镜头变化都在外层做。
 */
export const Presenter: React.FC<{
  shots: Shot[];
  src?: string;
  from?: number;
  muted?: boolean;
  /** 底下垫的东西（B-roll、图形场景）。人物缩小后就露出来。 */
  under?: React.ReactNode;
  /** 盖在人物上方的东西（手持卡、两侧卡）。只在全屏时显示更合理，由调用方控制。 */
  over?: React.ReactNode;
  ring?: string;
  /** 人物窗口边框：classic = 白边红圈（旧）；vi = VI 软塑边框（2026-10-29） */
  rim?: 'classic' | 'vi';
  /** 当前原片人物中心；不传时沿用库 Demo 的默认焦点。 */
  sourceFocus?: SourceFocus;
  /** 当前原片动态人物中心；原片秒，不随 shots/Sequence 清零。 */
  sourceFocusTrack?: SourceFocusKey[];
  /** 原片尺寸：横版 aroll 默认 1920×1080；竖拍传 {w: 1080, h: 1920} */
  native?: {w: number; h: number};
  /** 视频本身没声音时，同步人声单独给（相对 public/），和视频同一个 from */
  audio?: string;
  /** 全屏时的底倍数（没写 zoom 的 full / push 镜头按它算）；竖拍演示原片默认 PORTRAIT_FULL_ZOOM */
  fullZoom?: number;
  /** 人物调色：默认 none，直接使用原片颜色；仅显式指定时调色 */
  grade?: GradeKind;
  gradeStrength?: number;
}> = ({shots, src = PORTRAIT_AROLL.src, from = 0, muted = false, under, over, ring = C.red, rim = 'classic', sourceFocus, sourceFocusTrack, native, audio, fullZoom, grade = 'none', gradeStrength = 1}) => {
  const gid = 'grade' + useId().replace(/:/g, '');
  const {fps} = useVideoConfig();
  const isPortraitDefault = src === PORTRAIT_AROLL.src;
  // 竖版工程：除了横版 aroll，其他原片默认按竖拍 1080×1920 处理
  const nat = native ?? (src === AROLL ? AROLL_NATIVE : PORTRAIT_AROLL.native);
  const voice = audio ?? (isPortraitDefault ? PORTRAIT_AROLL.audio : undefined);
  const focus = sourceFocus ?? (isPortraitDefault ? PORTRAIT_AROLL.focus : src === AROLL ? AROLL_FOCUS : undefined);
  const fz = fullZoom ?? (isPortraitDefault ? PORTRAIT_FULL_ZOOM : 1);
  const zShots = shots.map((x) => (x.zoom != null ? x : x.mode === 'full' || x.mode === 'lift' ? {...x, zoom: fz} : x.mode === 'push' ? {...x, zoom: fz * 1.22} : x));
  const g = usePresenterGeo(zShots, 0.75, {sourceFocus: focus, sourceFocusTrack, sourceFrom: from});
  // 视频缩放：保证铺满窗口，并让焦点（脸）尽量落在窗口中心
  const s = Math.max(g.w / nat.w, g.h / nat.h) * g.zoom;
  const vw = nat.w * s;
  const vh = nat.h * s;
  const left = Math.min(0, Math.max(g.w - vw, g.tx - g.fx * s));
  const top = Math.min(0, Math.max(g.h - vh, g.ty - g.fy * s));
  const pip = g.frame;
  return (
    <AbsoluteFill>
      {under ? <AbsoluteFill>{under}</AbsoluteFill> : null}
      <div
        style={{
          position: 'absolute',
          left: g.x,
          top: g.y,
          width: g.w,
          height: g.h,
          borderRadius: g.r,
          overflow: 'hidden',
          opacity: g.op,
          boxShadow: rim === 'vi' ? viRimShadow(pip) : pip > 0.01 ? `0 0 0 ${5 * pip}px ${rgba(C.cream, 0.95)}, 0 0 0 ${10 * pip}px ${rgba(ring, 0.85 * pip)}, 0 24px 60px rgba(0,0,0,${0.5 * pip})` : undefined,
          background: C.stage,
        }}
      >
        <GradeFilter id={gid} kind={grade} strength={gradeStrength} />
        <div style={{position: 'absolute', left, top, width: vw, height: vh, filter: grade === 'none' ? undefined : `url(#${gid})`}}>
          <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(from * fps)} muted={muted || !!voice} style={{width: '100%', height: '100%'}} />
        </div>
      </div>
      {over ? <AbsoluteFill>{over}</AbsoluteFill> : null}
      {voice && !muted ? <Audio src={staticFile(voice)} trimBefore={Math.round(from * fps) || undefined} /> : null}
    </AbsoluteFill>
  );
};
