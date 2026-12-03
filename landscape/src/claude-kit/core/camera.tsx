// 3D 舞台 + 机位。机位用“看向哪一点”描述：x/y 是画面中心对准的世界坐标，z 是推近距离。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {H, W} from './tokens';
import {E, track, useSec} from './time';

export type CamKey = {
  at: number;
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  dur?: number;
  ease?: (x: number) => number;
};

export type Cam = {x: number; y: number; z: number; rx: number; ry: number; rz: number};

const DEFAULT: Cam = {x: W / 2, y: H / 2, z: 0, rx: 0, ry: 0, rz: 0};

/** 机位关键帧 → 当前机位。未写的字段沿用上一个关键帧。 */
export const useCam = (keys: CamKey[], dur = 1.1): Cam => {
  const t = useSec();
  const out = {...DEFAULT};
  (Object.keys(DEFAULT) as (keyof Cam)[]).forEach((f) => {
    let last = keys.find((k) => k[f] !== undefined)?.[f] as number | undefined;
    const ks = keys.map((k) => {
      if (k[f] !== undefined) last = k[f] as number;
      return {at: k.at, v: (last ?? DEFAULT[f]) as number, dur: k.dur, ease: k.ease};
    });
    out[f] = track(t, ks, dur, E.inOut, ks[0]?.v ?? DEFAULT[f]);
  });
  return out;
};

/** 让画面一直有一点点呼吸感（不是晃动）。 */
export const useDrift = (amp = 1) => {
  const t = useSec();
  return {
    x: Math.sin(t * 0.37) * 6 * amp,
    y: Math.cos(t * 0.29) * 4 * amp,
    ry: Math.sin(t * 0.21) * 0.6 * amp,
    rx: Math.cos(t * 0.17) * 0.4 * amp,
  };
};

export const Stage3D: React.FC<{
  cam: Cam;
  perspective?: number;
  drift?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({cam, perspective = 1900, drift = 1, children, style}) => {
  const d = useDrift(drift);
  const transform = [
    `translateZ(${cam.z}px)`,
    `rotateX(${cam.rx + d.rx}deg)`,
    `rotateY(${cam.ry + d.ry}deg)`,
    `rotateZ(${cam.rz}deg)`,
    `translate(${W / 2 - cam.x + d.x}px, ${H / 2 - cam.y + d.y}px)`,
  ].join(' ');
  return (
    <AbsoluteFill style={{perspective, perspectiveOrigin: '50% 50%', overflow: 'hidden', ...style}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          transformStyle: 'preserve-3d',
          transformOrigin: `${W / 2}px ${H / 2}px`,
          transform,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** 在 3D 舞台里放一块平面：x/y 为左上角，z 为离镜头的远近（正 = 更近）。 */
export const Place: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  scale?: number;
  opacity?: number;
  origin?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({x, y, w, h, z = 0, rx = 0, ry = 0, rz = 0, scale = 1, opacity = 1, origin = '50% 50%', style, children}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      transformStyle: 'preserve-3d',
      transformOrigin: origin,
      transform: `translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`,
      opacity,
      ...style,
    }}
  >
    {children}
  </div>
);
