// CK30 流向列表：每行“谁 → 去哪”，未揭晓的那一端是灰色剪影 + ???，讲到哪行揭晓哪行。
// 参考 V14 人才流向（王炳宣 → 腾讯…）：三行深色卡，箭头是渐变虚线，揭晓 0.2s 交叉淡化。
// cue：show = 行出现（右端剪影）；mark = 揭晓右端；focus = 当前行高亮。
// 竖版：整组水平居中，默认从 y 520 开始往下排。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {prog, rgba, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Bi, Icon, IconName, tight, fitSize} from '../core/materials';

export type FlowEnd = {zh: string; sub?: string; icon?: IconName; color?: string};
export type FlowRow = {id: string; from: FlowEnd; to: FlowEnd};

const End: React.FC<{e: FlowEnd; hidden: number; w: number; accent: string}> = ({e, hidden, w, accent}) => (
  <div style={{position: 'relative', width: w, height: 120}}>
    {/* 剪影面 */}
    <div style={{position: 'absolute', inset: 0, borderRadius: 18, background: 'rgba(36,33,29,0.95)', border: `2px dashed ${rgba(C.cream, 0.25)}`, display: 'flex', alignItems: 'center', gap: 20, padding: '0 24px', opacity: hidden}}>
      <div style={{width: 76, height: 76, borderRadius: 38, background: rgba(C.cream, 0.08), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon name="user" size={46} color={rgba(C.cream, 0.35)} />
      </div>
      <div style={{fontFamily: F.display, fontSize: 46, letterSpacing: 8, color: rgba(C.cream, 0.4)}}>???</div>
    </div>
    {/* 揭晓面 */}
    <div
      style={{
        position: 'absolute',
        inset: 0,
        borderRadius: 18,
        background: `linear-gradient(120deg, ${rgba(e.color ?? accent, 0.35)}, rgba(26,23,20,0.96) 55%)`,
        border: `1.5px solid ${rgba(e.color ?? accent, 0.7)}`,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        padding: '0 24px',
        opacity: 1 - hidden,
        filter: hidden > 0.02 ? `blur(${hidden * 6}px)` : undefined,
      }}
    >
      <div style={{width: 76, height: 76, borderRadius: 38, flex: 'none', background: rgba(e.color ?? accent, 0.25), border: `2px solid ${e.color ?? accent}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon name={e.icon ?? 'spark'} size={42} color={C.cream} />
      </div>
      <div style={{minWidth: 0}}>
        <div style={{fontFamily: F.display, fontSize: fitSize(e.zh, w - 150, 44, 24), color: C.cream, whiteSpace: 'nowrap'}}>{tight(e.zh)}</div>
        {e.sub ? <div style={{marginTop: 4, fontFamily: F.body, fontSize: 20, color: rgba(C.cream, 0.6), whiteSpace: 'nowrap'}}>{e.sub}</div> : null}
      </div>
    </div>
  </div>
);

export const FlowList: React.FC<{
  rows: FlowRow[];
  cues: Cue[];
  title?: {zh: string; en?: string};
  x?: number;
  y?: number;
  backdrop?: BackdropKind | null;
  accent?: string;
}> = ({rows, cues, title, x = (W - 880) / 2, y = 520, backdrop = 'stage', accent = C.yellow}) => {
  const t = useSec();
  const snap = useCues(
    cues,
    rows.map((r) => r.id),
  );
  const fw = 380;
  const tw = 380;
  const gap = 120;
  return (
    <AbsoluteFill>
      {backdrop ? <Backdrop kind={backdrop} /> : null}
      {title ? (
        <div style={{position: 'absolute', left: x, top: y - 130}}>
          <Bi zh={title.zh} en={title.en} size={60} />
        </div>
      ) : null}
      {rows.map((r, i) => {
        const s = snap(r.id);
        if (s.vis < 0.001) return null;
        const hidden = 1 - prog(t, s.markedAt, 0.4);
        const top = y + i * 150;
        const arrowP = prog(t, s.shownAt + 0.1, 0.6);
        return (
          <div key={r.id} style={{position: 'absolute', left: x, top, opacity: s.vis * (1 - 0.5 * s.dim), transform: `translateY(${(1 - s.vis) * 20}px) scale(${1 + 0.03 * s.foc})`, transformOrigin: '0% 50%'}}>
            {s.foc > 0.01 ? <div style={{position: 'absolute', left: -16, top: -10, width: fw + gap + tw + 32, height: 140, borderRadius: 22, border: `2px solid ${rgba(accent, 0.8 * s.foc)}`, boxShadow: `0 0 30px ${rgba(accent, 0.3 * s.foc)}`}} /> : null}
            <div style={{position: 'absolute', left: 0, top: 0}}>
              <End e={r.from} hidden={0} w={fw} accent={C.cream} />
            </div>
            <svg width={gap} height={120} style={{position: 'absolute', left: fw, top: 0}}>
              <defs>
                <linearGradient id={`fl${i}`} x1="0" x2="1">
                  <stop offset="0" stopColor={rgba(C.cream, 0.2)} />
                  <stop offset="1" stopColor={accent} />
                </linearGradient>
              </defs>
              <path d={`M 14 60 L ${14 + (gap - 40) * arrowP} 60`} stroke={`url(#fl${i})`} strokeWidth={6} strokeDasharray="10 8" strokeLinecap="round" />
              {arrowP > 0.95 ? <path d={`M ${gap - 34} 46 L ${gap - 14} 60 L ${gap - 34} 74`} stroke={accent} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
            </svg>
            <div style={{position: 'absolute', left: fw + gap, top: 0}}>
              <End e={r.to} hidden={hidden} w={tw} accent={accent} />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
