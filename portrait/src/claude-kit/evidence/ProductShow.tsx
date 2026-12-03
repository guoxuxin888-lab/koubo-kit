// CK57 卡片轮换 · CK58 产品侧轨 · CK59 放大镜标注（2026-10-20 从参考片第二批 12 吸收：早餐卡片轮换、收音麦 / 云台 / 相机 / 电脑产品轨、手机部位放大镜；颜色字体不学）。
// 汽后用法：保养套餐 / 项目菜单（CK57）、机油滤芯轮胎逐个介绍（CK58）、刹车片磨损 / 轮胎纹路 / 漆面细节（CK59）。画面要真实素材，即梦图只用于演示。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import {OBJ, ObjName} from '../core/materials';
import type {SfxHit} from '../core/sfx';

const ats = (n: number, at: number, gap: number, given?: number[]) => Array.from({length: n}, (_, i) => given?.[i] ?? at + i * gap);
const curIdx = (t: number, A: number[]) => A.reduce((c, s, i) => (t >= s ? i : c), -1);
const srcOf = (it: {obj?: ObjName; img?: string}) => (it.obj ? OBJ[it.obj] : it.img ?? '');
const txtSh = '0 6px 18px rgba(0,0,0,0.65)';

// ── CK57 卡片轮换：底部一张标题卡固定，上面的图卡一张张从标题卡后面顶上来，换图同时换名字和一句说明 ──
export type DeckCard = {title: string; desc?: string; img: string};
export const deckSfx = (o: {cards: DeckCard[]; at: number; gap?: number; ats?: number[]}, fps: number): SfxHit[] => [
  {at: Math.round(o.at * fps), name: 'land'},
  ...ats(o.cards.length, o.at + 0.6, o.gap ?? 1.2, o.ats).map((s) => ({at: Math.round(s * fps), name: 'page' as const})),
];
export const CardDeck: React.FC<{title: string; sub?: string; titleImg?: string; cards: DeckCard[]; at: number; gap?: number; ats?: number[]; until?: number; accent?: string}> = ({title, sub, titleImg, cards, at, gap = 1.2, ats: given, until, accent = C.yellow}) => {
  const t = useSec();
  const A = ats(cards.length, at + 0.6, gap, given);
  const out = until !== undefined ? E.in(clamp01((t - until) / 0.35)) : 0;
  if (t < at || out >= 1) return null;
  const tk = E.out(clamp01((t - at) / 0.45));
  const cur = curIdx(t, A);
  const X = 60;
  const CW = W - 120;
  const CH = 540;
  const restY = 640;
  return (
    <AbsoluteFill style={{opacity: 1 - out, pointerEvents: 'none'}}>
      {cards.map((c, i) => {
        if (i > cur || i < cur - 1) return null;
        const k = E.out(clamp01((t - A[i]) / 0.5));
        const behind = i < cur ? E.inOut(clamp01((t - A[cur]) / 0.5)) : 0;
        const y = restY + (1 - k) * 560 - behind * 70;
        const lab = E.out(clamp01((t - A[i] - 0.25) / 0.35));
        return (
          <div key={i} style={{position: 'absolute', left: X, top: y, width: CW, height: CH, borderRadius: 28, overflow: 'hidden', transform: `scale(${1 - behind * 0.06})`, transformOrigin: '50% 0%', opacity: 1 - behind * 0.45, boxShadow: '0 24px 60px rgba(0,0,0,0.5)', background: C.stage}}>
            <Img src={staticFile(c.img)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,9,8,0.7) 0%, rgba(10,9,8,0) 45%)'}} />
            <div style={{position: 'absolute', left: 40, top: 26, opacity: lab, transform: `translateY(${(1 - lab) * 20}px)`}}>
              <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 110, color: accent, textShadow: txtSh, lineHeight: 1.05}}>{c.title}</div>
              {c.desc ? <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, textShadow: txtSh, marginTop: 6}}>{c.desc}</div> : null}
            </div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: X, top: 1150, width: CW, height: 420, borderRadius: 30, overflow: 'hidden', transform: `translateY(${(1 - tk) * 120}px)`, opacity: tk, boxShadow: '0 -10px 50px rgba(0,0,0,0.55)', background: C.stage}}>
        {titleImg ? <Img src={staticFile(titleImg)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(10px) brightness(0.6)', transform: 'scale(1.1)'}} /> : null}
        <div style={{position: 'absolute', left: 44, bottom: 40}}>
          {sub ? <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 52, color: rgba(C.cream, 0.8)}}>{sub}</div> : null}
          <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 150, color: C.cream, textShadow: txtSh, lineHeight: 1.05}}>{title}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── CK58 产品侧轨：产品图斜着飞进来落定，背后一行超大名字，右侧一列缩略图标出当前第几个 ──
export type RailItem = {name: string; en?: string; obj?: ObjName; img?: string};
export const railSfx = (o: {items: RailItem[]; at: number; gap?: number; ats?: number[]}, fps: number): SfxHit[] =>
  ats(o.items.length, o.at, o.gap ?? 1.6, o.ats).flatMap((s) => [
    {at: Math.round((s + 0.42) * fps), name: 'whoosh-cine' as const},
    {at: Math.round((s + 0.5) * fps), name: 'click' as const},
  ]);
export const ProductRail: React.FC<{items: RailItem[]; at: number; gap?: number; ats?: number[]; until?: number; accent?: string}> = ({items, at, gap = 1.6, ats: given, until, accent = C.yellow}) => {
  const t = useSec();
  const A = ats(items.length, at, gap, given);
  const out = until !== undefined ? E.in(clamp01((t - until) / 0.35)) : 0;
  if (t < at || out >= 1) return null;
  const cur = Math.max(0, curIdx(t, A));
  const railK = E.out(clamp01((t - at) / 0.4));
  return (
    <AbsoluteFill style={{opacity: 1 - out, pointerEvents: 'none'}}>
      {items.map((it, i) => {
        if (i !== cur && i !== cur - 1) return null;
        const k = E.out(clamp01((t - A[i]) / 0.55));
        const leave = i < cur ? E.in(clamp01((t - A[cur]) / 0.35)) : 0;
        // 名字不交叠：旧名字 0.18 秒内退掉，新名字 0.22 秒后才进
        const nameLeave = i < cur ? clamp01((t - A[cur]) / 0.18) : 0;
        const nameK = E.out(clamp01((t - A[i] - 0.22) / 0.4)) * (1 - nameLeave);
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: 50, top: 470, opacity: nameK, transform: `translateX(${(1 - nameK) * -60}px)`}}>
              <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 200, color: rgba(C.cream, 0.9), lineHeight: 1, textShadow: txtSh, whiteSpace: 'nowrap'}}>{it.name}</div>
              {it.en ? <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 40, letterSpacing: 4, color: rgba(C.cream, 0.6), marginTop: 10}}>{it.en}</div> : null}
            </div>
            <div style={{position: 'absolute', left: 120, top: 720, width: 700, height: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(1, k * 2) * (1 - leave), transform: `translate(${(1 - k) * 380 - leave * 300}px, ${(1 - k) * -520 + leave * 500}px) rotate(${(1 - k) * 35 - 8 - leave * 30}deg) scale(${0.6 + 0.4 * k})`}}>
              <Img src={staticFile(srcOf(it))} style={{maxWidth: 680, maxHeight: 680, objectFit: 'contain', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6))'}} />
            </div>
          </React.Fragment>
        );
      })}
      {items.map((it, i) => {
        const on = i === cur ? E.out(clamp01((t - A[i]) / 0.3)) : 0;
        return (
          <div key={'r' + i} style={{position: 'absolute', left: W - 170, top: 300 + i * 150, width: 124, height: 124, borderRadius: 18, background: rgba(C.cream, 0.12 + 0.2 * on), border: `${3 + 2 * on}px solid ${on > 0.5 ? accent : rgba(C.cream, 0.4)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: railK, transform: `translateX(${(1 - railK) * 120}px) scale(${1 + 0.12 * on})`}}>
            <Img src={staticFile(srcOf(it))} style={{maxWidth: 100, maxHeight: 100, objectFit: 'contain'}} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ── CK59 放大镜标注：一张产品 / 部位大图，圆形放大镜依次圈住部位（圈里放大 2 倍）+ 名字 + 一行说明 ──
export type LensPoint = {text: string; desc?: string; x: number; y: number; r?: number; at?: number};
export const lensSfx = (o: {points: LensPoint[]; at: number; gap?: number}, fps: number): SfxHit[] =>
  o.points.map((p, i) => p.at ?? o.at + 0.5 + i * (o.gap ?? 1.5)).flatMap((s) => [
    {at: Math.round(s * fps), name: 'zap' as const},
    {at: Math.round((s + 0.35) * fps), name: 'pop' as const},
  ]);
export const LensCallout: React.FC<{img: string; box?: {x: number; y: number; w: number; h: number}; points: LensPoint[]; at: number; gap?: number; until?: number; zoom?: number; accent?: string}> = ({img, box = {x: 40, y: 420, w: 1000, h: 1000}, points, at, gap = 1.5, until, zoom = 2, accent = C.yellow}) => {
  const t = useSec();
  const A = points.map((p, i) => p.at ?? at + 0.5 + i * gap);
  const out = until !== undefined ? E.in(clamp01((t - until) / 0.35)) : 0;
  if (t < at || out >= 1) return null;
  const inK = E.out(clamp01((t - at) / 0.5));
  const cur = curIdx(t, A);
  // 整图缓慢推近并朝当前部位偏一点，像镜头在找
  const fx = cur >= 0 ? points[cur].x : 0.5;
  const fy = cur >= 0 ? points[cur].y : 0.5;
  const drift = cur >= 0 ? E.inOut(clamp01((t - A[cur]) / 0.6)) : 0;
  const sc = 1.04 + 0.04 * drift;
  return (
    <AbsoluteFill style={{opacity: (1 - out) * inK, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 28, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.5)'}}>
        <Img src={staticFile(img)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${sc})`, transformOrigin: `${fx * 100}% ${fy * 100}%`}} />
        <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.25 * Math.min(1, cur + 1)})`}} />
      </div>
      {points.map((p, i) => {
        if (i !== cur && i !== cur - 1) return null;
        const k = E.out(clamp01((t - A[i]) / 0.45));
        const leave = i < cur ? clamp01((t - A[cur]) / 0.3) : 0;
        const r = p.r ?? 170;
        const cx = box.x + p.x * box.w;
        const cy = box.y + p.y * box.h;
        const lab = E.out(clamp01((t - A[i] - 0.35) / 0.35));
        const circ = 2 * Math.PI * (r + 6);
        return (
          <div key={i} style={{opacity: 1 - leave}}>
            <div style={{position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, overflow: 'hidden', transform: `scale(${0.4 + 0.6 * k})`, opacity: Math.min(1, k * 2), boxShadow: '0 16px 40px rgba(0,0,0,0.6)'}}>
              <Img src={staticFile(img)} style={{position: 'absolute', width: box.w * zoom * sc, height: box.h * zoom * sc, left: r - p.x * box.w * zoom * sc, top: r - p.y * box.h * zoom * sc, objectFit: 'cover', maxWidth: 'none'}} />
            </div>
            <svg style={{position: 'absolute', left: cx - r - 12, top: cy - r - 12, overflow: 'visible'}} width={r * 2 + 24} height={r * 2 + 24}>
              <circle cx={r + 12} cy={r + 12} r={r + 6} fill="none" stroke={C.cream} strokeWidth={5} strokeDasharray={circ} strokeDashoffset={circ * (1 - k)} transform={`rotate(-90 ${r + 12} ${r + 12})`} />
            </svg>
            <div style={{position: 'absolute', top: cy + r + 26, left: Math.max(40, Math.min(W - 680, cx - 320)), width: 640, opacity: lab, transform: `translateY(${(1 - lab) * 20}px)`, textAlign: 'center'}}>
              <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 84, color: accent, textShadow: txtSh, whiteSpace: 'nowrap'}}>{p.text}</div>
              {p.desc ? <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, textShadow: txtSh, whiteSpace: 'nowrap'}}>{p.desc}</div> : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
