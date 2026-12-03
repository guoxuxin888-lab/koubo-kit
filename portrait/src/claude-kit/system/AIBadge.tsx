// CK33 合规角标：AI 生成的画面、示例数据、模拟演示，在右上角挂一个小标（参考 V14“AI 制作”）。
// 比“画面里加一行小字”更醒目，又不抢内容。kind 决定文字和颜色。
import React from 'react';
import {C, F} from '../core/tokens';
import {E, prog, rgba, useSec} from '../core/time';
import {Icon} from '../core/materials';

const KINDS = {
  ai: {text: 'AI 生成画面', icon: 'spark', color: C.yellow},
  sample: {text: '示例数据', icon: 'doc', color: C.cream},
  sim: {text: '模拟演示', icon: 'eye', color: C.teal},
  real: {text: '真实录屏', icon: 'check', color: C.green},
} as const;

export const AIBadge: React.FC<{kind?: keyof typeof KINDS; text?: string; at?: number; until?: number; corner?: 'tr' | 'tl' | 'br'}> = ({
  kind = 'ai',
  text,
  at = 0,
  until = Infinity,
  corner = 'tr',
}) => {
  const t = useSec();
  const p = prog(t, at, 0.4) * (1 - prog(t, until, 0.3, E.in));
  if (p <= 0) return null;
  const k = KINDS[kind];
  // 竖版：顶部角标放在平台顶栏下（y 176），br 放在字幕上方（y 1240）
  const pos: React.CSSProperties = corner === 'tr' ? {right: 40, top: 176} : corner === 'tl' ? {left: 40, top: 176} : {right: 40, top: 1240};
  return (
    <div
      style={{
        position: 'absolute',
        ...pos,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 16px 8px 12px',
        borderRadius: 999,
        background: 'rgba(14,12,10,0.66)',
        backdropFilter: 'blur(8px)',
        border: `1.5px solid ${rgba(k.color, 0.6)}`,
        opacity: p,
        zIndex: 40,
      }}
    >
      <Icon name={k.icon} size={22} color={k.color} stroke={2.4} />
      <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 20, color: C.cream, letterSpacing: '0.06em'}}>{text ?? k.text}</span>
    </div>
  );
};
