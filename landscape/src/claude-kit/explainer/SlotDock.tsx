// CK93 槽位装配 → 页签：先摆一个空容器（几个空槽），念到哪样，哪块从上面掉进槽里；装齐后整排收到顶上变成页签导航，
// 下面逐个展开讲，讲到哪个页签亮。适合“这套东西由五部分组成”“一套系统装了什么”。children = 收起后下面的内容。
// 来源：2026-11-29 不露脸参考片 v2「五样东西放进一个产品」：同一组方块从装配到导航，观众一直知道讲到第几样。
import React from 'react';
import {useVideoConfig} from 'remotion';
import {F} from '../core/tokens';
import {E, SPR, clamp01, mix, prog, rgba, springAt, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {fitSize, tight} from '../core/materials';
import {ExStage, Flash, useEx} from './ex';

export type SlotDockProps = {
  title: string;
  slots: {id: string; zh: string; sub?: string}[];
  /** 每块落进槽的秒数（和 slots 一一对应） */
  drops: number[];
  note?: {at: number; zh: string};
  /** 收到顶上变页签的秒数 */
  dockAt?: number;
  /** 收起后哪个页签亮 */
  active?: {at: number; id: string}[];
  appearAt?: number;
  children?: React.ReactNode;
};

const SlotDockWide: React.FC<SlotDockProps> = ({title, slots, drops, note, dockAt = Infinity, active = [], appearAt = 0.1, children}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useVideoConfig();
  const n = slots.length;
  const CW = 1560;
  const gap = 20;
  const sw = (CW - 80 - gap * (n - 1)) / n;
  const d = prog(t, dockAt, 1.1, E.inOut);
  const p = prog(t, appearAt, 0.9);
  const cur = [...active].filter((a) => t >= a.at).pop();
  const cardTop = mix(290, 22, d);
  const scale = mix(1, 0.62, d);
  return (
    <ExStage>
      <div style={{position: 'absolute', left: (1920 - CW) / 2, top: cardTop, width: CW, height: mix(400, 190, d), transform: `translateY(${(1 - p) * 60}px) scale(${scale})`, transformOrigin: '50% 0', opacity: p}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 28, background: x.card, border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: 1 - d}} />
        <div style={{position: 'absolute', left: 42, top: 30, fontFamily: F.display, fontSize: 52, color: x.ink, opacity: 1 - d}}>{tight(title)}</div>
        {slots.map((s, i) => {
          const land = drops[i] ?? Infinity;
          const q = t >= land - 0.28 ? springAt(t, land - 0.28, fps, SPR.bouncy) : 0;
          const squash = t >= land && t < land + 0.2 ? 1 - 0.1 * Math.sin(((t - land) / 0.2) * Math.PI) : 1;
          const on = cur?.id === s.id;
          const docked = d > 0.5;
          const left = 40 + i * (sw + gap);
          const top = mix(130, 14, d);
          const h = mix(220, 130, d);
          return (
            <React.Fragment key={s.id}>
              <div style={{position: 'absolute', left, top, width: sw, height: h, borderRadius: 18, background: x.cardOff, border: `2px dashed ${x.line}`, opacity: 1 - d}} />
              {t >= land - 0.28 ? (
                <div style={{position: 'absolute', left, top: top - (1 - q) * 360, width: sw, height: h, borderRadius: 18, background: docked ? (on ? x.accent : x.card) : x.light ? '#1B1815' : x.cardLit, border: `2px solid ${docked ? (on ? x.accent : x.line) : rgba(x.accent, 0.55)}`, boxShadow: x.shadow, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scaleY(${squash}) ${on ? 'translateY(6px)' : ''}`, transformOrigin: '50% 100%', opacity: clamp01(q * 2) * (docked && cur && !on ? 0.55 : 1)}}>
                  <div style={{fontFamily: F.display, fontSize: fitSize(s.zh, sw - 28, 54, 24), color: docked ? (on ? x.onAccent : x.ink) : '#FFF8EF', whiteSpace: 'nowrap'}}>{tight(s.zh)}</div>
                  {s.sub ? <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 700, fontSize: 20, color: docked ? (on ? rgba(x.onAccent, 0.75) : x.sub) : 'rgba(255,248,239,0.62)', whiteSpace: 'nowrap', opacity: 1 - d}}>{s.sub}</div> : null}
                  <Flash at={land} radius={18} />
                  {on && cur ? <Flash at={cur.at} radius={18} /> : null}
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>
      {note ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 740, textAlign: 'center', fontFamily: F.display, fontSize: 48, color: x.ink, opacity: prog(t, note.at, 0.7) * (1 - d), transform: `translateY(${(1 - prog(t, note.at, 0.7)) * 20}px)`}}>{tight(note.zh)}</div>
      ) : null}
      {children ? <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: prog(t, dockAt + 0.35, 0.7)}}>{t >= dockAt ? children : null}</div> : null}
    </ExStage>
  );
};

/** 竖版（1080×1920）：槽位两列排（≤4 块 2×2），收起后一排页签放在 y 200；下方内容区约 y 360–1300，字幕留在 1340 以下。 */
const SlotDockTall: React.FC<SlotDockProps> = ({title, slots, drops, note, dockAt = Infinity, active = [], appearAt = 0.1, children}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useVideoConfig();
  const n = slots.length;
  const CW = 900; // 左右各留 90（11-29 作者：竖版要有留白）
  const cols = n > 6 ? 3 : 2;
  const rows = Math.ceil(n / cols);
  const gap = 20;
  const gw = (CW - 104 - gap * (cols - 1)) / cols;
  const gh = rows > 2 ? 180 : 220;
  const cardTop = 420;
  const cardH = 160 + rows * (gh + gap) + 32;
  const dw = (CW - gap * (n - 1)) / n;
  const d = prog(t, dockAt, 1.1, E.inOut);
  const p = prog(t, appearAt, 0.9);
  const cur = [...active].filter((a) => t >= a.at).pop();
  const left0 = (1080 - CW) / 2;
  return (
    <ExStage>
      <div style={{position: 'absolute', left: left0, top: cardTop, width: CW, height: cardH, borderRadius: 30, background: x.card, border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: p * (1 - d), transform: `translateY(${(1 - p) * 60}px)`}} />
      <div style={{position: 'absolute', left: left0 + 52, top: cardTop + 48, fontFamily: F.display, fontSize: fitSize(title, CW - 120, 56, 34), color: x.ink, opacity: p * (1 - d)}}>{tight(title)}</div>
      {slots.map((s, i) => {
        const land = drops[i] ?? Infinity;
        const q = t >= land - 0.28 ? springAt(t, land - 0.28, fps, SPR.bouncy) : 0;
        const squash = t >= land && t < land + 0.2 ? 1 - 0.1 * Math.sin(((t - land) / 0.2) * Math.PI) : 1;
        const on = cur?.id === s.id;
        const docked = d > 0.5;
        const gx = left0 + 52 + (i % cols) * (gw + gap);
        const gy = cardTop + 160 + Math.floor(i / cols) * (gh + gap);
        const left = mix(gx, left0 + i * (dw + gap), d);
        const top = mix(gy, 200, d);
        const w = mix(gw, dw, d);
        const h = mix(gh, 100, d);
        return (
          <React.Fragment key={s.id}>
            <div style={{position: 'absolute', left: gx, top: gy, width: gw, height: gh, borderRadius: 20, background: x.cardOff, border: `2px dashed ${x.line}`, opacity: p * (1 - d)}} />
            {t >= land - 0.28 ? (
              <div style={{position: 'absolute', left, top: top - (1 - q) * 420, width: w, height: h, borderRadius: 20, background: docked ? (on ? x.accent : x.card) : x.light ? '#1B1815' : x.cardLit, border: `2px solid ${docked ? (on ? x.accent : x.line) : rgba(x.accent, 0.55)}`, boxShadow: x.shadow, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scaleY(${squash})`, transformOrigin: '50% 100%', opacity: clamp01(q * 2) * (docked && cur && !on ? 0.55 : 1)}}>
                <div style={{fontFamily: F.display, fontSize: fitSize(s.zh, w - 24, mix(68, 44, d), 22), color: docked ? (on ? x.onAccent : x.ink) : '#FFF8EF', whiteSpace: 'nowrap'}}>{tight(s.zh)}</div>
                {s.sub && d < 0.98 ? <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 700, fontSize: 26, color: 'rgba(255,248,239,0.62)', whiteSpace: 'nowrap', opacity: 1 - d}}>{s.sub}</div> : null}
                <Flash at={land} radius={20} />
                {on && cur ? <Flash at={cur.at} radius={20} /> : null}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {note ? <div style={{position: 'absolute', left: 40, right: 40, top: cardTop + cardH + 50, textAlign: 'center', fontFamily: F.display, fontSize: 54, color: x.ink, opacity: prog(t, note.at, 0.7) * (1 - d)}}>{tight(note.zh)}</div> : null}
      {children ? <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: prog(t, dockAt + 0.35, 0.7)}}>{t >= dockAt ? children : null}</div> : null}
    </ExStage>
  );
};

/** 按画幅选版式：竖屏走 SlotDockTall，其余照旧横版。 */
export const SlotDock: React.FC<SlotDockProps> = (props) => {
  const {width, height} = useVideoConfig();
  return height > width ? <SlotDockTall {...props} /> : <SlotDockWide {...props} />;
};

/** 音效：每块落槽一声（两种轮换），收到顶上一声风声，切页签点击。 */
export const slotDockSfx = (p: Pick<SlotDockProps, 'drops' | 'dockAt' | 'active' | 'note'>, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = p.drops.map((d, i) => ({at: f(d), name: i % 2 ? 'toy-drop' : 'land', volume: i % 2 ? 0.24 : 0.3}) as SfxHit);
  if (p.note) hits.push({at: f(p.note.at), name: 'ding', volume: 0.22});
  if (p.dockAt !== undefined && Number.isFinite(p.dockAt)) hits.push({at: f(p.dockAt + 0.25), name: 'whoosh-soft', volume: 0.22});
  (p.active ?? []).forEach((a) => hits.push({at: f(a.at), name: 'click', volume: 0.24}));
  return hits;
};
