// 场景版式（每种都有横竖两套位置）。时间 = 本幕秒。
import React from 'react';
import {Freeze, Img, OffthreadVideo, Sequence, random, staticFile} from 'remotion';
import {C, E, F, Flash, Icon, MediaFill, MetalCard, SPR, clamp01, fitSize, mix, prog, rgba, roll, springAt, textUnits, tight, useEx, useSec} from '../kit';
import {TALL, useBox} from './layout';
import type {Pan, Scene, Side} from './types';

type Of<T extends Scene['type']> = Extract<Scene, {type: T}>;

const Card: React.FC<{x: number; y: number; w: number; h: number; lit?: boolean; dim?: number; style?: React.CSSProperties; children?: React.ReactNode}> = ({x: left, y: top, w, h, lit, dim = 0, style, children}) => {
  const ex = useEx();
  return (
    <div style={{position: 'absolute', left, top, width: w, height: h, borderRadius: 26, background: lit ? ex.cardLit : ex.card, border: `2px solid ${lit ? rgba(ex.accent, 0.75) : ex.line}`, boxShadow: lit ? `${ex.shadow}, 0 0 46px ${rgba(ex.accent, 0.18)}` : ex.shadow, opacity: 1 - 0.45 * dim, boxSizing: 'border-box', ...style}}>
      {children}
    </div>
  );
};

/** 多行文字：每行单独算字号，避免撑出卡片 */
const Lines: React.FC<{text: string; width: number; max: number; color: string; style?: React.CSSProperties}> = ({text, width, max, color, style}) => {
  const rows = text.split('\n');
  const size = Math.min(...rows.map((r) => fitSize(r, width, max, 30)));
  return (
    <div style={{fontFamily: F.display, fontSize: size, lineHeight: 1.28, color, textAlign: 'center', ...style}}>
      {rows.map((r) => (
        <div key={r} style={{whiteSpace: 'nowrap'}}>
          {tight(r)}
        </div>
      ))}
    </div>
  );
};

export const TitleScene: React.FC<{s: Of<'title'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, W} = useBox();
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: portrait ? 330 : 120, height: portrait ? 900 : 740, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: portrait ? 40 : 28}}>
      {s.kicker ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: portrait ? 40 : 34, color: x.sub, opacity: prog(t, 0.05, 0.6)}}>{s.kicker}</div> : null}
      {s.lines.map((l) => {
        const p = prog(t, l.at, 0.6);
        const text = portrait ? l.zhV ?? l.zh : l.zh;
        return (
          <div key={l.zh} style={{opacity: p, transform: `scale(${1.14 - 0.14 * p})`, filter: p < 0.98 ? `blur(${(1 - p) * 12}px)` : undefined}}>
            <Lines text={text} width={W - (portrait ? 220 : 320)} max={l.accent ? (portrait ? 132 : 160) : portrait ? 100 : 116} color={l.accent ? x.accent : x.ink} style={{textShadow: x.light ? undefined : '0 8px 30px rgba(0,0,0,0.65)'}} />
          </div>
        );
      })}
    </div>
  );
};

const isVid = (f: string) => /\.(mp4|mov|webm)$/i.test(f);

/** 片段开头多是淡入（画风图鉴每段前 1 秒偏暗），墙和点名换片都从 1.5 秒处放 */
const SKIP = 1.5;

/** 墙上的一格视频：片段只有几秒，放完停在最后一帧附近，不去取不存在的帧 */
const WallVideo: React.FC<{src: string}> = ({src}) => {
  const t = useSec();
  const {fps} = useBox();
  const v = <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(SKIP * fps)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
  return t > 7.4 - SKIP ? <Freeze frame={Math.round((7.4 - SKIP) * fps)}>{v}</Freeze> : v;
};

export const WallScene: React.FC<{s: Of<'wall'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const n = s.images.length;
  const gap = 12;
  const area = portrait ? {x: TALL.side, y: 560, w: 1080 - TALL.side * 2, h: TALL.bottom - 560} : {x: 100, y: 100, w: 1100, h: 800};
  // 视频格按 16:9，图片按 4:3；列数取让每格最大的那个
  const ar = s.images.some(isVid) ? 0.5625 : 0.75;
  const fit = (c: number) => Math.min((area.w - (c - 1) * gap) / c, ((area.h - (Math.ceil(n / c) - 1) * gap) / Math.ceil(n / c)) / ar);
  const cols = n <= 4 ? Math.max(1, n) : [3, 4, 5, 6].reduce((b, c) => (fit(c) > fit(b) ? c : b), 4);
  const rows = Math.ceil(n / cols);
  const cw = fit(cols);
  const ch = cw * ar;
  const gx = area.x + (area.w - (cols * cw + (cols - 1) * gap)) / 2;
  const gy = area.y + (area.h - (rows * ch + (rows - 1) * gap)) / 2;
  const countAt = s.count?.at ?? Infinity;
  return (
    <>
      {s.images.map((src, i) => {
        const p = prog(t, 0.04 + i * 0.035, 1.5, E.out);
        const fx = (random(`wx${i}`) - 0.5) * (portrait ? 1500 : 2200);
        const fy = (random(`wy${i}`) - 0.5) * (portrait ? 2200 : 1400);
        const rot = (random(`wr${i}`) - 0.5) * 36;
        const lit = Number.isFinite(countAt) ? clamp01(1 - Math.abs(t - (countAt + 0.15 + i * 0.03)) / 0.18) : 0;
        return (
          <div key={src} style={{position: 'absolute', left: gx + (i % cols) * (cw + gap), top: gy + Math.floor(i / cols) * (ch + gap), width: cw, height: ch, borderRadius: 14, overflow: 'hidden', border: `2px solid ${lit > 0 ? x.accent : x.line}`, boxShadow: x.shadow, opacity: clamp01(p * 1.8), transform: `translate(${(1 - p) * fx}px, ${(1 - p) * fy}px) rotate(${(1 - p) * rot}deg) scale(${1 + 0.06 * lit})`}}>
            {isVid(src) ? <WallVideo src={src} /> : <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
          </div>
        );
      })}
      {s.count && t >= s.count.at ? (
        <div style={{position: 'absolute', left: portrait ? 0 : 1250, width: portrait ? 1080 : 590, top: portrait ? 230 : 250, textAlign: 'center', opacity: prog(t, s.count.at, 0.3), transform: `scale(${0.75 + 0.25 * springAt(t, s.count.at, fps, SPR.snappy)})`}}>
          <div style={{fontFamily: F.display, fontSize: portrait ? 220 : 300, lineHeight: 1, color: x.accent, fontVariantNumeric: 'tabular-nums'}}>
            {roll(t, s.count.value, s.count.at, 1.1)}
            <span style={{fontSize: portrait ? 90 : 110, color: x.ink, marginLeft: 10}}>{s.count.unit}</span>
          </div>
          <div style={{marginTop: portrait ? 6 : 16, fontFamily: F.body, fontWeight: 900, fontSize: portrait ? 46 : 50, color: x.ink}}>{s.count.label}</div>
        </div>
      ) : null}
      {s.stamps?.map((c, i) => {
        if (t < c.at) return null;
        const p = springAt(t, c.at, fps, SPR.bouncy);
        const top = portrait ? 240 + i * 150 : 330 + i * 210;
        return (
          <div key={c.zh} style={{position: 'absolute', left: portrait ? 0 : 1250, width: portrait ? 1080 : 590, top, display: 'flex', justifyContent: 'center', opacity: clamp01(p * 1.6), transform: `scale(${1.6 - 0.6 * Math.min(1, p)}) rotate(-3deg)`}}>
            <div style={{padding: '18px 40px', borderRadius: 22, background: i ? x.accent : x.card, border: `3px solid ${x.accent}`, color: i ? x.onAccent : x.accent, fontFamily: F.display, fontSize: portrait ? 82 : 86, whiteSpace: 'nowrap', boxShadow: x.shadow}}>{tight(c.zh)}</div>
          </div>
        );
      })}
    </>
  );
};

export const NumbersScene: React.FC<{s: Of<'numbers'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const n = s.items.length;
  return (
    <>
      {s.items.map((it, i) => {
        if (t < it.at) return null;
        const p = springAt(t, it.at, fps, SPR.snappy);
        const later = s.items.some((o) => o.at > it.at && t >= o.at);
        const w = portrait ? 1080 - TALL.side * 2 : 760;
        const h = portrait ? 400 : 540;
        const left = portrait ? TALL.side : (1920 - (n * w + (n - 1) * 80)) / 2 + i * (w + 80);
        const top = portrait ? 760 - (n * h + (n - 1) * TALL.gap) / 2 + i * (h + TALL.gap) : 220;
        const num = `${it.prefix ?? ''}${roll(t, it.value, it.at, 0.9)}`;
        // 数字 + 单位在卡片里左右各留够边：按最终数值估宽缩字
        const units = textUnits(`${it.prefix ?? ''}${it.value}`) + textUnits(it.unit) * 0.36;
        const size = Math.min(portrait ? 170 : 200, Math.floor((w - 170) / units));
        return (
          <Card key={it.label} x={left} y={top} w={w} h={h} lit={!later} dim={later ? 0.5 : 0} style={{opacity: clamp01(p * 1.6) * (later ? 0.78 : 1), transform: `translateY(${(1 - p) * 80}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: portrait ? 30 : 34}}>
            <div style={{fontFamily: F.body, fontWeight: 900, fontSize: portrait ? 36 : 44, color: x.sub}}>{it.label}</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 14, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
              <span style={{fontFamily: F.display, fontSize: size, lineHeight: 1, color: later ? x.ink : x.accent}}>{tight(num)}</span>
              <span style={{fontFamily: F.display, fontSize: Math.max(52, Math.round(size * 0.36)), color: x.ink}}>{it.unit}</span>
            </div>
            <Flash at={it.at} radius={26} peak={0.28} />
          </Card>
        );
      })}
    </>
  );
};

const VersusCard: React.FC<{side: Side; good: boolean; x: number; y: number; w: number; h: number; dim: number}> = ({side, good, x: left, y, w, h, dim}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  if (t < side.at) return null;
  const p = springAt(t, side.at, fps, SPR.snappy);
  const mark = t >= side.at + 0.55 ? springAt(t, side.at + 0.55, fps, SPR.bouncy) : 0;
  return (
    <Card x={left} y={y} w={w} h={h} lit={good} dim={dim} style={{transform: `translate${portrait ? 'Y' : 'X'}(${(1 - p) * (good ? 90 : -90)}px)`, opacity: clamp01(p * 1.6) * (1 - 0.4 * dim), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: portrait ? 20 : 36, padding: portrait ? 48 : 30}}>
      <div style={{fontFamily: F.body, fontWeight: 900, fontSize: portrait ? 30 : 40, letterSpacing: '0.08em', color: good ? x.accent : x.sub}}>{side.kicker}</div>
      <Lines text={portrait ? side.zhV ?? side.zh : side.zh} width={w - 160} max={portrait ? 76 : 104} color={x.ink} />
      {side.sub ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: portrait ? 28 : 38, color: good ? x.accent : x.sub, opacity: prog(t, side.sub.at, 0.5), transform: `translateY(${(1 - prog(t, side.sub.at, 0.5)) * 16}px)`}}>{side.sub.zh}</div> : null}
      {mark > 0 ? (
        <div style={{position: 'absolute', right: -18, top: -22, width: 92, height: 92, borderRadius: 46, background: good ? C.green : C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${mark})`, boxShadow: '0 12px 28px rgba(0,0,0,0.35)'}}>
          <Icon name={good ? 'check' : 'cross'} size={54} color="#FFFFFF" stroke={3.8} />
        </div>
      ) : null}
      <Flash at={side.at} radius={26} peak={good ? 0.3 : 0.16} />
    </Card>
  );
};

export const VersusScene: React.FC<{s: Of<'versus'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait} = useBox();
  const dim = prog(t, s.right.at, 0.8);
  const w = portrait ? 1080 - TALL.side * 2 - 20 : 760;
  const tallTop = s.title ? 400 : 300;
  const h = portrait ? (TALL.bottom - tallTop - TALL.gap) / 2 : 560;
  return (
    <>
      {s.title ? <div style={{position: 'absolute', left: 0, right: 0, top: portrait ? 260 : 80, textAlign: 'center', fontFamily: F.display, fontSize: portrait ? 60 : 64, color: x.ink, opacity: prog(t, 0.1, 0.6)}}>{tight(s.title)}</div> : null}
      <VersusCard side={s.left} good={false} dim={dim} x={portrait ? TALL.side + 10 : 150} y={portrait ? tallTop : 240} w={w} h={h} />
      <VersusCard side={s.right} good dim={0} x={portrait ? TALL.side + 10 : 1010} y={portrait ? tallTop + h + TALL.gap : 240} w={w} h={h} />
    </>
  );
};

export const FlowScene: React.FC<{s: Of<'flow'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const n = s.nodes.length;
  const w = portrait ? 760 : Math.min(390, (1760 - (n - 1) * 70) / n);
  const h = portrait ? Math.min(180, (TALL.bottom - 390 - (n - 1) * 64) / n) : 260;
  const pos = (i: number) => (portrait ? {x: 160, y: 390 + i * (h + 64)} : {x: (1920 - (n * w + (n - 1) * 70)) / 2 + i * (w + 70), y: 390});
  return (
    <>
      {s.title ? <div style={{position: 'absolute', left: 0, right: 0, top: portrait ? 260 : 190, textAlign: 'center', fontFamily: F.display, fontSize: portrait ? 60 : 68, color: x.ink, opacity: prog(t, 0.1, 0.6)}}>{tight(s.title)}</div> : null}
      {s.nodes.map((nd, i) => {
        const {x: left, y: top} = pos(i);
        const lit = t >= nd.at;
        const p = prog(t, 0.15 + i * 0.1, 0.8);
        const latest = lit && !s.nodes.some((o) => o.at > nd.at && t >= o.at);
        const pop = lit ? springAt(t, nd.at, fps, SPR.bouncy) : 0;
        const arrow = i ? prog(t, nd.at - 0.3, 0.6, E.inOut) : 0;
        return (
          <React.Fragment key={nd.zh}>
            {i ? (
              <div style={{position: 'absolute', left: portrait ? 540 - 28 : left - 63, top: portrait ? top - 60 : top + h / 2 - 28, width: 56, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: 56, color: x.accent, opacity: arrow, transform: `translate${portrait ? 'Y' : 'X'}(${(1 - arrow) * -24}px) rotate(${portrait ? 90 : 0}deg)`}}>→</div>
            ) : null}
            <div style={{position: 'absolute', left, top, width: w, height: h, borderRadius: 24, background: latest ? x.accent : lit ? x.cardLit : x.cardOff, border: `2px solid ${lit ? rgba(x.accent, 0.7) : x.line}`, boxShadow: x.shadow, opacity: p * (lit ? 1 : 0.5), transform: `scale(${lit ? 0.92 + 0.08 * pop : 0.92})`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12}}>
              <div style={{fontFamily: F.display, fontSize: fitSize(nd.zh, w - 40, portrait ? 70 : 62, 28), color: latest ? x.onAccent : x.ink, whiteSpace: 'nowrap'}}>{tight(nd.zh)}</div>
              {nd.sub ? <div style={{fontFamily: F.body, fontWeight: 800, fontSize: fitSize(nd.sub, w - 40, 30, 20), color: latest ? rgba(x.onAccent, 0.75) : x.sub, whiteSpace: 'nowrap'}}>{nd.sub}</div> : null}
              <Flash at={nd.at} radius={24} />
            </div>
          </React.Fragment>
        );
      })}
    </>
  );
};

/** 镜头推移：本幕秒 t 时对准哪一块、放多大（关键帧之间整段缓动） */
const panAt = (pan: Pan | undefined, t: number) => {
  if (!pan?.length) return null;
  const k = pan.findIndex((p) => p.at > t);
  if (k === 0) return {x: pan[0].x, y: pan[0].y, z: pan[0].z ?? 1};
  const a = pan[k === -1 ? pan.length - 1 : k - 1];
  const b = k === -1 ? a : pan[k];
  const e = b === a ? 1 : E.inOut(clamp01((t - a.at) / (b.at - a.at)));
  return {x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), z: mix(a.z ?? 1, b.z ?? 1, e)};
};

/** 框里的一段画面：fit / pan 都可选；contain 的图片空白处垫一层虚化的同图 */
const FramedMedia: React.FC<{src: string; fit?: 'cover' | 'contain'; at?: {x: number; y: number; z: number} | null; startFrom?: number}> = ({src, fit = 'cover', at, startFrom = 0}) => {
  const style: React.CSSProperties | undefined = at ? {objectPosition: `${at.x * 100}% ${at.y * 100}%`, transform: `scale(${at.z})`, transformOrigin: `${at.x * 100}% ${at.y * 100}%`} : undefined;
  return (
    <>
      {fit === 'contain' && !isVid(src) ? <MediaFill src={src} fit="cover" style={{filter: 'blur(26px) brightness(0.42)', transform: 'scale(1.18)'}} /> : null}
      <MediaFill src={src} fit={fit} startFrom={startFrom} style={style} />
    </>
  );
};

/** 竖版高框：没标题从 y 300、有标题从 450 起，往下用到 1250 减去 below */
const tallBox = (hasTitle: boolean, below: number) => {
  const y = hasTitle ? 450 : 300;
  return {x: TALL.side, y, w: 1080 - TALL.side * 2, h: TALL.bottom - below - y};
};

/** 名字条要占几行（竖版高框按它留位置） */
const chipRows = (names: string[], font: number, width: number, gap: number) => {
  let rows = 1;
  let used = 0;
  for (const n of names) {
    const w = textUnits(n) * font + 48;
    if (used && used + gap + w > width) {
      rows++;
      used = w;
    } else used += (used ? gap : 0) + w;
  }
  return rows;
};

const ProofTall: React.FC<{s: Of<'proof'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const box = tallBox(!!s.title, s.source ? 50 : 0);
  const p = prog(t, 0.05, 0.8);
  const tp = s.title ? prog(t, s.title.at, 0.6) : 0;
  return (
    <>
      {s.title ? <div style={{position: 'absolute', left: TALL.side, right: TALL.side, top: 300, textAlign: 'center', fontFamily: F.display, fontSize: fitSize(s.title.zh, 900, 66, 34), color: x.ink, whiteSpace: 'nowrap', opacity: tp, transform: `translateY(${(1 - tp) * 16}px)`}}>{tight(s.title.zh)}</div> : null}
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 22, overflow: 'hidden', background: '#0C0B0A', border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
        <FramedMedia src={s.media} fit={s.fit ?? 'contain'} at={panAt(s.pan, t)} />
      </div>
      {s.source ? <div style={{position: 'absolute', left: box.x, top: box.y + box.h + 16, fontFamily: F.body, fontWeight: 700, fontSize: 24, color: x.sub, opacity: p}}>{s.source}</div> : null}
    </>
  );
};

export const ProofScene: React.FC<{s: Of<'proof'>}> = ({s}) => {
  const {portrait} = useBox();
  if (s.pan || s.fit || (s.tall && portrait)) return <ProofFramed s={s} />;
  return <ProofPlain s={s} />;
};

/** 带 fit / pan 的 proof：竖版 tall 走高框，否则沿用原来的框位 */
const ProofFramed: React.FC<{s: Of<'proof'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait} = useBox();
  if (portrait && s.tall) return <ProofTall s={s} />;
  const box = portrait ? {x: TALL.side, y: 470, w: 1080 - TALL.side * 2, h: (1080 - TALL.side * 2) * 0.5625} : {x: 280, y: 250, w: 1360, h: 765};
  const p = prog(t, 0.05, 0.8);
  const tp = s.title ? prog(t, s.title.at, 0.6) : 0;
  return (
    <>
      {s.title ? <div style={{position: 'absolute', left: portrait ? TALL.side : 0, right: portrait ? TALL.side : 0, top: portrait ? 300 : 110, textAlign: 'center', fontFamily: F.display, fontSize: fitSize(s.title.zh, portrait ? 900 : 1500, portrait ? 66 : 70, 34), color: x.ink, whiteSpace: 'nowrap', opacity: tp, transform: `translateY(${(1 - tp) * 16}px)`}}>{tight(s.title.zh)}</div> : null}
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 22, overflow: 'hidden', background: '#0C0B0A', border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
        <FramedMedia src={s.media} fit={s.fit ?? 'contain'} at={panAt(s.pan, t)} />
      </div>
      {s.source ? <div style={{position: 'absolute', left: box.x, top: box.y + box.h + 16, fontFamily: F.body, fontWeight: 700, fontSize: portrait ? 24 : 22, color: x.sub, opacity: p}}>{s.source}</div> : null}
    </>
  );
};

const ProofPlain: React.FC<{s: Of<'proof'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait} = useBox();
  const box = portrait ? {x: TALL.side, y: 470, w: 1080 - TALL.side * 2, h: (1080 - TALL.side * 2) * 0.5625} : {x: 280, y: 250, w: 1360, h: 765};
  const p = prog(t, 0.05, 0.8);
  const tp = s.title ? prog(t, s.title.at, 0.6) : 0;
  return (
    <>
      {s.title ? (
        <div style={{position: 'absolute', left: portrait ? TALL.side : 0, right: portrait ? TALL.side : 0, top: portrait ? 300 : 110, textAlign: 'center', fontFamily: F.display, fontSize: fitSize(s.title.zh, portrait ? 900 : 1500, portrait ? 66 : 70, 34), color: x.ink, whiteSpace: 'nowrap', opacity: tp, transform: `translateY(${(1 - tp) * 16}px)`}}>{tight(s.title.zh)}</div>
      ) : null}
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 22, overflow: 'hidden', background: '#0C0B0A', border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
        <MediaFill src={s.media} fit="contain" />
      </div>
      {s.source ? <div style={{position: 'absolute', left: box.x, top: box.y + box.h + 16, fontFamily: F.body, fontWeight: 700, fontSize: portrait ? 24 : 22, color: x.sub, opacity: p}}>{s.source}</div> : null}
    </>
  );
};

/** 点名换片：说到哪个名字切到哪段画面，下面一排名字逐个点亮 */
export const ReelScene: React.FC<{s: Of<'reel'>}> = ({s}) => {
  const {portrait} = useBox();
  if ((s.tall && portrait) || s.items.some((it) => it.fit || it.pan || it.skip !== undefined)) return <ReelFramed s={s} />;
  return <ReelPlain s={s} />;
};

/** 带高框 / fit / pan / skip 的点名换片（2026-12-02）。版式和原来一样，只是框更高、每段能推镜头 */
const ReelFramed: React.FC<{s: Of<'reel'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const chipFont = portrait ? 34 : 30;
  const rows = chipRows(s.items.map((it) => it.zh), chipFont, 900, 18);
  const below = 44 + rows * 66 + (rows - 1) * 18;
  const box = portrait ? (s.tall ? tallBox(!!s.title, below) : {x: TALL.side, y: 420, w: 1080 - TALL.side * 2, h: (1080 - TALL.side * 2) * 0.5625}) : {x: 360, y: 180, w: 1200, h: 675};
  const startOf = (i: number) => (i === 0 ? 0 : s.items[i].at);
  let cur = 0;
  s.items.forEach((it, i) => {
    if (i && t >= it.at) cur = i;
  });
  const p = prog(t, 0.05, 0.7);
  const tp = s.title ? prog(t, s.title.at, 0.6) : 0;
  return (
    <>
      {s.title ? (
        <div style={{position: 'absolute', left: portrait ? TALL.side : 0, right: portrait ? TALL.side : 0, top: portrait ? (s.tall ? 300 : 290) : 80, textAlign: 'center', fontFamily: F.display, fontSize: fitSize(s.title.zh, portrait ? 900 : 1500, portrait ? 66 : 64, 34), color: x.ink, whiteSpace: 'nowrap', opacity: tp, transform: `translateY(${(1 - tp) * 16}px)`}}>{tight(s.title.zh)}</div>
      ) : null}
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 22, overflow: 'hidden', background: '#0C0B0A', border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
        {s.items.map((it, i) => {
          if (i !== cur && i !== cur - 1) return null;
          const a = i === 0 ? 1 : prog(t, it.at, 0.28);
          const next = s.items[i + 1];
          const dur = Math.round(((next ? next.at + 0.4 : startOf(i) + 30) - startOf(i)) * fps);
          return (
            <div key={it.media + i} style={{position: 'absolute', inset: 0, opacity: a, transform: `scale(${1.05 - 0.05 * a})`}}>
              <Sequence from={Math.round(startOf(i) * fps)} durationInFrames={Math.max(1, dur)} layout="none">
                <FramedMedia src={it.media} fit={it.fit ?? 'cover'} at={panAt(it.pan, t)} startFrom={isVid(it.media) ? it.skip ?? SKIP : 0} />
              </Sequence>
            </div>
          );
        })}
        {s.items.map((it, i) => {
          if (i !== cur || t < it.at) return null;
          const q = springAt(t, it.at, fps, SPR.snappy);
          return (
            <div key={`n${i}`} style={{position: 'absolute', left: 28, bottom: 26, padding: portrait ? '12px 28px' : '12px 30px', borderRadius: 16, background: x.accent, color: x.onAccent, fontFamily: F.display, fontSize: portrait ? 52 : 50, whiteSpace: 'nowrap', boxShadow: '0 10px 26px rgba(0,0,0,0.4)', opacity: clamp01(q * 1.5), transform: `translateX(${(1 - q) * -40}px)`}}>{tight(it.zh)}</div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: portrait ? TALL.side : 200, right: portrait ? TALL.side : 200, top: box.y + box.h + (portrait ? 44 : 22), display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: portrait ? 18 : 14, opacity: p}}>
        {s.items.map((it, i) => {
          const lit = t >= it.at || i === 0;
          const now = i === cur;
          return (
            <div key={`c${i}`} style={{padding: portrait ? '10px 22px' : '8px 20px', borderRadius: 40, border: `2px solid ${now ? x.accent : x.line}`, background: now ? rgba(x.accent, 0.16) : x.cardOff, color: lit ? (now ? x.accent : x.ink) : x.sub, fontFamily: F.body, fontWeight: 900, fontSize: chipFont, whiteSpace: 'nowrap', opacity: lit ? 1 : 0.45}}>{it.zh}</div>
          );
        })}
      </div>
      {s.source ? <div style={{position: 'absolute', left: box.x, top: box.y - 34, fontFamily: F.body, fontWeight: 700, fontSize: portrait ? 22 : 20, color: x.sub, opacity: p * (s.title ? 0 : 1)}}>{s.source}</div> : null}
    </>
  );
};

const ReelPlain: React.FC<{s: Of<'reel'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const box = portrait ? {x: TALL.side, y: 420, w: 1080 - TALL.side * 2, h: (1080 - TALL.side * 2) * 0.5625} : {x: 360, y: 180, w: 1200, h: 675};
  const startOf = (i: number) => (i === 0 ? 0 : s.items[i].at);
  let cur = 0;
  s.items.forEach((it, i) => {
    if (i && t >= it.at) cur = i;
  });
  const p = prog(t, 0.05, 0.7);
  const tp = s.title ? prog(t, s.title.at, 0.6) : 0;
  const chipFont = portrait ? 34 : 30;
  return (
    <>
      {s.title ? (
        <div style={{position: 'absolute', left: portrait ? TALL.side : 0, right: portrait ? TALL.side : 0, top: portrait ? 290 : 80, textAlign: 'center', fontFamily: F.display, fontSize: fitSize(s.title.zh, portrait ? 900 : 1500, portrait ? 66 : 64, 34), color: x.ink, whiteSpace: 'nowrap', opacity: tp, transform: `translateY(${(1 - tp) * 16}px)`}}>{tight(s.title.zh)}</div>
      ) : null}
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 22, overflow: 'hidden', background: '#0C0B0A', border: `2px solid ${x.line}`, boxShadow: x.shadow, opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
        {s.items.map((it, i) => {
          if (i !== cur && i !== cur - 1) return null;
          const a = i === 0 ? 1 : prog(t, it.at, 0.28);
          const next = s.items[i + 1];
          const dur = Math.round(((next ? next.at + 0.4 : startOf(i) + 30) - startOf(i)) * fps);
          return (
            <div key={it.media + i} style={{position: 'absolute', inset: 0, opacity: a, transform: `scale(${1.05 - 0.05 * a})`}}>
              <Sequence from={Math.round(startOf(i) * fps)} durationInFrames={Math.max(1, dur)} layout="none">
                <MediaFill src={it.media} fit="cover" startFrom={isVid(it.media) ? SKIP : 0} />
              </Sequence>
            </div>
          );
        })}
        {s.items.map((it, i) => {
          if (i !== cur || t < it.at) return null;
          const q = springAt(t, it.at, fps, SPR.snappy);
          return (
            <div key={`n${i}`} style={{position: 'absolute', left: 28, bottom: 26, padding: portrait ? '12px 28px' : '12px 30px', borderRadius: 16, background: x.accent, color: x.onAccent, fontFamily: F.display, fontSize: portrait ? 52 : 50, whiteSpace: 'nowrap', boxShadow: '0 10px 26px rgba(0,0,0,0.4)', opacity: clamp01(q * 1.5), transform: `translateX(${(1 - q) * -40}px)`}}>{tight(it.zh)}</div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: portrait ? TALL.side : 200, right: portrait ? TALL.side : 200, top: box.y + box.h + (portrait ? 44 : 22), display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: portrait ? 18 : 14, opacity: p}}>
        {s.items.map((it, i) => {
          const lit = t >= it.at || i === 0;
          const now = i === cur;
          return (
            <div key={`c${i}`} style={{padding: portrait ? '10px 22px' : '8px 20px', borderRadius: 40, border: `2px solid ${now ? x.accent : x.line}`, background: now ? rgba(x.accent, 0.16) : x.cardOff, color: lit ? (now ? x.accent : x.ink) : x.sub, fontFamily: F.body, fontWeight: 900, fontSize: chipFont, whiteSpace: 'nowrap', opacity: lit ? 1 : 0.45}}>{it.zh}</div>
          );
        })}
      </div>
      {s.source ? <div style={{position: 'absolute', left: box.x, top: box.y - (portrait ? 0 : 0) - 34, fontFamily: F.body, fontWeight: 700, fontSize: portrait ? 22 : 20, color: x.sub, opacity: p * (s.title ? 0 : 1)}}>{s.source}</div> : null}
    </>
  );
};

/** 金属卡里一个关键词的字号和卡片尺寸（2026-12-02 作者：配音片也用金属卡，不用 3D 图标） */
const keyCardSize = (text: string, maxW: number, maxSize: number) => {
  const units = Math.max(1, textUnits(tight(text)));
  const size = Math.max(40, Math.min(maxSize, Math.floor((maxW - 80) / (units + 1.4))));
  return {size, w: Math.min(maxW, Math.round(units * size + size * 1.4)), h: Math.round(size * 1.9)};
};

/** 一张金属卡（关键词）：从左擦出来；accent = 这一屏要记住的那个，变金；neg = “没有 / 不会 / 不用”，红线来回划掉 + 红叉、卡片压暗 */
const IconCard: React.FC<{it: Of<'icon'>['items'][number]; x: number; y: number; w: number; h: number}> = ({it, x: left, y: top, w, h}) => {
  const t = useSec();
  const {portrait, fps} = useBox();
  if (t < it.at - 0.05) return null;
  const p = E.out(clamp01((t - it.at + 0.05) / 0.35));
  const negAt = it.at + 0.55;
  const neg = it.neg && t >= negAt ? springAt(t, negAt, fps, SPR.bouncy) : 0;
  const strike = it.neg ? clamp01((t - negAt) / 0.4) : 0;
  const lit = it.accent && !it.neg ? clamp01((t - it.at - 0.25) / 0.3) : 0;
  const c = keyCardSize(it.zh, w, Math.min(portrait ? 120 : 132, Math.round(h * 0.42)));
  const cx = left + (w - c.w) / 2;
  const cy = top + (h - c.h) / 2;
  // 划掉：一道红线斜着穿过字（字还要看得清——观众得知道划掉的是什么）
  const zig = `M${Math.round(c.w * 0.1)} ${Math.round(c.h * 0.56)} L${Math.round(c.w * 0.9)} ${Math.round(c.h * 0.44)}`;
  return (
    <div style={{position: 'absolute', left: cx, top: cy, width: c.w, height: c.h, clipPath: `inset(-30% ${(1 - p) * 112 - 12}% -30% -12%)`, transform: `scale(${0.94 + 0.06 * p})`, opacity: 1 - 0.3 * neg}}>
      <MetalCard w={c.w} h={c.h} active={lit} radius={Math.min(22, c.h * 0.2)}>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: c.size, color: lit > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap', letterSpacing: '0.02em'}}>{tight(it.zh)}</div>
      </MetalCard>
      {strike > 0 ? (
        <svg width={c.w} height={c.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <path d={zig} pathLength={1} fill="none" stroke={C.red} strokeWidth={Math.max(6, c.size * 0.07)} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - strike} />
        </svg>
      ) : null}
      {neg > 0 ? (
        <div style={{position: 'absolute', right: -22, top: -26, width: 78, height: 78, borderRadius: 39, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${neg})`, boxShadow: '0 12px 28px rgba(0,0,0,0.35)'}}>
          <Icon name="cross" size={46} color="#FFFFFF" stroke={3.8} />
        </div>
      ) : null}
      <Flash at={it.at} radius={20} peak={it.accent ? 0.3 : 0.16} />
    </div>
  );
};

/** “距离 X 不远了”：前面那张卡的关键词做成小金属卡，沿刻度尺一路逼近 X（红光金属卡），到了一震 */
const NearTrack: React.FC<{near: NonNullable<Of<'icon'>['near']>; label: string; y: number}> = ({near, label, y}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  if (t < near.at - 0.3) return null;
  const a = prog(t, near.at - 0.3, 0.4);
  const L = portrait ? TALL.side : 240;
  const R = portrait ? 1080 - TALL.side : 1680;
  const badgeW = Math.round(textUnits(near.target) * (portrait ? 84 : 92) + 90);
  const stop = R - badgeW - 30;
  const d = near.dur ?? 1.5;
  const m = prog(t, near.at, d, E.inOut);
  const mk = keyCardSize(label, portrait ? 340 : 420, portrait ? 52 : 58);
  const size = mk.h;
  const mx = mix(L, stop - mk.w, m);
  const hit = t - (near.at + d * 0.92);
  const shake = hit > 0 ? Math.sin(hit * 60) * 9 * Math.max(0, 1 - hit / 0.45) : 0;
  const glow = hit > 0 ? 0.5 + 0.5 * Math.sin(hit * 7) : 0;
  const ticks = Math.floor((stop - L) / 44);
  return (
    <div style={{position: 'absolute', left: 0, top: y, width: portrait ? 1080 : 1920, height: size + 60, opacity: a}}>
      <div style={{position: 'absolute', left: L, width: stop - L, top: size / 2 + 26, height: 6, borderRadius: 3, background: x.line}} />
      {Array.from({length: ticks}, (_, i) => {
        const tx = L + i * 44;
        const passed = tx < mx + mk.w / 2;
        return <div key={i} style={{position: 'absolute', left: tx, top: size / 2 + (i % 4 === 0 ? 4 : 14), width: 4, height: i % 4 === 0 ? 50 : 30, borderRadius: 2, background: passed ? rgba(C.red, 0.85) : x.sub, opacity: passed ? 0.9 : 0.45}} />;
      })}
      <div style={{position: 'absolute', left: mx + shake, top: 0, transform: `rotate(${Math.sin(t * 9) * 2 * (m > 0 && m < 1 ? 1 : 0)}deg)`}}>
        <MetalCard w={mk.w} h={mk.h} radius={16}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: mk.size, color: C.cream, whiteSpace: 'nowrap'}}>{tight(label)}</div>
        </MetalCard>
      </div>
      <div style={{position: 'absolute', left: R - badgeW + shake * 0.6, top: size / 2 + 26 - (portrait ? 62 : 68), transform: `scale(${1 + 0.06 * glow})`, borderRadius: 24, boxShadow: `0 0 ${30 + 40 * glow}px ${rgba(C.red, 0.35 + 0.35 * glow)}`}}>
        <MetalCard w={badgeW} h={portrait ? 124 : 136} radius={24} style={{border: `3px solid ${rgba(C.red, 0.85)}`}}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: portrait ? 76 : 84, color: C.red, whiteSpace: 'nowrap'}}>{tight(near.target)}</div>
        </MetalCard>
      </div>
    </div>
  );
};

/** 图标 + 原话：一句一张卡按口播弹出；“没有 / 不会 / 不用”盖红叉；“距离 X 不远”走刻度尺 */
export const IconScene: React.FC<{s: Of<'icon'>}> = ({s}) => {
  const {portrait} = useBox();
  const n = s.items.length;
  const gap = portrait ? TALL.gap : 60;
  let boxes: {x: number; y: number; w: number; h: number}[];
  if (portrait) {
    const top = 300;
    const bottom = s.near ? 900 : TALL.bottom - 20;
    const W = 1080 - TALL.side * 2;
    if (n <= 2 || s.near) {
      const h = Math.min(420, (bottom - top - (n - 1) * gap) / n);
      const y0 = top + (bottom - top - (n * h + (n - 1) * gap)) / 2;
      boxes = s.items.map((_, i) => ({x: TALL.side, y: y0 + i * (h + gap), w: W, h}));
    } else {
      const cols = 2;
      const rows = Math.ceil(n / cols);
      const w = (W - gap) / cols;
      const h = Math.min(440, (bottom - top - (rows - 1) * gap) / rows);
      const y0 = top + (bottom - top - (rows * h + (rows - 1) * gap)) / 2;
      boxes = s.items.map((_, i) => {
        const r = Math.floor(i / cols);
        const inRow = Math.min(cols, n - r * cols);
        const x0 = TALL.side + (W - (inRow * w + (inRow - 1) * gap)) / 2;
        return {x: x0 + (i % cols) * (w + gap), y: y0 + r * (h + gap), w, h};
      });
    }
  } else {
    const top = s.near ? 90 : 150;
    const h = s.near ? 520 : 640;
    const w = Math.min(n === 1 ? 980 : 460, (1680 - (n - 1) * gap) / n);
    const x0 = (1920 - (n * w + (n - 1) * gap)) / 2;
    boxes = s.items.map((_, i) => ({x: x0 + i * (w + gap), y: top, w, h: n === 1 && !s.near ? 520 : h}));
  }
  const marker = (s.items.find((it) => it.neg) ?? s.items[0])?.zh;
  return (
    <>
      {s.items.map((it, i) => (
        <IconCard key={it.zh + i} it={it} {...boxes[i]} />
      ))}
      {s.near && marker ? <NearTrack near={s.near} label={marker} y={portrait ? 980 : 690} /> : null}
    </>
  );
};

export const CtaScene: React.FC<{s: Of<'cta'>}> = ({s}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const w = portrait ? 1080 - TALL.side * 2 : 1200;
  const left = portrait ? TALL.side : 360;
  const top = portrait ? 520 : 270;
  const p = springAt(t, 0.1, fps, SPR.snappy);
  const typed = Array.from(s.text).slice(0, Math.max(0, Math.floor((t - s.typeAt) * 11))).join('');
  const sent = t >= s.sendAt;
  const bp = t >= s.big.at ? springAt(t, s.big.at, fps, SPR.bouncy) : 0;
  return (
    <>
      <div style={{position: 'absolute', left, top, width: w, height: 150, borderRadius: 75, background: '#FFFFFF', boxShadow: x.shadow, display: 'flex', alignItems: 'center', padding: '0 24px 0 48px', boxSizing: 'border-box', opacity: clamp01(p * 1.5), transform: `translateY(${(1 - p) * 70}px)`}}>
        <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 30, color: '#9A938A', marginRight: 24, whiteSpace: 'nowrap'}}>评论区</div>
        <div style={{flex: 1, fontFamily: F.body, fontWeight: 900, fontSize: portrait ? 40 : 46, color: C.ink, whiteSpace: 'nowrap', overflow: 'hidden'}}>
          {typed}
          {!sent && t % 0.9 < 0.5 ? <span style={{color: C.red}}>|</span> : null}
        </div>
        <div style={{padding: '22px 40px', borderRadius: 50, background: sent ? x.accent : C.ink, color: sent ? x.onAccent : '#FFF8EF', fontFamily: F.body, fontWeight: 900, fontSize: 32, whiteSpace: 'nowrap', transform: `scale(${sent ? 1 + 0.12 * Math.max(0, 1 - (t - s.sendAt) / 0.2) : 1})`}}>{sent ? '已发送' : '发送'}</div>
      </div>
      {bp > 0 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: top + 250, textAlign: 'center', opacity: clamp01(bp * 1.5), transform: `scale(${mix(0.8, 1, bp)})`}}>
          <div style={{fontFamily: F.display, fontSize: fitSize(s.big.zh, portrait ? 840 : 1500, portrait ? 110 : 130, 50), color: x.accent, whiteSpace: 'nowrap'}}>{tight(s.big.zh)}</div>
          {s.big.sub ? <div style={{marginTop: 24, fontFamily: F.body, fontWeight: 900, fontSize: portrait ? 46 : 48, color: x.ink}}>{s.big.sub}</div> : null}
        </div>
      ) : null}
    </>
  );
};
