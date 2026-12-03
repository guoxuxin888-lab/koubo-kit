// CK71 顶部步骤导航 + STEP 过场卡（2026-11-08 从两条 AI 教程参考片吸收，见 gallery/analysis/ref-20261108-two-refs）。
// StepNav：右上一排药丸，全程常驻。focus 的那步变黄，mark 的打勾变暗；不占画面，观众一直知道讲到第几步。
// StepCard：换步时的提示。center = 背景虚化 + 居中玻璃卡“STEP 2 / 6 · 第 2 步 · 标题”，数字从上一步滚过来、下划线拉出、一道反光扫过；
//           side = 人物视线方向一行小字“第 2 步”，大标题从左往右擦出来（不挡人，适合真人口播里轻提示）。
// 时间都是相对所在 Sequence 的秒。音效用 stepCardSfx(card, fps)；导航切步的轻点击自己按 focus 时间加 'click'。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, FRAME, TITLE_GRADIENT_STYLE} from '../core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Icon} from '../core/materials';
import type {SfxHit} from '../core/sfx';

export type NavStep = {id: string; zh: string};

export const StepNav: React.FC<{
  steps: NavStep[];
  /** focus = 当前步（变黄）；mark = 讲完（打勾）。不用 show，整排在 appearAt 一起进场 */
  cues: Cue[];
  appearAt?: number;
  /** 收起：之后整排淡出（比如片尾） */
  hideAt?: number;
  /** 'tr' 右上（默认，避开人脸和左上章节签）/ 'tl' 左上 */
  anchor?: 'tr' | 'tl';
  top?: number;
  /** 整体缩放，步骤多时调小 */
  scale?: number;
}> = ({steps, cues, appearAt = 0, hideAt = Infinity, anchor = 'tr', top = 34, scale = 1}) => {
  const t = useSec();
  const snap = useCues(cues, steps.map((s) => s.id));
  const out = prog(t, hideAt, 0.6, E.in);
  if (t < appearAt || out >= 1) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top,
        [anchor === 'tr' ? 'right' : 'left']: 44,
        display: 'flex',
        gap: 10,
        transform: `scale(${scale})`,
        transformOrigin: anchor === 'tr' ? 'top right' : 'top left',
        opacity: 1 - out,
      }}
    >
      {steps.map((s, i) => {
        const order = anchor === 'tr' ? steps.length - 1 - i : i; // 从靠边那头依次进场
        const a = prog(t, appearAt + order * 0.05, 0.5, E.out);
        const sn = snap(s.id);
        const cur = sn.foc;
        const done = sn.mark * (1 - cur);
        const bg = cur > 0.5 ? C.yellow : done > 0.5 ? rgba(C.yellow, 0.13) : 'rgba(22,19,16,0.78)';
        return (
          <div
            key={s.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              height: 38,
              padding: '0 14px 0 6px',
              borderRadius: 999,
              background: bg,
              border: `1.5px solid ${cur > 0.5 ? C.yellow : done > 0.5 ? rgba(C.yellow, 0.6) : rgba(C.cream, 0.16)}`,
              boxShadow: cur > 0.5 ? `0 6px 22px ${rgba(C.yellow, 0.35 * cur)}` : '0 4px 14px rgba(0,0,0,0.35)',
              opacity: a,
              transform: `translateY(${(1 - a) * -14}px) scale(${1 + 0.06 * cur})`,
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: cur > 0.5 ? C.ink : done > 0.5 ? C.yellow : rgba(C.cream, 0.14),
                fontFamily: F.mono,
                fontWeight: 700,
                fontSize: 15,
                color: cur > 0.5 ? C.yellow : rgba(C.cream, 0.7),
              }}
            >
              {done > 0.5 ? <Icon name="check" size={16} color={C.ink} stroke={3.2} /> : i + 1}
            </div>
            <div
              style={{
                fontFamily: F.body,
                fontWeight: 800,
                fontSize: 18,
                whiteSpace: 'nowrap',
                color: cur > 0.5 ? C.ink : done > 0.5 ? C.cream : rgba(C.cream, 0.55),
              }}
            >
              {s.zh}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export type StepCardSpec = {
  at: number;
  /** 收起时间；center 默认 at+1.9（参考片换步卡停 1.6–2 秒），side 默认 at+2.4 */
  until?: number;
  /** 第几步（从 1 起） */
  step: number;
  /** 总步数，center 卡上写“STEP n / N” */
  total: number;
  title: string;
  /** 数字从哪一步滚过来；默认 step-1，0 表示不滚 */
  rollFrom?: number;
  variant?: 'center' | 'side';
  /** side 的左上角位置，默认人物视线方向（FRAME.right） */
  x?: number;
  y?: number;
};

const untilOf = (c: StepCardSpec) => c.until ?? c.at + (c.variant === 'side' ? 2.4 : 1.9);

// “第 n 步”里的数字：从上一步的数字往上滚过来
const RollDigit: React.FC<{from: number; to: number; p: number; size: number}> = ({from, to, p, size}) => {
  const lh = size * 1.12;
  const roll = from > 0 && from !== to;
  return (
    <span style={{display: 'inline-block', height: lh, overflow: 'hidden', verticalAlign: 'bottom', margin: '0 0.12em'}}>
      <span style={{display: 'flex', flexDirection: 'column', transform: `translateY(${roll ? -p * lh : 0}px)`}}>
        {(roll ? [from, to] : [to]).map((n, i) => (
          <span key={i} style={{...TITLE_GRADIENT_STYLE, height: lh, lineHeight: `${lh}px`, fontSize: size}}>
            {n}
          </span>
        ))}
      </span>
    </span>
  );
};

export const StepCard: React.FC<{card: StepCardSpec}> = ({card}) => {
  const t = useSec();
  const {at, step, total, title, variant = 'center'} = card;
  const until = untilOf(card);
  if (t < at - 0.05 || t > until + 0.4) return null;
  const out = prog(t, until, 0.5, E.in);

  if (variant === 'side') {
    const x = card.x ?? FRAME.right.x + 40;
    const y = card.y ?? FRAME.right.y + 200;
    const a = prog(t, at, 0.5, E.out);
    const wipe = prog(t, at + 0.3, 0.9, E.out);
    return (
      <div style={{position: 'absolute', left: x, top: y, opacity: 1 - out}}>
        <div style={{fontFamily: F.display, fontSize: 40, color: C.yellow, opacity: a, transform: `translateY(${(1 - a) * 16}px)`}}>第 {step} 步</div>
        <div
          style={{
            marginTop: 6,
            fontFamily: F.display,
            fontSize: 80,
            lineHeight: 1.05,
            color: C.cream,
            whiteSpace: 'nowrap',
            textShadow: '0 4px 18px rgba(0,0,0,0.45)',
            clipPath: `inset(-20% ${(1 - wipe) * 100}% -20% 0)`,
            transform: `translateX(${(1 - wipe) * -18}px)`,
          }}
        >
          {title}
        </div>
      </div>
    );
  }

  // center：卡片弹入 → 数字滚动 → 下划线拉出 → 反光扫过 → 收起（底下画面的虚化由 StepBlur 包住去做）
  const pop = prog(t, at, 0.5, E.back);
  const roll = prog(t, at + 0.12, 0.35, E.inOut);
  const line = prog(t, at + 0.22, 0.5, E.out);
  const shine = clamp01((t - at - 0.45) / 0.55);
  const from = card.rollFrom ?? step - 1;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            minWidth: 380,
            padding: '26px 56px 30px',
            borderRadius: 22,
            background: 'rgba(30,26,22,0.62)',
            border: `1.5px solid ${rgba(C.cream, 0.16)}`,
            boxShadow: '0 24px 70px rgba(0,0,0,0.45)',
            textAlign: 'center',
            opacity: pop * (1 - out),
            transform: `scale(${0.9 + 0.1 * pop + 0.03 * out})`,
          }}
        >
          <div style={{fontFamily: F.mono, fontWeight: 700, fontSize: 17, letterSpacing: '0.22em', color: rgba(C.cream, 0.6)}}>
            STEP {step} / {total}
          </div>
          <div style={{marginTop: 8, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', fontFamily: F.display, fontSize: 84, lineHeight: 1.12}}>
            <span style={TITLE_GRADIENT_STYLE}>第</span>
            <RollDigit from={from} to={step} p={roll} size={84} />
            <span style={TITLE_GRADIENT_STYLE}>步</span>
          </div>
          <div style={{marginTop: 2, fontFamily: F.display, fontSize: 42, color: C.cream, whiteSpace: 'nowrap'}}>{title}</div>
          <div style={{margin: '14px auto 0', width: 128 * line, height: 4, borderRadius: 2, background: C.yellow}} />
          {/* 反光 */}
          <div
            style={{
              position: 'absolute',
              top: -40,
              bottom: -40,
              width: 120,
              left: `${-40 + 150 * shine}%`,
              transform: 'skewX(-22deg)',
              background: 'linear-gradient(90deg, transparent, rgba(255,250,235,0.16), transparent)',
              opacity: shine > 0 && shine < 1 ? 1 : 0,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** center 卡出现时底下画面要虚化多少（0–1）。CSS backdrop-filter 在渲染里会出怪色块，所以直接模糊底下那层。 */
export const stepBlurAmount = (cards: StepCardSpec[], t: number) =>
  cards
    .filter((c) => (c.variant ?? 'center') === 'center')
    .reduce((m, c) => Math.max(m, Math.min(prog(t, c.at, 0.4, E.out), 1 - prog(t, untilOf(c), 0.5, E.in))), 0);

/** 把人物 / 录屏那层包在里面：center 卡出现时一起虚化、压暗（略放大，藏住模糊后的黑边） */
export const StepBlur: React.FC<{cards: StepCardSpec[]; children: React.ReactNode}> = ({cards, children}) => {
  const b = stepBlurAmount(cards, useSec());
  return (
    <AbsoluteFill style={b > 0.001 ? {filter: `blur(${18 * b}px) brightness(${1 - 0.3 * b})`, transform: `scale(${1 + 0.05 * b})`} : undefined}>
      {children}
    </AbsoluteFill>
  );
};

/** 一组过场卡（时间不重叠） */
export const StepCards: React.FC<{cards: StepCardSpec[]}> = ({cards}) => (
  <>
    {cards.map((c, i) => (
      <StepCard key={i} card={c} />
    ))}
  </>
);

/** 过场卡音效：center = 虚化起来的风声 + 反光的一点闪；side = 短甩 + 擦出时的轻触 */
export const stepCardSfx = (c: StepCardSpec, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  return c.variant === 'side'
    ? [
        {at: f(c.at), name: 'whoosh-fast', volume: 0.22},
        {at: f(c.at + 0.3), name: 'touch'},
      ]
    : [
        {at: f(c.at), name: 'whoosh-soft'},
        {at: f(c.at + 0.5), name: 'sparkle', volume: 0.14},
      ];
};

/** 导航切步：每次 focus 一个点击（和过场卡同时出现时，传 skipNear 里那些秒，避开叠声） */
export const stepNavSfx = (cues: Cue[], fps: number, skipNear: number[] = []): SfxHit[] =>
  cues
    .filter((c) => c.focus != null && !skipNear.some((s) => Math.abs(s - c.at) < 0.4))
    .map((c) => ({at: Math.round(c.at * fps), name: 'click' as const}));
