// CK40 线稿描画上色（2026-10-18 拆《Agent + Remotion》参考片 0:47–0:54、1:48–1:50）
// 白纸上一支铅笔来回描，线稿跟着笔尖一块块出现；描完以后，彩色版从一个点晕开盖上来（线稿 → 实拍/上色）。
// 两种用法：
//   ① 图片：line（线稿 PNG）+ color（同尺寸彩图）。铅笔走的路线默认是自上而下的排线，也可以用 strokes 自己画。
//   ② 简笔画：doodles 给几条折线，铅笔一笔一笔画出来（不需要图片）。
// 用在：讲“当年那件事”、人物出场、门店场景还原。时间单位：秒（相对所在 Sequence）。描画时长不乘 PACE，要让人看清在画。
import React, {useId} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, H, W} from '../core/tokens';
import {clamp01, E, mix, prog, useSec} from '../core/time';
import {noiseLayer} from '../core/materials';

type Pt = [number, number];

export type Doodle = {
  /** 折线点（坐标系 = doodleBox） */
  pts: Pt[];
  color?: string;
  width?: number;
};

export type SketchRevealProps = {
  /** 线稿图（public 路径） */
  line?: string;
  /** 彩色版（同尺寸），描完以后晕开 */
  color?: string;
  /** 画面里的显示框（中心 + 宽高） */
  x?: number;
  y?: number;
  w: number;
  h: number;
  /** 铅笔路线（0–1 归一化坐标，多段）；不给就自动排线 */
  strokes?: Pt[][];
  /** 自动排线的行数 */
  rows?: number;
  drawAt?: number;
  drawDur?: number;
  colorAt?: number;
  colorDur?: number;
  /** 上色从哪一点晕开（0–1） */
  colorFrom?: Pt;
  /** 简笔画模式 */
  doodles?: Doodle[];
  doodleBox?: [number, number];
  pencil?: boolean;
  /** 纸面底（不叠在别的画面上时） */
  paper?: boolean;
};

const lenOf = (pts: Pt[]) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

const pointAt = (pts: Pt[], d: number): {p: Pt; ang: number} => {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + s >= d || i === pts.length - 1) {
      const u = s > 0 ? clamp01((d - acc) / s) : 0;
      return {p: [mix(pts[i - 1][0], pts[i][0], u), mix(pts[i - 1][1], pts[i][1], u)], ang: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])};
    }
    acc += s;
  }
  return {p: pts[0] ?? [0, 0], ang: 0};
};

/** 自动排线：自上而下、左右来回，带一点抖动（固定种子，逐帧一致） */
const autoScribble = (rows: number): Pt[][] => {
  const pts: Pt[] = [];
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) / rows;
    const dir = r % 2 === 0;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const x = dir ? mix(-0.02, 1.02, u) : mix(1.02, -0.02, u);
      pts.push([x, y + Math.sin(r * 2.1 + k * 1.7) * (0.35 / rows)]);
    }
  }
  return [pts];
};

/** 铅笔：笔尖在 (0,0)，笔身朝右上方 */
const Pencil: React.FC<{x: number; y: number; wob: number}> = ({x, y, wob}) => (
  <g transform={`translate(${x},${y}) rotate(${-38 + wob})`}>
    <path d="M0,0 L34,-11 L34,11 Z" fill="#E9C9A0" />
    <path d="M0,0 L11,-3.6 L11,3.6 Z" fill="#2A2724" />
    <rect x={34} y={-11} width={250} height={22} fill="#2E4A44" />
    <rect x={34} y={-11} width={250} height={7} fill="#3D5F57" />
    <rect x={284} y={-12} width={26} height={24} fill="#B9B4AA" />
    <rect x={310} y={-11} width={30} height={22} rx={6} fill="#E89A9A" />
  </g>
);

export const SketchReveal: React.FC<SketchRevealProps> = ({
  line,
  color,
  x = W / 2,
  y = H / 2,
  w,
  h,
  strokes,
  rows = 9,
  drawAt = 0.2,
  drawDur = 2.4,
  colorAt,
  colorDur = 0.9,
  colorFrom = [0.5, 0.35],
  doodles,
  doodleBox,
  pencil = true,
  paper = true,
}) => {
  const t = useSec();
  const id = useId().replace(/:/g, '');
  const left = x - w / 2;
  const top = y - h / 2;

  // 统一成画面像素坐标的笔画
  const box = doodleBox ?? [1, 1];
  const toPx = (p: Pt): Pt => (doodles ? [(p[0] / box[0]) * w, (p[1] / box[1]) * h] : [p[0] * w, p[1] * h]);
  const paths: {pts: Pt[]; color: string; width: number}[] = doodles
    ? doodles.map((d) => ({pts: d.pts.map(toPx), color: d.color ?? '#2A2724', width: d.width ?? 5}))
    : (strokes ?? autoScribble(rows)).map((s) => ({pts: s.map(toPx), color: '#fff', width: (h / rows) * 1.7}));
  const lens = paths.map((p) => lenOf(p.pts));
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  const p = E.inOut(clamp01((t - drawAt) / drawDur));
  const drawn = p * total;

  // 笔尖位置：落在当前正在画的那一段
  let acc = 0;
  let tip: Pt = paths[0]?.pts[0] ?? [0, 0];
  paths.forEach((pa, i) => {
    if (drawn >= acc && drawn <= acc + lens[i]) tip = pointAt(pa.pts, drawn - acc).p;
    acc += lens[i];
  });
  if (drawn >= total && paths.length) tip = paths[paths.length - 1].pts[paths[paths.length - 1].pts.length - 1];

  const pencilIn = prog(t, drawAt - 0.5, 0.6);
  const pencilOut = prog(t, drawAt + drawDur, 0.7, E.in);
  const pencilA = pencilIn * (1 - pencilOut);
  const lift = mix(0, -260, pencilOut) + mix(-220, 0, pencilIn);
  const wob = Math.sin(t * 23) * 2.5;

  const colorP = colorAt != null ? E.inOut(clamp01((t - colorAt) / colorDur)) : 0;
  const radius = colorP * Math.hypot(w, h) * 1.15;

  // 每段画到哪：dasharray = 段长
  let used = 0;
  const segDraw = lens.map((L) => {
    const v = clamp01((drawn - used) / Math.max(L, 1e-6)) * L;
    used += L;
    return v;
  });

  return (
    <AbsoluteFill style={{background: paper ? 'radial-gradient(ellipse at 50% 45%, #FFFFFF 0%, #F1EFEA 100%)' : undefined}}>
      {paper ? <div style={noiseLayer(0.06)} /> : null}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <defs>
          {!doodles ? (
            <mask id={`m${id}`} maskUnits="userSpaceOnUse" x={left} y={top} width={w} height={h}>
              <rect x={left} y={top} width={w} height={h} fill="#000" />
              {paths.map((pa, i) => (
                <polyline
                  key={i}
                  transform={`translate(${left},${top})`}
                  points={pa.pts.map((q) => q.join(',')).join(' ')}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={pa.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={`${lens[i]} ${lens[i] + 10}`}
                  strokeDashoffset={lens[i] - segDraw[i]}
                />
              ))}
            </mask>
          ) : null}
        </defs>
        {line && !doodles ? <image href={staticFile(line)} x={left} y={top} width={w} height={h} mask={`url(#m${id})`} preserveAspectRatio="xMidYMid meet" /> : null}
        {doodles
          ? paths.map((pa, i) => (
              <polyline
                key={i}
                transform={`translate(${left},${top})`}
                points={pa.pts.map((q) => q.join(',')).join(' ')}
                fill="none"
                stroke={pa.color}
                strokeWidth={pa.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${lens[i]} ${lens[i] + 10}`}
                strokeDashoffset={lens[i] - segDraw[i]}
              />
            ))
          : null}
      </svg>
      {color && colorP > 0 ? (
        <Img
          src={staticFile(color)}
          style={{
            position: 'absolute',
            left,
            top,
            width: w,
            height: h,
            objectFit: 'contain',
            WebkitMaskImage: `radial-gradient(circle ${radius}px at ${colorFrom[0] * w}px ${colorFrom[1] * h}px, #000 70%, transparent 100%)`,
            maskImage: `radial-gradient(circle ${radius}px at ${colorFrom[0] * w}px ${colorFrom[1] * h}px, #000 70%, transparent 100%)`,
          }}
        />
      ) : null}
      {pencil && pencilA > 0.001 ? (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: pencilA, filter: 'drop-shadow(-14px 22px 14px rgba(0,0,0,0.22))'}}>
          <Pencil x={left + tip[0] - lift * 0.6} y={top + tip[1] + lift} wob={wob} />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};
