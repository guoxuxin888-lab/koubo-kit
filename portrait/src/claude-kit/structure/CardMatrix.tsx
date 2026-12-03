// CK18 卡片矩阵：一堆卡片挤在一个框里（jumble），讲到某一类就把这一类点亮（light）；
// “分不清”时全部打乱变灰（mess）；最后按类别归队成几列（sorted）。
// 适合“混在一起 → 分清楚”“好的坏的混在一起 → 淘汰”。
import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, lerpColor, mix, prog, rgba, track, useSec} from '../core/time';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {tight} from '../core/materials';

export type MGroup = {id: string; zh: string; en?: string; color: string};
export type MCard = {id: string; text: string; group: string};
export type MPhase = {
  at: number;
  layout: 'jumble' | 'mess' | 'sorted';
  /** 点亮：某一组 / 'all' 全部按组上色 / null 不上色 */
  light?: string | 'all' | null;
};

// 竖版：卡宽 280，三列；分组后每组一竖列
const CW = 280;
const CH = 86;

export const CardMatrix: React.FC<{
  groups: MGroup[];
  cards: MCard[];
  phases: MPhase[];
  box?: {zh: string; en?: string};
  enterAt?: number;
  cx?: number;
  backdrop?: BackdropKind | null;
}> = ({groups, cards, phases, box, enterAt = 0, cx = W / 2, backdrop = 'motif'}) => {
  const t = useSec();
  const cols = cards.length <= 9 ? 3 : 4;
  const rows = Math.ceil(cards.length / cols);
  const boxW = cols * (CW + 22) + 60;
  const boxH = rows * (CH + 22) + 120;
  const boxX = cx - boxW / 2;
  const boxY = 800 - boxH / 2 + 10;
  const order = (seed: string) =>
    cards
      .map((c) => ({c, k: random(`${seed}-${c.id}`)}))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.c.id);
  const jumbleOrder = order('jumble');
  const messOrder = order('mess');
  const colW = Math.min(420, (W - 80) / groups.length);
  const sortX0 = cx - (groups.length * colW) / 2;
  const posOf = (id: string, layout: MPhase['layout']) => {
    const card = cards.find((c) => c.id === id)!;
    if (layout === 'sorted') {
      const gi = groups.findIndex((g) => g.id === card.group);
      const k = cards.filter((c) => c.group === card.group).findIndex((c) => c.id === id);
      return {x: sortX0 + gi * colW + (colW - CW) / 2, y: 540 + k * (CH + 18), r: 0};
    }
    const ord = layout === 'mess' ? messOrder : jumbleOrder;
    const i = ord.indexOf(id);
    const jitter = layout === 'mess' ? 1 : 0.35;
    return {
      x: boxX + 30 + (i % cols) * (CW + 22) + (random(`jx${layout}${id}`) - 0.5) * 30 * jitter,
      y: boxY + 90 + Math.floor(i / cols) * (CH + 22) + (random(`jy${layout}${id}`) - 0.5) * 20 * jitter,
      r: (random(`jr${layout}${id}`) - 0.5) * 9 * jitter,
    };
  };
  const enter = prog(t, enterAt, 0.6);
  const sortedK = track(t, phases.map((p) => ({at: p.at, v: p.layout === 'sorted' ? 1 : 0})), 0.8, E.inOut, 0);
  const messK = track(t, phases.map((p) => ({at: p.at, v: p.layout === 'mess' ? 1 : 0})), 0.5, E.out, 0);
  return (
    <AbsoluteFill>
      {backdrop ? <Backdrop kind={backdrop} glyphs={['¶', '{ }', '提示词', 'AI', '?']} /> : null}
      {/* 外框：一个提示词 */}
      <div
        style={{
          position: 'absolute',
          left: boxX,
          top: boxY,
          width: boxW,
          height: boxH,
          borderRadius: 26,
          border: `3px dashed ${rgba(C.cream, 0.35)}`,
          background: 'rgba(20,18,16,0.55)',
          opacity: enter * (1 - sortedK),
          transform: `scale(${mix(0.94, 1, enter) + 0.05 * sortedK})`,
        }}
      >
        {box ? (
          <div style={{position: 'absolute', left: 30, top: 22, display: 'flex', alignItems: 'baseline', gap: 16}}>
            <div style={{fontFamily: F.display, fontSize: 40, color: C.cream}}>{tight(box.zh)}</div>
            {box.en ? <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.22em', color: rgba(C.cream, 0.5)}}>{box.en.toUpperCase()}</div> : null}
          </div>
        ) : null}
        {messK > 0.01 ? (
          <div style={{position: 'absolute', right: 30, top: 10, fontFamily: F.display, fontSize: 64, color: C.red, opacity: messK, transform: `rotate(${8 * messK}deg)`}}>?</div>
        ) : null}
      </div>
      {/* 分组表头 */}
      {groups.map((g, gi) => (
        <div
          key={g.id}
          style={{
            position: 'absolute',
            left: sortX0 + gi * colW + (colW - CW) / 2,
            top: 400,
            width: CW,
            opacity: sortedK,
            transform: `translateY(${(1 - sortedK) * -30}px)`,
          }}
        >
          <div style={{height: 8, borderRadius: 4, background: g.color, marginBottom: 14}} />
          <div style={{fontFamily: F.display, fontSize: 44, color: C.cream}}>{tight(g.zh)}</div>
          {g.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.22em', color: rgba(C.cream, 0.5)}}>{g.en.toUpperCase()}</div> : null}
        </div>
      ))}
      {cards.map((c, i) => {
        const keysX = phases.map((p) => ({at: p.at, v: posOf(c.id, p.layout).x}));
        const keysY = phases.map((p) => ({at: p.at, v: posOf(c.id, p.layout).y}));
        const keysR = phases.map((p) => ({at: p.at, v: posOf(c.id, p.layout).r}));
        const stagger = (i % 7) * 0.035;
        const x = track(t - stagger, keysX, 0.8, E.inOut);
        const y = track(t - stagger, keysY, 0.8, E.inOut);
        const r = track(t - stagger, keysR, 0.8, E.inOut);
        const g = groups.find((gg) => gg.id === c.group)!;
        const lit = track(t, phases.map((p) => ({at: p.at, v: p.light === 'all' || p.light === c.group ? 1 : 0})), 0.4, E.out, 0);
        const anyLight = track(t, phases.map((p) => ({at: p.at, v: p.light && p.light !== 'all' ? 1 : 0})), 0.4, E.out, 0);
        const dim = anyLight * (1 - lit);
        const pop = prog(t, enterAt + 0.1 + i * 0.04, 0.4, E.back);
        const shake = messK > 0.05 ? Math.sin(t * 40 + i) * 3 * messK : 0;
        const bg = lerpColor('#F6EEE1', g.color, lit * 0.85);
        return (
          <div
            key={c.id}
            style={{
              position: 'absolute',
              left: x + shake,
              top: y,
              width: CW,
              height: CH,
              borderRadius: 14,
              background: messK > 0.01 ? lerpColor(bg, '#8C857C', messK * 0.8) : bg,
              boxShadow: `0 ${8 + 10 * lit}px ${20 + 20 * lit}px rgba(0,0,0,0.4)${lit > 0.05 ? `, 0 0 ${30 * lit}px ${rgba(g.color, 0.5 * lit)}` : ''}`,
              transform: `rotate(${r}deg) scale(${pop * (1 + 0.04 * lit)})`,
              opacity: pop * (1 - 0.6 * dim),
              display: 'flex',
              alignItems: 'center',
              padding: '0 22px',
              boxSizing: 'border-box',
              gap: 14,
              filter: messK > 0.05 ? `blur(${messK * 1.2}px)` : undefined,
            }}
          >
            <div style={{width: 10, height: 44, borderRadius: 5, background: lit > 0.5 ? C.cream : g.color, opacity: 0.25 + 0.75 * Math.max(lit, sortedK), flex: 'none'}} />
            <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 28, color: lit > 0.5 && g.color !== C.yellow ? C.cream : C.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{c.text}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
