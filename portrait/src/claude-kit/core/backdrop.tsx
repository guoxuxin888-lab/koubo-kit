// CK04 母题底：一期一个视觉母题。所有暗场模板都铺在这层上。
import React, {useMemo} from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, F, H, W} from './tokens';
import {rgba, useSec} from './time';
import {noiseLayer} from './materials';

export type BackdropKind = 'stage' | 'motif' | 'grid' | 'binary' | 'stars' | 'rings' | 'paper' | 'watermark';

export const StageBase: React.FC<{warmth?: number; accent?: string}> = ({warmth = 1, accent = C.red}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 80% 70% at 50% 42%, #2B251F 0%, #17140F 52%, #0A0908 100%)`,
    }}
  >
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle 620px at 12% 8%, ${rgba(accent, 0.16 * warmth)}, transparent 70%), radial-gradient(circle 700px at 92% 96%, ${rgba(C.yellow, 0.1 * warmth)}, transparent 70%)`,
      }}
    />
  </AbsoluteFill>
);

const Vignette: React.FC<{strength?: number}> = ({strength = 0.65}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,${strength}) 100%)`}} />
);

/** 平铺母题：字、符号或短词，斜着慢慢漂。 */
const Motif: React.FC<{glyphs: string[]; t: number; color: string; opacity: number}> = ({glyphs, t, color, opacity}) => {
  const cell = 150;
  const cols = Math.ceil(W / cell) + 3;
  const rows = Math.ceil(H / cell) + 3;
  const shift = (t * 14) % cell;
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: -cell * 1.5 + shift, top: -cell * 1.5 + shift * 0.6, transform: 'rotate(-12deg)', transformOrigin: '50% 50%'}}>
        {Array.from({length: rows}).map((_, r) =>
          Array.from({length: cols}).map((__, c) => {
            const g = glyphs[(r * 7 + c * 3) % glyphs.length];
            return (
              <div
                key={`${r}-${c}`}
                style={{
                  position: 'absolute',
                  left: c * cell + (r % 2) * cell * 0.5,
                  top: r * cell,
                  width: cell,
                  textAlign: 'center',
                  fontFamily: F.display,
                  fontSize: g.length > 2 ? 30 : 46,
                  color,
                  opacity: opacity * (0.55 + 0.45 * random(`m${r}-${c}`)),
                }}
              >
                {g}
              </div>
            );
          }),
        )}
      </div>
    </AbsoluteFill>
  );
};

const DotGrid: React.FC<{t: number; color: string}> = ({t, color}) => (
  <AbsoluteFill
    style={{
      backgroundImage: `radial-gradient(${rgba(color, 0.34)} 1.8px, transparent 2px)`,
      backgroundSize: '44px 44px',
      backgroundPosition: `${(t * 6) % 44}px ${(t * 3) % 44}px`,
      maskImage: 'radial-gradient(ellipse 70% 65% at 50% 50%, black 30%, transparent 100%)',
      WebkitMaskImage: 'radial-gradient(ellipse 70% 65% at 50% 50%, black 30%, transparent 100%)',
    }}
  />
);

/** 0/1 数字流铺在透视地面上，朝镜头流动。 */
const Binary: React.FC<{t: number; color: string}> = ({t, color}) => {
  const cols = useMemo(
    () =>
      Array.from({length: 46}).map((_, i) =>
        Array.from({length: 60})
          .map((__, j) => (random(`b${i}-${j}`) > 0.5 ? '1' : '0'))
          .join('\n'),
      ),
    [],
  );
  return (
    <AbsoluteFill style={{perspective: 900, perspectiveOrigin: '50% 30%', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: -900,
          top: 380,
          width: W + 1800,
          height: 2400,
          transform: 'rotateX(72deg)',
          transformOrigin: '50% 0%',
        }}
      >
        {cols.map((s, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: i * 80,
              top: ((t * (40 + (i % 5) * 9)) % 600) - 600,
              fontFamily: F.mono,
              fontSize: 30,
              lineHeight: '40px',
              whiteSpace: 'pre',
              color,
              opacity: 0.18 + 0.22 * random(`bo${i}`),
            }}
          >
            {s}
          </div>
        ))}
      </div>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, #0B0A08 0%, rgba(11,10,8,0.85) 30%, transparent 60%)'}} />
    </AbsoluteFill>
  );
};

const Stars: React.FC<{t: number; color: string}> = ({t, color}) => (
  <AbsoluteFill>
    {Array.from({length: 230}).map((_, i) => {
      const x = random(`sx${i}`) * W;
      const y = random(`sy${i}`) * H;
      const s = 1 + random(`ss${i}`) * 2.6;
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.8 + random(`st${i}`) * 2) + i));
      const par = 4 + random(`sp${i}`) * 14;
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x - t * par,
            top: y,
            width: s,
            height: s,
            borderRadius: '50%',
            background: color,
            opacity: tw * 0.95,
            boxShadow: s > 2.6 ? `0 0 8px ${color}` : undefined,
          }}
        />
      );
    })}
  </AbsoluteFill>
);

/** 圆环隧道：一圈圈虚线环从中心往外推，交替旋转。章节卡用。 */
export const RingTunnel: React.FC<{t: number; color?: string; speed?: number; cx?: number; cy?: number; intensity?: number}> = ({
  t,
  color = C.yellow,
  speed = 0.22,
  cx = W / 2,
  cy = H / 2,
  intensity = 1,
}) => {
  const n = 9;
  const phase = (t * speed) % 1;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <radialGradient id="rt-fade">
          <stop offset="0%" stopColor="#000" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({length: n}).map((_, i) => {
        const k = i + phase;
        const r = 60 * Math.pow(1.42, k);
        const fade = Math.min(1, k / 1.2) * Math.max(0, 1 - r / 1500);
        const dir = i % 2 === 0 ? 1 : -1;
        return (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={i % 3 === 0 ? color : C.cream}
            strokeOpacity={(i % 3 === 0 ? 0.8 : 0.28) * fade * intensity}
            strokeWidth={i % 3 === 0 ? 3 : 1.5}
            strokeDasharray={i % 2 === 0 ? `${r * 0.5} ${r * 0.18}` : `4 ${10 + i * 2}`}
            transform={`rotate(${dir * t * (18 + i * 4)} ${cx} ${cy})`}
          />
        );
      })}
    </svg>
  );
};

const PaperGround: React.FC = () => (
  <AbsoluteFill style={{background: `linear-gradient(180deg, ${C.cream} 0%, ${C.paper} 100%)`}}>
    <AbsoluteFill
      style={{
        backgroundImage: `linear-gradient(${rgba(C.khaki, 0.16)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.khaki, 0.16)} 1px, transparent 1px)`,
        backgroundSize: '48px 48px',
      }}
    />
    <div style={noiseLayer(0.16)} />
  </AbsoluteFill>
);

const Watermark: React.FC<{text: string; t: number}> = ({text, t}) => (
  <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
    <div
      style={{
        fontFamily: F.display,
        fontSize: 760,
        lineHeight: 1,
        color: 'transparent',
        WebkitTextStroke: `3px ${rgba(C.cream, 0.11)}`,
        transform: `translateX(${Math.sin(t * 0.15) * 30}px) scale(${1 + t * 0.004})`,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  </AbsoluteFill>
);

/**
 * 母题底。kind 选底纹；glyphs 是 motif 的平铺内容（每期换一次，就是这一期的视觉母题）；
 * mark 是 watermark 的水印大字。
 */
export const Backdrop: React.FC<{
  kind?: BackdropKind;
  glyphs?: string[];
  mark?: string;
  accent?: string;
  t0?: number;
}> = ({kind = 'stage', glyphs = ['AI', '¶', '{ }', '提示词', '✎'], mark = 'AI', accent = C.red, t0 = 0}) => {
  const t = useSec() + t0;
  if (kind === 'paper') return <PaperGround />;
  return (
    <AbsoluteFill>
      <StageBase accent={accent} />
      {kind === 'motif' ? <Motif glyphs={glyphs} t={t} color={C.cream} opacity={0.13} /> : null}
      {kind === 'grid' ? <DotGrid t={t} color={C.cream} /> : null}
      {kind === 'binary' ? <Binary t={t} color={C.yellow} /> : null}
      {kind === 'stars' ? <Stars t={t} color={C.cream} /> : null}
      {kind === 'rings' ? <RingTunnel t={t} intensity={0.95} /> : null}
      {kind === 'watermark' ? <Watermark text={mark} t={t} /> : null}
      <div style={noiseLayer(0.09)} />
      <Vignette />
    </AbsoluteFill>
  );
};
