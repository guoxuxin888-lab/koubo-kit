// ⚠ 2026-10-29 作者看完 P1 风格板后否决：卡片 / 底板 / 软塑体块“很丑”，**不要在片子里用 ViPlate / ViBlock / ViChip / ViNumber / softPlastic**；只采用 VI 3D 图标（老模板里写 OBJ 的 vi-xxx，见 vi-icons.ts 的 VI_OBJ）。本文件留作试做记录。
// VI · 简洁立体3D哑光软塑（试做，参考 kit-vi 3D 图标）。
// 这个文件横版、竖版两个工程逐字节相同（只依赖 core/tokens 的 F / W / H、core/time、core/vi-icons），改了要两边一起改。
//
// 一、颜色：奶油白 + 漫画黑做主体（约七成），头巾红只给“要按的那一下”小面积，活力黄给重点 / 高光，信任青只给核验类；一屏最多再加一种强调色。
// 二、三种底板（图形段轮换）：dark 漫画黑（讲观点、开场钩子）· light 奶油白（流程、清单、对比）· yellow 活力黄（高光、结论、数字）。
// 三、材质 softPlastic()：圆角厚实体块，左前上方柔光，顶边一道受光、底边一层厚度、桌面一团接触阴影；不发光、不玻璃、不渐变炫彩。
// 四、动效 useToy()：桌上的塑料玩具——drop 掉落回弹 · pop 弹出过冲 · press 按下回弹 · slide 桌面滑行 · stack 叠高 · flip 翻面 · wobble 落定摇两下。
//     声音挂在动作上：drop / stack → toy-drop（或 land）· pop → toy-pop · press → click2 · slide → whoosh-soft · flip → page2。
// 五、人物：图形段里人物只用 圆窗 / 圆角方 / 圆角竖矩形 / 头像（viRimShadow 软塑边框）；压在实拍人身上的只放小件（数字牌、单个图标、按钮）。
// 字幕和画面字一律得意黑（F.smiley，作者 10-20 定）。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {F, H, W} from './tokens';
import {E, clamp01, mix, useSec} from './time';
import {VI_ICON_DIR, VI_ICONS, ViIconName} from './vi-icons';
import type {KitSfxName, SfxHit} from './sfx';

export const VI = {
  cream: '#FFF8EF',
  ink: '#141414',
  red: '#E11916',
  yellow: '#FFC533',
  teal: '#1D7F78',
  khaki: '#B99A72',
  lightKhaki: '#E7D6BF',
  white: '#FFFFFF',
} as const;

/** 十六进制颜色调亮（amt > 0）/ 调暗（amt < 0），amt 取 -1..1 */
export const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return `#${ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`;
};
export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// ── 底板 ──
export type ViPlateName = 'dark' | 'light' | 'yellow';
/** 每种底板上的配色：字、次要字、强调（关键词）、第二强调、体块底色、体块上的字 */
export const PLATE: Record<ViPlateName, {bg: string; glow: string; text: string; sub: string; accent: string; accent2: string; block: string; blockText: string; floor: number}> = {
  dark: {bg: VI.ink, glow: '#2A2725', text: VI.cream, sub: alpha(VI.cream, 0.62), accent: VI.yellow, accent2: VI.red, block: VI.cream, blockText: VI.ink, floor: 0.5},
  light: {bg: VI.cream, glow: VI.white, text: VI.ink, sub: alpha(VI.ink, 0.55), accent: VI.red, accent2: VI.teal, block: VI.white, blockText: VI.ink, floor: 0.16},
  yellow: {bg: VI.yellow, glow: '#FFD766', text: VI.ink, sub: alpha(VI.ink, 0.6), accent: VI.red, accent2: VI.ink, block: VI.cream, blockText: VI.ink, floor: 0.2},
};

/** 底板：纯色 + 中间一团柔光 + 底部一点桌面暗角（像摄影棚无缝背景纸） */
export const ViPlate: React.FC<{plate?: ViPlateName; children?: React.ReactNode; style?: React.CSSProperties}> = ({plate = 'dark', children, style}) => {
  const p = PLATE[plate];
  return (
    <AbsoluteFill style={{background: p.bg, ...style}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 55% at 50% 42%, ${alpha(p.glow, plate === 'dark' ? 0.9 : 0.75)} 0%, ${alpha(p.bg, 0)} 70%)`}} />
      <AbsoluteFill style={{background: `linear-gradient(180deg, ${alpha('#000000', 0)} 62%, ${alpha('#000000', p.floor * 0.35)} 100%)`}} />
      {children}
    </AbsoluteFill>
  );
};

// ── 材质 ──
/** 软塑体块：圆角厚实、顶边受光、底边厚度、桌面接触阴影。depth = 体块厚度 px；lift = 离桌面高度（掉落时变大，阴影变淡变散） */
export const softPlastic = (color: string, o: {radius?: number; depth?: number; lift?: number; onDark?: boolean} = {}): React.CSSProperties => {
  const r = o.radius ?? 36;
  const d = o.depth ?? 14;
  const lift = o.lift ?? 0;
  const sh = o.onDark ? 0.55 : 0.28;
  return {
    borderRadius: r,
    background: `linear-gradient(165deg, ${shade(color, 0.16)} 0%, ${color} 38%, ${shade(color, -0.06)} 100%)`,
    boxShadow: [
      `inset 0 ${Math.max(2, d * 0.22)}px 0 ${alpha(VI.white, 0.55)}`, // 顶边受光
      `inset 0 ${-d * 0.9}px ${d * 1.4}px ${alpha('#000000', 0.1)}`, // 下半身体积暗部
      `0 ${d}px 0 ${shade(color, -0.2)}`, // 体块厚度
      `0 ${d + 14 + lift * 0.6}px ${26 + lift * 0.8}px ${alpha('#000000', sh * (1 - Math.min(0.7, lift / 300)))}`, // 接触阴影
    ].join(', '),
  };
};

/** 人物窗口的软塑边框（圆窗 / 圆角方 / 圆角竖矩形 / 头像）：内圈漫画黑细线 + 奶油白厚边 + 厚度 + 投影；pip = 0..1（窗口从全屏缩进来时渐出） */
export const viRimShadow = (pip: number, onDark = true) =>
  pip > 0.01
    ? [
        `0 0 0 ${4 * pip}px ${VI.ink}`,
        `0 0 0 ${16 * pip}px ${VI.cream}`,
        `0 ${10 * pip}px 0 ${16 * pip}px ${shade(VI.cream, -0.2)}`,
        `0 ${30 * pip}px ${50 * pip}px ${alpha('#000000', (onDark ? 0.55 : 0.3) * pip)}`,
      ].join(', ')
    : undefined;
/** 人物窗口四种形状的默认几何（按画布自动算；竖版 1080×1920 / 横版 1920×1080）。传给 Presenter 的 shots：{mode: 'circle' | 'rect', box, radius} */
export const viPersonBox = (shape: 'circle' | 'roundSquare' | 'roundTall' | 'avatar', where: 'tl' | 'tr' | 'bl' | 'br' | 'center' = 'tl') => {
  const portrait = H > W;
  const size = {
    circle: portrait ? [360, 360] : [380, 380],
    roundSquare: portrait ? [420, 420] : [440, 440],
    roundTall: portrait ? [420, 560] : [420, 560],
    avatar: portrait ? [200, 200] : [200, 200],
  }[shape];
  const m = portrait ? 70 : 90;
  const top = portrait ? 200 : 110;
  const x = where === 'center' ? (W - size[0]) / 2 : where === 'tl' || where === 'bl' ? m : W - m - size[0];
  const y = where === 'center' ? (H - size[1]) / 2 - (portrait ? 160 : 0) : where === 'tl' || where === 'tr' ? top : H - (portrait ? 620 : 140) - size[1];
  const radius = shape === 'circle' || shape === 'avatar' ? size[0] / 2 : shape === 'roundSquare' ? 64 : 56;
  return {mode: (shape === 'circle' || shape === 'avatar' ? 'circle' : 'rect') as 'circle' | 'rect', box: {x, y, w: size[0], h: size[1]}, radius};
};

// ── 玩具动效 ──
export type ToyKind = 'drop' | 'pop' | 'press' | 'slide' | 'stack' | 'flip' | 'wobble' | 'none';
export type ToyState = {tf: string; o: number; lift: number; shadowScale: number; flipHalf: 0 | 1};
const springBack = (x: number) => 1 - Math.exp(-6 * x) * Math.cos(9 * x); // 过冲回弹
/** 某个动作在 t 时刻的样子。at = 开始；o.dx / dy 给 slide / drop 的起点距离；o.dur 覆盖时长 */
export const toyAt = (kind: ToyKind, t: number, at: number, opt: {dx?: number; dy?: number; dur?: number; wobble?: boolean} = {}): ToyState => {
  const lt = t - at;
  const base: ToyState = {tf: '', o: 1, lift: 0, shadowScale: 1, flipHalf: 0};
  if (kind === 'none') return base;
  // press / flip / wobble 作用在已经在场的东西上：开始前照常显示；drop / pop / slide / stack 是入场，开始前不出现
  if (lt < 0) return kind === 'press' || kind === 'flip' || kind === 'wobble' ? base : {...base, o: 0, tf: 'scale(0)'};
  let tf = '';
  let lift = 0;
  let shadowScale = 1;
  let o = 1;
  let flipHalf: 0 | 1 = 0;
  if (kind === 'drop' || kind === 'stack') {
    const H0 = opt.dy ?? (kind === 'stack' ? 260 : 520);
    const fall = opt.dur ?? (kind === 'stack' ? 0.24 : 0.32);
    if (lt < fall) {
      const k = lt / fall;
      const y = -H0 * (1 - k * k); // 重力加速
      lift = -y;
      tf = `translateY(${y}px) scale(0.96, 1.04)`;
      shadowScale = mix(0.45, 1, k);
    } else {
      const b = lt - fall; // 着地：压扁 → 回弹 → 小跳 → 停
      const sq = Math.exp(-9 * b) * Math.cos(16 * b);
      const hop = b < 0.3 ? Math.sin((b / 0.3) * Math.PI) * H0 * 0.05 : 0;
      tf = `translateY(${-hop}px) scale(${1 + 0.1 * sq}, ${1 - 0.12 * sq})`;
      lift = hop;
      shadowScale = 1 - hop / (H0 * 0.2);
    }
    o = clamp01(lt / 0.06);
  } else if (kind === 'pop') {
    const k = clamp01(lt / (opt.dur ?? 0.55));
    const s = k >= 1 ? 1 : springBack(k);
    tf = `scale(${s})`;
    shadowScale = s;
    o = clamp01(lt / 0.08);
  } else if (kind === 'press') {
    // 0–0.08 按下去，0.08–0.4 弹回带一点过冲
    const down = lt < 0.08 ? E.out(lt / 0.08) : 1 - springBack(clamp01((lt - 0.08) / 0.32));
    tf = `translateY(${8 * down}px) scale(${1 - 0.07 * down})`;
    shadowScale = 1 - 0.4 * down;
  } else if (kind === 'slide') {
    const k = clamp01(lt / (opt.dur ?? 0.55));
    const dx = (opt.dx ?? 600) * (1 - (k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(5 * k)));
    tf = `translateX(${dx}px)`;
    o = clamp01(lt / 0.1);
  } else if (kind === 'flip') {
    const k = E.inOut(clamp01(lt / (opt.dur ?? 0.5)));
    const ang = 180 * k;
    flipHalf = ang > 90 ? 1 : 0;
    tf = `perspective(1400px) rotateY(${flipHalf ? ang - 180 : ang}deg)`;
    lift = Math.sin(k * Math.PI) * 40;
    shadowScale = 1 - Math.sin(k * Math.PI) * 0.25;
  } else if (kind === 'wobble') {
    const a = 7 * Math.exp(-4.5 * lt) * Math.sin(13 * lt);
    tf = `rotate(${a}deg)`;
  }
  if (opt.wobble && kind !== 'wobble' && kind !== 'flip') {
    const settle = lt - (kind === 'drop' || kind === 'stack' ? (opt.dur ?? (kind === 'stack' ? 0.24 : 0.32)) : 0.3);
    if (settle > 0) tf += ` rotate(${5 * Math.exp(-4.5 * settle) * Math.sin(13 * settle)}deg)`;
  }
  return {tf, o, lift, shadowScale, flipHalf};
};
export const useToy = (kind: ToyKind, at: number, o?: Parameters<typeof toyAt>[3]) => toyAt(kind, useSec(), at, o);
/** 动作对应的声音（声音挂在动作上；落点声对准着地那一帧） */
export const TOY_SFX: Record<ToyKind, {name: KitSfxName; offset: number} | null> = {
  drop: {name: 'toy-drop', offset: 0.32},
  stack: {name: 'land', offset: 0.24},
  pop: {name: 'toy-pop', offset: 0.02},
  press: {name: 'click2', offset: 0.04},
  slide: {name: 'whoosh-soft', offset: 0.05},
  flip: {name: 'page2', offset: 0.2},
  wobble: null,
  none: null,
};
export const toySfx = (cues: {kind: ToyKind; at: number}[], fps: number): SfxHit[] =>
  cues.flatMap((c) => {
    const s = TOY_SFX[c.kind];
    return s ? [{at: Math.round((c.at + s.offset) * fps), name: s.name}] : [];
  });

// ── 基础件 ──
/** 图标：VI 3D 图标 + 桌面接触阴影；motion 给玩具动作 */
export const ViIcon: React.FC<{name: ViIconName; size: number; x?: number; y?: number; motion?: ToyKind; at?: number; dy?: number; dx?: number; wobble?: boolean; plate?: ViPlateName; style?: React.CSSProperties}> = ({name, size, x, y, motion = 'none', at = 0, dy, dx, wobble, plate = 'dark', style}) => {
  const s = useToy(motion, at, {dy, dx, wobble});
  const pos: React.CSSProperties = x !== undefined && y !== undefined ? {position: 'absolute', left: x - size / 2, top: y - size / 2} : {position: 'relative'};
  return (
    <div style={{...pos, width: size, height: size, opacity: s.o, ...style}}>
      <div style={{position: 'absolute', left: '18%', right: '18%', bottom: '2%', height: '10%', borderRadius: '50%', background: alpha('#000000', plate === 'dark' ? 0.6 : 0.25), filter: `blur(${size * 0.04}px)`, transform: `scale(${s.shadowScale})`}} />
      <Img src={staticFile(`${VI_ICON_DIR}/${name}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', transform: s.tf, transformOrigin: '50% 92%'}} />
    </div>
  );
};
export const viIconName = (n: ViIconName) => VI_ICONS[n].name;

/** 软塑体块（卡片、面板、托盘、按钮的底） */
export const ViBlock: React.FC<{w: number; h: number; x?: number; y?: number; color?: string; radius?: number; depth?: number; motion?: ToyKind; at?: number; dx?: number; dy?: number; wobble?: boolean; onDark?: boolean; children?: React.ReactNode; style?: React.CSSProperties}> = ({w, h, x, y, color = VI.cream, radius, depth, motion = 'none', at = 0, dx, dy, wobble, onDark = true, children, style}) => {
  const s = useToy(motion, at, {dx, dy, wobble});
  const pos: React.CSSProperties = x !== undefined && y !== undefined ? {position: 'absolute', left: x, top: y} : {position: 'relative'};
  return (
    <div style={{...pos, width: w, height: h, opacity: s.o, transform: s.tf, transformOrigin: '50% 100%', ...style}}>
      <div style={{position: 'absolute', inset: 0, ...softPlastic(color, {radius, depth, lift: s.lift, onDark})}} />
      <div style={{position: 'relative', width: '100%', height: '100%'}}>{children}</div>
    </div>
  );
};

/** 胶囊按钮 / 标签：软塑 + 得意黑字；dot = 左边一颗红色“按钮点” */
export const ViChip: React.FC<{text: string; x?: number; y?: number; size?: number; color?: string; textColor?: string; dot?: string; motion?: ToyKind; at?: number; dx?: number; dy?: number; onDark?: boolean}> = ({text, x, y, size = 64, color = VI.cream, textColor = VI.ink, dot, motion = 'pop', at = 0, dx, dy, onDark = true}) => {
  const s = useToy(motion, at, {dx, dy});
  const padX = size * 0.55;
  const h = size * 1.55;
  const pos: React.CSSProperties = x !== undefined && y !== undefined ? {position: 'absolute', left: x, top: y - h / 2} : {position: 'relative', display: 'inline-block'};
  return (
    <div style={{...pos, opacity: s.o, transform: s.tf, transformOrigin: '50% 100%'}}>
      <div style={{position: 'relative', height: h, display: 'flex', alignItems: 'center', gap: size * 0.3, padding: `0 ${padX}px`, ...softPlastic(color, {radius: h / 2, depth: size * 0.16, lift: s.lift, onDark})}}>
        {dot ? <div style={{width: size * 0.42, height: size * 0.42, borderRadius: '50%', ...softPlastic(dot, {radius: size, depth: size * 0.06, onDark})}} /> : null}
        <span style={{fontFamily: F.smiley, fontSize: size, color: textColor, whiteSpace: 'nowrap', lineHeight: 1}}>{text}</span>
      </div>
    </div>
  );
};

/** 数字牌：一块方体，上面一个大数字 + 下面一行小字 */
export const ViNumber: React.FC<{value: string; label?: string; x?: number; y?: number; w?: number; h?: number; color?: string; textColor?: string; motion?: ToyKind; at?: number; dy?: number; onDark?: boolean}> = ({value, label, x, y, w = 420, h = 360, color = VI.cream, textColor = VI.ink, motion = 'drop', at = 0, dy, onDark = true}) => (
  <ViBlock w={w} h={h} x={x} y={y} color={color} radius={48} depth={22} motion={motion} at={at} dy={dy} wobble onDark={onDark}>
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      <span style={{fontFamily: F.smiley, fontSize: Math.min(h * 0.5, (w * 0.82) / Math.max(1, [...value].length)), lineHeight: 1, color: textColor}}>{value}</span>
      {label ? <span style={{fontFamily: F.smiley, fontSize: Math.max(48, h * 0.15), color: alpha(textColor, 0.72), marginTop: h * 0.04}}>{label}</span> : null}
    </div>
  </ViBlock>
);

/** 画面大字（得意黑）：底板上的标题 / 关键句；accent 段落用强调色 */
export const ViTitle: React.FC<{parts: {text: string; accent?: boolean}[]; x: number; y: number; size: number; plate?: ViPlateName; align?: 'left' | 'center'; motion?: ToyKind; at?: number}> = ({parts, x, y, size, plate = 'dark', align = 'left', motion = 'pop', at = 0}) => {
  const s = useToy(motion, at);
  const p = PLATE[plate];
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(${align === 'center' ? '-50%' : '0'}, 0) ${s.tf}`, transformOrigin: align === 'center' ? '50% 100%' : '0% 100%', opacity: s.o, fontFamily: F.smiley, fontSize: size, lineHeight: 1.15, whiteSpace: 'nowrap', color: p.text}}>
      {parts.map((pt, i) => (
        <span key={i} style={{color: pt.accent ? p.accent : p.text}}>
          {pt.text}
        </span>
      ))}
    </div>
  );
};

/** 翻面方块：转到一半换成背面内容（旧 → 新、问题 → 答案） */
export const ViFlip: React.FC<{w: number; h: number; x?: number; y?: number; at: number; front: React.ReactNode; back: React.ReactNode; color?: string; backColor?: string; onDark?: boolean}> = ({w, h, x, y, at, front, back, color = VI.cream, backColor = VI.yellow, onDark = true}) => {
  const s = useToy('flip', at);
  const pos: React.CSSProperties = x !== undefined && y !== undefined ? {position: 'absolute', left: x, top: y} : {position: 'relative'};
  return (
    <div style={{...pos, width: w, height: h, transform: s.tf, transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', inset: 0, ...softPlastic(s.flipHalf ? backColor : color, {radius: 44, depth: 20, lift: s.lift, onDark})}} />
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{s.flipHalf ? back : front}</div>
    </div>
  );
};
