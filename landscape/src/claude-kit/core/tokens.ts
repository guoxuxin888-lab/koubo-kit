// Claude 版动效库 · 设计基准
// 只依赖项目品牌（theme.ts 的颜色与字体），不依赖 src/ui-kit。
import type {CSSProperties} from 'react';
import {colors, displayFont, font, captionFont, captionHeavyFont, monoFont, smileyFont, titleGradient} from '../../theme';

export const W = 1920;
export const H = 1080;
export const FPS = 30;

// 品牌色 + 舞台色。舞台是“暖黑”，不是纯黑，和主播机位的暖光一致。
export const C = {
  ink: colors.ink,
  cream: colors.cream,
  paper: '#F4ECDF',
  red: colors.red,
  yellow: colors.yellow,
  teal: colors.teal,
  khaki: colors.khaki,
  lightKhaki: colors.lightKhaki,
  muted: colors.muted,
  stage: '#12100E',
  stage2: '#1C1915',
  line: 'rgba(255,248,239,0.14)',
  lineStrong: 'rgba(255,248,239,0.32)',
  dim: 'rgba(255,248,239,0.42)',
  green: '#3FB68B',
} as const;

// 新横屏主标题默认：2026-10-26 作者确认，沿用WorkBuddy标题奶油金渐变。
export const TITLE_GRADIENT_STYLE: CSSProperties = {
  fontFamily: displayFont,
  fontWeight: 400,
  backgroundImage: titleGradient,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
  textShadow: 'none',
};

/** @deprecated 仅兼容旧片白影；新横屏标题使用 TITLE_GRADIENT_STYLE。 */
export const TITLE_SHADOW = `2px 3px 0 ${colors.white}`;

export const F = {
  display: displayFont, // 优设标题黑：标题、关键词、大数字
  body: font, // Noto Sans SC：正文、标签
  caption: captionFont, // 阿里巴巴普惠体：字幕
  puhui: captionHeavyFont, // 阿里巴巴普惠体 Heavy
  smiley: smileyFont, // 得意黑：CK52 花字 / 字幕动效（2026-10-20 起默认）
  mono: monoFont, // 编号、英文小标、代码
} as const;

// 主播口播机位（1920×1080，按 02_aroll 实际画面量过）：人物坐在左侧、朝右看，头部 x 540–900 / y 300–720，
// 脸 x 690–880 / y 440–680；右手常在 x 950–1120 / y 680–920 比划；右侧是显示器（x 1280–1900 / y 500–900）。
export const FRAME = {
  face: {x: 760, y: 250, w: 340, h: 430}, // 头部 + 头巾，任何卡片不得盖住
  focus: {x: 930, y: 480}, // 人物缩成小窗时的裁切中心（脸）
  right: {x: 1060, y: 80, w: 800, h: 800}, // 默认卡片区：人物视线方向
  wall: {x: 60, y: 80, w: 420, h: 560}, // 左侧墙面：章节签、步骤轨
  chest: {x: 1140, y: 560, w: 640, h: 270}, // 手持卡：手的右前方（不压手、不压下巴）
  captionTop: 930, // 字幕带上沿，卡片底边不要越过
} as const;

// 统一的字号阶梯（px）。只用这几档，避免每个模板各写各的。
export const T = {
  hero: 168,
  h1: 96,
  h2: 64,
  h3: 44,
  body: 30,
  small: 22,
  micro: 16,
} as const;

export const R = {card: 22, chip: 999, small: 12} as const;
