// CK48 节奏推镜（竖版专属，2026-10-18）
// 竖版口播留存的主节奏：讲到重点句推近一点、说完拉回。把人物层（Presenter）包在里面用，以脸为中心放大，不动字幕和花字。
//   mode 'ease'：0.65 秒缓推（默认 ×1.18）；'snap'：跳切推镜，一帧切到位（默认 ×1.28），适合反转、狠话。
//   2026-10-18 作者：跳切和缓推力度要大，人物要成为画面核心 → 力度从 1.13 提到 1.18 / 1.28，人物全屏底倍数见 PORTRAIT_FULL_ZOOM。
// 推镜点可以手动给，也可以用 punchFromLines() 按重点句自动生成。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {FRAME} from '../core/tokens';
import {E, track, useSec} from '../core/time';
import {Line} from '../core/captions';

export type Punch = {at: number; until: number; zoom?: number; mode?: 'ease' | 'snap'};

/** 按重点句生成推镜点：句子里包含任一关键词就在这句推近、句末拉回 */
export const punchFromLines = (lines: Line[], keys: string[], zoom?: number, mode: Punch['mode'] = 'ease'): Punch[] =>
  lines.filter((l) => keys.some((k) => l.text.includes(k))).map((l) => ({at: l.from - 0.05, until: l.to, zoom, mode}));

export const usePunchScale = (punches: Punch[], base = 1) => {
  const t = useSec();
  const keys = punches
    .flatMap((p) => [
      {at: p.at, v: p.zoom ?? (p.mode === 'snap' ? 1.28 : 1.18), dur: p.mode === 'snap' ? 0.001 : 1.3},
      {at: p.until, v: 1, dur: p.mode === 'snap' ? 0.001 : 1.3},
    ])
    .sort((a, b) => a.at - b.at);
  return base * track(t, keys, 1.3, E.inOut, 1);
};

export const PunchZoom: React.FC<{
  punches: Punch[];
  /** 放大中心（画面坐标），默认脸 */
  origin?: {x: number; y: number};
  /** 整体底倍数（例如竖拍人物偏小时整体放大一点） */
  base?: number;
  children: React.ReactNode;
}> = ({punches, origin = FRAME.focus, base = 1, children}) => {
  const s = usePunchScale(punches, base);
  return <AbsoluteFill style={{transform: `scale(${s})`, transformOrigin: `${origin.x}px ${origin.y}px`, overflow: 'hidden'}}>{children}</AbsoluteFill>;
};
