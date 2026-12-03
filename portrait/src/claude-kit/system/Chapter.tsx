// CK02 章节卡 → 章节签
// 章节卡全屏出现（圆环隧道 + 大标题），停 hold 秒后标题“飞进”左上角，变成跨镜头常驻的章节签。
// 换章时：上一章的 until = 下一章的 at，下一章用 tagOnly 直接换签。
// 竖版：章节签放在平台顶栏下方（y 196），和 CK50 顶部标题条同时用时，标题条 y 改到 300 以下。章节卡大标题按宽度自动缩字号。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, mix, prog, rgba, useSec} from '../core/time';
import {RingTunnel, StageBase} from '../core/backdrop';
import {Rise} from '../core/text';
import {Sheen, fitSize, noiseLayer, tight} from '../core/materials';

export type ChapterProps = {
  index: number;
  zh: string;
  en?: string;
  /** 章节卡上方的小字，默认“第 N 章” */
  kicker?: string;
  at?: number;
  hold?: number;
  until?: number;
  accent?: string;
  /** 只换签，不出章节卡 */
  tagOnly?: boolean;
};

const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const TAG = {x: 56, y: 196, h: 76};

export const ChapterTag: React.FC<{index: number; zh: string; en?: string; reveal: number; out: number; accent: string; t: number}> = ({
  index,
  zh,
  en,
  reveal,
  out,
  accent,
  t,
}) => {
  if (reveal <= 0 || out >= 1) return null;
  const width = 96 + zh.length * 38 + 40;
  return (
    <div
      style={{
        position: 'absolute',
        left: TAG.x - out * 60,
        top: TAG.y,
        height: TAG.h,
        width,
        opacity: 1 - out,
        clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'skewX(-12deg)',
          borderRadius: 10,
          background: `linear-gradient(100deg, ${accent} 0%, ${rgba(accent, 0.92)} 70%, ${rgba(accent, 0.75)} 100%)`,
          boxShadow: `0 12px 30px rgba(0,0,0,0.35), 0 0 0 1.5px ${rgba(C.cream, 0.25)} inset`,
          overflow: 'hidden',
        }}
      >
        {/* 不铺噪点：白字红底本来亮度反差小，噪点会让压缩后字边发糊（2026-10-11） */}
        <Sheen p={((t * 0.18) % 1) * 1.4 - 0.2} color="rgba(255,255,255,0.18)" />
      </div>
      <div style={{position: 'absolute', left: 14, top: 12, display: 'flex', alignItems: 'center', gap: 16}}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 10,
            background: C.yellow,
            color: C.ink,
            fontFamily: F.display,
            fontSize: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: 'skewX(-12deg)',
          }}
        >
          <span style={{transform: 'skewX(12deg)'}}>{String(index).padStart(2, '0')}</span>
        </div>
        <div>
          <div style={{fontFamily: F.display, fontSize: 34, lineHeight: 1, color: C.cream, whiteSpace: 'nowrap', textShadow: '0 1px 0 rgba(60,0,0,0.55), 0 0 6px rgba(60,0,0,0.35)'}}>{tight(zh)}</div>
          {en ? (
            <div style={{marginTop: 5, fontFamily: F.body, fontWeight: 800, fontSize: 15, letterSpacing: '0.18em', color: rgba(C.cream, 0.88), whiteSpace: 'nowrap', textShadow: '0 1px 0 rgba(60,0,0,0.5)'}}>
              {en.toUpperCase()}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export const Chapter: React.FC<ChapterProps> = ({index, zh, en, kicker, at = 0, hold = 1.9, until = Infinity, accent = C.red, tagOnly = false}) => {
  const t = useSec();
  if (t < at) return null;
  const morphAt = tagOnly ? at : at + hold;
  const cardIn = tagOnly ? 0 : prog(t, at, 0.5);
  const morph = tagOnly ? 1 : prog(t, morphAt, 0.75, E.inOut);
  const cardBg = tagOnly ? 0 : cardIn * (1 - prog(t, morphAt, 0.55, E.in));
  const reveal = tagOnly ? prog(t, at, 0.5) : prog(t, morphAt + 0.38, 0.45);
  const out = prog(t, until, 0.4, E.in);
  // 大标题沿弧线飞向左上角并缩小
  const titleScale = mix(1, 0.25, morph);
  const tx = mix(0, TAG.x + 150 - W / 2, morph);
  const ty = mix(0, TAG.y + 34 - H / 2 + 20, morph) - Math.sin(morph * Math.PI) * 40;
  const titleOp = tagOnly ? 0 : cardIn * (1 - prog(t, morphAt + 0.35, 0.3));
  const tunnelPush = 1.35 - 0.35 * cardIn;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {cardBg > 0.001 ? (
        <AbsoluteFill style={{opacity: cardBg}}>
          <StageBase accent={accent} />
          <AbsoluteFill style={{transform: `scale(${tunnelPush + morph * 0.6})`}}>
            <RingTunnel t={t - at} color={accent === C.red ? C.yellow : accent} speed={0.32} />
          </AbsoluteFill>
          <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 55% at 50% 50%, transparent 30%, rgba(0,0,0,0.7) 100%)'}} />
        </AbsoluteFill>
      ) : null}
      {titleOp > 0.001 ? (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: titleOp}}>
          <div style={{transform: `translate(${tx}px, ${ty}px) scale(${titleScale})`, textAlign: 'center'}}>
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, marginBottom: 26, opacity: prog(t, at + 0.15, 0.4)}}>
              <div style={{width: mix(0, 120, prog(t, at + 0.2, 0.6)), height: 2, background: rgba(C.cream, 0.6)}} />
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, letterSpacing: '0.3em', color: C.yellow}}>
                {kicker ?? `第${CN[index] ?? index}章`}
              </div>
              <div style={{width: mix(0, 120, prog(t, at + 0.2, 0.6)), height: 2, background: rgba(C.cream, 0.6)}} />
            </div>
            <div style={{fontFamily: F.display, fontSize: fitSize(zh, W - 120, 150, 72), lineHeight: 1, color: C.cream, textShadow: `0 0 60px ${rgba(accent, 0.55)}`, whiteSpace: 'nowrap'}}>
              <Rise text={tight(zh)} t={t} at={at + 0.12} per={0.06} dur={0.55} />
            </div>
            {en ? (
              <div style={{marginTop: 28, fontFamily: F.body, fontWeight: 700, fontSize: 30, letterSpacing: '0.42em', color: rgba(C.cream, 0.62), opacity: prog(t, at + 0.5, 0.5)}}>
                {en.toUpperCase()}
              </div>
            ) : null}
          </div>
        </AbsoluteFill>
      ) : null}
      <ChapterTag index={index} zh={zh} en={en} reveal={reveal} out={out} accent={accent} t={t} />
    </AbsoluteFill>
  );
};
