// CK11 文档聚焦：一页文档斜放在暗场里，镜头推到某一段，其余段落虚化；
// 马克笔刷出重点（marks），红笔划掉改写（edits），便利贴批注（notes），最后底部压一条结论（strip）。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, track, useSec} from '../core/time';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Place, Stage3D, useCam} from '../core/camera';
import {Paper, textUnits, tight} from '../core/materials';
import {Marker} from '../core/text';

export type Para = {id: string; text: string; kind?: 'h' | 'p' | 'quote'};
export type DocMark = {at: number; para: string; phrase: string; color?: string};
export type DocEdit = {at: number; para: string; phrase: string; to?: string; /** 改正文字出现的时间（默认划掉后 0.3 秒） */ toAt?: number};
export type DocNote = {at: number; para: string; text: string};

// 竖版：纸页整宽（x 60 / 宽 960）；推近段落时让它落在上半屏，中文解读卡放在它下方、字幕上方
const PAGE = {x: 60, y: 260, w: 960, padX: 56, font: 34, lh: 1.7};
const TEXT_W = PAGE.w - PAGE.padX * 2;

/** 段落高度估算（不依赖 DOM 测量，保证每帧确定） */
const paraH = (p: Para) => {
  const size = p.kind === 'h' ? 44 : PAGE.font;
  const lines = Math.max(1, Math.ceil((textUnits(p.text) * size * 1.02) / TEXT_W));
  return lines * size * (p.kind === 'h' ? 1.3 : PAGE.lh) + (p.kind === 'h' ? 22 : 30);
};

const Rich: React.FC<{text: string; marks: DocMark[]; edits: DocEdit[]; t: number; fps: number}> = ({text, marks, edits, t, fps}) => {
  type Hit = {i: number; len: number; m?: DocMark; e?: DocEdit};
  const hits: Hit[] = [];
  marks.forEach((m) => {
    const i = text.indexOf(m.phrase);
    if (i >= 0) hits.push({i, len: m.phrase.length, m});
  });
  edits.forEach((e) => {
    const i = text.indexOf(e.phrase);
    if (i >= 0) hits.push({i, len: e.phrase.length, e});
  });
  hits.sort((a, b) => a.i - b.i);
  const out: React.ReactNode[] = [];
  let cur = 0;
  hits.forEach((h, k) => {
    if (h.i < cur) return;
    out.push(text.slice(cur, h.i));
    const seg = text.slice(h.i, h.i + h.len);
    if (h.m) {
      out.push(
        <Marker key={k} p={prog(t, h.m.at, 0.55, E.inOut)} color={h.m.color ?? C.yellow}>
          {seg}
        </Marker>,
      );
    } else if (h.e) {
      const sp = prog(t, h.e.at, 0.35, E.inOut);
      const wp = springAt(t, h.e.toAt ?? h.e.at + 0.3, fps, SPR.bouncy);
      out.push(
        <span key={k} style={{position: 'relative', color: sp > 0.5 ? rgba(C.ink, 0.45) : undefined}}>
          {seg}
          <span style={{position: 'absolute', left: -3, top: '52%', height: 4, width: `calc(${sp * 100}% + 6px)`, background: C.red, borderRadius: 2, transform: 'rotate(-1.5deg)'}} />
          {h.e.to && wp > 0.01 ? (
            <span
              style={{
                position: 'absolute',
                left: '50%',
                bottom: '78%',
                transform: `translateX(-50%) rotate(-4deg) scale(${wp})`,
                transformOrigin: '50% 100%',
                fontFamily: 'KitHighlight, ' + F.body,
                fontSize: 34,
                color: C.red,
                whiteSpace: 'nowrap',
              }}
            >
              {h.e.to}
            </span>
          ) : null}
        </span>,
      );
    }
    cur = h.i + h.len;
  });
  out.push(text.slice(cur));
  return <>{out}</>;
};

export const DocFocus: React.FC<{
  title: string;
  meta?: string;
  paras: Para[];
  /** 镜头：para=null 为全页概览 */
  focus: {at: number; para: string | null; zoom?: number}[];
  marks?: DocMark[];
  edits?: DocEdit[];
  notes?: DocNote[];
  /** 指定段落随口播揭示；未列出的段落保持旧透明度 */
  reveal?: {at: number; para: string}[];
  strip?: {at: number; text: string; until?: number};
  /** 解读卡：原文（常是外文）旁边贴一张“中文解读”深色卡，讲完下一句换下一张 */
  gloss?: {at: number; until?: number; title: string; text?: string}[];
  /** 解读卡左上角的标签 */
  glossLabel?: string;
  backdrop?: BackdropKind;
  /** 页眉角标，比如“第一稿”“示例” */
  badge?: string;
  enterAt?: number;
  /** 推近段落时整页横向让位（像素，正 = 页面往左让，给右侧解读卡/便利贴腾地方） */
  focusDX?: number;
}> = ({title, meta, paras, focus, marks = [], edits = [], notes = [], reveal, strip, gloss = [], glossLabel = '中文解读', backdrop = 'grid', badge, enterAt = 0, focusDX = 0}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  // 段落纵向位置
  const headH = 150;
  let y = PAGE.y + 70 + headH;
  const pos: Record<string, {y: number; h: number}> = {};
  paras.forEach((p) => {
    const h = paraH(p);
    pos[p.id] = {y, h};
    y += h;
  });
  const pageH = y - PAGE.y + 60;
  const overview = {x: W / 2, y: PAGE.y + Math.min(620, pageH / 2), z: -60, rx: 10, ry: -12};
  const cam = useCam([
    {at: enterAt, ...overview, z: -260, rx: 24, ry: -22},
    {at: enterAt + 0.05, ...overview, dur: 1.2},
    ...focus.map((f) => {
      if (!f.para || !pos[f.para]) return {at: f.at, ...overview};
      const p = pos[f.para];
      return {at: f.at, x: W / 2 + focusDX, y: p.y + p.h / 2 + 250, z: f.zoom ?? 380, rx: 4, ry: -5};
    }),
  ]);
  const focusTrack = (id: string) =>
    track(
      t,
      focus.map((f) => ({at: f.at, v: f.para === null ? 0 : f.para === id ? 0 : 1})),
      0.6,
      E.out,
      0,
    );
  const enter = prog(t, enterAt, 0.9);
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <Stage3D cam={cam} drift={0.6}>
        <Place x={PAGE.x} y={PAGE.y} w={PAGE.w} h={pageH} opacity={enter}>
          <Paper w={PAGE.w} h={pageH} pad={`70px ${PAGE.padX}px`}>
            <div style={{height: headH}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
                {badge ? (
                  <span style={{padding: '6px 14px', borderRadius: 8, background: C.ink, color: C.yellow, fontFamily: F.body, fontWeight: 800, fontSize: 20}}>{badge}</span>
                ) : null}
                {meta ? <span style={{fontFamily: F.body, fontSize: 20, color: rgba(C.ink, 0.5)}}>{meta}</span> : null}
              </div>
              <div style={{marginTop: 18, fontFamily: F.display, fontSize: 58, lineHeight: 1.15, color: C.ink}}>{tight(title)}</div>
              <div style={{marginTop: 18, height: 3, width: 120, background: C.red}} />
            </div>
            {paras.map((p) => {
              const d = focusTrack(p.id);
              const revealCue = reveal?.find((r) => r.para === p.id);
              return (
                <div
                  key={p.id}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: pos[p.id].y - PAGE.y - 70,
                    fontFamily: p.kind === 'h' ? F.display : F.body,
                    fontWeight: p.kind === 'h' ? 400 : 500,
                    fontSize: p.kind === 'h' ? 44 : PAGE.font,
                    lineHeight: p.kind === 'h' ? 1.3 : PAGE.lh,
                    color: C.ink,
                    opacity: revealCue ? (1 - 0.62 * d) * prog(t, revealCue.at, 0.6) : 1 - 0.62 * d,
                    filter: d > 0.02 ? `blur(${d * 2.2}px)` : undefined,
                    borderLeft: p.kind === 'quote' ? `5px solid ${C.khaki}` : undefined,
                    paddingLeft: p.kind === 'quote' ? 22 : 0,
                  }}
                >
                  <Rich
                    text={p.text}
                    marks={marks.filter((m) => m.para === p.id)}
                    edits={edits.filter((e) => e.para === p.id)}
                    t={t}
                    fps={fps}
                  />
                </div>
              );
            })}
          </Paper>
        </Place>
        {notes.map((n, i) => {
          const p = pos[n.para];
          if (!p) return null;
          const s = springAt(t, n.at, fps, SPR.bouncy);
          if (s <= 0.001) return null;
          return (
            <Place key={i} x={PAGE.x + PAGE.w - 320} y={p.y + p.h - 20} w={300} h={210} z={30} rz={mix(-14, 4, s)} scale={s} origin="0% 0%">
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  padding: '26px 24px',
                  boxSizing: 'border-box',
                  background: 'linear-gradient(180deg, #FFE27A 0%, #FFD24A 100%)',
                  boxShadow: '0 18px 40px rgba(0,0,0,0.4)',
                  fontFamily: 'KitHighlight, ' + F.body,
                  fontSize: 32,
                  lineHeight: 1.35,
                  color: C.ink,
                  whiteSpace: 'pre-line',
                }}
              >
                {n.text}
              </div>
            </Place>
          );
        })}
      </Stage3D>
      {gloss.map((g, i) => (
        <Gloss key={i} t={t} {...g} label={glossLabel} until={g.until ?? gloss[i + 1]?.at ?? Infinity} />
      ))}
      {strip ? <Strip t={t} {...strip} /> : null}
    </AbsoluteFill>
  );
};

const Strip: React.FC<{t: number; at: number; text: string; until?: number}> = ({t, at, text, until = Infinity}) => {
  const p = prog(t, at, 0.5) * (1 - prog(t, until, 0.35, E.in));
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        right: 60,
        top: 1170,
        display: 'flex',
        justifyContent: 'center',
        opacity: p,
        transform: `translateY(${(1 - p) * 30}px)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          padding: '20px 40px 20px 30px',
          background: 'linear-gradient(90deg, rgba(18,16,14,0.94), rgba(30,27,23,0.9))',
          borderLeft: `8px solid ${C.red}`,
          borderRadius: 14,
          boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
          clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
        }}
      >
        <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 24, letterSpacing: '0.2em', color: C.red}}>结论</span>
        <span style={{fontFamily: F.display, fontSize: 46, lineHeight: 1.25, color: C.cream}}>{tight(text)}</span>
      </div>
    </div>
  );
};

const Gloss: React.FC<{t: number; at: number; until: number; title: string; text?: string; label: string}> = ({t, at, until, title, text, label}) => {
  const p = prog(t, at, 0.45) * (1 - prog(t, until - 0.1, 0.25, E.in));
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        top: 1000,
        width: 960,
        boxSizing: 'border-box',
        padding: '26px 30px 28px',
        borderRadius: 18,
        background: 'linear-gradient(160deg, rgba(40,36,32,0.96), rgba(18,16,14,0.97))',
        border: '1.5px solid rgba(255,255,255,0.12)',
        boxShadow: '0 30px 70px rgba(0,0,0,0.6)',
        opacity: p,
        filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined,
        transform: `translateY(${(1 - p) * 30}px)`,
      }}
    >
      <span style={{padding: '4px 12px', borderRadius: 8, background: C.yellow, color: C.ink, fontFamily: F.body, fontWeight: 800, fontSize: 18}}>{label}</span>
      <div style={{marginTop: 16, fontFamily: F.display, fontSize: 44, lineHeight: 1.25, color: C.cream}}>{tight(title)}</div>
      {text ? <div style={{marginTop: 12, fontFamily: F.body, fontSize: 22, lineHeight: 1.55, color: rgba(C.cream, 0.7)}}>{text}</div> : null}
    </div>
  );
};
