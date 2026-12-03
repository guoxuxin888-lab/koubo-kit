// 竖版明暗主题（2026-11-23 作者定：作者 VI 亮色版，选 A 奶油白）。
// 默认 dark：所有组件照旧，一个像素都不变（组件里写“暗色原样 / 亮色另算”）。
// light：舞台用品牌奶油 #FFF8EF，舞台上的字墨黑、重点品牌红；层次靠软投影；人物框白圈 + 红框。
// 人物全屏时字幕压在人身上——照旧白字黑影，只有落在舞台上的字才换墨黑（PortraitCaptions 按人物框形状切）。
// 片表 film.json 写 "theme": "light" 打开；手写片子用 <KitThemeProvider theme="light">。
import React, {createContext, useContext} from 'react';
import {C} from './tokens';
import {rgba} from './time';

export type KitThemeName = 'dark' | 'light';
export type KitTheme = {
  name: KitThemeName;
  light: boolean;
  /** 舞台底色 / 次一级的底（空框、卡片里） */
  stage: string;
  stage2: string;
  /** 舞台上的字和细线的基色 */
  fg: string;
  /** 舞台上的重点色（暗：黄；亮：红——黄字压奶油底看不见） */
  accent: string;
  /** 舞台上的字影 */
  textShadow: string;
  /** 投影换算：暗色原样；亮色把纯黑影换成淡墨影（层次靠软投影，不靠发光） */
  shadow: (s: string) => string;
  /** 亮色的半透明底板（白）；暗色组件自己原样写 */
  panel: (a: number) => string;
};

const soften = (s: string) => s.replace(/rgba\(0,\s*0,\s*0,\s*([\d.]+)\)/g, (_m, a) => `rgba(20,20,20,${+(Number(a) * 0.36).toFixed(3)})`);

export const KIT_THEMES: Record<KitThemeName, KitTheme> = {
  dark: {name: 'dark', light: false, stage: C.stage, stage2: C.stage2, fg: C.cream, accent: C.yellow, textShadow: '0 3px 6px rgba(0,0,0,0.9)', shadow: (s) => s, panel: (a) => `rgba(20,18,16,${a})`},
  light: {name: 'light', light: true, stage: C.cream, stage2: C.paper, fg: C.ink, accent: C.red, textShadow: 'none', shadow: soften, panel: (a) => rgba('#FFFFFF', Math.min(0.96, a + 0.3))},
};

const Ctx = createContext<KitTheme>(KIT_THEMES.dark);
export const useKitTheme = () => useContext(Ctx);
export const KitThemeProvider: React.FC<{theme?: KitThemeName; children: React.ReactNode}> = ({theme = 'dark', children}) => <Ctx.Provider value={KIT_THEMES[theme] ?? KIT_THEMES.dark}>{children}</Ctx.Provider>;

/** 舞台上的字幕配色（亮色版）：墨黑字、品牌红重点、不加黑影 */
export const LIGHT_CAPTION = {color: C.ink, key: C.red, shadow: 'none'};
/** 舞台上的字幕动效（CaptionFX 的 theme）：主色墨黑、重点红、第二重点青、弱化墨 62%、色块上的字奶油、不加黑影 */
export const LIGHT_FX = {main: C.ink, accent: C.red, accent2: C.teal, soft: rgba(C.ink, 0.62), ink: C.cream, shadow: 'none' as const};
/** 亮色版人物框描边：白圈 + 红框 + 软投影（pip = 框的显现程度 0–1） */
export const lightRim = (pip: number, ring: string) =>
  pip > 0.01 ? `0 0 0 ${6 * pip}px #FFFFFF, 0 0 0 ${12 * pip}px ${rgba(ring, 0.95 * pip)}, 0 22px 50px rgba(20,20,20,${0.2 * pip})` : undefined;
/** 亮色版舞台背景：奶油底 + 极淡墨线网格 + 头顶淡红光 */
export const LightBackdrop: React.FC<{grid?: number; glowAt?: string}> = ({grid = 0.045, glowAt = '50% 28%'}) => (
  <>
    <div style={{position: 'absolute', inset: 0, background: C.cream}} />
    <div style={{position: 'absolute', inset: 0, backgroundImage: `linear-gradient(${rgba(C.ink, grid)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.ink, grid)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
    <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse at ${glowAt}, ${rgba(C.red, 0.06)}, transparent 60%)`}} />
  </>
);
/** 亮色版“内容展示”背景（2026-11-24 作者选 A 纯净白，横版用）：白底、下沿一点点暖，没有图案；案例窗口、词签靠软投影浮起来。竖版仍用上面的 LightBackdrop（奶油 + 网格），未改。 */
export const PureBackdrop: React.FC = () => <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 55%, #FCF6EC 100%)'}} />;
