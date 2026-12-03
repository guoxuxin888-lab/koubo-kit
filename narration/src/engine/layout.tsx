// 横竖两套版位。横版内容区 y 80–900（字幕在下面）；竖版版位见 TALL（左右留白、y 270–1250），字幕中心约 y 1430，
// 右侧和底部留给平台按钮与账号信息。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {F, Line, prog, useEx, useSec} from '../kit';

/** 竖版版位（2026-11-29 作者指出“没有留白”后定）：左右各留 90 以上，内容只放 y 270–1250，
 *  上下两块之间至少 70，卡片里文字离边至少 56；放不下就缩字，不撑满。 */
export const TALL = {side: 90, top: 270, bottom: 1250, gap: 76} as const;

export const useBox = () => {
  const {width, height, fps} = useVideoConfig();
  const portrait = height > width;
  return {portrait, W: width, H: height, fps};
};

/** 竖版字幕：得意黑大字、不带底板，一句最多两行。 */
export const TallCaptions: React.FC<{lines: Line[]}> = ({lines}) => {
  const t = useSec();
  const x = useEx();
  const line = lines.find((l) => t >= l.from && t < l.to);
  if (!line) return null;
  const p = prog(t, line.from, 0.18);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: TALL.side, right: TALL.side, top: 1362, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * 10}px)`}}>
        <div style={{fontFamily: 'KitSmiley, ' + F.body, fontSize: 62, lineHeight: 1.28, textAlign: 'center', color: x.ink, textShadow: x.light ? 'none' : '0 3px 10px rgba(0,0,0,0.9)', maxWidth: 900, textWrap: 'balance' as const}}>{line.text}</div>
      </div>
    </AbsoluteFill>
  );
};
