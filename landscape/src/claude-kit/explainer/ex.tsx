// 配音解说模板（CK90–CK96）公共件：深浅两套配色（跟 kitTheme 走）、舞台、标题、点亮闪一下、媒体框、数字滚动。
// 这一组给“没有人物出镜、配音 + 画面”的片子用（2026-11-29 拆 7 条不露脸参考片入库），只依赖 core，不依赖人物层，
// 以后单开配音片工程时可以直接引用。颜色字体用本工程品牌（参考片只学动效、版式关系和场合）。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../core/time';
import {useKitTheme} from '../core/kitTheme';
import {tight} from '../core/materials';

export const useEx = () => {
  const L = useKitTheme().light;
  return {
    light: L,
    stage: L ? '#FFFFFF' : '#100E0C',
    ink: L ? C.ink : C.cream,
    sub: L ? rgba(C.ink, 0.56) : rgba(C.cream, 0.56),
    faint: L ? rgba(C.ink, 0.3) : rgba(C.cream, 0.28),
    accent: L ? C.red : C.yellow,
    onAccent: L ? C.cream : C.ink,
    accent2: C.teal,
    card: L ? '#FFFFFF' : '#221E1A',
    cardLit: L ? '#FFFFFF' : '#312B24',
    cardOff: L ? '#F4F1EC' : '#1A1714',
    line: L ? rgba(C.ink, 0.12) : rgba(C.cream, 0.14),
    shadow: L ? '0 18px 44px rgba(20,20,20,0.12)' : '0 22px 55px rgba(0,0,0,0.5)',
  };
};
export type Ex = ReturnType<typeof useEx>;

/** 舞台底：暗色是暖黑加一点顶光，亮色是纯净白（同横版亮色片）。 */
export const ExStage: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const x = useEx();
  return (
    <AbsoluteFill
      style={{
        background: x.light
          ? 'linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 55%, #FCF6EC 100%)'
          : 'radial-gradient(ellipse 90% 75% at 50% 34%, #26211C 0%, #14110E 55%, #0A0908 100%)',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** 画面顶部标题：中文大字 + 一行小英文（可省）。 */
export const ExTitle: React.FC<{zh: string; en?: string; at?: number; top?: number; size?: number}> = ({zh, en, at = 0, top = 64, size = 54}) => {
  const t = useSec();
  const x = useEx();
  const p = prog(t, at, 0.7);
  if (p <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', opacity: p, transform: `translateY(${(1 - p) * 18}px)`, filter: p < 0.98 ? `blur(${(1 - p) * 8}px)` : undefined}}>
      <div style={{fontFamily: F.display, fontSize: size, lineHeight: 1.1, color: x.ink, letterSpacing: '0.04em'}}>{tight(zh)}</div>
      {en ? <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 700, fontSize: 18, letterSpacing: '0.34em', color: x.sub}}>{en.toUpperCase()}</div> : null}
    </div>
  );
};

/** 点亮瞬间闪一下（参考片：先亮白一下，再定格成高亮色），放在要点亮的卡片里面。 */
export const Flash: React.FC<{at: number; radius?: number; peak?: number}> = ({at, radius = 16, peak = 0.42}) => {
  const t = useSec();
  const x = useEx();
  const d = t - at;
  if (d < 0 || d > 0.34) return null;
  const o = d < 0.07 ? d / 0.07 : 1 - (d - 0.07) / 0.27;
  return <div style={{position: 'absolute', inset: 0, borderRadius: radius, background: x.light ? C.yellow : '#FFFFFF', opacity: clamp01(o) * peak, pointerEvents: 'none'}} />;
};

export type ExMedia = {src: string; type?: 'video' | 'image'; /** 视频从第几秒开始放 */ startFrom?: number; fit?: 'cover' | 'contain'};
/** 铺满父盒子的视频 / 图片（视频静音）。 */
export const MediaFill: React.FC<ExMedia & {style?: React.CSSProperties}> = ({src, type, startFrom = 0, fit = 'cover', style}) => {
  const {fps} = useVideoConfig();
  const kind = type ?? (/\.(mp4|mov|webm)$/i.test(src) ? 'video' : 'image');
  const st: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit, ...style};
  return kind === 'video' ? <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(startFrom * fps)} muted style={st} /> : <Img src={staticFile(src)} style={st} />;
};

/** 数字滚动：at 起 dur 秒从 from 数到 to。 */
export const roll = (t: number, to: number, at: number, dur = 1.6, from = 0, decimals = 0) => {
  const p = prog(t, at, dur, E.out);
  return (from + (to - from) * p).toFixed(decimals);
};
