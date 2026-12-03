// CK87 竖向年份尺（2026-11-09 从“小Lin说”M07 滴滴出海 0:50–0:56 吸收；只学版式和动作，颜色字体走品牌）。
// 讲一段经历 / 发展史时，左边挂一根竖尺（年份或“以前 / 后来 / 现在”），中间放素材（配 CK80 中带），指针停在正在讲的那一格。
// 实测（逐帧 b2/Y1 fY）：尺在画面左边一条，从带的上沿到下沿；年份一格一个、中间有细刻度；一个白色小三角指在当前年份，
//   换年份时参考片是跟着换镜头同一帧跳过去（51.47 → 51.53）；尺本身不动，文字很小很淡。
// 作者 2026-11-09 定不要一帧跳：指针 0.35 秒滑过去（E.inOut），当前那一格变大变黄，上一格 0.2 秒退回去。
// 字：其他格得意黑 64（淡），当前格 88 黄色；标签 ≤ 4 个字。尺宽约 230，放 x 30–260，盖在中带左边（中带素材两边本来就会被 cover 裁掉）。
// 场合：门店发展史、行业变迁、“以前怎么做 → 后来 → 现在”、一年里的几个节点。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type RulerStep = {at: number; i: number};
export const RULER = {x: 34, top: 430, bottom: 1250} as const;

export const YearRuler: React.FC<{
  labels: string[];
  steps: RulerStep[];
  /** 出现的时段：0.3 秒淡入 / 淡出 */
  windows?: {at: number; until: number}[];
  top?: number;
  bottom?: number;
}> = ({labels, steps, windows, top = RULER.top, bottom = RULER.bottom}) => {
  const t = useSec();
  const vis = windows ? Math.max(0, ...windows.map((w) => (t < w.at || t >= w.until + 0.3 ? 0 : t < w.until ? E.inOut(clamp01((t - w.at) / 0.45)) : 1 - E.in(clamp01((t - w.until) / 0.3))))) : 1;
  if (vis <= 0) return null;
  // 当前格和上一格
  let cur = steps[0]?.i ?? 0;
  let prev = cur;
  let at = -99;
  for (const s of steps) {
    if (t < s.at) break;
    prev = cur;
    cur = s.i;
    at = s.at;
  }
  const k = E.inOut(clamp01((t - at) / 0.35));
  const n = labels.length;
  const yOf = (i: number) => mix(top + 50, bottom - 50, n <= 1 ? 0.5 : i / (n - 1));
  const pointerY = mix(yOf(prev), yOf(cur), k);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: vis}}>
      {/* 左边压一层暗，字才看得清 */}
      <div style={{position: 'absolute', left: 0, top: top - 40, width: 320, height: bottom - top + 80, background: `linear-gradient(90deg, ${rgba('#0E0D0B', 0.78)}, ${rgba('#0E0D0B', 0.0)})`}} />
      {/* 竖线 + 细刻度 */}
      <div style={{position: 'absolute', left: RULER.x + 6, top, width: 3, height: bottom - top, background: rgba(C.cream, 0.35)}} />
      {Array.from({length: (n - 1) * 4 + 1}, (_, j) => {
        const y = mix(top + 50, bottom - 50, n <= 1 ? 0.5 : j / ((n - 1) * 4));
        const major = j % 4 === 0;
        return <div key={j} style={{position: 'absolute', left: RULER.x + 6, top: y - 1, width: major ? 26 : 14, height: 2, background: rgba(C.cream, major ? 0.6 : 0.3)}} />;
      })}
      {labels.map((l, i) => {
        // 当前格：k 越大越亮；上一格：反过来
        const on = i === cur ? (cur === prev ? 1 : k) : i === prev && prev !== cur ? 1 - E.out(clamp01((t - at) / 0.2)) : 0;
        const size = mix(64, 88, on);
        return (
          <div key={i} style={{position: 'absolute', left: RULER.x + 70, top: yOf(i) - size * 0.55, fontFamily: F.smiley, fontSize: size, lineHeight: 1.1, color: on > 0.5 ? C.yellow : rgba(C.cream, 0.45 + 0.4 * on), whiteSpace: 'nowrap', textShadow: '0 3px 10px rgba(0,0,0,0.7)'}}>
            {l}
          </div>
        );
      })}
      {/* 指针：小三角 */}
      <svg width={40} height={40} style={{position: 'absolute', left: RULER.x + 30, top: pointerY - 20}} viewBox="0 0 40 40">
        <polygon points="6,20 32,6 32,34" fill={C.yellow} />
      </svg>
    </AbsoluteFill>
  );
};

/** 指针每挪一格一声轻点击（click / click2 轮换） */
export const rulerSfx = (steps: RulerStep[], fps: number): SfxHit[] => steps.slice(1).map((s, i) => ({at: Math.round(s.at * fps), name: i % 2 ? 'click2' : 'click', volume: 0.22}));
