// CK44 字标三式（2026-10-18 拆《Agent + Remotion》参考片 0:10–0:12、2:05–2:09、2:11–2:13）
//   blocks  ：一把黑白方块散落在画面里，从右往左一块块飞回原位，每块落定时露出一个字，拼成整个字标（REMOTION 那种）；
//             散落里混着几块不带字的空方块，最后淡掉。
//   ruler   ：大字先是放大、发灰、带模糊，向内收紧落定变清楚；下面一行小字副标，画面底部一条刻度尺，指针往右走。
//   spacing ：字距从很宽收到正常、模糊变清楚；退场时再散开、变糊、淡出（“想象力”“开启有趣的视觉世界”）。
// 用在：片头字标、章节大标题、口号落版。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {clamp01, E, mix, prog, rgba, useSec} from '../core/time';
import {tight} from '../core/materials';

export type TitleForgeProps = {
  text: string;
  /** ruler：第二行大字（第一行用 text）；spacing / blocks 不用 */
  big?: string;
  sub?: string;
  mode?: 'blocks' | 'ruler' | 'spacing';
  theme?: 'light' | 'dark';
  at?: number;
  /** 退场时刻（不给就一直留着） */
  until?: number;
  /** 字号 / 方块边长 */
  size?: number;
  /** 文字中心 y */
  y?: number;
  /** 不画底色 */
  transparent?: boolean;
};

const rng = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const Blocks: React.FC<{text: string; t: number; at: number; size: number; y: number; light: boolean; out: number}> = ({text, t, at, size, y, light, out}) => {
  const chars = Array.from(text);
  const n = chars.length;
  const gap = size * 0.06;
  const total = n * size + (n - 1) * gap;
  const x0 = W / 2 - total / 2;
  const per = 0.16;
  const decoys = 7;
  const ink = light ? '#141210' : C.cream;
  const bg = light ? '#FFFFFF' : C.stage;
  return (
    <>
      {Array.from({length: decoys}, (_, k) => {
        const s0 = at + k * 0.09;
        const p = prog(t, s0, 1.4, E.out);
        const fade = prog(t, at + n * per + 0.2, 0.8, E.in);
        const sx = mix(200, W - 200, rng(k + 40));
        const sy = mix(180, H - 260, rng(k + 80));
        const dx = (rng(k + 20) - 0.5) * 220 * p;
        const dy = (rng(k + 60) - 0.5) * 160 * p;
        const filled = k % 2 === 0;
        return (
          <div
            key={`d${k}`}
            style={{
              position: 'absolute',
              left: sx + dx,
              top: sy + dy,
              width: size * 0.7,
              height: size * 0.7,
              transform: `rotate(${(rng(k) - 0.5) * 90 + p * 40}deg)`,
              background: filled ? ink : 'transparent',
              border: filled ? undefined : `2px solid ${rgba(ink, 0.55)}`,
              opacity: clamp01(p * 3) * (1 - fade) * (1 - out),
            }}
          />
        );
      })}
      {chars.map((ch, i) => {
        const order = n - 1 - i; // 从右往左回位
        const s0 = at + order * per;
        const p = prog(t, s0, 1.1, E.out);
        const sx = mix(160, W - 160, rng(i + 3));
        const sy = mix(160, H - 220, rng(i + 9));
        const x = mix(sx, x0 + i * (size + gap), p);
        const yy = mix(sy, y - size / 2, p);
        const rot = mix((rng(i + 5) - 0.5) * 140, 0, p);
        const sc = mix(0.75, 1, p);
        const inverse = i % 3 !== 1; // 黑底白字为主，夹一两块白底黑字
        const letter = clamp01((p - 0.55) / 0.3);
        const appear = clamp01((t - (at + order * per * 0.4)) / 0.12);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: 'absolute',
                left: x,
                top: yy,
                width: size,
                height: size,
                transform: `rotate(${rot}deg) scale(${sc})`,
                background: inverse ? ink : bg,
                border: inverse ? undefined : `3px solid ${ink}`,
                boxSizing: 'border-box',
                color: inverse ? bg : ink,
                fontFamily: F.display,
                fontSize: size * 0.78,
                lineHeight: `${size}px`,
                textAlign: 'center',
                opacity: appear * (1 - out),
              }}
            >
              <span style={{opacity: letter}}>{ch}</span>
            </div>
            {/* 倒影 */}
            <div
              style={{
                position: 'absolute',
                left: x,
                top: yy + size + 6,
                width: size,
                height: size * 0.5,
                overflow: 'hidden',
                opacity: 0.12 * p * (1 - out),
                transform: `rotate(${rot}deg)`,
              }}
            >
              <div style={{width: size, height: size, background: inverse ? ink : bg, transform: 'scaleY(-1)', WebkitMaskImage: 'linear-gradient(0deg, #000, transparent 50%)'}} />
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

export const TitleForge: React.FC<TitleForgeProps> = ({text, big, sub, mode = 'spacing', theme = 'dark', at = 0, until, size, y = H / 2, transparent = false}) => {
  const t = useSec();
  const light = theme === 'light';
  const out = until != null ? prog(t, until, 0.8, E.in) : 0;
  const ink = light ? '#141210' : C.cream;
  const bg = transparent ? undefined : light ? 'radial-gradient(ellipse at 50% 45%, #FFFFFF 0%, #EEECE8 100%)' : `radial-gradient(ellipse at 50% 45%, ${C.stage2} 0%, #0B0A09 100%)`;

  function lerp(c: string, p: number) {
    // 先发灰、再变成正色
    return p >= 0.999 ? c : `color-mix(in srgb, ${c} ${Math.round(40 + 60 * p)}%, ${light ? '#9A9792' : '#55514C'})`;
  }

  if (mode === 'blocks') {
    return (
      <AbsoluteFill style={{background: bg}}>
        <Blocks text={text} t={t} at={at} size={size ?? 96} y={y} light={light} out={out} />
      </AbsoluteFill>
    );
  }

  if (mode === 'ruler') {
    const s = size ?? 200;
    const p = prog(t, at, 1.6, E.out);
    const p2 = prog(t, at + 0.25, 1.6, E.out);
    const subP = prog(t, at + 0.9, 0.8);
    const ruler = prog(t, at, 0.8);
    const needle = clamp01((t - at) / 4);
    return (
      <AbsoluteFill style={{background: bg}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: y - s * 0.95, textAlign: 'center', opacity: 1 - out}}>
          <div style={{fontFamily: F.display, fontSize: s * 0.42, letterSpacing: '0.08em', color: lerp(ink, p), transform: `scale(${mix(1.25, 1, p)}, ${mix(1.25, 1, p)})`, filter: `blur(${(1 - p) * 10}px)`}}>{tight(text)}</div>
          {big ? (
            <div style={{fontFamily: F.display, fontSize: s, lineHeight: 1, letterSpacing: '0.02em', color: lerp(ink, p2), transform: `scale(${mix(1.35, 1, p2)}, ${mix(1.1, 1, p2)})`, filter: `blur(${(1 - p2) * 14}px)`}}>{tight(big)}</div>
          ) : null}
          {sub ? (
            <div style={{marginTop: s * 0.16, fontFamily: F.body, fontWeight: 600, fontSize: 28, letterSpacing: '0.3em', color: rgba(ink, 0.6), opacity: subP}}>
              — {sub} —
            </div>
          ) : null}
        </div>
        {/* 刻度尺 */}
        <div style={{position: 'absolute', left: W * 0.22, right: W * 0.22, top: H - 150, height: 40, opacity: ruler * 0.8 * (1 - out)}}>
          {Array.from({length: 61}, (_, k) => (
            <div key={k} style={{position: 'absolute', left: `${(k / 60) * 100}%`, bottom: 0, width: 2, height: k % 10 === 0 ? 28 : k % 5 === 0 ? 18 : 10, background: rgba(ink, k % 10 === 0 ? 0.7 : 0.35)}} />
          ))}
          <div style={{position: 'absolute', left: `${needle * 100}%`, bottom: -6, width: 4, height: 44, borderRadius: 2, background: C.red, boxShadow: `0 0 12px ${rgba(C.red, 0.7)}`}} />
        </div>
      </AbsoluteFill>
    );
  }

  // spacing
  const s = size ?? 110;
  const p = prog(t, at, 2.2, E.out);
  const em = mix(1.1, 0.16, p) + out * 0.9;
  return (
    <AbsoluteFill style={{background: bg}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: y - s * 0.6,
          textAlign: 'center',
          fontFamily: F.display,
          fontSize: s,
          lineHeight: 1.2,
          letterSpacing: `${em}em`,
          paddingLeft: `${em}em`,
          color: ink,
          opacity: clamp01(p * 1.6) * (1 - out),
          filter: `blur(${(1 - p) * 16 + out * 18}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
      {sub ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: y + s * 0.75, textAlign: 'center', fontFamily: F.body, fontWeight: 600, fontSize: 30, letterSpacing: '0.32em', color: rgba(ink, 0.6), opacity: prog(t, at + 0.8, 0.9) * (1 - out)}}>{sub}</div>
      ) : null}
    </AbsoluteFill>
  );
};
