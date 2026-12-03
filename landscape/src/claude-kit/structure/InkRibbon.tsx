// CK66 水带 + 墨线游动物：把一条长纹理（原作水纹、笔触）沿曲线弯过去，纹理一直往前流；InkSwimmer 让小物沿曲线游，头用抠图，尾巴是会摆的细线。
// 《齐白石三幅画》2026-11-01 入库。纸上 multiply 用墨色纹理；有色底上用浅色纹理 + body 透明水身，不要做成一条纸带。
import React from 'react';
import {Img} from 'remotion';
import {clamp01, E} from '../core/time';

export type RibbonPt = [number, number];
export type RibbonBez = [RibbonPt, RibbonPt, RibbonPt, RibbonPt];
export const ribbonBez = (P: RibbonBez, u: number): RibbonPt => {
  const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
  return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
};
/** 把若干段曲线取样成等间距的点 */
const sample = (path: RibbonBez[], step: number) => {
  const raw: RibbonPt[] = [];
  path.forEach((b) => { for (let i = 0; i <= 120; i++) raw.push(ribbonBez(b, i / 120)); });
  const out: {x: number; y: number; ang: number; s: number}[] = [];
  let s = 0, next = 0;
  for (let i = 1; i < raw.length; i++) {
    const dx = raw[i][0] - raw[i - 1][0], dy = raw[i][1] - raw[i - 1][1], d = Math.hypot(dx, dy);
    if (d === 0) continue;
    while (s + d >= next) {
      const q = (next - s) / d;
      out.push({x: raw[i - 1][0] + dx * q, y: raw[i - 1][1] + dy * q, ang: Math.atan2(dy, dx), s: next});
      next += step;
    }
    s += d;
  }
  return {pts: out, len: s};
};
const dOf = (path: RibbonBez[]) => `M${path[0][0].join(' ')} ` + path.map((b) => `C${b[1].join(' ')} ${b[2].join(' ')} ${b[3].join(' ')}`).join(' ');
const STEP = 8;

export const InkRibbon: React.FC<{
  id: string;
  path: RibbonBez[];
  t: number;
  /** 0→1 流到哪 */
  reveal: number;
  width: number;
  widthEnd?: number;
  /** 横向长条纹理，线条沿 x 方向 */
  texture: string;
  texW: number;
  texH: number;
  multiply?: boolean;
  /** 透明水身颜色，不传就没有 */
  body?: string;
  bodyAlpha?: number;
  speed?: number;
  a?: number;
  texScale?: number;
}> = ({id, path, t, reveal, width, widthEnd = width, texture, texW, texH, multiply, body, bodyAlpha = 0.34, speed = 190, a = 1, texScale}) => {
  const {pts, len} = sample(path, STEP);
  const k = texScale ?? width / texH;
  const front = reveal * (len + 60);
  const off = t * speed;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: a, mixBlendMode: multiply ? 'multiply' : undefined}}>
      {body && (
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            {/* 用绝对坐标：直线的 bbox 高度为 0，默认的滤镜区域会让水身消失 */}
            <filter id={`b${id}`} filterUnits="userSpaceOnUse" x={-200} y={-200} width={2400} height={1500}><feGaussianBlur stdDeviation={5} /></filter>
          </defs>
          <path d={dOf(path)} fill="none" stroke={body} strokeOpacity={bodyAlpha} strokeWidth={width * 0.8} strokeLinecap="round" strokeDasharray={len + 200} strokeDashoffset={(len + 200) * (1 - reveal)} filter={`url(#b${id})`} />
        </svg>
      )}
      {pts.map((p) => {
        if (p.s > front) return null;
        const u = p.s / len;
        const scaleY = (width + (widthEnd - width) * u) / width;
        const tip = clamp01((front - p.s) / 60);
        return (
          <div key={p.s} style={{position: 'absolute', left: p.x - STEP / 2, top: p.y - width / 2, width: STEP + 1, height: width, opacity: tip, transform: `rotate(${p.ang}rad) scaleY(${scaleY})`, backgroundImage: `url(${texture})`, backgroundSize: `${texW * k}px ${texH * k}px`, backgroundPosition: `${off - p.s}px ${(width - texH * k) / 2}px`, WebkitMaskImage: 'linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent)'}} />
        );
      })}
    </div>
  );
};

/** segs：[开始秒, 结束秒, 曲线]，有多段时最后一段是快速拐走。头图 130×130，头朝右，头心在 (headX,63) */
export const InkSwimmer: React.FC<{t: number; src: string; headX: number; segs: [number, number, RibbonBez][]; s0: number; s1: number; grow?: number; a?: number; phase: number; color?: string}> = ({t, src, headX, segs, s0, s1, grow = 0.6, a = 1, phase, color = '#2A2725'}) => {
  if (t < segs[0][0]) return null;
  let seg = segs[0];
  for (const c of segs) if (t >= c[0]) seg = c;
  const dur = seg[1] - seg[0];
  const lin = clamp01((t - seg[0]) / dur);
  const last = seg === segs[segs.length - 1] && segs.length > 1;
  const u = last ? E.out(lin) : E.inOut(lin);
  const [x, y] = ribbonBez(seg[2], u);
  const [xa, ya] = ribbonBez(seg[2], Math.max(0, u - 0.03));
  const [xb, yb] = ribbonBez(seg[2], Math.min(1, u + 0.03));
  const ang = (Math.atan2(yb - ya, xb - xa) * 180) / Math.PI;
  const g = clamp01((t - segs[0][0]) / grow);
  const s = s0 + (s1 - s0) * g;
  const fast = last ? 24 : 15;
  const N = 18, TL = 62;
  const pts = Array.from({length: N + 1}, (_, i) => {
    const q = i / N;
    return [headX - 30 - q * TL, 63 + 9 * Math.pow(q, 1.2) * Math.sin(t * fast + phase - q * 5.5)] as RibbonPt;
  });
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, opacity: a, transform: `rotate(${ang}deg) scale(${s})`}}>
      <div style={{position: 'absolute', left: -headX, top: -63, width: 130, height: 130}}>
        <svg width={130} height={130} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {pts.slice(1).map((p, i) => <line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={p[0]} y2={p[1]} stroke={color} strokeWidth={Math.max(0.9, 7.5 * Math.pow(1 - i / N, 1.5))} strokeLinecap="round" />)}
        </svg>
        <Img src={src} style={{position: 'absolute', inset: 0, width: 130, height: 130, WebkitMaskImage: `linear-gradient(90deg,transparent ${headX - 34}px,#000 ${headX - 26}px)`}} />
      </div>
    </div>
  );
};
