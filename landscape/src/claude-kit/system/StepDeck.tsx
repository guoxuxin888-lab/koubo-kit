// CK03 步骤轨 · 金属卡版（2026-10-09 并入 Codex 版的长处）
// 先一排金属卡平铺看全局（每张卡一个写实物件）；讲到某一步时，整排收到左侧变成竖向清单，
// 当前步骤变金，右边展开这一步的内容；讲完回到平铺，讲过的打勾。
// cue：focus = 讲这一步（进入侧栏）；focus: null = 回到平铺；mark = 打勾。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, mix, prog, rgba, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Icon, MetalCard, ObjImg, ObjName, tight, fitSize} from '../core/materials';

export type DeckContent =
  | {kind: 'image'; src: string; native: {w: number; h: number}; crop?: {x: number; y: number; w: number; h: number}; caption?: string; label?: string}
  | {kind: 'video'; src: string; from?: number; native: {w: number; h: number}; crop?: {x: number; y: number; w: number; h: number}; caption?: string; label?: string}
  | {kind: 'chips'; title: string; items: string[]; tone?: string};

export type DeckStep = {id: string; zh: string; en?: string; object: ObjName; content?: DeckContent};

const GRID = {w: 300, h: 360, gap: 34, y: 300};
const RAIL = {x: 60, y: 170, w: 330, h: 112, gap: 18};
const AREA = {x: 450, y: 170, w: 1410, h: 690};

const Content: React.FC<{c: DeckContent}> = ({c}) => {
  const {fps} = useVideoConfig();
  if (c.kind === 'chips') {
    return (
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px'}}>
        <div style={{fontFamily: F.display, fontSize: 64, color: C.cream}}>{tight(c.title)}</div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 22, marginTop: 40}}>
          {c.items.map((x) => (
            <span key={x} style={{padding: '16px 30px', borderRadius: 999, background: rgba(c.tone ?? C.yellow, 0.16), border: `2px solid ${rgba(c.tone ?? C.yellow, 0.7)}`, fontFamily: F.display, fontSize: 44, color: C.cream}}>
              {tight(x)}
            </span>
          ))}
        </div>
      </div>
    );
  }
  const crop = c.crop ?? {x: 0, y: 0, w: c.native.w, h: c.native.h};
  const boxW = AREA.w - 80;
  const boxH = AREA.h - (c.caption ? 130 : 60) - (c.label ? 54 : 0);
  const k = Math.min(boxW / crop.w, boxH / crop.h);
  const vw = crop.w * k;
  const vh = crop.h * k;
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22}}>
      {c.label ? <div style={{width: vw, fontFamily: F.body, fontSize: 24, color: C.khaki}}>{c.label}</div> : null}
      <div style={{position: 'relative', width: vw, height: vh, overflow: 'hidden', borderRadius: 14, boxShadow: '0 30px 70px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(255,255,255,0.15)'}}>
        <div style={{position: 'absolute', left: -crop.x * k, top: -crop.y * k, width: c.native.w * k, height: c.native.h * k}}>
          {c.kind === 'video' ? (
            <OffthreadVideo src={staticFile(c.src)} trimBefore={Math.round((c.from ?? 0) * fps)} muted style={{width: '100%', height: '100%'}} />
          ) : (
            <Img src={staticFile(c.src)} style={{width: '100%', height: '100%'}} />
          )}
        </div>
      </div>
      {c.caption ? <div style={{fontFamily: F.display, fontSize: 40, color: C.cream}}>{tight(c.caption)}</div> : null}
    </div>
  );
};

export const StepDeck: React.FC<{
  steps: DeckStep[];
  cues: Cue[];
  kicker?: string;
  title?: string;
  enterAt?: number;
  backdrop?: BackdropKind;
  /** 可隐藏内容区重复标题；未传时保留当前步骤标题。 */
  showContentTitle?: boolean;
}> = ({steps, cues, kicker, title, enterAt = 0, backdrop = 'stage', showContentTitle = true}) => {
  const t = useSec();
  const snap = useCues(
    cues,
    steps.map((s) => s.id),
  );
  // 侧栏程度：有 focus 时 1，focus: null 时 0
  const railKeys = cues.filter((c) => c.focus !== undefined).map((c) => ({at: c.at, v: c.focus === null ? 0 : 1}));
  const rail = track(t, railKeys, 0.6, E.inOut, 0);
  const n = steps.length;
  const gridX0 = (W - (n * GRID.w + (n - 1) * GRID.gap)) / 2;
  // 当前展开的内容：最近一次 focus
  let curId: string | null = null;
  let curAt = -Infinity;
  cues.forEach((c) => {
    if (c.focus !== undefined && c.at <= t) {
      curId = c.focus === null ? null : Array.isArray(c.focus) ? c.focus[0] : c.focus;
      curAt = c.at;
    }
  });
  const cur = steps.find((s) => s.id === curId);
  const contentP = cur?.content ? prog(t, curAt + 0.15, 0.5) * rail : 0;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      {kicker || title ? (
        <div style={{position: 'absolute', left: 60, top: 54, opacity: prog(t, enterAt, 0.5)}}>
          {kicker ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 18, letterSpacing: '0.2em', color: C.yellow}}>{kicker}</div> : null}
          {title ? <div style={{marginTop: 6, fontFamily: F.display, fontSize: 40, color: C.cream}}>{tight(title)}</div> : null}
        </div>
      ) : null}
      {steps.map((s, i) => {
        const sn = snap(s.id);
        const appear = prog(t, enterAt + 0.1 + i * 0.08, 0.5);
        const gx = gridX0 + i * (GRID.w + GRID.gap);
        const x = mix(gx, RAIL.x, rail);
        const y = mix(GRID.y, RAIL.y + i * (RAIL.h + RAIL.gap), rail);
        const w = mix(GRID.w, RAIL.w, rail);
        const h = mix(GRID.h, RAIL.h, rail);
        const gold = Math.max(sn.foc * rail, sn.foc);
        const done = sn.mark;
        return (
          <div key={s.id} style={{position: 'absolute', left: x, top: y + (1 - appear) * 40, opacity: appear * (1 - 0.35 * sn.dim * rail), filter: appear < 1 ? `blur(${(1 - appear) * 8}px)` : undefined}}>
            <MetalCard w={w} h={h} active={gold}>
              {/* 平铺态 */}
              <div style={{position: 'absolute', inset: 0, opacity: 1 - rail, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 26}}>
                <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 15, letterSpacing: '0.22em', color: gold > 0.5 ? rgba(C.ink, 0.6) : rgba(C.cream, 0.55)}}>{(s.en ?? '').toUpperCase()}</div>
                <div style={{marginTop: 6, fontFamily: F.display, fontSize: fitSize(s.zh, GRID.w - 40, 46, 28), color: gold > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{tight(s.zh)}</div>
                <div style={{marginTop: 'auto', marginBottom: 24}}>
                  <ObjImg name={s.object} h={190} />
                </div>
              </div>
              {/* 侧栏态 */}
              <div style={{position: 'absolute', inset: 0, opacity: rail, display: 'flex', alignItems: 'center', gap: 16, padding: '0 22px'}}>
                <ObjImg name={s.object} h={74} />
                <div style={{fontFamily: F.display, fontSize: fitSize(s.zh, RAIL.w - 150, 36, 22), color: gold > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{tight(s.zh)}</div>
              </div>
            </MetalCard>
            {done > 0.01 ? (
              <div style={{position: 'absolute', right: -12, top: -12, width: 44, height: 44, borderRadius: 22, background: C.teal, boxShadow: `0 0 0 3px ${C.cream}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${done})`}}>
                <Icon name="check" size={26} stroke={3.4} />
              </div>
            ) : null}
          </div>
        );
      })}
      {/* 右侧内容区 */}
      {cur?.content && contentP > 0.001 ? (
        <div style={{position: 'absolute', left: AREA.x, top: AREA.y, width: AREA.w, height: AREA.h, opacity: contentP, filter: contentP < 1 ? `blur(${(1 - contentP) * 8}px)` : undefined, transform: `translateX(${(1 - contentP) * 40}px)`}}>
          <div style={{position: 'absolute', inset: 0, borderRadius: 22, background: 'rgba(14,12,10,0.55)', border: `1px solid ${rgba(C.cream, 0.1)}`}} />
          {showContentTitle ? <div style={{position: 'absolute', left: 30, top: 22, fontFamily: F.display, fontSize: 30, color: C.yellow}}>{tight(cur.zh)}</div> : null}
          <Content key={cur.id} c={cur.content} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
