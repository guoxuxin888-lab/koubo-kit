// CK50 顶部标题条（竖版专属，2026-10-18）
// 全程挂在头顶的那句问题 / 判断（竖版常见做法：刷到的人一眼知道这条讲什么，提高停留）。
// 放在平台顶栏下面（y≥180）、脸上面；最多两行，第二行可以有一个黄色重点词；左上角可挂一个小栏目签。
// 片尾或转场时 until 收起。标题文字由调用方给（用作者原话或确认过的标题）。时间单位：秒。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {clamp01, E, mix, prog, useSec} from '../core/time';
import {fitSize, tight} from '../core/materials';

export const TopTitle: React.FC<{
  /** 一到两行（\n 分行） */
  text: string;
  /** 标黄的词（必须是 text 里的原词） */
  mark?: string;
  /** 小栏目签，例如 “普洗精洗投放” */
  tag?: string;
  at?: number;
  until?: number;
  y?: number;
  size?: number;
  /** band：深色半透明底条；plain：只有描边字 */
  look?: 'band' | 'plain';
}> = ({text, mark, tag, at = 0, until, y = 190, size = 76, look = 'plain'}) => {
  const t = useSec();
  const inP = prog(t, at, 0.7, E.out);
  const out = until != null ? prog(t, until, 0.6, E.in) : 0;
  const lines = text.split('\n');
  const fs = Math.min(size, ...lines.map((l) => fitSize(l, W - 140, size, 40)));
  const markP = mark ? prog(t, at + 0.35, 0.6, E.out) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: W,
          top: y,
          textAlign: 'center',
          opacity: clamp01(inP * 1.5) * (1 - out),
          transform: `translateY(${mix(-40, 0, inP) - 30 * out}px)`,
        }}
      >
        {tag ? (
          <div style={{marginBottom: 14}}>
            <span style={{display: 'inline-block', padding: '6px 18px', borderRadius: 999, background: C.red, color: '#fff', fontFamily: F.body, fontWeight: 900, fontSize: 26, letterSpacing: 2}}>{tag}</span>
          </div>
        ) : null}
        <div
          style={{
            display: 'inline-block',
            padding: look === 'band' ? '14px 30px 18px' : 0,
            borderRadius: 18,
            background: look === 'band' ? 'rgba(16,14,12,0.62)' : undefined,
          }}
        >
          {lines.map((l, i) => {
            const parts = mark && l.includes(mark) ? l.split(mark) : [l];
            return (
              <div
                key={i}
                style={{
                  fontFamily: F.display,
                  fontSize: fs,
                  lineHeight: 1.18,
                  letterSpacing: 2,
                  color: '#FFFFFF',
                  WebkitTextStroke: look === 'plain' ? `${Math.round(fs * 0.08)}px #14110E` : undefined,
                  paintOrder: 'stroke fill',
                  filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.45))',
                  whiteSpace: 'nowrap',
                }}
              >
                {parts.length > 1
                  ? parts.map((p, k) => (
                      <React.Fragment key={k}>
                        {tight(p)}
                        {k < parts.length - 1 ? <span style={{color: markP > 0.5 ? C.yellow : '#FFFFFF'}}>{tight(mark!)}</span> : null}
                      </React.Fragment>
                    ))
                  : tight(l)}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
