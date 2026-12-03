// CK37 马克笔划重点：把一句原话放上屏幕，口播念到哪几个字，马克笔就从左往右刷哪几个字。
// 从 CK11 DocFocus 的 marks 抽出来单独成模板（2026-10-11 作者要求入库），任何组件里的文字都能用 MarkedText 刷。
// 口播信号：念原稿 / 逐字稿 / 聊天记录 / 评论 / 条款 / 新闻原句时，强调其中一个词组。
// 规矩：一段最多刷 1–2 处、每处 ≤ 12 字左右；没念到的字不刷；同屏只一处黄（当前重点）。
// 刷的词组不拆行；渲染器不支持 text-wrap，末尾单字掉行要靠 w / size 调，出静帧检查。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {clamp01, E, prog, rgba, useSec} from '../core/time';
import {tight} from '../core/materials';

export type TextMark = {
  /** 念到这个词的时刻（秒，来自 cue-plan） */
  at: number;
  phrase: string;
  /** 同一句里出现多次时，刷第几次（从 0 数） */
  nth?: number;
  /** 默认活力黄；表达负面可传红色 */
  color?: string;
};

/**
 * 行内马克笔：在任意文字里刷出几个词组。
 * tone 'light'（默认，纸面和深色底都用）：下半截半透明底色，像荧光笔；深色底上浅色字照样清楚（2026-10-11 作者看渲染定的）。
 * tone 'dark'（可选）：字变黄 + 底部一道黄线刷过，画面已经很满、不想再加色块时用。
 */
export const MarkedText: React.FC<{text: string; marks: TextMark[]; tone?: 'light' | 'dark'; dur?: number; /** 马克笔底色不透明度 */ alpha?: number}> = ({text, marks, tone = 'light', dur = 0.55, alpha = 0.85}) => {
  const t = useSec();
  type Hit = {i: number; len: number; m: TextMark};
  const hits: Hit[] = [];
  marks.forEach((m) => {
    let i = -1;
    for (let k = 0; k <= (m.nth ?? 0); k++) i = text.indexOf(m.phrase, i + 1);
    if (i >= 0) hits.push({i, len: m.phrase.length, m});
  });
  hits.sort((a, b) => a.i - b.i);
  const out: React.ReactNode[] = [];
  let cur = 0;
  hits.forEach((h, k) => {
    if (h.i < cur) return;
    out.push(text.slice(cur, h.i));
    const p = clamp01(prog(t, h.m.at, dur, E.inOut));
    const color = h.m.color ?? C.yellow;
    out.push(
      tone === 'light' ? (
        <span
          key={k}
          style={{
            backgroundImage: `linear-gradient(${rgba(color, alpha)}, ${rgba(color, alpha)})`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: '0 88%',
            backgroundSize: `${p * 100}% 46%`,
            padding: '0 2px',
            whiteSpace: 'nowrap', // 刷的词组不拆行
          }}
        >
          {text.slice(h.i, h.i + h.len)}
        </span>
      ) : (
        <span
          key={k}
          style={{
            color: p > 0.15 ? color : undefined,
            backgroundImage: `linear-gradient(${color}, ${color})`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: '0 100%',
            backgroundSize: `${p * 100}% 0.12em`,
            paddingBottom: '0.08em',
            whiteSpace: 'nowrap',
          }}
        >
          {text.slice(h.i, h.i + h.len)}
        </span>
      ),
    );
    cur = h.i + h.len;
  });
  out.push(text.slice(cur));
  return <>{out}</>;
};

/**
 * 一句原话上屏 + 马克笔划重点。
 * card 'paper'：纸面（念原稿、逐字稿、条款）；'glass'：深色玻璃，压在口播画面一侧；'none'：只有字（压在深色场景上）。
 */
export const MarkLine: React.FC<{
  text: string;
  marks: TextMark[];
  /** 左上小签：原话出处类型，如“对标逐字稿 · 原句” */
  kicker?: string;
  /** 底部出处，写清来源 */
  source?: string;
  card?: 'paper' | 'glass' | 'none';
  x?: number;
  y?: number;
  w?: number;
  size?: number;
  enterAt?: number;
  until?: number;
  /** 刷法：highlighter 马克笔（下半截底色）/ line 字变黄 + 底线；默认都用马克笔 */
  mark?: 'highlighter' | 'line';
  /** 马克笔底色不透明度 */
  markAlpha?: number;
}> = ({text, marks, kicker, source, card = 'paper', x, y = 330, w = 1240, size = 54, enterAt = 0, until = Infinity, mark = 'highlighter', markAlpha}) => {
  const t = useSec();
  const inP = prog(t, enterAt, 0.5, E.out);
  const outP = prog(t, until, 0.35, E.in);
  if (inP <= 0 || outP >= 1) return null;
  const light = card === 'paper';
  const left = x ?? (W - w) / 2;
  const bg =
    card === 'paper'
      ? {background: C.paper, boxShadow: '0 40px 100px rgba(0,0,0,0.55)'}
      : card === 'glass'
        ? {background: rgba(C.stage, 0.82), backdropFilter: 'blur(14px)', border: `1.5px solid ${rgba(C.cream, 0.14)}`, boxShadow: '0 30px 80px rgba(0,0,0,0.5)'}
        : {};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left,
          top: y,
          width: w,
          boxSizing: 'border-box',
          padding: card === 'none' ? 0 : '44px 56px 48px',
          borderRadius: 18,
          opacity: inP * (1 - outP),
          transform: `translateY(${(1 - inP) * 30 + outP * 20}px) rotate(${card === 'paper' ? -1 : 0}deg)`,
          ...bg,
        }}
      >
        {kicker ? (
          <span style={{display: 'inline-block', marginBottom: 22, padding: '5px 14px', borderRadius: 8, background: light ? C.ink : rgba(C.cream, 0.12), color: C.yellow, fontFamily: F.body, fontWeight: 800, fontSize: 22}}>
            {kicker}
          </span>
        ) : null}
        <div
          style={{
            fontFamily: F.body,
            fontWeight: 600,
            fontSize: size,
            lineHeight: 1.6,
            color: light ? C.ink : C.cream,
            textShadow: card === 'none' ? '0 4px 18px rgba(0,0,0,0.6)' : undefined,
          }}
        >
          <MarkedText text={tight(text)} marks={marks.map((m) => ({...m, phrase: tight(m.phrase)}))} tone={mark === 'highlighter' ? 'light' : 'dark'} alpha={markAlpha ?? 0.85} />
        </div>
        {source ? <div style={{marginTop: 20, fontFamily: F.body, fontSize: 19, color: light ? rgba(C.ink, 0.5) : rgba(C.cream, 0.55)}}>{source}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
