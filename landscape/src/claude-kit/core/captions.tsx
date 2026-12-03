// 字幕（品牌样式：阿里巴巴普惠体 44px + 半透明底）+ 字体加载。
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender} from 'remotion';
import {loadFonts} from '../../theme';
import {C, F} from './tokens';
import {prog, useSec} from './time';
import {useKitTheme} from './kitTheme';

export type Line = {from: number; to: number; text: string};

/** 显式传入单片字幕合同；未传字段沿用库 Demo 原样式，不覆盖字体/动画。 */
export type CaptionStyleContract = {
  fontSize?: number;
  lineHeight?: number;
  bottom?: number;
  padding?: string;
  borderRadius?: number;
  safeX?: number;
  maxWidth?: number;
  background?: string;
  textShadow?: string;
};

/** offset：字幕时间轴相对当前 Sequence 的偏移（Sequence 从原片第几秒开始，就传几）。 */
/** 亮色版：字幕落在舞台（奶油底）上的时段，字换墨黑、不要深色底板；压在人物身上的时段（人物全屏 / 推近）照旧奶油字 + 深底板。前后 0.12 秒渐变。 */
export type InkSpan = {from: number; to: number};
const inkAmount = (spans: InkSpan[] | undefined, t: number) => {
  if (!spans?.length) return 0;
  let a = 0;
  for (const s of spans) a = Math.max(a, Math.min(1, Math.max(0, (t - s.from) / 0.12)) * Math.min(1, Math.max(0, (s.to - t) / 0.12)));
  return a;
};
const mixHex = (a: [number, number, number], b: [number, number, number], k: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;

/** offset：字幕时间轴相对当前 Sequence 的偏移（Sequence 从原片第几秒开始，就传几）。ink：亮色主题下落在舞台上的时段（输出秒）。 */
export const Captions: React.FC<{lines: Line[]; offset?: number; bottom?: number; styleContract?: CaptionStyleContract; ink?: InkSpan[]}> = ({lines, offset = 0, bottom, styleContract, ink}) => {
  const th = useKitTheme();
  const t = useSec() + offset;
  // 原有 bottom prop 优先，兼容已发布的调用；无新参数时仍为 64px。
  const captionBottom = bottom ?? styleContract?.bottom ?? 64;
  const line = lines.find((l) => t >= l.from && t < l.to);
  if (!line) return null;
  const p = prog(t, line.from, 0.18);
  const k = th.light ? inkAmount(ink, t) : 0;
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: captionBottom, pointerEvents: 'none', ...(styleContract?.safeX !== undefined ? {paddingLeft: styleContract.safeX, paddingRight: styleContract.safeX} : {})}}>
      <div
        style={{
          fontFamily: F.caption,
          fontWeight: 600,
          fontSize: styleContract?.fontSize ?? 44,
          lineHeight: styleContract?.lineHeight ?? 1.3,
          color: k > 0 ? mixHex([255, 248, 239], [20, 20, 20], k) : C.cream,
          padding: styleContract?.padding ?? '10px 26px 12px',
          borderRadius: styleContract?.borderRadius ?? 16,
          background: k > 0 ? `rgba(16,14,12,${+(0.58 * (1 - k)).toFixed(3)})` : (styleContract?.background ?? 'rgba(16,14,12,0.58)'),
          backdropFilter: k > 0.99 ? undefined : 'blur(8px)',
          textShadow: k > 0 ? (k > 0.99 ? 'none' : `0 2px 10px rgba(0,0,0,${+(0.45 * (1 - k)).toFixed(3)})`) : (styleContract?.textShadow ?? '0 2px 10px rgba(0,0,0,0.45)'),
          opacity: p,
          transform: `translateY(${(1 - p) * 8}px)`,
          maxWidth: styleContract?.maxWidth ?? 1400,
          textAlign: 'center',
        }}
      >
        {line.text}
      </div>
    </AbsoluteFill>
  );
};

/** 每个合成的根组件调用一次：字体加载完才开始渲染。 */
export const useBrandFonts = () => {
  const [handle] = useState(() => delayRender('claude-kit fonts'));
  useEffect(() => {
    loadFonts()
      .then(() => continueRender(handle))
      .catch((e) => cancelRender(e));
  }, [handle]);
};
