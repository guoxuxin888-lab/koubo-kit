// 质感：暗色玻璃卡、纸面卡、胶囊签、双语标题、金属数字、扫光、线性图标。
import React from 'react';
import {Img, staticFile} from 'remotion';
import {VI_OBJ} from './vi-icons';
import {C, F, R} from './tokens';
import {clamp01, rgba} from './time';

const NOISE = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`,
)}")`;

export const noiseLayer = (opacity = 0.08): React.CSSProperties => ({
  position: 'absolute',
  inset: 0,
  backgroundImage: NOISE,
  opacity,
  mixBlendMode: 'overlay',
  pointerEvents: 'none',
  borderRadius: 'inherit',
});

type Box = {w?: number | string; h?: number | string; radius?: number; pad?: number | string; style?: React.CSSProperties; children?: React.ReactNode};

/** 暗色玻璃卡。glow 0..1 控制聚焦发光；over = 压在视频上（带背景模糊）。 */
export const Glass: React.FC<Box & {accent?: string; glow?: number; over?: boolean; edge?: boolean}> = ({
  w,
  h,
  radius = R.card,
  pad = 28,
  accent = C.yellow,
  glow = 0,
  over = false,
  edge = true,
  style,
  children,
}) => {
  const g = clamp01(glow);
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        padding: pad,
        boxSizing: 'border-box',
        borderRadius: radius,
        background: over
          ? 'linear-gradient(155deg, rgba(40,36,32,0.70) 0%, rgba(18,16,14,0.74) 100%)'
          : 'linear-gradient(155deg, rgba(50,45,40,0.96) 0%, rgba(26,23,20,0.97) 52%, rgba(17,15,13,0.98) 100%)',
        backdropFilter: over ? 'blur(16px) saturate(1.15)' : undefined,
        border: `1.5px solid ${g > 0.01 ? rgba(accent, 0.35 + 0.55 * g) : C.line}`,
        boxShadow: [
          '0 28px 70px rgba(0,0,0,0.42)',
          'inset 0 1px 0 rgba(255,255,255,0.10)',
          g > 0.01 ? `0 0 ${46 * g}px ${rgba(accent, 0.42 * g)}` : '',
        ]
          .filter(Boolean)
          .join(', '),
        color: C.cream,
        overflow: 'hidden',
        ...style,
      }}
    >
      {edge ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${rgba(accent, 0.0)}, ${rgba(accent, 0.25 + 0.75 * g)} 30%, ${rgba(accent, 0.0)} 90%)`,
          }}
        />
      ) : null}
      <div style={noiseLayer(0.07)} />
      <div style={{position: 'relative', height: '100%'}}>{children}</div>
    </div>
  );
};

/** 纸面卡：文档、图表、表格的底。 */
export const Paper: React.FC<Box & {tone?: 'white' | 'cream'}> = ({w, h, radius = 16, pad = 36, tone = 'white', style, children}) => (
  <div
    style={{
      position: 'relative',
      width: w,
      height: h,
      padding: pad,
      boxSizing: 'border-box',
      borderRadius: radius,
      background: tone === 'white' ? 'linear-gradient(180deg, #FFFFFF 0%, #F8F4EC 100%)' : `linear-gradient(180deg, ${C.cream} 0%, ${C.paper} 100%)`,
      boxShadow: '0 34px 80px rgba(0,0,0,0.48), 0 2px 6px rgba(0,0,0,0.18)',
      color: C.ink,
      overflow: 'hidden',
      ...style,
    }}
  >
    <div style={noiseLayer(0.12)} />
    <div style={{position: 'relative', height: '100%'}}>{children}</div>
  </div>
);

export const Chip: React.FC<{
  children: React.ReactNode;
  bg?: string;
  color?: string;
  size?: number;
  border?: string;
  style?: React.CSSProperties;
}> = ({children, bg = C.yellow, color = C.ink, size = 22, border, style}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: size * 0.35,
      padding: `${size * 0.32}px ${size * 0.75}px`,
      borderRadius: R.chip,
      background: bg,
      color,
      border,
      fontFamily: F.body,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 1.1,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </span>
);

/** 中文大字 + 英文小字。中文用优设标题黑，英文字距拉开。 */
export const Bi: React.FC<{
  zh: React.ReactNode;
  en?: string;
  size?: number;
  color?: string;
  enColor?: string;
  align?: 'left' | 'center' | 'right';
  gap?: number;
  style?: React.CSSProperties;
}> = ({zh, en, size = 56, color = C.cream, enColor, align = 'left', gap, style}) => (
  <div style={{textAlign: align, ...style}}>
    <div style={{fontFamily: F.display, fontSize: size, lineHeight: 1.08, color, letterSpacing: size > 80 ? 2 : 1, whiteSpace: 'pre-line'}}>{typeof zh === "string" ? tight(zh) : zh}</div>
    {en ? (
      <div
        style={{
          marginTop: gap ?? size * 0.16,
          fontFamily: F.body,
          fontWeight: 600,
          fontSize: Math.max(13, size * 0.24),
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: enColor ?? rgba(C.cream, 0.55),
        }}
      >
        {en}
      </div>
    ) : null}
  </div>
);

/** 金属金字（巨数用）。tone: gold / cream / red */
export const metal = (tone: 'gold' | 'cream' | 'red' = 'gold'): React.CSSProperties => ({
  backgroundImage:
    tone === 'gold'
      ? 'linear-gradient(178deg, #FFF8DF 0%, #FFE59A 34%, #E9AE33 58%, #FFE7A6 78%, #C98A1C 100%)'
      : tone === 'red'
        ? 'linear-gradient(178deg, #FFD3C9 0%, #FF6A4D 40%, #E11916 62%, #FF8E73 82%, #A80E0B 100%)'
        : 'linear-gradient(178deg, #FFFFFF 0%, #FFF8EF 45%, #D9CBB8 70%, #FFFDF7 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.45))',
});

/** 扫光：p 从 0 到 1 时，一道斜光从左扫到右。放在 overflow:hidden 的卡片里。 */
export const Sheen: React.FC<{p: number; color?: string; width?: number}> = ({p, color = 'rgba(255,255,255,0.22)', width = 160}) =>
  p <= 0 || p >= 1 ? null : (
    <div
      style={{
        position: 'absolute',
        top: '-20%',
        bottom: '-20%',
        left: `${-30 + p * 160}%`,
        width,
        transform: 'skewX(-18deg)',
        background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        pointerEvents: 'none',
      }}
    />
  );

/** 编号徽章 */
export const Num: React.FC<{n: number | string; size?: number; bg?: string; color?: string; style?: React.CSSProperties}> = ({
  n,
  size = 44,
  bg = C.red,
  color = C.cream,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: bg,
      color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: F.display,
      fontSize: size * 0.58,
      flex: 'none',
      ...style,
    }}
  >
    {n}
  </div>
);

// 线性图标（24 网格）。只画通用符号，不仿制任何品牌标志。
const PATHS: Record<string, string> = {
  check: 'M5 12.5l4.2 4.2L19 7',
  cross: 'M6 6l12 12M18 6L6 18',
  question: 'M9.2 9a3 3 0 1 1 4.6 2.5c-1.1.7-1.8 1.4-1.8 2.7M12 18h.01',
  arrow: 'M4 12h15M13 6l6 6-6 6',
  down: 'M12 4v15M6 13l6 6 6-6',
  up: 'M12 20V5M6 11l6-6 6 6',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4.5v15l12-7.5z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5',
  chat: 'M4 5h16v11H9l-5 4z',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  spark: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
  warn: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  ban: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  pen: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  loop: 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4',
  cursor: 'M5 3l13 7-6 1.6L9.5 18z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
};

export type IconName = keyof typeof PATHS;

export const Icon: React.FC<{name: IconName | string; size?: number; color?: string; stroke?: number; fill?: boolean; style?: React.CSSProperties}> = ({
  name,
  size = 28,
  color = C.cream,
  stroke = 2.2,
  fill = false,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: 'none', ...style}}>
    <path
      d={PATHS[name] ?? PATHS.spark}
      fill={fill ? color : 'none'}
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** 优设标题黑的空格很宽：标题里的空格一律换成细空格。 */
export const tight = (s: string) => s.replace(/ +/g, ' ');

/** 估算一行字的宽度（单位：字号）。中文 ≈1，英文数字 ≈0.62。 */
export const textUnits = (s: string) =>
  Math.max(
    ...s.split('\n').map((line) => Array.from(line).reduce((a, ch) => a + (/[\u0000-ÿ ]/.test(ch) ? (/\s| /.test(ch) ? 0.22 : 0.62) : 1.04), 0)),
  );

/** 让标题在 avail 宽度内放得下的字号。 */
export const fitSize = (s: string, avail: number, max: number, min = 28) => Math.max(min, Math.min(max, Math.floor(avail / Math.max(1, textUnits(tight(s))))));

// ── 写实物件 + 金属卡（2026-10-09 并入：对比中 Codex 版靠这两样赢了 6 组）──

/** 写实透明物件（public/claude-kit/objects，来自 UI/realistic-ai-objects，即梦生成）。 */
export const OBJ = {
  task: 'claude-kit/objects/01-task-clipboard.png',
  manual: 'claude-kit/objects/02-skill-manual.png',
  files: 'claude-kit/objects/03-knowledge-files.png',
  toolbox: 'claude-kit/objects/04-skill-toolbox.png',
  review: 'claude-kit/objects/05-review-manuscript.png',
  laptop: 'claude-kit/objects/06-laptop.png',
  monitor: 'claude-kit/objects/07-monitor.png',
  ssd: 'claude-kit/objects/08-portable-ssd.png',
  brain: 'claude-kit/objects/09-brain-model.png',
  robot: 'claude-kit/objects/10-robot-arm.png',
  gpu: 'claude-kit/objects/11-gpu.png',
  server: 'claude-kit/objects/12-server-rack.png',
  bill: 'claude-kit/objects/13-calculator-bill.png',
  tokens: 'claude-kit/objects/14-counting-tokens.png',
  stopwatch: 'claude-kit/objects/15-stopwatch.png',
  mic: 'claude-kit/objects/16-microphone.png',
  camera: 'claude-kit/objects/17-camera.png',
  clapper: 'claude-kit/objects/18-clapperboard.png',
  headphones: 'claude-kit/objects/19-headphones.png',
  phone: 'claude-kit/objects/20-smartphone.png',
  router: 'claude-kit/objects/21-router.png',
  serviceRobot: 'claude-kit/objects/daily-20261012-service-robot.png',
  networkConnector: 'claude-kit/objects/daily-20261012-network-connector.png',
  usbConnector: 'claude-kit/objects/daily-20261012-usb-connector.png',
  ...VI_OBJ, // VI 3D 图标（2026-10-29），键名 vi-xxx
} as const;
export type ObjName = keyof typeof OBJ;

/** 物件图：silhouette = 剪影（未揭晓），否则带落地阴影。 */
/** maxW：宽物件（相机、耳机）按宽度封顶，等比缩小，不往两侧溢出压字 */
export const ObjImg: React.FC<{name: ObjName; h: number; maxW?: number; silhouette?: number; style?: React.CSSProperties}> = ({name, h, maxW, silhouette = 0, style}) => (
  <Img
    src={staticFile(OBJ[name])}
    style={{
      ...(maxW ? {maxHeight: h, maxWidth: maxW, height: 'auto'} : {height: h}),
      width: 'auto',
      display: 'block',
      filter:
        silhouette > 0.01
          ? `brightness(${1 - silhouette}) contrast(${1 + silhouette}) drop-shadow(0 10px 18px rgba(0,0,0,0.5))`
          : 'drop-shadow(0 18px 22px rgba(0,0,0,0.55)) drop-shadow(0 4px 6px rgba(0,0,0,0.35))',
      opacity: 1 - 0.45 * silhouette,
      ...style,
    }}
  />
);

/** 金属卡：暗枪灰拉丝底 + 内描边 + 角饰；active 0→1 时整张卡变金色（讲到哪张哪张亮）。 */
export const MetalCard: React.FC<{
  w: number | string;
  h: number | string;
  active?: number;
  radius?: number;
  pad?: number | string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({w, h, active = 0, radius = 18, pad = 0, style, children}) => {
  const a = clamp01(active);
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        borderRadius: radius,
        overflow: 'hidden',
        boxSizing: 'border-box',
        boxShadow: `0 26px 50px rgba(0,0,0,0.55), 0 2px 0 rgba(255,255,255,0.12) inset, 0 -2px 0 rgba(0,0,0,0.5) inset${a > 0.01 ? `, 0 0 ${50 * a}px ${rgba(C.yellow, 0.45 * a)}` : ''}`,
        ...style,
      }}
    >
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, #6A655E 0%, #3A3631 38%, #24211E 70%, #34302B 100%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, #FFF0B0 0%, #FFD24A 30%, #E8A923 62%, #F8CF55 100%)', opacity: a}} />
      <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 3px)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 90% 60% at 30% 0%, rgba(255,255,255,0.22), transparent 60%)'}} />
      <div style={{position: 'absolute', inset: 9, borderRadius: Math.max(4, radius - 8), border: `1.5px solid ${a > 0.5 ? 'rgba(90,60,0,0.35)' : 'rgba(255,255,255,0.16)'}`}} />
      {[
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].map(([x, y], i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            [x ? 'right' : 'left']: 5,
            [y ? 'bottom' : 'top']: 5,
            width: 14,
            height: 14,
            borderStyle: 'solid',
            borderColor: a > 0.5 ? 'rgba(90,60,0,0.55)' : 'rgba(255,255,255,0.4)',
            borderWidth: `${y ? 0 : 2}px ${x ? 2 : 0}px ${y ? 2 : 0}px ${x ? 0 : 2}px`,
          }}
        />
      ))}
      <div style={noiseLayer(0.1)} />
      <div style={{position: 'relative', width: '100%', height: '100%', padding: pad, boxSizing: 'border-box'}}>{children}</div>
    </div>
  );
};
