// CK49 变体“小玻璃签” + CK06 变体“胸前 logo 对”（2026-11-09 从“小Lin说”吸收；只学版式、进出和音效配合，颜色字体走品牌）。
// 作者 2026-11-09 定：胸前一块小签宽 ≤ 500、高 ≤ 200，人物不上移（不配 liftShots），直接贴在胸前偏下。
// 实测（逐帧 d3/C1 C2 C3 P1 P2 P3、频谱）：
//   小签进场 4–5 帧（约 0.15 秒）：从虚到实 + 透明到不透明 + 稍大缩回（M03 17.22–17.35、M06 27.77–27.87、M07 107.60–107.70）；
//   换签时旧签同一帧消失、新签照样虚进；出场是硬切（跟着下一个镜头一起没）——作者 11-09 定不要一帧消失：出场 / 换签旧签 0.15 秒淡掉（OUT_FADE）。进场只有一层很轻的气声 / 亮音，压在人声下面。
//   logo 对：一左一右夹着人，说到第一个出左边、说到第二个出右边（M01 381.6、M04 295.7 / 297.2）；
//   隔一两秒“选定”：选中的那块 0.15 秒变亮色、另一块压暗（M04 299.15–299.32），选定前一点有一声清亮的叮（频谱 2–18kHz 谐波）。
// 场合：一个词的判断 / 概念 / 标签（“消费升级”“性价比”）贴在胸前；两个对象并列（4S 店 vs 快修店、普洗 vs 精洗），最后点出选哪个。
// 尺寸：单签居中 y≈1120（脸下、字幕上），宽 ≤ 500；logo 对放 y≈910（肩到胸，避开右侧平台按钮 y 1000 以下），每块宽 ≤ 440、高 ≤ 200。
// 字：得意黑 64，单签 ≤ 6 个字（带图标 ≤ 4 个字）。人物镜头照常 full，不要上移。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type GlassTone = 'dark' | 'teal' | 'red' | 'yellow';
const TINT: Record<GlassTone, string> = {dark: '#2A2621', teal: C.teal, red: C.red, yellow: C.yellow};

/** 小签进场：0.15 秒从虚到实（参考片 4–5 帧） */
const IN = 0.15;
const enterK = (t: number, at: number) => E.out(clamp01((t - at) / IN));
/** 出场 / 换签时旧签淡掉的时长 */
const OUT_FADE = 0.15;

/** 玻璃底：品牌色透明渐变 + 背景虚化 + 上沿高光 */
const glass = (tone: GlassTone, lit = 0): React.CSSProperties => {
  const c = TINT[tone];
  return {
    borderRadius: 22,
    background: lit > 0 ? `linear-gradient(135deg, ${rgba(C.yellow, 0.95 * lit + 0.0)}, ${rgba('#E8A91E', 0.92 * lit)})` : `linear-gradient(135deg, ${rgba(c, tone === 'dark' ? 0.72 : 0.68)}, ${rgba('#0E0D0B', 0.74)})`,
    backdropFilter: 'blur(18px) saturate(1.2)',
    WebkitBackdropFilter: 'blur(18px) saturate(1.2)',
    border: `1.5px solid ${rgba('#FFFFFF', 0.28)}`,
    boxShadow: `inset 0 1.5px 0 ${rgba('#FFFFFF', 0.35)}, 0 14px 34px rgba(0,0,0,0.42)`,
  };
};

const GlassBody: React.FC<{text: string; icon?: string; tone: GlassTone; maxW: number; lit?: number; dim?: number}> = ({text, icon, tone, maxW, lit = 0, dim = 0}) => {
  const textCol = lit > 0.5 ? C.ink : C.cream;
  return (
    <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 14, maxWidth: maxW, height: 136, padding: icon ? '0 34px 0 18px' : '0 40px', boxSizing: 'border-box', ...glass(tone), filter: dim > 0 ? `grayscale(${0.7 * dim}) brightness(${1 - 0.45 * dim})` : undefined, opacity: 1 - 0.35 * dim}}>
      {/* 选中时盖一层亮色（0.15 秒） */}
      {lit > 0 ? <div style={{position: 'absolute', inset: 0, borderRadius: 22, ...glass('yellow', lit), backdropFilter: undefined, WebkitBackdropFilter: undefined, opacity: lit}} /> : null}
      {icon ? <Img src={staticFile(icon)} style={{position: 'relative', width: 100, height: 100, objectFit: 'contain', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.35))'}} /> : null}
      <div style={{position: 'relative', fontFamily: F.smiley, fontWeight: 400, fontSize: 64, lineHeight: 1, color: textCol, whiteSpace: 'nowrap', letterSpacing: '0.04em', textShadow: lit > 0.5 ? undefined : '0 2px 8px rgba(0,0,0,0.35)'}}>{text}</div>
    </div>
  );
};

/** 进场包一层：虚 → 实、稍大 → 原大 */
const EnterWrap: React.FC<{t: number; at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({t, at, children, style}) => {
  const k = enterK(t, at);
  return <div style={{...style, opacity: k, filter: k < 1 ? `blur(${(1 - k) * 14}px)` : undefined, transform: `${style?.transform ?? ''} scale(${mix(1.08, 1, k)})`}}>{children}</div>;
};

// ── CK49 变体：小玻璃签 ──
export type ChestTagItem = {
  at: number;
  until: number;
  text: string;
  /** 左边放一个 3D 图标（ICON_AUTO 路径） */
  icon?: string;
  tone?: GlassTone;
  /** 中心 y，默认 1120 */
  y?: number;
};

export const ChestTag: React.FC<{tags: ChestTagItem[]}> = ({tags}) => {
  const t = useSec();
  // 同一时刻只挂一块：后出的顶掉前面的；被顶掉 / 到点的那块 0.15 秒淡掉（和新签叠化）
  let cur: ChestTagItem | undefined;
  for (const g of tags) if (t >= g.at && t < g.until) cur = g;
  const fading = tags.filter((g) => t >= g.until && t < g.until + OUT_FADE && g !== cur).pop();
  if (!cur && !fading) return null;
  const view = (g: ChestTagItem, op: number) => (
    <EnterWrap key={g.at} t={t} at={g.at} style={{position: 'absolute', left: 0, right: 0, top: (g.y ?? 1120) - 68, display: 'flex', justifyContent: 'center', opacity: op}}>
      <GlassBody text={g.text} icon={g.icon} tone={g.tone ?? 'dark'} maxW={500} />
    </EnterWrap>
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {fading ? <div style={{position: 'absolute', inset: 0, opacity: 1 - E.out(clamp01((t - fading.until) / OUT_FADE))}}>{view(fading, 1)}</div> : null}
      {cur ? view(cur, 1) : null}
    </AbsoluteFill>
  );
};

/** 小签进场：一层很轻的气声 + 一下轻触（参考片压在人声下面） */
export const chestTagSfx = (tags: ChestTagItem[], fps: number): SfxHit[] =>
  tags.flatMap((g, i): SfxHit[] => [
    {at: Math.round(g.at * fps), name: 'whoosh-soft', volume: 0.2},
    {at: Math.round(g.at * fps), name: i % 2 ? 'click2' : 'touch', volume: 0.22},
  ]);

// ── CK06 变体：胸前 logo 对 ──
export type PairSide = {at: number; text: string; icon?: string; tone?: GlassTone};
export type ChestPairSpec = {
  left: PairSide;
  right: PairSide;
  /** 选定：选中的变亮、另一块压暗；tone 'red' 表示选中的是坏结果（配 subdrop） */
  pick?: {at: number; side: 'l' | 'r'; tone?: 'yellow' | 'red'};
  until: number;
  /** 中心 y，默认 910 */
  y?: number;
};

export const ChestPair: React.FC<{pairs: ChestPairSpec[]}> = ({pairs}) => {
  const t = useSec();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {pairs.map((p, i) => {
        if (t < p.left.at || t >= p.until + OUT_FADE) return null;
        const outA = t >= p.until ? 1 - E.out(clamp01((t - p.until) / OUT_FADE)) : 1;
        const y = p.y ?? 910;
        const pk = p.pick && t >= p.pick.at ? E.out(clamp01((t - p.pick.at) / 0.15)) : 0;
        const side = (s: PairSide, which: 'l' | 'r') => {
          if (t < s.at) return null;
          const picked = p.pick?.side === which;
          const redPick = picked && p.pick?.tone === 'red';
          return (
            <EnterWrap key={which} t={t} at={s.at} style={{position: 'absolute', top: y - 68, ...(which === 'l' ? {left: 40} : {right: 40}), display: 'flex', justifyContent: which === 'l' ? 'flex-start' : 'flex-end', width: 440}}>
              <GlassBody text={s.text} icon={s.icon} tone={redPick ? (pk > 0 ? 'red' : s.tone ?? 'dark') : s.tone ?? 'dark'} maxW={440} lit={picked && !redPick ? pk : 0} dim={!picked && p.pick ? pk : 0} />
            </EnterWrap>
          );
        };
        return (
          <div key={i} style={{position: 'absolute', inset: 0, opacity: outA}}>
            {side(p.left, 'l')}
            {side(p.right, 'r')}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 左右各出一下（轻气声 + 不同的点击，轮换）；选定前一点一声叮（坏结果用 subdrop） */
export const chestPairSfx = (pairs: ChestPairSpec[], fps: number): SfxHit[] =>
  pairs.flatMap((p): SfxHit[] => [
    {at: Math.round(p.left.at * fps), name: 'whoosh-soft', volume: 0.2},
    {at: Math.round(p.left.at * fps), name: 'pop', volume: 0.24},
    {at: Math.round(p.right.at * fps), name: 'whoosh-soft', volume: 0.2},
    {at: Math.round(p.right.at * fps), name: 'toy-pop', volume: 0.24},
    ...(p.pick ? [{at: Math.round(p.pick.at * fps) - 2, name: p.pick.tone === 'red' ? ('subdrop' as const) : ('ding' as const), volume: p.pick.tone === 'red' ? 0.16 : 0.28}] : []),
  ]);
