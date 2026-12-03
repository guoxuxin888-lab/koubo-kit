// Claude 版动效库 · 设计基准
// 只依赖项目品牌（theme.ts 的颜色与字体），不依赖 src/ui-kit。
import {colors, stageColors, displayFont, font, captionFont, captionHeavyFont, monoFont, smileyFont} from '../../theme';

// 竖版工程（2026-10-18 从横版 landscape 平移后改成竖版）：画布 1080×1920。
export const W = 1080;
export const H = 1920;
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
  stage: stageColors.stage,
  stage2: stageColors.stage2,
  line: 'rgba(255,248,239,0.14)',
  lineStrong: 'rgba(255,248,239,0.32)',
  dim: 'rgba(255,248,239,0.42)',
  green: '#3FB68B',
} as const;

export const F = {
  display: displayFont, // 优设标题黑：标题、关键词、大数字
  body: font, // Noto Sans SC：正文、标签
  caption: captionFont, // 阿里巴巴普惠体：字幕
  puhui: captionHeavyFont, // 阿里巴巴普惠体 Heavy：CK52 花字 / 字幕动效
  mono: monoFont, // 编号、英文小标、代码
  smiley: smileyFont, // 得意黑：竖版字幕
} as const;

// 竖版口播机位（1080×1920，按竖版实拍 sample/portrait-sample.mp4 量过）：人物居中，脸约在 x 400–680 / y 520–760，
// 字幕带 y 1300–1440（Codex 竖版精剪样片的字幕合同：底边距 500），平台底栏 + 右侧按钮约占 y 1640 以下、x 940 以右的 y 1000–1640。
// 版面分三段：头顶上方（标题 / 章节签 / 步骤轨）· 脸（不压）· 胸前到字幕上沿（卡片、手持卡、证据）。
export const FRAME = {
  face: {x: 300, y: 520, w: 480, h: 440}, // 头部 + 头巾（全屏放大到半身后的位置），任何卡片不得盖住
  focus: {x: 540, y: 720}, // 全屏时脸在画面里的位置（= presenter FACE_TO），推镜以它为中心
  top: {x: 60, y: 110, w: 960, h: 330}, // 头顶上方：标题、章节签、步骤轨
  right: {x: 60, y: 880, w: 960, h: 400}, // 默认卡片区（沿用横版字段名）：胸前到字幕上沿
  wall: {x: 60, y: 110, w: 960, h: 330}, // 章节签、步骤轨（竖版里就是头顶上方）
  chest: {x: 90, y: 900, w: 900, h: 300}, // 手持卡：胸前
  captionTop: 1300, // 字幕带上沿，卡片底边不要越过
  platformBottom: 1640, // 平台底栏上沿：重要内容不要低于这里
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
