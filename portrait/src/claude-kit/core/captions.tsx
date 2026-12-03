// 字幕 + 字体加载。竖版默认样式（2026-10-18）沿用竖版精剪样片的字幕合同：阿里巴巴普惠体 66px、无底色、黑色描影，底边距 500（字幕带 y≈1300–1420）。
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender} from 'remotion';
import {loadFonts} from '../../theme';
import {C, F} from './tokens';
import {prog, useSec} from './time';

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
export const Captions: React.FC<{lines: Line[]; offset?: number; bottom?: number; styleContract?: CaptionStyleContract}> = ({lines, offset = 0, bottom, styleContract}) => {
  const t = useSec() + offset;
  // 原有 bottom prop 优先，兼容已发布的调用；无新参数时仍为 64px。
  const captionBottom = bottom ?? styleContract?.bottom ?? 500;
  const line = lines.find((l) => t >= l.from && t < l.to);
  if (!line) return null;
  const p = prog(t, line.from, 0.18);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: captionBottom, pointerEvents: 'none', paddingLeft: styleContract?.safeX ?? 70, paddingRight: styleContract?.safeX ?? 70}}>
      <div
        style={{
          fontFamily: F.caption,
          fontWeight: 600,
          fontSize: styleContract?.fontSize ?? 66,
          lineHeight: styleContract?.lineHeight ?? 1.18,
          color: C.cream,
          padding: styleContract?.padding ?? '8px 20px 12px',
          borderRadius: styleContract?.borderRadius ?? 16,
          background: styleContract?.background ?? 'transparent',
          textShadow: styleContract?.textShadow ?? '0 2px 2px rgba(0,0,0,.95), 0 4px 9px rgba(0,0,0,.8)',
          opacity: p,
          transform: `translateY(${(1 - p) * 8}px)`,
          maxWidth: styleContract?.maxWidth ?? 940,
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
