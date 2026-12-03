// CK49 胸前花字（竖版专属，2026-10-18）
// 关键词在人物胸前“砸”出来：优设标题黑大字 + 深色描边 + 回弹，微微倾斜，停住以后轻轻呼吸；说完缩小淡出。
// 放在脸和字幕之间（y≈900–1250），不压脸、不和字幕抢。数字可以边出边滚（count）。
// 一句最多一个花字，只给判断、数字、反转这种要记住的词。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {clamp01, E, mix, prog, springAt, SPR, useSec} from '../core/time';
import {countText} from '../core/text';
import {tight} from '../core/materials';

export type Pop = {
  at: number;
  until: number;
  text: string;
  /** 上方一行小字（可选） */
  kicker?: string;
  tone?: 'yellow' | 'white' | 'red';
  size?: number;
  /** 倾斜角度（度），默认左右交替 */
  tilt?: number;
  /** 数字滚动：text 里的 {n} 换成从 from 滚到 to 的数 */
  count?: {to: number; from?: number; decimals?: number};
  /** 中心 y，默认 1080 */
  y?: number;
};

const TONE = {
  yellow: {fill: C.yellow, stroke: '#1A1410'},
  white: {fill: '#FFFFFF', stroke: '#1A1410'},
  red: {fill: '#FF3B2F', stroke: '#FFFFFF'},
} as const;

export const ChestPop: React.FC<{pops: Pop[]}> = ({pops}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {pops.map((p, i) => {
        if (t < p.at || t > p.until + 0.4) return null;
        const s = springAt(t, p.at, fps, SPR.bouncy);
        const out = prog(t, p.until - 0.12, 0.5, E.in);
        const breathe = 1 + 0.012 * Math.sin((t - p.at) * 5);
        const scale = mix(1.9, 1, clamp01(s)) * (s > 0.98 ? breathe : 1) * mix(1, 0.7, out);
        const tone = TONE[p.tone ?? 'yellow'];
        const size = p.size ?? 150;
        const tilt = p.tilt ?? (i % 2 === 0 ? -4 : 3);
        const text = p.count ? p.text.replace('{n}', countText(t, {to: p.count.to, from: p.count.from ?? 0, at: p.at, dur: 0.6, decimals: p.count.decimals ?? 0})) : p.text;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              width: W,
              top: (p.y ?? 1080) - size * 0.62,
              textAlign: 'center',
              transform: `rotate(${tilt}deg) scale(${scale})`,
              transformOrigin: `50% ${size * 0.62}px`,
              opacity: clamp01(s * 3) * (1 - out),
            }}
          >
            {p.kicker ? (
              <div style={{display: 'inline-block', marginBottom: 10, padding: '6px 18px', background: '#1A1410', color: tone.fill, fontFamily: F.body, fontWeight: 900, fontSize: size * 0.24, borderRadius: 8}}>{p.kicker}</div>
            ) : null}
            <div
              style={{
                fontFamily: F.display,
                fontSize: size,
                lineHeight: 1.05,
                letterSpacing: 2,
                color: tone.fill,
                WebkitTextStroke: `${Math.round(size * 0.075)}px ${tone.stroke}`,
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.45))',
                whiteSpace: 'nowrap',
              }}
            >
              {tight(text)}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
