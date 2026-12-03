// CK52 字幕动效 · 关键句花字（2026-10-19 从 4 条“字幕高级感排版”参考片吸收：32 段剪映配方全部对上，见 CaptionFX.refs.ts）
// 只学参考片的三样：**动效怎么动、音效怎么配、什么场合用**。颜色、字体不学——一律用本工程品牌（FX_THEME），每条片子可以传 theme 改。
// 这一个文件横版、竖版两个工程逐字节相同（只依赖 core/time、core/tokens、core/sfx），改了要两边一起改。
//
// 三层：
//   ① 逐字动画预设 FxIn / FxEmph / FxOut —— 对应剪映入场 / 强调 / 出场（滚入、文字拉链、复古打字机、随机打字机、生长、吸入、辉光、放大、缩小、
//      激光雕刻、模糊发光、雪光模糊、发光闪入、向右缓入、折叠、羽化擦开、右下擦开、圆柱体滚动 + 切分字幕、竖向渐变、向上翻转 + 弹簧、翻动、
//      模糊滚动、左移弹动、向右 / 向左 / 向上 / 向下露出、溶解、透视滑入、逐字旋入、圆形扫描、收拢、渐显……）
//   ② 片段 FxPiece —— 一段字：位置、字号、色调、入场 / 强调 / 出场、位置关键帧、高亮色块、下划线、竖排、透视倾斜 + 倒影、半遮罩、被盖住变淡
//   ③ 排版模板 fx.xxx() —— 31 种版式（第一批 32 段 + 第二批 66 段都能落到其中一种；10-20 加人名条 / 残影 / 聚合 / 大字归位 / 情绪词）；传文案和两拍时间（at / t2），返回排好的片段；横竖版通用
//
// 用法：
//   const A = fx.typeGrow({w: 960, h: 420}, {at: 1.15, t2: 1.75, until: 2.95, lead: '投放就是', key: '花Q'});
//   <CaptionFX box={fxBox()} pieces={A} />                          // theme 不传 = 品牌默认
//   <SfxTrack hits={fxSfx(A, fps)} />                               // 动势 + 落点两层音效，按预设自动配
//   <PortraitCaptions lines={fxMuteLines(LINES, [fxWindow(A)])} />  // 普通字幕让位，不出两遍
// 场合：关键句花字，不是全片字幕。钩子、反转、数字、结论、要记住的词、收尾 CTA；一句话一个模板，5–8 秒最多一次；
//       字只用口播原话（可以截取关键词），钱写 Q 等敏感词口径照旧。哪种话配哪个模板见 FX_WHEN 和每个模板上方的注释。
// 2026-12-02 作者定：屏上只放关键词。新片把模板结果过一遍 fxKeys(pieces, box)：整句 / 半句去掉、只留 1–6 个字的词，字幕照常出（不再 fxMuteLines）。
//       老片没调用 fxKeys，渲染不变。laserOver / keyThenLine / spinRecolor / settle 这几种本来就是“整句”版式，关键词模式下别选。
import React, {createContext, useContext} from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W, H} from '../core/tokens';
import {clamp01, E, mix, useSec} from '../core/time';
import type {KitSfxName, SfxHit} from '../core/sfx';

// ── 风格：只认本工程品牌 ──
export type FxTheme = {
  /** F 里的字体键：smiley（得意黑，默认，和竖版字幕同款）/ puhui（阿里巴巴普惠体 Heavy）/ display（优设标题黑）/ caption（普惠体 SemiBold）/ body */
  font: string;
  weight?: number;
  main: string; // 主色（普通字）
  accent: string; // 强调色（关键词、色块、下划线、光晕）
  accent2: string; // 第二强调色（反面、警示、第二个关键词）
  soft: string; // 弱化（被盖住的字、小注）
  ink: string; // 压在强调色块上的字
  shadow: 'hard' | 'soft' | 'none';
  /** 重点字体：关键词（key 段、强调色段）换成这个字体，其余用 font。例：{font: 'smiley', keyFont: 'display'} = 得意黑打底、重点优设标题黑 */
  keyFont?: string;
};
// 字体按横竖分开（作者 2026-10-29 定，文件仍横竖共用）：
//   竖版：得意黑（10-20 定：字幕和花字全部得意黑，同日试过普惠体 Heavy、得意黑 + 重点优设，最后选全部得意黑；层级靠字号和强调色）
//   横版：保留之前的优设标题黑（横版普通字幕仍是阿里巴巴普惠体 SemiBold + 半透明深底）
export const FX_THEME: FxTheme = {font: H > W ? 'smiley' : 'display', weight: 400, main: C.cream, accent: C.yellow, accent2: C.red, soft: 'rgba(255,248,239,0.72)', ink: C.ink, shadow: 'soft'};
export type FxTone = 'main' | 'accent' | 'accent2' | 'soft' | 'ink';
const ThemeCtx = createContext<FxTheme>(FX_THEME);

const shadowFor = (size: number, kind: FxTheme['shadow']) => {
  if (kind === 'none') return 'none';
  const d = Math.max(2, size * 0.05);
  return kind === 'hard'
    ? `${d}px ${d}px ${d * 0.6}px rgba(0,0,0,0.6), 0 0 ${d * 0.5}px rgba(0,0,0,0.25)`
    : `0 ${d * 0.7}px ${d * 2.2}px rgba(0,0,0,0.55), 0 1px 2px rgba(0,0,0,0.5)`;
};
const fontFor = (key: string) => {
  const m = F as unknown as Record<string, string>;
  return m[key] ?? m.display;
};

// ── 预设名 ──
export type FxIn =
  | 'fade' // 渐显
  | 'typewriter' // 复古打字机 / 打字机IV：逐字出 + 光标
  | 'randomType' // 随机打字机：乱序出字
  | 'grow' // 生长：逐字从底部长高
  | 'rollIn' // 滚入 / 圆柱体滚动：逐字绕 X 轴滚上来
  | 'zipper' // 文字拉链：单双字分别从上 / 下合拢
  | 'slideRight' // 向右滑动 / 向右缓入
  | 'slideLeft' // 向左滑动
  | 'suckIn' // 吸入：从放大 + 模糊吸到原位
  | 'zoomIn' // 放大：由小到原大（带回弹）
  | 'shrinkIn' // 缩小：由大砸到原大
  | 'blurGlow' // 模糊发光 / 雪光模糊 / 发光闪入
  | 'fold' // 折叠：逐字从上沿翻下
  | 'flipUp' // 向上翻转（+弹簧）
  | 'flip' // 翻动：逐字绕 Y 轴翻正
  | 'blurRoll' // 模糊滚动
  | 'bounceLeft' // 左移弹动
  | 'wipe' // 羽化向右擦开 / 右下擦开
  | 'circleWipe' // 圆形扫描
  | 'revealRight' // 向右露出
  | 'revealLeft' // 向左露出
  | 'revealDown' // 向下露出
  | 'revealUp' // 向上露出
  | 'dissolve' // 溶解
  | 'perspective' // 透视滑入
  | 'spinIn' // 逐字旋入
  | 'collapse' // 收拢：字间距从很宽收到正常
  | 'pop' // 弹簧：整句缩放回弹
  | 'drop' // 随机落下：逐字从上方掉下来回弹（10-20 人名条）
  | 'tear' // 数字撕裂：先是一条细线，再撕开成带红蓝错位的字（10-20 情绪词）
  | 'none';
/** 循环动作（入场完成后一直动，情绪词用）：晃动 / 波浪 / 交替放大 / 摇摆 / 下垂 / 小跑跳 */
export type FxLoop = 'shake' | 'wave' | 'beat' | 'sway' | 'droop' | 'hop';
export type FxEmph =
  | 'glow' // 辉光：强调色光晕呼吸
  | 'laser' // 激光雕刻：一道亮光从左扫到右
  | 'recolor' // 切分字幕 / 圆形扫描：逐字变成 emphColor
  | 'gradientFill' // 竖向渐变：颜色从上往下灌满
  | 'pulse' // 轻跳一下
  | 'squash' // 挤压：横向压扁再弹回（碰碰车撞上那一下）
  | 'none';
/** lieDown = 躺下：逐字向右倒下（电量耗尽）；slideDown = 继续往下滑走 */
export type FxOut = 'fade' | 'blurOut' | 'dissolve' | 'slideLeft' | 'slideDown' | 'shrink' | 'lieDown' | 'none';

export type FxPiece = {
  text: string;
  /** 入场开始（秒，和当前 Sequence 同一时间轴） */
  at: number;
  /** 出场开始（不写就一直在） */
  until?: number;
  /** 位置：相对盒子左上角的 px；align 决定 x 是左边 / 中心 / 右边，y 是这行字的中线 */
  x: number;
  y: number;
  align?: 'left' | 'center' | 'right';
  size: number;
  /** 不写用 theme.font */
  font?: string;
  weight?: number;
  italic?: boolean;
  tone?: FxTone;
  /** 直接指定颜色（一般用 tone） */
  color?: string;
  /** 底纹大字：不透明度、虚化 */
  opacity?: number;
  blur?: number;
  vertical?: boolean;
  /** 字间距（em） */
  spacing?: number;
  shadow?: FxTheme['shadow'];
  enter?: FxIn;
  enterDur?: number;
  /** 逐字间隔（秒；整句动画写 0） */
  stagger?: number;
  emph?: FxEmph;
  emphAt?: number;
  emphDur?: number;
  emphColor?: string;
  /** 强调作用的字范围 [emphFrom, emphTo)（如“字幕可以[这样玩]”写 emphFrom 4） */
  emphFrom?: number;
  emphTo?: number;
  exit?: FxOut;
  exitDur?: number;
  /** 位置关键帧：从 (dx,dy)、scale 倍移回原位 */
  from?: {dx?: number; dy?: number; scale?: number; at?: number; dur?: number};
  /** 第二个位置关键帧：at 时刻起移到 (dx,dy)（让位、被挤开、缩到角落） */
  move?: {dx?: number; dy?: number; scale?: number; at: number; dur?: number};
  /** 高亮色块：true = theme.accent；色块上的字自动用 theme.ink */
  block?: boolean | string;
  /** 下划线：true = theme.accent */
  underline?: boolean | string;
  /** 透视倾斜（度）+ 倒影 */
  tilt?: number;
  reflection?: boolean;
  /** 只露上半 / 下半：top / bottom = 蒙版羽化（软边，大字下半截淡出）；upper / lower = 从正中硬切一半（拉链劈开用，两半拼起来是一个完整字） */
  mask?: 'top' | 'bottom' | 'upper' | 'lower';
  /** 不透明度关键帧：被后来的字盖住时变淡 */
  dim?: {at: number; to: number; dur?: number};
  /** 色块晚于字出现（色块从左擦出那一刻，字变成 theme.ink；人名条“打字后色块垫底反白”用） */
  blockAt?: number;
  /** 色块留白（按字号的比例：x 左右、y 上下）；不写 = 旧版贴字的窄边（第一批模板保持原样） */
  blockPad?: {x: number; y: number};
  /** 不是字而是一块形状（分隔竖线、斜杠条、高亮横条、下划线）：宽高 px，按 grow 方向长出来；颜色 = color / tone，默认 accent */
  shape?: {w: number; h: number; r?: number; grow?: 'x' | 'y' | 'none'};
  /** 整段旋转（度） */
  rotate?: number;
  /** 循环动作（入场完后开始，loopAt 可指定时刻） */
  loop?: FxLoop;
  loopAt?: number;
  /** 循环动作只动这么久、幅度逐渐衰减到 0（不写 = 一直动） */
  loopDur?: number;
  /** 覆盖自动配的入场音效（null = 不出声）。text 为空的段只当“音效点”用（画面上不出东西） */
  sfx?: KitSfxName | null;
  /** 这段是不是这一组的“落点”（关键词）；不写按字号最大的那段算 */
  key?: boolean;
};

// ── 时间工具 ──
const ease = {out: E.out, inOut: E.inOut, in: E.in, back: (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2)};
const p01 = (t: number, at: number, dur: number) => clamp01((t - at) / Math.max(dur, 1e-6));
const DEF_DUR: Record<FxIn, number> = {
  fade: 0.4, typewriter: 0.07, randomType: 0.06, grow: 0.35, rollIn: 0.45, zipper: 0.4, slideRight: 0.45, slideLeft: 0.45,
  suckIn: 0.45, zoomIn: 0.4, shrinkIn: 0.4, blurGlow: 0.55, fold: 0.38, flipUp: 0.5, flip: 0.45, blurRoll: 0.5,
  bounceLeft: 0.55, wipe: 0.6, circleWipe: 0.6, revealRight: 0.5, revealLeft: 0.5, revealDown: 0.45, revealUp: 0.45, dissolve: 0.5,
  perspective: 0.55, spinIn: 0.4, collapse: 0.55, pop: 0.45, drop: 0.45, tear: 0.7, none: 0,
};
const DEF_STAGGER: Partial<Record<FxIn, number>> = {
  typewriter: 0.07, randomType: 0.06, grow: 0.05, rollIn: 0.05, zipper: 0.04, fold: 0.06, flipUp: 0.08, flip: 0.05,
  dissolve: 0.05, spinIn: 0.06, blurRoll: 0.04, drop: 0.07,
};
/** 稳定的伪随机（同一个字每帧一样） */
const rnd = (i: number, seed: number) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** 这段字什么时候完全出来（排下一段、对音效落点用） */
export const fxEndOf = (p: FxPiece) => {
  const n = [...p.text].length;
  const e = p.enter ?? 'fade';
  const st = p.stagger ?? DEF_STAGGER[e] ?? 0;
  return p.at + (p.enterDur ?? DEF_DUR[e]) + st * Math.max(0, n - 1);
};

/** split = 红蓝错位像素（撕裂字） */
type CharFx = {o: number; tf: string; filter: string; glow: number; show: boolean; split?: number};

/** 逐字入场：第 i 个字此刻的样子 */
const charIn = (e: FxIn, t: number, p: FxPiece, i: number, n: number): CharFx => {
  const dur = p.enterDur ?? DEF_DUR[e];
  const st = p.stagger ?? DEF_STAGGER[e] ?? 0;
  const order = e === 'randomType' || e === 'dissolve' ? Math.floor(rnd(i, n) * n) : i;
  const k = p01(t, p.at + order * st, dur);
  const o = ease.out(k);
  const base: CharFx = {o: 1, tf: '', filter: '', glow: 0, show: true};
  switch (e) {
    case 'none':
      return base;
    case 'fade':
      return {...base, o};
    case 'typewriter':
    case 'randomType':
      return {...base, o: k > 0 ? 1 : 0, show: k > 0};
    case 'grow':
      return {...base, o: Math.min(1, k * 3), tf: `scaleY(${o})`};
    case 'rollIn':
      return {...base, o: Math.min(1, k * 2), tf: `translateY(${(1 - o) * 0.5}em) rotateX(${(1 - o) * -90}deg)`};
    case 'zipper':
      return {...base, o, tf: `translateY(${(i % 2 ? 1 : -1) * (1 - o) * 0.9}em)`};
    case 'slideRight':
      return {...base, o, tf: `translateX(${(1 - o) * -0.8}em)`};
    case 'slideLeft':
      return {...base, o, tf: `translateX(${(1 - o) * 0.8}em)`};
    case 'suckIn':
      return {...base, o, tf: `scale(${mix(2.4, 1, o)})`, filter: `blur(${(1 - o) * 14}px)`};
    case 'zoomIn':
      return {...base, o: Math.min(1, k * 2.5), tf: `scale(${mix(0.35, 1, ease.back(k))})`};
    case 'shrinkIn':
      return {...base, o, tf: `scale(${mix(1.9, 1, o)})`};
    case 'blurGlow':
      return {...base, o, filter: `blur(${(1 - o) * 16}px)`, glow: 1 - o * 0.7};
    case 'fold':
      return {...base, o: Math.min(1, k * 2), tf: `rotateX(${(1 - o) * 90}deg)`};
    case 'flipUp':
      return {...base, o: Math.min(1, k * 2), tf: `rotateX(${(1 - ease.back(k)) * -95}deg)`};
    case 'flip':
      return {...base, o: Math.min(1, k * 2), tf: `rotateY(${(1 - o) * 90}deg)`};
    case 'blurRoll':
      return {...base, o, tf: `translateY(${(1 - o) * 0.7}em)`, filter: `blur(${(1 - o) * 10}px)`};
    case 'bounceLeft':
      return {...base, o: Math.min(1, k * 3), tf: `translateX(${(1 - ease.back(k)) * 1.6}em)`};
    case 'dissolve':
      return {...base, o, filter: `blur(${(1 - o) * 8}px)`};
    case 'perspective':
      return {...base, o, tf: `translateX(${(1 - o) * 1.2}em) rotateY(${(1 - o) * -55}deg)`};
    case 'spinIn':
      return {...base, o, tf: `rotate(${(1 - o) * -200}deg) scale(${o})`};
    case 'pop':
      return {...base, o: Math.min(1, k * 3), tf: `scale(${mix(0.6, 1, ease.back(k))})`};
    case 'drop': {
      // 自由落体到位 + 一次小回弹
      const fall = k < 0.7 ? 1 - Math.pow(k / 0.7, 2) : 0;
      const bounce = k >= 0.7 ? Math.sin(((k - 0.7) / 0.3) * Math.PI) * 0.08 : 0;
      return {...base, o: Math.min(1, k * 4), tf: `translateY(${-fall * 1.4 - bounce}em)`};
    }
    case 'tear': {
      // 前 40%：一条细线从中间向两边拉开；后 60%：字撕开，红蓝错位 + 左右抖，越来越稳
      if (k < 0.4) return {...base, o: k > 0 ? 1 : 0, show: k > 0, tf: `scaleY(0.06) scaleX(${ease.out(k / 0.4)})`};
      const g = (k - 0.4) / 0.6;
      const jit = (rnd(i, Math.floor(k * 30)) - 0.5) * 0.25 * (1 - g);
      return {...base, tf: `translateX(${jit}em) scaleY(${mix(0.3, 1, ease.out(Math.min(1, g * 2)))})`, split: (1 - g) * 0.08};
    }
    default: // 擦开 / 露出 / 圆形扫描 / 收拢：行级处理
      return {...base, o: k > 0 ? 1 : 0};
  }
};

/** 行级遮罩（擦开 / 露出 / 圆形扫描） */
const lineMask = (e: FxIn, k: number): React.CSSProperties => {
  if (k >= 1) return {};
  const pct = k * 100;
  switch (e) {
    case 'wipe': {
      const m = `linear-gradient(110deg, #000 ${pct * 1.25 - 25}%, transparent ${pct * 1.25}%)`;
      return {WebkitMaskImage: m, maskImage: m};
    }
    case 'circleWipe': {
      const m = `radial-gradient(circle at 50% 50%, #000 ${pct * 0.9}%, transparent ${pct * 0.9 + 12}%)`;
      return {WebkitMaskImage: m, maskImage: m};
    }
    case 'revealRight':
      return {clipPath: `inset(-20% ${100 - pct}% -20% -5%)`};
    case 'revealLeft':
      return {clipPath: `inset(-20% -5% -20% ${100 - pct}%)`};
    case 'revealDown':
      return {clipPath: `inset(-10% -5% ${100 - pct}% -5%)`};
    case 'revealUp':
      return {clipPath: `inset(${100 - pct}% -5% -10% -5%)`};
    default:
      return {};
  }
};
const LINE_MASKS: FxIn[] = ['wipe', 'circleWipe', 'revealRight', 'revealLeft', 'revealDown', 'revealUp'];

/** 一段字 */
export const FxText: React.FC<{p: FxPiece}> = ({p}) => {
  const th = useContext(ThemeCtx);
  const t = useSec();
  if (t < p.at - 0.001) return null;
  if (!p.text && !p.shape) return null; // 只当音效点
  const chars = [...p.text];
  const n = chars.length;
  const enter = p.enter ?? 'fade';
  const exitP = p.until !== undefined ? p01(t, p.until, p.exitDur ?? (p.exit === 'lieDown' ? 0.9 : 0.35)) : 0;
  if (exitP >= 1) return null;
  const blockColor = p.block === true ? th.accent : p.block || undefined;
  const blockOn = !!blockColor && (p.blockAt === undefined || t >= p.blockAt);
  const color =
    p.blockAt !== undefined
      ? blockOn
        ? th.ink
        : p.color ?? (p.tone ? th[p.tone] : th.main)
      : p.color ?? (p.tone ? th[p.tone] : blockColor ? th.ink : th.main);
  const size = p.size;
  const fontKey = p.font ?? (th.keyFont && (p.key || p.tone === 'accent') ? th.keyFont : th.font);
  const shadowKind = p.shadow ?? (blockOn ? 'none' : p.opacity !== undefined && p.opacity < 0.6 ? 'none' : th.shadow);

  // 位置关键帧
  let dx = 0;
  let dy = 0;
  let sc = 1;
  if (p.from) {
    const k = ease.inOut(p01(t, p.from.at ?? p.at, p.from.dur ?? 0.5));
    dx = (p.from.dx ?? 0) * (1 - k);
    dy = (p.from.dy ?? 0) * (1 - k);
    sc = mix(p.from.scale ?? 1, 1, k);
  }
  if (p.move) {
    const k = ease.inOut(p01(t, p.move.at, p.move.dur ?? 0.45));
    dx += (p.move.dx ?? 0) * k;
    dy += (p.move.dy ?? 0) * k;
    sc *= mix(1, p.move.scale ?? 1, k);
  }
  // 出场
  let exO = 1;
  let exTf = '';
  let exFilter = '';
  const ex = p.exit ?? 'fade';
  if (exitP > 0) {
    const k = ease.in(exitP);
    exO = ex === 'none' ? 1 : ex === 'lieDown' ? 1 - clamp01((exitP - 0.75) / 0.25) : 1 - k;
    if (ex === 'blurOut' || ex === 'dissolve') exFilter = `blur(${k * (ex === 'dissolve' ? 6 : 12)}px)`;
    if (ex === 'slideLeft') exTf = `translateX(${-k * 0.8}em)`;
    if (ex === 'slideDown') exTf = `translateY(${k * size * 0.9}px)`;
    if (ex === 'shrink') exTf = `scale(${1 - 0.4 * k})`;
  }
  const dimO = p.dim ? mix(1, p.dim.to, ease.inOut(p01(t, p.dim.at, p.dim.dur ?? 0.4))) : 1;

  // 行级入场
  const lineK = LINE_MASKS.includes(enter) ? ease.inOut(p01(t, p.at, p.enterDur ?? DEF_DUR[enter])) : 1;
  const collapseK = enter === 'collapse' ? ease.out(p01(t, p.at, p.enterDur ?? DEF_DUR.collapse)) : 1;
  const revealShift = enter === 'revealRight' ? (1 - lineK) * -0.25 : enter === 'revealLeft' ? (1 - lineK) * 0.25 : 0;

  // 强调
  const emph = p.emph ?? 'none';
  const ef = Math.min(p.emphFrom ?? 0, n - 1);
  const et = Math.min(p.emphTo ?? n, n);
  const en = Math.max(1, et - ef);
  const emAt = p.emphAt ?? fxEndOf(p);
  const emDur = p.emphDur ?? (emph === 'laser' ? 0.9 : emph === 'recolor' ? 0.06 * en + 0.2 : emph === 'squash' ? 0.42 : 0.6);
  const loopStart = p.loopAt ?? fxEndOf(p);
  const lt = p.loop ? t - loopStart : -1;
  const emK = emph !== 'none' ? p01(t, emAt, emDur) : 0;
  const emColor = p.emphColor ?? th.accent;

  const spacing = (p.spacing ?? 0.02) + (1 - collapseK) * 0.9;
  const glowBase = emph === 'glow' && t >= emAt ? 0.55 + 0.25 * Math.sin((t - emAt) * 5) : 0;
  const caret = enter === 'typewriter' && t < fxEndOf(p) + 0.35 && Math.floor(t * 4) % 2 === 0;
  const dissolveOut = ex === 'dissolve' && exitP > 0;
  const sh = shadowFor(size, shadowKind);

  const anchorX = p.align === 'center' ? '-50%' : p.align === 'right' ? '-100%' : '0%';
  const textStyle: React.CSSProperties = {
    fontFamily: fontFor(fontKey),
    // 片段自己换了字体时不套 theme 的字重（优设标题黑只有 400，套 900 会被浏览器假加粗）
    fontWeight: p.weight ?? (fontKey !== th.font ? undefined : th.weight) ?? (fontKey === 'display' || fontKey === 'smiley' ? 400 : 800),
    fontSize: size,
    lineHeight: 1.1,
    color,
    letterSpacing: `${spacing}em`,
    whiteSpace: 'nowrap',
    writingMode: p.vertical ? 'vertical-rl' : undefined,
    textOrientation: p.vertical ? 'upright' : undefined,
  };

  const renderChars = (mirror = false) =>
    chars.map((ch, i) => {
      const c = charIn(enter, t, p, i, n);
      let col: string | undefined;
      let laser = 0;
      const j = i - ef; // 在强调范围里的序号
      const inRange = i >= ef && i < et;
      if (emph === 'recolor' && emK > 0 && inRange) col = (j + 0.5) / en <= emK ? emColor : undefined;
      if (emph === 'laser' && emK > 0 && emK < 1 && inRange) laser = Math.max(0, 1 - Math.abs(emK * (en + 1) - (j + 0.5)) / 1.2);
      const pulse = emph === 'pulse' && emK > 0 && emK < 1 ? 1 + 0.12 * Math.sin(emK * Math.PI) : 1;
      const glow = Math.max(c.glow, glowBase, laser);
      const glowCol = laser > 0 ? '#FFFFFF' : th.accent;
      // 溶解出场：逐字随机先后消失
      const dOut = dissolveOut ? 1 - clamp01(exitP * 1.8 - rnd(i, 7) * 0.8) : 1;
      // 循环动作 / 挤压 / 躺下
      let extra = '';
      let origin = enter === 'grow' || enter === 'flipUp' ? '50% 100%' : enter === 'fold' ? '50% 0%' : '50% 50%';
      const amp = p.loopDur ? clamp01(1 - lt / p.loopDur) : 1;
      if (lt >= 0 && amp > 0) {
        if (p.loop === 'shake') extra += ` translate(${Math.sin(lt * 53 + i * 1.7) * 0.05 * amp}em, ${Math.cos(lt * 47 + i * 2.3) * 0.05 * amp}em) rotate(${Math.sin(lt * 41 + i) * 4 * amp}deg)`;
        if (p.loop === 'wave') extra += ` translateY(${Math.sin(lt * 6 - i * 0.75) * 0.14 * amp}em) rotate(${Math.cos(lt * 6 - i * 0.75) * 6 * amp}deg)`;
        if (p.loop === 'beat') {
          extra += ` scale(${1 + 0.3 * amp * Math.max(0, Math.sin(lt * 6 + (i % 2) * Math.PI))})`;
          origin = '50% 100%';
        }
        if (p.loop === 'sway') {
          extra += ` rotate(${Math.sin(lt * 4.2) * 9}deg)`;
          origin = '50% 100%';
        }
        if (p.loop === 'droop') {
          const dk = E.inOut(clamp01(lt / 0.9));
          extra += ` translateY(${dk * Math.sin(((i + 0.5) / n) * Math.PI) * 0.4 + Math.sin(lt * 3 + i) * 0.03}em) rotate(${dk * ((i + 0.5) / n - 0.5) * -24}deg)`;
        }
        if (p.loop === 'hop') extra += ` translateY(${-Math.abs(Math.sin(lt * 9 + i * 0.6)) * 0.18}em)`;
      }
      if (emph === 'squash' && emK > 0 && emK < 1) {
        const s = Math.sin(emK * Math.PI);
        extra += ` scale(${1 - 0.3 * s * (1 - emK * 0.5)}, ${1 + 0.14 * s})`;
        origin = '50% 100%';
      }
      if (ex === 'lieDown' && exitP > 0) {
        const kk = ease.inOut(clamp01(exitP * 1.5 - (i / Math.max(1, n - 1)) * 0.5));
        extra += ` translateY(${kk * 0.22}em) rotate(${kk * 90}deg)`;
        origin = '100% 100%';
      }
      const baseSh = glow > 0.01 ? `0 0 ${size * 0.18 * glow}px ${glowCol}, 0 0 ${size * 0.4 * glow}px ${glowCol}${sh === 'none' ? '' : ', ' + sh}` : sh;
      const splitSh = c.split ? `${c.split}em 0 0 rgba(255,40,80,0.85), ${-c.split}em 0 0 rgba(40,220,255,0.85)` : '';
      const fullSh = splitSh ? (baseSh === 'none' ? splitSh : `${baseSh}, ${splitSh}`) : baseSh;
      return (
        <span
          key={i}
          style={{
            display: 'inline-block',
            opacity: (c.show ? c.o : 0) * dOut,
            transform: `${c.tf} scale(${pulse})${extra}`,
            transformOrigin: origin,
            filter: c.filter || undefined,
            color: col,
            textShadow: mirror ? 'none' : fullSh,
          }}
        >
          {ch === ' ' ? ' ' : ch}
        </span>
      );
    });

  // 竖向渐变灌色：上面盖一层 emphColor，按进度从上往下露
  const fillLayer =
    emph === 'gradientFill' && emK > 0 ? (
      <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 0 ${(1 - ease.inOut(emK)) * 100}% 0)`, pointerEvents: 'none'}}>
        <div style={{...textStyle, color: emColor}}>
          {chars.map((ch, i) => (
            <span key={i} style={{display: 'inline-block', textShadow: sh}}>
              {ch}
            </span>
          ))}
        </div>
      </div>
    ) : null;

  const blockK = blockColor ? ease.inOut(p01(t, p.blockAt ?? p.at, 0.35)) : 0;
  const underColor = p.underline === true ? th.accent : p.underline || undefined;
  const underK = underColor ? ease.inOut(p01(t, fxEndOf(p), 0.35)) : 0;
  const maskStyle: React.CSSProperties =
    p.mask === 'top'
      ? {WebkitMaskImage: 'linear-gradient(180deg,#000 45%,transparent 72%)', maskImage: 'linear-gradient(180deg,#000 45%,transparent 72%)'}
      : p.mask === 'bottom'
        ? {WebkitMaskImage: 'linear-gradient(0deg,#000 45%,transparent 72%)', maskImage: 'linear-gradient(0deg,#000 45%,transparent 72%)'}
        : p.mask === 'upper'
          ? {WebkitMaskImage: 'linear-gradient(180deg,#000 49%,transparent 52%)', maskImage: 'linear-gradient(180deg,#000 49%,transparent 52%)'}
          : p.mask === 'lower'
            ? {WebkitMaskImage: 'linear-gradient(180deg,transparent 48%,#000 51%)', maskImage: 'linear-gradient(180deg,transparent 48%,#000 51%)'}
            : {};

  const outer: React.CSSProperties = {
    position: 'absolute',
    left: p.x,
    top: p.y,
    transform: `translate(${anchorX}, -50%) translate(${dx}px, ${dy}px) scale(${sc}) ${exTf} ${p.rotate ? `rotate(${p.rotate}deg)` : ''} ${p.italic && fontKey === 'display' ? 'skewX(-10deg)' : ''}`, // 斜切只配优设标题黑；普惠体保持正体，和斜体的得意黑字幕拉开
    transformOrigin: p.align === 'right' ? '100% 50%' : p.align === 'center' ? '50% 50%' : '0% 50%',
    opacity: exO * dimO * (p.opacity ?? 1),
    filter: [p.blur ? `blur(${p.blur}px)` : '', exFilter].join(' ').trim() || undefined,
  };

  // 形状段：分隔线 / 斜杠条 / 高亮横条，按 grow 方向长出来
  if (p.shape) {
    const g = p.shape.grow ?? 'x';
    const sk = g === 'none' ? 1 : ease.inOut(p01(t, p.at, p.enterDur ?? 0.35));
    const fill = p.color ?? (p.tone ? th[p.tone] : th.accent);
    return (
      <div style={outer}>
        <div
          style={{
            width: p.shape.w,
            height: p.shape.h,
            borderRadius: p.shape.r ?? Math.min(p.shape.w, p.shape.h) * 0.25,
            background: fill,
            transform: g === 'y' ? `scaleY(${sk})` : g === 'x' ? `scaleX(${sk})` : undefined,
            transformOrigin: g === 'y' ? '50% 0%' : '0% 50%',
            boxShadow: shadowFor(Math.max(p.shape.h, 40), 'soft'),
          }}
        />
      </div>
    );
  }

  return (
    <div style={outer}>
      <div style={{position: 'relative', transform: p.tilt ? `perspective(900px) rotateX(${p.tilt * 0.35}deg) rotateY(${-p.tilt}deg) rotateZ(${-p.tilt * 0.3}deg)` : undefined}}>
        {blockColor ? (
          <div style={{position: 'absolute', ...(p.blockPad ? {left: -p.blockPad.x * size, right: -p.blockPad.x * size, top: -p.blockPad.y * size, bottom: -p.blockPad.y * size} : {left: '-0.14em', right: '-0.14em', top: '6%', bottom: '2%'}), background: blockColor, borderRadius: size * 0.12, transformOrigin: '0% 50%', transform: `scaleX(${blockK})`, boxShadow: shadowFor(size, 'soft')}} />
        ) : null}
        <div style={{...textStyle, position: 'relative', transform: `translateX(${revealShift}em)`, ...lineMask(enter, lineK), ...maskStyle}}>
          {renderChars()}
          {caret ? <span style={{display: 'inline-block', marginLeft: '0.05em', textShadow: sh}}>_</span> : null}
          {fillLayer}
        </div>
        {underColor ? (
          <div style={{position: 'absolute', left: 0, right: 0, bottom: -size * 0.1, height: Math.max(4, size * 0.06), borderRadius: size * 0.03, background: underColor, transformOrigin: '0% 50%', transform: `scaleX(${underK})`, boxShadow: shadowFor(size, 'soft')}} />
        ) : null}
        {p.reflection ? (
          <div style={{position: 'absolute', left: 0, top: '100%', transform: 'scaleY(-1)', opacity: 0.32, WebkitMaskImage: 'linear-gradient(0deg,#000,transparent 75%)', maskImage: 'linear-gradient(0deg,#000,transparent 75%)'}}>
            {/* 倒影跟本体用同一个入场遮罩，不会先于字出现 */}
            <div style={{...textStyle, transform: `translateX(${revealShift}em)`, ...lineMask(enter, lineK)}}>{renderChars(true)}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** 一组片段放进盒子里；theme 不传 = 品牌默认（只覆盖要改的键） */
export const CaptionFX: React.FC<{pieces: FxPiece[]; box?: {x: number; y: number; w: number; h: number}; theme?: Partial<FxTheme>; debug?: boolean}> = ({pieces, box = fxBox(), theme, debug}) => (
  <ThemeCtx.Provider value={{...FX_THEME, ...theme}}>
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, outline: debug ? '2px dashed rgba(255,255,255,0.4)' : undefined}}>
        {pieces.map((p, i) => (
          <FxText key={i} p={p} />
        ))}
      </div>
    </AbsoluteFill>
  </ThemeCtx.Provider>
);

// ── 盒子：横竖版常用位置（不写按画布方向自动选）──
/**
 * 2026-10-20 加竖版 3 个备选位（参考片 05：关键句每次换位置，连续两次不放同一处，永远避开脸）：
 *   portrait-top 头顶上方横排（人物在画面中下部时）· portrait-side 右侧竖条（配 fx.vertical 竖排）· portrait-lowleft 左下斜排（人物偏右时）
 * 用之前先看本片人物脸在哪：脸的框和盒子不能重叠。
 */
export type FxBoxName = 'portrait-chest' | 'portrait-lower' | 'portrait-top' | 'portrait-side' | 'portrait-lowleft' | 'landscape-right' | 'landscape-lower' | 'landscape-center' | 'stage';
export const fxBox = (where?: FxBoxName) => {
  const portrait = H > W;
  const k = where ?? (portrait ? 'portrait-chest' : 'landscape-right');
  switch (k) {
    case 'portrait-chest': // 竖版胸前（y 880–1300）：配 CK51 人物上移
      return {x: 60, y: 880, w: 960, h: 420};
    case 'portrait-lower': // 竖版下半屏（全屏 B-roll / 托盘上）
      return {x: 60, y: 1060, w: 880, h: 480};
    case 'portrait-top': // 竖版头顶上方（y 170–500）：人物站在中下部、头顶有空时
      return {x: 60, y: 170, w: 960, h: 330};
    case 'portrait-side': // 竖版右侧竖条（x 760–1040）：竖排关键词，人物居中偏左时
      return {x: 760, y: 300, w: 280, h: 760};
    case 'portrait-lowleft': // 竖版左下（y 1180–1560）：斜排，人物偏右时
      return {x: 40, y: 1180, w: 820, h: 380};
    case 'landscape-right': // 横版人物视线方向（人坐左侧朝右看，右边是显示器）
      return {x: 1000, y: 380, w: 860, h: 420};
    case 'landscape-lower': // 横版下三分之一（人物缩成小窗 / 全屏素材时）
      return {x: 240, y: 600, w: 1440, h: 360};
    case 'landscape-center': // 横版正中（整屏只放这句话时）
      return {x: 260, y: 300, w: 1400, h: 480};
    default: // 演示舞台
      return portrait ? {x: 60, y: 520, w: 960, h: 620} : {x: 260, y: 170, w: 1400, h: 560};
  }
};

// ── 音效：参考片每段都是“动势 + 落点”两层（打字 + 空格键、吸入 + 水滴、模糊发光 + 粒子、折叠 + 纸张……），这里照这个配 ──
/** 入场那一下的动势声 */
const SFX_IN: Partial<Record<FxIn, KitSfxName>> = {
  typewriter: 'typing', randomType: 'typing', grow: 'pop', rollIn: 'whoosh-fast', zipper: 'whoosh-fast', slideRight: 'whoosh-soft',
  slideLeft: 'whoosh-soft', suckIn: 'whoosh-cine', zoomIn: 'pop', shrinkIn: 'whoosh-fast', blurGlow: 'zap', fold: 'page', flipUp: 'page2',
  flip: 'page', blurRoll: 'whoosh-soft', bounceLeft: 'snap', wipe: 'marker', circleWipe: 'swell', revealRight: 'whoosh-soft', revealLeft: 'whoosh-soft',
  revealDown: 'whoosh-soft', revealUp: 'whoosh-soft', dissolve: 'zap', perspective: 'whoosh-fast', spinIn: 'snap', collapse: 'whoosh-fast', pop: 'pop',
  drop: 'whoosh-soft', tear: 'tear',
};
/** 关键词落定那一下的落点声 */
const SFX_LAND: Partial<Record<FxIn, KitSfxName>> = {
  typewriter: 'click', randomType: 'click', grow: 'ding', rollIn: 'tick', zipper: 'click', suckIn: 'ding', zoomIn: 'land', shrinkIn: 'land',
  blurGlow: 'ding', fold: 'land', flipUp: 'land', flip: 'click2', bounceLeft: 'land', wipe: 'ding', revealRight: 'tick', revealLeft: 'tick',
  perspective: 'land', spinIn: 'ding', collapse: 'stamp', pop: 'land', drop: 'land', tear: 'glitch',
};
const SFX_EMPH: Partial<Record<FxEmph, KitSfxName>> = {glow: 'ding', laser: 'stinger', recolor: 'tick', gradientFill: 'swell', pulse: 'pop', squash: 'squash'};
/** 一组片段的音效点：每段入场一个动势声，关键词落定一个落点声，强调一个；间隔 < 0.12 秒的合并，1 秒内最多 2 个（sound-design 规矩） */
export const fxSfx = (pieces: FxPiece[], fps: number): SfxHit[] => {
  const cand: {sec: number; name: KitSfxName; pri: number}[] = [];
  const loud = pieces.filter((p) => !(p.opacity !== undefined && p.opacity < 0.6)); // 底纹不出声
  const words = loud.filter((p) => p.text && !p.shape);
  const keyP = words.find((p) => p.key) ?? [...words].sort((a, b) => b.size - a.size)[0];
  for (const p of loud) {
    const inName = p.sfx === undefined ? SFX_IN[p.enter ?? 'fade'] : p.sfx;
    // 空字的“音效点”是模板专门放的（情绪词配对声、聚合那一下），和关键词同级
    if (inName) cand.push({sec: p.at, name: inName, pri: p === keyP || !p.text ? 2 : 1});
    if (p === keyP && p.sfx !== null) {
      const land = SFX_LAND[p.enter ?? 'fade'];
      if (land) cand.push({sec: fxEndOf(p), name: land, pri: 3});
    }
    if (p.emph && p.emph !== 'none' && SFX_EMPH[p.emph]) cand.push({sec: p.emphAt ?? fxEndOf(p), name: SFX_EMPH[p.emph] as KitSfxName, pri: 2});
  }
  const keep: typeof cand = [];
  for (const c of [...cand].sort((a, b) => b.pri - a.pri || a.sec - b.sec)) {
    if (keep.some((k) => Math.abs(k.sec - c.sec) < 0.12)) continue;
    if (c.pri < 2 && keep.some((k) => Math.abs(k.sec - c.sec) < 0.5)) continue;
    if (keep.filter((k) => Math.abs(k.sec - c.sec) < 1).length >= 2) continue;
    keep.push(c);
  }
  return keep.sort((a, b) => a.sec - b.sec).map((c) => ({at: Math.round(c.sec * fps), name: c.name}));
};

// ── 字幕让位：花字在屏幕上时，普通字幕（CK47 / 横版 Captions）不出同一句 ──
/** 一组片段占用的时间窗（第一段开始 → 最后一段出场完） */
export const fxWindow = (pieces: FxPiece[], tail = 0.4) => ({at: Math.min(...pieces.map((p) => p.at)), until: Math.max(...pieces.map((p) => (p.until ?? fxEndOf(p) + 2) + tail))});
/** 把和花字时间窗重叠的字幕行去掉：<PortraitCaptions lines={fxMuteLines(LINES, [fxWindow(a), fxWindow(b)])} /> */
export const fxMuteLines = <T extends {from: number; to: number}>(lines: T[], wins: {at: number; until: number}[]) =>
  lines.filter((l) => !wins.some((w) => l.from < w.until - 0.15 && l.to > w.at + 0.15));

// ── 只放关键词（作者 2026-12-02 定：屏上只放关键词，整句留给字幕）──
/** 关键词模式里一段字最多几个字（关键词本身最好 1–4 个字） */
export const FX_KEY_CHARS = 6;
/**
 * 只留关键词：key 段、形状段（下划线 / 色条）、音效点，以及不超过 FX_KEY_CHARS 个字的短词；整句、半句（lead / line / sub 里的长句）去掉，
 * 剩下的在盒子里重新上下居中。字幕照常出，不用 fxMuteLines。新片默认这样用：
 *   const A = fxKeys(fx.leadKey(b, {...}), box);  <CaptionFX box={box} pieces={A} />  <SfxTrack hits={fxSfx(A, fps)} />
 * 什么都没去掉时原样返回（老片不调用 = 不变）。
 */
export const fxKeys = (pieces: FxPiece[], box?: {h: number}): FxPiece[] => {
  const kept = pieces.filter((p) => !p.text || !!p.shape || !!p.key || len(p.text) <= FX_KEY_CHARS);
  if (kept.length === pieces.length || !box) return kept;
  const words = kept.filter((p) => p.text && !p.shape);
  if (!words.length) return kept;
  const top = Math.min(...words.map((p) => p.y - p.size / 2));
  const bottom = Math.max(...words.map((p) => p.y + p.size / 2));
  const dy = box.h / 2 - (top + bottom) / 2;
  return kept.map((p) => ({...p, y: p.y + dy}));
};
/** 关键词模式自查：返回超过 FX_KEY_CHARS 个字的段（多半是整句，没用 fxKeys 或者 key 写成了一句话） */
export const fxLongPieces = (pieces: FxPiece[]) => pieces.filter((p) => p.text && !p.shape && len(p.text) > FX_KEY_CHARS).map((p) => p.text);

// ── 排版模板（31 种）。b = 盒子宽高；u = 主字号（不写按盒子算）──
/** at = 第一拍；t2 = 第二拍（关键词出来的时刻，对准口播里说到它的那一下，不写按默认间隔）；until = 整组出场 */
type Box = {w: number; h: number};
type Base = {at: number; t2?: number; until?: number; u?: number};
const T2 = (o: Base, d: number) => o.t2 ?? o.at + d;
const U = (b: Box, u?: number) => u ?? Math.round(Math.min(b.w / 6.2, b.h / 2.6));
const fin = (ps: FxPiece[], until?: number): FxPiece[] => (until === undefined ? ps : ps.map((p) => ({...p, until: p.until ?? until})));
const len = (s: string) => [...s].length;
/** 字号下限（作者 2026-10-19：优设标题黑的小字比字幕还小、看不清）：画面上任何一行字的最终字号不小于字幕——竖版 64、横版 46；带缩小位移的按缩小后的大小算 */
export const FX_MIN_SIZE = H > W ? 64 : 46;
const sz = (v: number, scale = 1) => Math.max(v, FX_MIN_SIZE / scale);

/** 每个模板什么时候用（口播信号 → 模板）。剪辑的人 / Agent 挑模板用 */
export const FX_WHEN: Record<FxLayoutName, string> = {
  leadKey: '一句话里有一个“题眼”词：先抛问题 / 铺垫，再亮出关键词（“怎么突出重点——字幕”）',
  keyUnder: '一个大概念 + 一句补充说明：大词定调，小字解释（“字幕 / 不仅可以这么排”）',
  stagger2: '两句对仗、前后呼应、一问一答；第三拍可压一个结论（“其他内容 / 写在这里”→“重点内容在这”）',
  insert: '纠正 / 补一个词进原句：“不是 A，是 [B]”“重点 [还能这样] 字幕”',
  splitFly: '强调转折词、程度词（甚至、竟然、居然、偏偏）：首尾两字飞入，中间补原话',
  block: '一句话里最要命的那几个字：色块压底，可以再换成另一个词（反转、更正）',
  underlay: '要“记住一个词”：大词垫底做氛围，上面压一句解释',
  underlayPair: '一个大词 + 两个并列小词（“欢迎 / 点赞”“省钱 / 省心”）：大词随机打出后变淡，两个小词左右压上',
  vertical: '一个大词 + 一个小问题 / 小注：竖排夹在大词中间，标题感强的关键句',
  list: '一个总词 + 分 2–4 点（拆解一 / 二 / 三、三个原因、三步）——每点跟着口播出',
  cascadeSum: '分几点讲完之后收成一个总结词：几行阶梯出现 → 激光一闪溶解 → 总结词落下',
  punct: '疑问句、反问句、惊叹句：标点放大成画面主角（style wipe = 折叠 + 擦开，适合“记得点赞收藏！”这类收尾）',
  romanize: '标题感金句、需要“装饰行”压节奏：两行中间夹拼音 / 英文 / 账号名',
  tilt3d: '轻松、调侃、“还能这样玩”这类彩蛋句：透视倾斜 + 倒影',
  converge: '两个散的词合成一个结论（“字幕 + 怎么 → 排版”）：先汇合，再让位给关键词',
  maskOver: '概念 + 方法：大词发光闪入后变淡，小字压中线说“怎么做 / 技巧”',
  fadeBase: '概念 + 方法（更安静的版本）：大词下半截羽化淡出，小字从下面升上来',
  typeGrow: '说出一个数字 / 结果 / 结论之前的铺垫：打字机打出前半句，关键词长出来（十几页、花Q、12单）',
  keyCaption: '一个词 + 一句定义 / 概括：大词雪光模糊进来，下面黑底小条打字机打出解释',
  zipperInsert: '开场钩子、“字幕可以[这样玩]”这类反常识句：大字一出，被一句小字从中间劈开',
  laserOver: '一句话里补一个“隐藏的重点”：原句先放大出现，重点小字压在中间、激光扫过',
  flipSwap: '“A 变成 B”“不是 A 是 B”的翻转：大字逐字翻成另一个词，再压一句小字',
  spinRecolor: '收尾 CTA / 口号句：逐字旋入，再扫一遍把要做的动作变色（点赞收藏）',
  stackCollapse: '铺垫一句 + 主张一句（“重点字幕 / 也可以这样放”）：铺垫变淡，主张从宽字距收拢砸下',
  keyThenLine: '先亮关键词，再给整句：关键词在中间辉光出现，然后缩到上方给整句让位',
  cta: '收尾行动号召：点赞 / 收藏 / 关注 / 下次用，阶梯式一个个落下',
  nameplate: '人物 / 门店 / 产品第一次出场：名字 + 一两行介绍 + 一句重点（技师名 + 工龄、店名 + 地址、产品名 + 卖点）；收尾号召用 style cta',
  echo: '数量、Q、情绪最重的那个词（“几万块”“重点词”）：带两层残影落下，比单纯放大更有冲击',
  gather: '先分别说了 2–4 个要素，最后归成一个概念（时间 / 地点 / 人物 → 场景；选址 / 定价 / 引流 → 开店）',
  settle: '先把关键词砸出来，说完它退回成普通一句话；可以再接一个转折 / 升华词翻转压上（外在包装 → 锦上添花）',
  act: '吐槽、调侃、情绪词、反转后的感叹：字自己演出词义（崩溃、晕、失望、电量耗尽、有想法了），一条片子 1–2 次',
};

export const fx = {
  /** ① 小引 + 大字 + 下划线。动效：模糊滚动 → 折叠（关键词）+ 小引缩到上方；音效：whoosh-soft → page → land（参考 v2-4） */
  leadKey: (b: Box, o: Base & {lead: string; key: string; keyTone?: FxTone}) => {
    const u = U(b, o.u);
    return fin(
      [
        {text: o.lead, at: o.at, x: b.w / 2, y: b.h * 0.3, align: 'center', size: sz(u * 0.5, 0.85), enter: 'blurRoll', move: {at: T2(o, 0.75) - 0.05, dy: -u * 0.22, scale: 0.85}},
        {text: o.key, at: T2(o, 0.75), x: b.w / 2, y: b.h * 0.62, align: 'center', size: u * 1.25, tone: o.keyTone ?? 'accent', enter: 'fold', underline: true, key: true},
      ],
      o.until,
    );
  },
  /** ② 大字 + 下沿压一行小字。动效：吸入 → 模糊发光 + 辉光；音效：whoosh-cine 吸入 → ding → zap（参考 v1-3） */
  keyUnder: (b: Box, o: Base & {key: string; sub: string; subTone?: FxTone}) => {
    const u = U(b, o.u);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w / 2, y: b.h * 0.42, align: 'center', size: u * 1.25, enter: 'suckIn', key: true},
        {text: o.sub, at: T2(o, 0.6), x: b.w / 2, y: b.h * 0.42 + u * 0.62, align: 'center', size: sz(u * 0.5), tone: o.subTone ?? 'accent', enter: 'blurGlow', emph: 'glow'},
      ],
      o.until,
    );
  },
  /** ③ 错位两行（+ 中间压结论）。动效：向右 / 向左露出 → 缩小砸下 + 前两行变淡；音效：whoosh-soft ×2 → land（参考 v4-2、v2-6） */
  stagger2: (b: Box, o: Base & {top: string; bottom: string; key?: string; bottomAt?: number; keyPosition?: 'stage' | 'between'}) => {
    const u = U(b, o.u);
    const ps: FxPiece[] = [
      {text: o.top, at: o.at, x: b.w * 0.1, y: b.h * 0.28, size: sz(u * 0.5), enter: 'revealRight'},
      {text: o.bottom, at: o.bottomAt ?? o.at + 0.35, x: b.w * 0.9, y: b.h * 0.64, align: 'right', size: sz(u * 0.5), enter: 'revealLeft'},
    ];
    if (o.key) {
      const kAt = T2(o, 1.1);
      // 可选：按两句文字中心的中点放关键词，长短句错落时不再只认画布中轴。
      // 与片表边界检查使用同一字宽估计；仍需用最终字体抽帧核对光学间距。
      const smallSize = sz(u * 0.5);
      const keyX = b.w / 2 + (o.keyPosition === 'between' ? (len(o.top) - len(o.bottom)) * smallSize * 1.02 / 4 : 0);
      ps[0].dim = {at: kAt, to: 0.4};
      ps[1].dim = {at: kAt, to: 0.4};
      ps.push({text: o.key, at: kAt, x: keyX, y: b.h * 0.46, align: 'center', size: u * 0.72, tone: 'accent', enter: 'shrinkIn', key: true});
    }
    return fin(ps, o.until);
  },
  /** ④ 句中插入。动效：两半露出 → 被挤开 → 插入词放大弹出；音效：whoosh-soft → pop → land（参考 v4-7） */
  insert: (b: Box, o: Base & {left: string; mid: string; right: string}) => {
    const u = U(b, o.u);
    const s = sz(u * 0.5);
    const midW = len(o.mid) * s * 1.25;
    const iAt = T2(o, 0.9) - 0.1;
    return fin(
      [
        {text: o.left, at: o.at, x: b.w / 2 - s * 0.1, y: b.h / 2, align: 'right', size: s, enter: 'revealRight', move: {at: iAt, dx: -midW / 2}},
        {text: o.right, at: o.at + 0.15, x: b.w / 2 + s * 0.1, y: b.h / 2, size: s, enter: 'revealLeft', move: {at: iAt, dx: midW / 2}},
        {text: o.mid, at: iAt + 0.1, x: b.w / 2, y: b.h / 2, align: 'center', size: s * 1.25, tone: 'accent', enter: 'zoomIn', key: true},
      ],
      o.until,
    );
  },
  /** ⑤ 首尾飞入。动效：首尾两字模糊发光从两侧飞到位 → 中间小字向右缓入；音效：zap（线条滑动）→ ding（粒子）→ whoosh-soft（参考 v1-5） */
  splitFly: (b: Box, o: Base & {first: string; mid: string; last: string}) => {
    const u = U(b, o.u);
    const gap = (len(o.mid) * sz(u * 0.5)) / 2 + u * 0.55;
    return fin(
      [
        {text: o.first, at: o.at, x: b.w / 2 - gap, y: b.h / 2, align: 'center', size: u, tone: 'accent', enter: 'blurGlow', from: {dx: -b.w * 0.25, dur: 0.55}, key: true},
        {text: o.last, at: o.at, x: b.w / 2 + gap, y: b.h / 2, align: 'center', size: u, tone: 'accent', enter: 'blurGlow', from: {dx: b.w * 0.25, dur: 0.55}},
        {text: o.mid, at: T2(o, 0.6), x: b.w / 2, y: b.h / 2 + u * 0.08, align: 'center', size: sz(u * 0.5), enter: 'slideRight'},
      ],
      o.until,
    );
  },
  /** ⑥ 高亮色块（还能换词）。动效：折叠 → 色块从左擦出 → 换词时缩小砸下；音效：page → marker → land（参考 v4-6） */
  block: (b: Box, o: Base & {text: string; key: string; swap?: string; swapAt?: number; gapEm?: number}) => {
    const u = U(b, o.u);
    const s = sz(u * 0.55);
    const leftW = len(o.text) * s * 1.02;
    // 色块留白：左右 0.26 个字、上下 0.13 个字（原来贴着字，作者 2026-11-14 指出太窄）；色块比字宽，和左边的字的间距、整组宽度都把留白算进去
    const pad = {x: 0.26, y: 0.13};
    // 只在片表明确要求时做光学字距补偿；负值允许补偿估算字宽，旧片默认布局不变。
    const gap = s * ((o.gapEm ?? 0.34) + pad.x);
    const total = leftW + gap + len(o.key) * s * 1.02 + s * pad.x;
    const x0 = b.w / 2 - total / 2;
    const kx = x0 + leftW + gap;
    const swapAt = o.swapAt ?? T2(o, 1.6);
    const ps: FxPiece[] = [
      {text: o.text, at: o.at, x: x0, y: b.h / 2, size: s, enter: 'fold'},
      {text: o.key, at: T2(o, 0.35), x: kx, y: b.h / 2, size: s, block: true, blockPad: pad, enter: 'fade', until: o.swap ? swapAt : undefined, exit: 'fade', key: !o.swap, sfx: 'marker'},
    ];
    if (o.swap) ps.push({text: o.swap, at: swapAt, x: kx, y: b.h / 2, size: s, tone: 'accent', enter: 'shrinkIn', key: true});
    return fin(ps, o.until);
  },
  /** ⑦ 大字底纹。动效：小字放大弹出 → 底纹大字缩小落下（半透明）；音效：pop（底纹不出声）（参考 v4-5） */
  underlay: (b: Box, o: Base & {big: string; top: string}) => {
    const u = U(b, o.u);
    return fin(
      [
        {text: o.top, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: sz(u * 0.55), enter: 'zoomIn', italic: true, key: true},
        {text: o.big, at: T2(o, 0.45), x: b.w / 2, y: b.h / 2, align: 'center', size: u * 1.3, tone: 'accent', opacity: 0.4, blur: 1.5, enter: 'shrinkIn', italic: true},
      ],
      o.until,
    );
  },
  /** ⑦b 大字 + 左右两个小词。动效：大字随机打字机 → 变淡 → 两个小词左右露出压上；音效：typing → whoosh-soft ×2（参考 v4-8） */
  underlayPair: (b: Box, o: Base & {big: string; left: string; right: string}) => {
    const u = U(b, o.u);
    const bAt = T2(o, 0.9);
    return fin(
      [
        {text: o.big, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 1.15, tone: 'accent', italic: true, enter: 'randomType', dim: {at: bAt, to: 0.42}, key: true},
        {text: o.left, at: bAt, x: b.w * 0.2, y: b.h / 2, size: sz(u * 0.5), italic: true, enter: 'revealRight'},
        {text: o.right, at: bAt + 0.2, x: b.w * 0.8, y: b.h / 2, align: 'right', size: sz(u * 0.5), italic: true, enter: 'revealLeft', sfx: null},
      ],
      o.until,
    );
  },
  /** ⑧ 竖排旁注。动效：大字两半折叠 → 竖排小字向下露出（蒙版羽化）；音效：page → whoosh-soft（参考 v3-7） */
  vertical: (b: Box, o: Base & {key: string; note: string}) => {
    const u = U(b, o.u);
    const ch = [...o.key];
    const half = Math.ceil(ch.length / 2);
    return fin(
      [
        {text: ch.slice(0, half).join(''), at: o.at, x: b.w / 2 - u * 0.25, y: b.h / 2, align: 'right', size: u * 1.2, tone: 'accent', enter: 'fold', key: true},
        {text: ch.slice(half).join(''), at: o.at + 0.1, x: b.w / 2 + u * 0.25, y: b.h / 2, size: u * 1.2, tone: 'accent', enter: 'fold'},
        {text: o.note, at: T2(o, 0.6), x: b.w / 2, y: b.h / 2, align: 'center', size: sz(u * 0.32), vertical: true, enter: 'revealDown'},
      ],
      o.until,
    );
  },
  /** ⑨ 大字 + 右侧清单。动效：总词向右露出 → 每一条翻动出来（跟着口播一条条点）；音效：whoosh-soft → page ×N（参考 v3-2、v3-3） */
  list: (b: Box, o: Base & {key: string; items: string[]; gap?: number; itemAts?: number[]}) => {
    const u = U(b, o.u);
    const ch = [...o.key];
    const two = ch.length > 2 ? [ch.slice(0, Math.ceil(ch.length / 2)).join(''), ch.slice(Math.ceil(ch.length / 2)).join('')] : [o.key];
    const x0 = b.w * 0.14;
    const ps: FxPiece[] = two.map((s, i) => ({text: s, at: o.at + i * 0.12, x: x0, y: b.h / 2 + (i - (two.length - 1) / 2) * u * 0.95, size: u * 0.9, tone: 'accent' as FxTone, enter: 'revealRight' as FxIn, key: i === 0}));
    const lx = x0 + u * 0.9 * Math.max(...two.map(len)) + u * 0.3;
    const isz = sz(u * 0.36);
    const step = Math.max(u * 0.5, isz * 1.3);
    o.items.forEach((it, i) =>
      ps.push({text: '· ' + it, at: o.itemAts?.[i] ?? T2(o, 0.6) + i * (o.gap ?? 0.45), x: lx, y: b.h / 2 + (i - (o.items.length - 1) / 2) * step, size: isz, enter: 'flip', sfx: 'page'}),
    );
    return fin(ps, o.until);
  },
  /** ⑨b 阶梯分点 → 收成总结词。动效：几行向下露出、逐行往右下错开 → 激光扫过 + 溶解 → 总结词发光闪入；音效：whoosh-soft ×N → stinger（高音闪光）→ ding（参考 v3-4） */
  cascadeSum: (b: Box, o: Base & {items: string[]; sum: string; gap?: number; itemAts?: number[]}) => {
    const u = U(b, o.u);
    const gap = o.gap ?? 0.45;
    const last = o.itemAts?.[o.items.length - 1] ?? o.at + (o.items.length - 1) * gap;
    const sAt = T2(o, last - o.at + 0.9);
    const s = sz(u * 0.45);
    const ps: FxPiece[] = o.items.map((it, i) => ({
      text: it,
      at: o.itemAts?.[i] ?? o.at + i * gap,
      x: b.w * 0.12 + i * u * 0.75,
      y: b.h * 0.25 + i * s * 1.25,
      size: s,
      enter: 'revealDown' as FxIn,
      emph: 'laser' as FxEmph,
      emphAt: sAt - 0.55,
      emphDur: 0.45,
      until: sAt,
      exit: 'dissolve' as FxOut,
      exitDur: 0.4,
      sfx: i === 0 ? undefined : null,
    }));
    ps.push({text: o.sum, at: sAt, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 0.95, tone: 'accent', enter: 'blurGlow', key: true});
    return fin(ps, o.until);
  },
  /** ⑩ 超大标点。动效：前半句放大 → 缩到上方 → 后半句滑入（style wipe：折叠 + 羽化擦开）→ 标点放大砸下；音效：pop → whoosh-soft → impact-deep（参考 v1-6、v1-7） */
  punct: (b: Box, o: Base & {lead: string; key: string; mark: '？' | '！' | '?' | '!'; style?: 'zoom' | 'wipe'}) => {
    const u = U(b, o.u);
    const mAt = T2(o, 0.65) - 0.15;
    const ks = u * 0.72;
    const kw = len(o.key) * ks;
    const kc = b.w / 2 - u * 0.35;
    const wipe = o.style === 'wipe';
    return fin(
      [
        {text: o.lead, at: o.at, x: b.w / 2, y: b.h * 0.45, align: 'center', size: sz(u * 0.6, 0.72), italic: !wipe, enter: wipe ? 'fold' : 'zoomIn', move: {at: mAt, dx: kc + kw * 0.12 - b.w / 2, dy: -b.h * 0.18, scale: 0.72}},
        {text: o.key, at: mAt + 0.15, x: kc, y: b.h * 0.6, align: 'center', size: ks, tone: 'accent', italic: !wipe, enter: wipe ? 'wipe' : 'slideRight'},
        {text: o.mark, at: mAt + 0.45, x: kc + kw / 2 + u * 0.02, y: b.h * 0.5, size: u * 1.6, tone: 'accent', italic: true, enter: 'zoomIn', sfx: 'impact-deep', key: true},
      ],
      o.until,
    );
  },
  /** ⑪ 两行夹拼音 / 英文。动效：上行右下擦开 → 小字渐显 → 下行左移弹动；音效：marker（横幅展开）→ snap → land（参考 v2-5） */
  romanize: (b: Box, o: Base & {top: string; topKey?: string; roman: string; bottom: string}) => {
    const u = U(b, o.u);
    const ts = sz(u * 0.58);
    const ps: FxPiece[] = [{text: o.top, at: o.at, x: b.w * 0.1, y: b.h * 0.28, size: ts, enter: 'wipe'}];
    if (o.topKey) ps.push({text: o.topKey, at: o.at + 0.25, x: b.w * 0.1 + len(o.top) * ts * 1.03, y: b.h * 0.28, size: ts, tone: 'accent2', enter: 'wipe', sfx: null});
    ps.push({text: o.roman, at: o.at + 0.7, x: b.w * 0.12, y: b.h * 0.45, size: u * 0.26, font: 'body', weight: 700, spacing: 0.1, tone: 'soft', enter: 'fade', sfx: null});
    ps.push({text: o.bottom, at: T2(o, 0.75), x: b.w * 0.92, y: b.h * 0.68, align: 'right', size: u * 0.92, tone: 'accent', enter: 'bounceLeft', key: true});
    return fin(ps, o.until);
  },
  /** ⑫ 透视倾斜 + 倒影。动效：向右露出 + 向下露出，整组带透视；音效：whoosh-fast（“呼”）→ tick（参考 v3-1） */
  tilt3d: (b: Box, o: Base & {key: string; sub: string}) => {
    const u = U(b, o.u);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w * 0.3, y: b.h * 0.45, align: 'center', size: u * 0.85, tone: 'accent', tilt: 18, reflection: true, enter: 'revealRight', sfx: 'whoosh-fast', key: true},
        {text: o.sub, at: T2(o, 0.45), x: b.w * 0.42, y: b.h * 0.34, size: sz(u * 0.45), tilt: 18, reflection: true, enter: 'revealDown'},
      ],
      o.until,
    );
  },
  /** ⑬ 两词汇合 → 关键词。动效：两词从两侧飞到中间 → 模糊散掉 → 关键词缩小砸下；音效：whoosh-fast（飞）→ land（参考 v3-9） */
  converge: (b: Box, o: Base & {left: string; right: string; key: string; keyAt?: number}) => {
    const u = U(b, o.u);
    const kAt = o.keyAt ?? T2(o, 1.1);
    const s = sz(u * 0.45);
    return fin(
      [
        {text: o.left, at: o.at, x: b.w / 2, y: b.h / 2, align: 'right', size: s, enter: 'fade', from: {dx: -b.w * 0.36, dur: 0.7}, until: kAt, exit: 'blurOut', sfx: 'whoosh-fast'},
        {text: o.right, at: o.at, x: b.w / 2, y: b.h / 2, size: s, enter: 'fade', from: {dx: b.w * 0.36, dur: 0.7}, until: kAt, exit: 'blurOut', sfx: null},
        {text: o.key, at: kAt, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 1.05, tone: 'accent', enter: 'shrinkIn', key: true},
      ],
      o.until,
    );
  },
  /** ⑭ 大字发光闪入 + 小字压中线。动效：大字发光闪入 → 变淡 → 小字透视滑入；音效：zap（屏幕闪烁）→ ding → whoosh-fast（参考 v3-8） */
  maskOver: (b: Box, o: Base & {key: string; sub: string}) => {
    const u = U(b, o.u);
    const sAt = T2(o, 0.8);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 1.3, enter: 'blurGlow', dim: {at: sAt, to: 0.45}, key: true},
        {text: o.sub, at: sAt, x: b.w / 2, y: b.h / 2 + u * 0.05, align: 'center', size: sz(u * 0.45), tone: 'accent', enter: 'perspective'},
      ],
      o.until,
    );
  },
  /** ⑭b 大字下半羽化 + 小字升起。动效：大字放大出现，下半截羽化淡出（蒙版羽化）→ 小字向上露出压在下半截；音效：pop → whoosh-soft → page（参考 v3-6） */
  fadeBase: (b: Box, o: Base & {key: string; sub: string}) => {
    const u = U(b, o.u);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w / 2, y: b.h * 0.42, align: 'center', size: u * 1.3, tone: 'accent', enter: 'zoomIn', mask: 'top', key: true},
        {text: o.sub, at: T2(o, 0.6), x: b.w / 2, y: b.h * 0.42 + u * 0.42, align: 'center', size: sz(u * 0.45), enter: 'revealUp'},
      ],
      o.until,
    );
  },
  /** ⑮ 打字机 + 关键词长出来。动效：复古打字机（带光标）→ 前半句缩小让位 → 关键词生长；音效：typing → click（空格键）→ ding（参考 v1-2） */
  typeGrow: (b: Box, o: Base & {lead: string; key: string}) => {
    const u = U(b, o.u);
    const s = sz(u * 0.55, 0.82);
    const lw = len(o.lead) * s * 1.04;
    const kw = len(o.key) * u * 0.95;
    const total = lw * 0.82 + u * 0.1 + kw;
    const typeEnd = o.t2 !== undefined ? o.t2 - 0.1 : o.at + 0.07 * len(o.lead) + 0.1;
    return fin(
      [
        {text: o.lead, at: o.at, x: b.w / 2 - lw / 2, y: b.h / 2, size: s, enter: 'typewriter', move: {at: typeEnd, dx: -(total / 2 - lw / 2), scale: 0.82}},
        {text: o.key, at: typeEnd + 0.1, x: b.w / 2 - total / 2 + lw * 0.82 + u * 0.1, y: b.h / 2, size: u * 0.95, tone: 'accent', enter: 'grow', key: true},
      ],
      o.until,
    );
  },
  /** ⑮b 大字 + 黑底小条打字。动效：大字雪光模糊进来 → 下面一条深色底条，小字打字机打出；音效：zap → ding → typing（参考 v3-5） */
  keyCaption: (b: Box, o: Base & {key: string; sub: string}) => {
    const u = U(b, o.u);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w / 2, y: b.h * 0.4, align: 'center', size: u * 1.1, tone: 'accent', enter: 'blurGlow', key: true},
        {text: o.sub, at: T2(o, 0.7), x: b.w / 2, y: b.h * 0.4 + u * 0.78, align: 'center', size: sz(u * 0.4), block: 'rgba(20,18,16,0.82)', tone: 'main', enter: 'typewriter'},
      ],
      o.until,
    );
  },
  /** ⑯ 大字被小字劈开。动效：大字滚入 → 上下半截被拉链分开（单双字上下错开）→ 小字向右滑进中缝；音效：whoosh-fast（齿轮）→ click（回忆刷一下）（参考 v1-1、v4-1） */
  zipperInsert: (b: Box, o: Base & {key: string; mid: string}) => {
    const u = U(b, o.u);
    const ks = u * 1.05;
    const sAt = T2(o, 0.7);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: ks, tone: 'accent', italic: true, enter: 'rollIn', mask: 'upper', move: {at: sAt, dy: -ks * 0.36}, key: true},
        {text: o.key, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: ks, tone: 'accent', italic: true, enter: 'rollIn', mask: 'lower', move: {at: sAt, dy: ks * 0.36}, sfx: null},
        {text: o.mid, at: sAt + 0.12, x: b.w / 2, y: b.h / 2, align: 'center', size: sz(u * 0.5), enter: 'zipper', sfx: 'click'},
      ],
      o.until,
    );
  },
  /** ⑰ 原句 + 中间压隐藏重点 + 激光。动效：原句放大出现 → 重点小字放大压在中间 → 激光雕刻扫过、原句变淡；音效：pop → click（空格键）→ stinger（高音闪光）（参考 v1-4） */
  laserOver: (b: Box, o: Base & {line: string; key: string}) => {
    const u = U(b, o.u);
    const kAt = T2(o, 0.7);
    return fin(
      [
        {text: o.line, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 0.85, enter: 'zoomIn', dim: {at: kAt, to: 0.55}},
        {text: o.key, at: kAt, x: b.w / 2, y: b.h / 2, align: 'center', size: sz(u * 0.48), tone: 'accent', enter: 'zoomIn', emph: 'laser', emphAt: kAt + 0.4, key: true, sfx: 'click'},
      ],
      o.until,
    );
  },
  /** ⑱ 逐字翻成另一个词 + 压小字。动效：原词出现 → 新词逐字向上翻转（弹簧）盖掉原词 → 变淡 → 小字压中间；音效：page2（页面切换）→ pop（提示音）→ click（手指点击）（参考 v2-3） */
  flipSwap: (b: Box, o: Base & {from: string; to: string; sub?: string; subAt?: number}) => {
    const u = U(b, o.u);
    const ks = u * 1.1;
    const fAt = T2(o, 0.7);
    const nTo = len(o.to);
    const ps: FxPiece[] = [
      {text: o.from, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: ks, enter: 'zoomIn', until: fAt + 0.08 * nTo, exit: 'fade', exitDur: 0.25},
      {text: o.to, at: fAt, x: b.w / 2, y: b.h / 2, align: 'center', size: ks, enter: 'flipUp', stagger: 0.12, key: true},
    ];
    if (o.sub) {
      const sAt = o.subAt ?? fAt + 0.12 * nTo + 0.5;
      ps[1].dim = {at: sAt, to: 0.45};
      ps.push({text: o.sub, at: sAt, x: b.w / 2, y: b.h / 2, align: 'center', size: sz(u * 0.42), tone: 'accent', enter: 'zoomIn', sfx: 'click'});
    }
    return fin(ps, o.until);
  },
  /** ⑲ 逐字旋入 + 扫一遍变色。动效：整句逐字旋入 → 圆形扫描把要做的动作变色（emphFrom / emphTo 选字）；音效：snap → tick（旋转）（参考 v3-10） */
  spinRecolor: (b: Box, o: Base & {line: string; from?: number; to?: number}) => {
    const u = U(b, o.u);
    return fin(
      [{text: o.line, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: sz(u * 0.58), enter: 'spinIn', emph: 'recolor', emphAt: T2(o, 0.06 * len(o.line) + 0.5), emphFrom: o.from ?? 0, emphTo: o.to, key: true}],
      o.until,
    );
  },
  /** ⑳ 铺垫变淡 + 主张收拢砸下。动效：铺垫小字吸入 → 主张字距从很宽收拢到正常 → 铺垫变淡；音效：whoosh-cine（枪拉栓）→ stamp（照相咔嚓）（参考 v4-3） */
  stackCollapse: (b: Box, o: Base & {lead: string; key: string}) => {
    const u = U(b, o.u);
    const kAt = T2(o, 0.8);
    return fin(
      [
        {text: o.lead, at: o.at, x: b.w / 2, y: b.h * 0.3, align: 'center', size: sz(u * 0.5), enter: 'suckIn', dim: {at: kAt, to: 0.55}},
        {text: o.key, at: kAt, x: b.w / 2, y: b.h * 0.6, align: 'center', size: u * 0.78, tone: 'accent', italic: true, enter: 'collapse', key: true},
      ],
      o.until,
    );
  },
  /** ㉑ 先亮关键词，再给整句。动效：关键词辉光放大在中间 → 缩到右上 → 整句放大出现在下方；音效：ding（综艺开场）→ whoosh-soft（移动镜头）（参考 v4-4） */
  keyThenLine: (b: Box, o: Base & {key: string; line: string}) => {
    const u = U(b, o.u);
    const lAt = T2(o, 0.9);
    return fin(
      [
        {text: o.key, at: o.at, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 1.15, tone: 'accent', italic: true, enter: 'blurGlow', emph: 'glow', emphAt: o.at + 0.5, move: {at: lAt - 0.15, dx: b.w * 0.22, dy: -b.h * 0.2, scale: 0.6}, key: true},
        {text: o.line, at: lAt, x: b.w / 2, y: b.h * 0.62, align: 'center', size: sz(u * 0.55), enter: 'zoomIn', sfx: 'whoosh-soft'},
      ],
      o.until,
    );
  },
  /** ㉒ 收尾阶梯。动效：第一个放大弹出，后面向左滑入，逐个往右下排；音效：pop → whoosh-soft ×N → land（参考 v2-7） */
  cta: (b: Box, o: Base & {words: string[]; gap?: number}) => {
    const u = U(b, o.u);
    return fin(
      o.words.map((w, i) => ({
        text: w,
        at: i === 0 ? o.at : (o.t2 ?? o.at + (o.gap ?? 0.55)) + (i - 1) * (o.gap ?? 0.55),
        x: b.w * (0.12 + i * 0.2),
        y: b.h * (0.3 + i * 0.2),
        size: sz(u * (i === 0 ? 0.5 : 0.62)),
        tone: (i === 0 ? 'accent' : 'main') as FxTone,
        enter: (i === 0 ? 'zoomIn' : 'slideLeft') as FxIn,
        key: i === o.words.length - 1,
      })),
      o.until,
    );
  },

  // ── 2026-10-20 第二批（12 条参考片里的 5 条字幕片：人名条 7 式、残影、聚合、大字先行再归位、情绪词表演）──

  /**
   * ㉓ 人名 / 门店 / 产品介绍条（7 式，参考 10-20 第 02 条）。人物出场、门店名 + 地址、技师 + 工龄、产品名 + 卖点、收尾号召。
   *   name 名字（大字）· roman 名字旁的拼音 / 英文 · info 1–2 行介绍 · key 色块重点句 · bullets 2 行带点小注 · tiny 最底下一行装饰小字（拼音 / 英文）
   *   slash   名字 / 拼音名，介绍向左模糊滑入            音效 sparkle → whoosh-soft
   *   bar     名字 ｜ 两行介绍，下面色块重点擦出          音效 marker（擦开）→ snap（咔嚓）
   *   line    名字雪光模糊进 + 右侧两行 + 细线 + 下面一行  音效 zap → ding
   *   type    左侧小点两行 + 名字打字 → 色块垫底反白      音效 typing → whoosh-fast（呼）
   *   drop    名字逐字落下 → 变色上移，下面带点两行       音效 whoosh-soft → land → tick
   *   roll    名字圆柱滚入 → 下面色块介绍向下露出         音效 gear → marker
   *   cta     收尾号召：大字吸入 + 下划线 + 一行号召       音效 sparkle → whoosh-fast
   * 右侧放不下的介绍会自动挪到名字下面（不缩字号）。
   */
  nameplate: (
    b: Box,
    o: Base & {name: string; style?: 'slash' | 'bar' | 'line' | 'type' | 'drop' | 'roll' | 'cta'; roman?: string; info?: string | string[]; key?: string; bullets?: string[]; tiny?: string},
  ) => {
    const u = U(b, o.u);
    const style = o.style ?? 'bar';
    const x0 = b.w * 0.06;
    const ns = u * 0.95;
    const nw = len(o.name) * ns * 1.02;
    const is = sz(u * 0.38);
    const ts = Math.round(u * 0.2); // 装饰小字（拼音 / 英文），同 romanize
    const info = Array.isArray(o.info) ? o.info : o.info ? [o.info] : [];
    const t2 = T2(o, 0.75);
    const ps: FxPiece[] = [];
    const tinyAt = (y: number, at: number) => {
      if (o.tiny) ps.push({text: o.tiny, at, x: x0, y, size: ts, font: 'body', weight: 700, spacing: 0.08, tone: 'soft', enter: 'fade', sfx: null});
    };
    /** 名字右边的两行；放不下返回 false */
    const sideLines = (lines: string[], x: number, cy: number, at: number, enter: FxIn) => {
      if (!lines.length) return true;
      const room = b.w - x - b.w * 0.03;
      if (Math.max(...lines.map(len)) * is * 1.02 > room) return false;
      lines.slice(0, 2).forEach((l, i) =>
        ps.push({text: l, at: at + i * 0.12, x, y: lines.length === 1 ? cy : cy + (i - 0.5) * is * 1.15, size: is, enter, sfx: i === 0 ? undefined : null}),
      );
      return true;
    };
    const belowLines = (lines: string[], y: number, at: number, enter: FxIn, extra: Partial<FxPiece> = {}) =>
      lines.slice(0, 2).forEach((l, i) => ps.push({text: l, at: at + i * 0.15, x: x0, y: y + i * is * 1.18, size: is, enter, sfx: i === 0 ? undefined : null, ...extra}));

    if (style === 'slash') {
      ps.push({text: o.name, at: o.at, x: x0, y: b.h * 0.32, size: ns, tone: 'accent', enter: 'blurGlow', sfx: 'sparkle', key: true});
      ps.push({text: '/', at: o.at + 0.2, x: x0 + nw + u * 0.06, y: b.h * 0.36, size: ns * 0.72, tone: 'soft', italic: true, enter: 'fade', sfx: null});
      if (o.roman) ps.push({text: o.roman, at: o.at + 0.3, x: x0 + nw + u * 0.48, y: b.h * 0.4, size: sz(u * 0.34), font: 'body', weight: 800, italic: true, enter: 'slideLeft', sfx: null});
      belowLines(info, b.h * 0.66, t2, 'slideLeft', {from: {dx: u * 0.6, dur: 0.45}, blur: 0});
      tinyAt(b.h * 0.66 + is * (info.length > 1 ? 1.9 : 0.85), t2 + 0.3);
    } else if (style === 'bar') {
      ps.push({text: o.name, at: o.at, x: x0, y: b.h * 0.34, size: ns, enter: 'wipe', key: !o.key});
      const lx = x0 + nw + u * 0.18;
      ps.push({text: '', at: o.at + 0.25, x: lx, y: b.h * 0.34, size: 0, shape: {w: Math.max(4, u * 0.03), h: ns * 0.82, grow: 'y'}, tone: 'main'});
      const fits = sideLines(info, lx + u * 0.2, b.h * 0.34, o.at + 0.35, 'wipe');
      if (!fits) belowLines(info, b.h * 0.62, o.at + 0.35, 'wipe');
      const ky = fits ? b.h * 0.76 : b.h * 0.62 + is * 1.18 * Math.min(2, info.length) + is * 0.2;
      if (o.key) ps.push({text: o.key, at: t2, x: x0 + is * 0.22, y: ky, size: is, block: true, blockPad: {x: 0.22, y: 0.1}, enter: 'wipe', sfx: 'snap', key: true});
      tinyAt(ky + is * 0.95, t2 + 0.3);
    } else if (style === 'line') {
      ps.push({text: o.name, at: o.at, x: x0, y: b.h * 0.3, size: ns * 1.05, tone: 'accent', enter: 'blurGlow', key: true});
      const fits = sideLines(info, x0 + nw * 1.05 + u * 0.22, b.h * 0.3, o.at + 0.35, 'blurGlow');
      const ry = b.h * 0.3 + ns * 0.62;
      ps.push({text: '', at: o.at + 0.45, x: x0, y: ry, size: 0, shape: {w: b.w * 0.88, h: Math.max(3, u * 0.025), grow: 'x'}, tone: 'accent'});
      const lower = fits ? (o.key ? [o.key] : []) : [...info, ...(o.key ? [o.key] : [])];
      belowLines(lower, ry + is * 0.85, t2, 'zoomIn');
      tinyAt(ry + is * 0.85 + is * 1.18 * Math.max(1, Math.min(2, lower.length)) - is * 0.25, t2 + 0.3);
    } else if (style === 'type') {
      const bs = sz(u * 0.3);
      const bl = (o.bullets ?? []).slice(0, 2);
      const bw = bl.length ? Math.max(...bl.map((s) => len(s) + 1)) * bs * 1.02 + u * 0.25 : 0;
      bl.forEach((s, i) => ps.push({text: '· ' + s, at: o.at + 0.1 * i, x: x0, y: b.h * 0.34 + (i - 0.5) * bs * 1.2, size: bs, tone: 'soft', enter: 'fade', sfx: null}));
      const blockAt = t2;
      ps.push({text: o.name, at: o.at, x: x0 + bw + ns * 0.3, y: b.h * 0.34, size: ns, tone: 'accent', enter: 'typewriter', block: true, blockAt, blockPad: {x: 0.2, y: 0.12}, key: true});
      ps.push({text: '', at: blockAt, x: 0, y: 0, size: 0, sfx: 'whoosh-fast'});
      // 色块下沿 = 名字中线 + 0.67 字号；下面一行再空出半行
      const iy = b.h * 0.34 + ns * 0.67 + is * 1.05;
      belowLines(info, iy, blockAt + 0.25, 'blurRoll');
      tinyAt(iy + is * (info.length > 1 ? 2.03 : 0.85), blockAt + 0.45);
    } else if (style === 'drop') {
      ps.push({text: o.name, at: o.at, x: x0, y: b.h * 0.34, size: ns, enter: 'drop', emph: 'recolor', emphAt: t2, emphDur: 0.25, move: {at: t2, dy: -u * 0.1}, key: true});
      const bl = o.bullets ?? info;
      bl.slice(0, 2).forEach((s, i) => ps.push({text: '· ' + s, at: t2 + 0.15 + i * 0.15, x: x0, y: b.h * 0.6 + i * is * 1.18, size: is, enter: 'revealRight', sfx: i === 0 ? undefined : null}));
      tinyAt(b.h * 0.6 + is * (bl.length > 1 ? 1.9 : 0.85), t2 + 0.45);
    } else if (style === 'roll') {
      ps.push({text: o.name, at: o.at, x: b.w / 2, y: b.h * 0.34, align: 'center', size: ns, enter: 'rollIn', sfx: 'gear', key: !o.key && !info.length});
      const line = o.key ?? info[0];
      if (line) ps.push({text: line, at: t2, x: b.w / 2, y: b.h * 0.34 + ns * 0.5 + is * 0.95, align: 'center', size: is, block: true, blockPad: {x: 0.22, y: 0.1}, enter: 'revealDown', sfx: 'marker', key: true});
      if (o.tiny) ps.push({text: o.tiny, at: t2 + 0.3, x: b.w / 2, y: b.h * 0.34 + ns * 0.5 + is * 2.0, align: 'center', size: ts, font: 'body', weight: 700, spacing: 0.08, tone: 'soft', enter: 'fade', sfx: null});
    } else {
      // cta：收尾号召
      ps.push({text: o.name, at: o.at, x: b.w / 2, y: b.h * 0.3, align: 'center', size: ns, tone: 'accent', enter: 'suckIn', underline: true, sfx: 'sparkle', key: true});
      const line = o.key ?? info[0];
      // 下划线在名字下沿下方 0.1–0.16 字号处，下面那行从下划线再空 0.25 个小字号开始
      const ly = b.h * 0.3 + ns * 0.72 + is * 0.8;
      if (line) ps.push({text: line, at: t2, x: b.w / 2, y: ly, align: 'center', size: is, enter: 'rollIn', sfx: 'whoosh-fast'});
      if (o.tiny) ps.push({text: o.tiny, at: t2 + 0.3, x: b.w / 2, y: ly + is * 0.85, align: 'center', size: ts, font: 'body', weight: 700, spacing: 0.08, tone: 'soft', enter: 'fade', sfx: null});
    }
    return fin(ps, o.until);
  },

  /**
   * ㉔ 残影（参考 10-20 第 03 条 04 / 10、第 05 条“几万块”）。数量、Q、情绪最重的那个词，比单纯放大更有冲击。
   *   残影贴着主词：每层只错开约一成字高（原来 0.22–0.26 个字高，像另一行字，作者 2026-11-14 指出太远；参考片里也是贴着的）
   *   stack：小字铺垫在左上 → 关键词斜落在右下，后面拖两层半透明残影，残影 0.9 秒后散掉   音效 whoosh-fast → land（钱用 keySfx: 'coins'）
   *   trail：关键词从下往上滑入，身后跟两层残影；出场继续往下滑走                       音效 whoosh-soft → page
   */
  echo: (b: Box, o: Base & {key: string; lead?: string; style?: 'stack' | 'trail'; keySfx?: KitSfxName}) => {
    const u = U(b, o.u);
    const ps: FxPiece[] = [];
    if (o.style === 'trail') {
      const kAt = o.lead ? T2(o, 0.6) : o.at;
      if (o.lead) ps.push({text: o.lead, at: o.at, x: b.w / 2, y: b.h * 0.24, align: 'center', size: sz(u * 0.45), enter: 'fade'});
      const ks = u * 1.05;
      [2, 1].forEach((g) =>
        ps.push({text: o.key, at: kAt + g * 0.06, x: b.w / 2, y: b.h * 0.56 + g * ks * 0.09, align: 'center', size: ks, tone: 'accent', opacity: g === 1 ? 0.38 : 0.18, enter: 'fade', enterDur: 0.2, from: {dy: u * 0.7, dur: 0.5}, until: kAt + 0.75 + g * 0.08, exit: 'fade', exitDur: 0.3, sfx: null}),
      );
      ps.push({text: o.key, at: kAt, x: b.w / 2, y: b.h * 0.56, align: 'center', size: ks, tone: 'accent', enter: 'fade', enterDur: 0.25, from: {dy: u * 0.7, dur: 0.5}, exit: 'slideDown', sfx: o.keySfx ?? 'whoosh-soft', key: true});
    } else {
      const kAt = o.lead ? T2(o, 0.6) : o.at;
      if (o.lead) ps.push({text: o.lead, at: o.at, x: b.w * 0.08, y: b.h * 0.24, size: sz(u * 0.45), enter: 'revealRight'});
      const ks = u * 1.0;
      [2, 1].forEach((g) =>
        ps.push({text: o.key, at: kAt + g * 0.05, x: b.w * 0.92 - g * u * 0.035, y: b.h * 0.6 + g * ks * 0.09, align: 'right', size: ks, tone: 'accent', opacity: g === 1 ? 0.4 : 0.2, enter: 'shrinkIn', until: kAt + 0.9 + g * 0.1, exit: 'fade', exitDur: 0.35, sfx: null}),
      );
      ps.push({text: o.key, at: kAt, x: b.w * 0.92, y: b.h * 0.6, align: 'right', size: ks, tone: 'accent', enter: 'shrinkIn', sfx: o.keySfx, key: true});
    }
    return fin(ps, o.until);
  },

  /**
   * ㉕ 几个词聚成一个（参考 10-20 第 03 条 06：时间 / 地点 / 人物 → 场景）。先分别说几个要素，最后归成一个概念时用。
   *   2–4 个词散在盒子四处依次弹出 → 一起飞向中心缩小散掉 → 总结词雪光模糊出现   音效 pop ×N → whoosh-fast（聚）→ ding
   */
  gather: (b: Box, o: Base & {words: string[]; key: string; ats?: number[]; gap?: number}) => {
    const u = U(b, o.u);
    const P = [
      [0.22, 0.22],
      [0.78, 0.4],
      [0.3, 0.8],
      [0.76, 0.84],
    ];
    const gap = o.gap ?? 0.55;
    const ws = o.words.slice(0, 4);
    const ats = ws.map((_, i) => o.ats?.[i] ?? o.at + i * gap);
    const gAt = o.t2 ?? ats[ats.length - 1] + 0.75;
    // 飞向中心时的缩小是退场过程，不算落定字号，所以只按原大小守下限
    const ps: FxPiece[] = ws.map((w, i) => {
      const x = P[i][0] * b.w;
      const y = P[i][1] * b.h;
      return {text: w, at: ats[i], x, y, align: 'center', size: sz(u * 0.45), enter: 'zoomIn', move: {at: gAt, dx: b.w / 2 - x, dy: b.h / 2 - y, scale: 0.35, dur: 0.38}, until: gAt + 0.3, exit: 'blurOut', exitDur: 0.2};
    });
    ps.push({text: '', at: gAt, x: 0, y: 0, size: 0, sfx: 'whoosh-fast'});
    ps.push({text: o.key, at: gAt + 0.3, x: b.w / 2, y: b.h / 2, align: 'center', size: u * 1.05, tone: 'accent', enter: 'blurGlow', key: true});
    return fin(ps, o.until);
  },

  /**
   * ㉖ 大字先行再归位（参考 10-20 第 05 条“外在包装 → 不过是 / 外在包装 → 锦上添花”）。
   * 关键词先满宽大字砸出来，说完缩回成小字、和铺垫凑成两行；可选再弹一个新词翻转压上（转折、升华）。
   *   音效 whoosh-fast → land（大字）· 归位无声 · next：page（翻转）→ click2
   */
  settle: (b: Box, o: Base & {key: string; lead: string; next?: string; nextAt?: number}) => {
    const u = U(b, o.u);
    const bigS = Math.min(u * 1.45, (b.w * 0.94) / len(o.key));
    const finS = sz(u * 0.55);
    const x0 = b.w * 0.1;
    const sAt = T2(o, 0.9);
    const kwF = len(o.key) * finS * 1.02;
    const cy = b.h * 0.42;
    const fy = b.h * (o.next ? 0.42 : 0.56);
    const ps: FxPiece[] = [
      {text: o.key, at: o.at, x: b.w / 2, y: cy, align: 'center', size: bigS, enter: 'shrinkIn', move: {at: sAt, dx: x0 + kwF / 2 - b.w / 2, dy: fy - cy, scale: finS / bigS, dur: 0.45}, key: !o.next},
      {text: o.lead, at: sAt + 0.12, x: x0, y: fy - finS * 1.12, size: finS, enter: 'slideRight', sfx: null},
    ];
    if (o.next) {
      const nAt = o.nextAt ?? sAt + 0.9;
      ps[0].dim = {at: nAt, to: 0.5};
      ps[1].dim = {at: nAt, to: 0.5};
      ps.push({text: o.next, at: nAt, x: b.w * 0.55, y: b.h * 0.72, align: 'center', size: Math.min(u * 1.0, (b.w * 0.86) / len(o.next)), tone: 'accent', enter: 'flip', stagger: 0.06, key: true});
    }
    return fin(ps, o.until);
  },

  /**
   * ㉗ 情绪词表演（参考 10-20 第 06 条 20 组“动画 + 音效”）：字自己演出词义，声音是这个动作的拟声。
   * 吐槽、调侃、情绪词、反转后的感叹；综艺感强，一条片子 1–2 次。每种只配一个声（模板放好的音效点），不叠别的。
   *   flash 闪亮登场（雪光模糊 + 辉光，sparkle）· shock 放大震动（砸下 + 衰减抖动，impact-deep）· bounce 波浪弹跳（逐字弹出 + 波浪，pop）
   *   squash 碰碰车（两半从两边撞到一起压扁，whoosh-fast → squash）· zipper 文字拉链（单双字上下咬合，zipper）· tear 撕裂（细线 → 撕开错位，tear）
   *   shake 超强晃动（一直抖，stinger）· queue 快跑（从右边跑进来、一路小跳，whoosh-fast）· repeat3 重要的事说三遍（叠三层一层比一层大，ding3）
   *   beat 敲锣打鼓（逐字交替放大，knock）· droop 失望（逐字往下耷拉，fail）· lieDown 电量耗尽（逐字倒下出场，fail）
   *   idea 有想法了（雪光模糊，idea）· wave 如此丝滑（沿波浪起伏，whoosh-soft）· sway 摇一摇（左右摇摆，maraca）
   */
  act: (b: Box, o: Base & {text: string; kind: FxActKind}) => {
    const u = U(b, o.u);
    const s = Math.min(u * 0.9, (b.w * 0.9) / Math.max(1, len(o.text)));
    const c = {x: b.w / 2, y: b.h / 2, align: 'center' as const, size: Math.max(s, FX_MIN_SIZE), tone: 'accent' as FxTone, sfx: null, key: true};
    const cue = (name: KitSfxName, at = o.at): FxPiece => ({text: '', at, x: 0, y: 0, size: 0, sfx: name});
    const until = o.until;
    switch (o.kind) {
      case 'flash':
        return fin([{...c, text: o.text, at: o.at, enter: 'blurGlow', emph: 'glow', emphAt: o.at + 0.5}, cue('sparkle')], until);
      case 'shock':
        return fin([{...c, text: o.text, at: o.at, enter: 'shrinkIn', enterDur: 0.28, loop: 'shake', loopAt: o.at + 0.2, loopDur: 0.7}, cue('impact-deep', o.at + 0.2)], until);
      case 'bounce':
        return fin([{...c, text: o.text, at: o.at, enter: 'zoomIn', stagger: 0.08, loop: 'wave', loopDur: 1.4}, cue('pop')], until);
      case 'squash': {
        const ch = [...o.text];
        const half = Math.ceil(ch.length / 2);
        const hit = o.at + 0.32;
        // 两半的接缝按字数放，整词居中（单数字数时左半多一个字）
        const seam = b.w / 2 + (half - ch.length / 2) * c.size * 1.02;
        return fin(
          [
            {...c, x: seam, text: ch.slice(0, half).join(''), at: o.at, align: 'right', enter: 'fade', enterDur: 0.1, from: {dx: -b.w * 0.55, dur: 0.32}, emph: 'squash', emphAt: hit, key: true},
            {...c, x: seam, text: ch.slice(half).join(''), at: o.at, align: 'left', enter: 'fade', enterDur: 0.1, from: {dx: b.w * 0.55, dur: 0.32}, emph: 'squash', emphAt: hit, key: false},
            cue('whoosh-fast'),
          ],
          until,
        );
      }
      case 'zipper':
        return fin([{...c, text: o.text, at: o.at, enter: 'zipper', enterDur: 0.55}, cue('zipper')], until);
      case 'tear':
        return fin([{...c, text: o.text, at: o.at, enter: 'tear'}, cue('tear', o.at + 0.28)], until);
      case 'shake':
        return fin([{...c, text: o.text, at: o.at, enter: 'pop', loop: 'shake'}, cue('stinger')], until);
      case 'queue':
        return fin([{...c, text: o.text, at: o.at, enter: 'fade', enterDur: 0.15, from: {dx: b.w * 0.8, dur: 0.9}, loop: 'hop', loopAt: o.at}, cue('whoosh-fast')], until);
      case 'repeat3': {
        const g = o.t2 !== undefined ? (o.t2 - o.at) / 2 : 0.4;
        return fin(
          [0, 1, 2].map(
            (k): FxPiece => ({
              ...c,
              text: o.text,
              at: o.at + k * g,
              x: b.w * (0.42 + k * 0.05),
              y: b.h * (0.72 - k * 0.22),
              size: Math.max(FX_MIN_SIZE, s * (0.78 + k * 0.14)),
              rotate: -8,
              enter: 'pop',
              dim: k < 2 ? {at: o.at + (k + 1) * g, to: 0.55} : undefined,
              key: k === 2,
            }),
          ).concat([cue('ding3')]),
          until,
        );
      }
      case 'beat':
        return fin([{...c, text: o.text, at: o.at, enter: 'pop', loop: 'beat'}, cue('knock', o.at + 0.3)], until);
      case 'droop':
        return fin([{...c, text: o.text, at: o.at, enter: 'fade', loop: 'droop', loopAt: o.at + 0.35}, cue('fail', o.at + 0.35)], until);
      case 'lieDown': {
        const u2 = until ?? o.at + 1.6;
        return fin([{...c, text: o.text, at: o.at, enter: 'fade', until: u2, exit: 'lieDown'}, cue('fail', u2 + 0.1)], u2);
      }
      case 'idea':
        return fin([{...c, text: o.text, at: o.at, enter: 'blurGlow', enterDur: 0.7}, cue('idea', o.at + 0.35)], until);
      case 'wave':
        return fin([{...c, text: o.text, at: o.at, enter: 'fade', loop: 'wave'}, cue('whoosh-soft')], until);
      default:
        return fin([{...c, text: o.text, at: o.at, enter: 'pop', loop: 'sway'}, cue('maraca')], until);
    }
  },
};
export type FxActKind = 'flash' | 'shock' | 'bounce' | 'squash' | 'zipper' | 'tear' | 'shake' | 'queue' | 'repeat3' | 'beat' | 'droop' | 'lieDown' | 'idea' | 'wave' | 'sway';
export type FxLayoutName = keyof typeof fx;
