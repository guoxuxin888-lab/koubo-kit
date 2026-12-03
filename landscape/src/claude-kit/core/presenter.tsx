// CK01 人物机位：口播画面在“全屏 / 圆窗 / 方窗 / 侧窗 / 推近”之间连续变形。
// 一个视频实例贯穿全程，所以声音不会断；缩小时以脸为中心裁切。
import React from 'react';
import {AbsoluteFill, interpolate, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, FRAME, H, W} from './tokens';
import {E, rgba, track, useSec} from './time';
import {viRimShadow} from './vi';

export const AROLL = 'projects/vibe-oss/aroll.mp4';

export type ShotMode = 'full' | 'push' | 'circle' | 'rect' | 'side' | 'hidden';
export type Anchor = 'tl' | 'tr' | 'bl' | 'br';
/** 当前源人物中心，使用画面 1920×1080 基准坐标（其他尺寸先等比换算）。 */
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
  /** 覆盖窗口圆角 / 边框强度（0 = 不要边框）。2026-10-29 VI 加 */
  radius?: number;
  ring?: number;
};

type Geo = {x: number; y: number; w: number; h: number; r: number; zoom: number; fx: number; fy: number; frame: number; op: number};

const PIP = {circle: 270, rectW: 470, rectH: 300, m: 56};

const anchorXY = (a: Anchor, w: number, h: number) => ({
  x: a === 'tl' || a === 'bl' ? PIP.m : W - PIP.m - w,
  y: a === 'tl' || a === 'tr' ? PIP.m : H - PIP.m - h - 70,
});

const geoOf = (s: Shot, face: SourceFocus = FRAME.focus): Geo => {
  const g = geoBase(s, face);
  return s.radius === undefined && s.ring === undefined ? g : {...g, r: s.radius ?? g.r, frame: s.ring ?? g.frame};
};

const geoBase = (s: Shot, face: SourceFocus = FRAME.focus): Geo => {
  switch (s.mode) {
    case 'full':
      return {x: 0, y: 0, w: W, h: H, r: 0, zoom: s.zoom ?? 1, fx: s.zoom && s.zoom > 1 ? face.x : W / 2, fy: s.zoom && s.zoom > 1 ? face.y : H / 2, frame: 0, op: 1};
    case 'push':
      return {x: 0, y: 0, w: W, h: H, r: 0, zoom: s.zoom ?? 1.22, fx: face.x, fy: face.y, frame: 0, op: 1};
    case 'circle': {
      const d = s.box?.w ?? PIP.circle;
      const p = s.box ?? {...anchorXY(s.anchor ?? 'bl', d, d), w: d, h: d};
      return {x: p.x, y: p.y, w: d, h: d, r: d / 2, zoom: s.zoom ?? 1.9, fx: face.x, fy: face.y, frame: 1, op: 1};
    }
    case 'rect': {
      const b = s.box ?? {...anchorXY(s.anchor ?? 'bl', PIP.rectW, PIP.rectH), w: PIP.rectW, h: PIP.rectH};
      return {...b, r: 22, zoom: s.zoom ?? 1.25, fx: face.x, fy: face.y + 40, frame: 1, op: 1};
    }
    case 'side': {
      const b = s.box ?? {x: 48, y: 64, w: 760, h: H - 128};
      return {...b, r: 28, zoom: s.zoom ?? 1.0, fx: face.x - 20, fy: H / 2, frame: 1, op: 1};
    }
    case 'hidden':
    default: {
      const d = PIP.circle;
      const p = anchorXY(s.anchor ?? 'bl', d, d);
      return {x: p.x + d / 2, y: p.y + d / 2, w: 0, h: 0, r: 0, zoom: 1.9, fx: face.x, fy: face.y, frame: 1, op: 0};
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
}> = ({shots, src = AROLL, from = 0, muted = false, under, over, ring = C.red, rim = 'classic', sourceFocus, sourceFocusTrack}) => {
  const {fps} = useVideoConfig();
  const g = usePresenterGeo(shots, 0.75, {sourceFocus, sourceFocusTrack, sourceFrom: from});
  // 视频缩放：保证铺满窗口，并让焦点（脸）尽量落在窗口中心
  const s = Math.max(g.w / W, g.h / H) * g.zoom;
  const vw = W * s;
  const vh = H * s;
  const left = Math.min(0, Math.max(g.w - vw, g.w / 2 - g.fx * s));
  const top = Math.min(0, Math.max(g.h - vh, g.h / 2 - g.fy * s));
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
        <div style={{position: 'absolute', left, top, width: vw, height: vh}}>
          <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(from * fps)} muted={muted} style={{width: '100%', height: '100%'}} />
        </div>
      </div>
      {over ? <AbsoluteFill>{over}</AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
