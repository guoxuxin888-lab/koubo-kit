// CK54 变体三种（2026-11-09 从竖版字幕参考片 S01《并列句排版第二期》吸收；颜色字体走品牌）。并列的 2–3 样东西，用图说话：
// ① CloseupStrips 局部特写条：人物往下让，头顶一条条横的特写（眼影 / 口红 / 腮红 → 轮毂 / 漆面 / 玻璃），新的一条从顶上滑下来，旧的往下挪。
//    实测 S01 8.0–9.5：第一条 0.2 秒从顶上滑进，人物同时往下缩；之后每条 0.2 秒落位、旧条下移；条右边一个大字签。
// ② CardTrio 竖卡三连：胸前偏下一张张竖卡从下面弹上来（带一点斜，落定回正），左 → 右，第三张可以压在中间下方。
//    实测 S01 12.4–13.9：卡 0.3 秒从下面弹上来、略过头回落；卡头一条色带写名字，下面是图。
// ③ CityStrips 城市竖条：整屏竖着切成几条，每条一张图 + 竖排大字（北京 / 上海 / 广州），新的一条从右边挤进来、其他条变窄；人物缩成左下小窗。
//    实测 S01 0.4–1.9：1 条 → 2 条 → 3 条，每次 0.3 秒挤开；竖排字跟着条走。
// 作者 2026-11-09 定不硬切：人物让位 / 缩小窗都是 0.45 秒（stripShots / cityShots）；卡和条的进出都有动作，没有一帧出现的东西。
// 卡三连每张高 360 > 200，按胸前小签规则人物要配 liftShots 上移；特写条和城市竖条本身就把人物挪开了。
// 字：条上的签 80、卡头 64、竖排字 110，得意黑。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {C, F, W, H} from '../core/tokens';
import {E, PACE, clamp01, mix, rgba, useSec} from '../core/time';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

const TRANS = 0.45;
const winAt = (windows: {at: number; until: number}[], t: number, tail = TRANS) => windows.find((x) => t >= x.at && t < x.until + tail);
const winK = (w: {at: number; until: number}, t: number, tail = TRANS) => E.out(clamp01((t - w.at) / 0.3)) * (t >= w.until ? 1 - E.in(clamp01((t - w.until) / tail)) : 1);

// ── ① 局部特写条 ──
export type Closeup = {at: number; src: string; label: string; /** 图里取哪一块（object-position，百分比） */ pos?: string; zoom?: number};
export const STRIP = {x: 70, top: 150, w: W - 140, h: 180, gap: 18} as const;

/** 人物让位：0.45 秒缩到下半屏（不加框，脸落在 y≈1000） */
export const stripShots = (windows: {at: number; until: number}[]): Shot[] => {
  const md = TRANS / PACE;
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const w of windows) {
    out.push({at: w.at, mode: 'rect', box: {x: 0, y: 420, w: W, h: 1160}, zoom: 0.95, radius: 0, ring: 0, dur: w.at > 0 ? md : 0.001});
    if (Number.isFinite(w.until)) out.push({at: w.until, mode: 'full', dur: md});
  }
  return out;
};

/** 人物后面的底（放 Presenter under）：暖色纸纹 */
export const StripBackdrop: React.FC<{windows: {at: number; until: number}[]}> = ({windows}) => {
  const t = useSec();
  const w = winAt(windows, t);
  if (!w) return null;
  return (
    <AbsoluteFill style={{opacity: winK(w, t), background: `linear-gradient(180deg, #2B241D, ${C.stage})`}}>
      <AbsoluteFill style={{backgroundImage: `radial-gradient(${rgba(C.cream, 0.05)} 1px, transparent 1.5px)`, backgroundSize: '9px 9px'}} />
    </AbsoluteFill>
  );
};

export const CloseupStrips: React.FC<{items: Closeup[]; windows: {at: number; until: number}[]}> = ({items, windows}) => {
  const t = useSec();
  const w = winAt(windows, t);
  if (!w) return null;
  const shown = items.filter((it) => it.at >= w.at && it.at < w.until && t >= it.at);
  const vis = winK(w, t);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: vis}}>
      {/* 人物画面的上沿（y 420）融进底色，不露一条硬边 */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 380, height: 240, background: 'linear-gradient(180deg, #2B241D 0%, #2B241D 18%, rgba(43,36,29,0) 100%)'}} />
      {shown.map((it, i) => {
        // 新的在最上面：第 i 条前面还有 (n-1-i) 条比它新
        const newer = shown.slice(i + 1);
        const slot = newer.reduce((acc, nw) => acc + E.inOut(clamp01((t - nw.at) / 0.25)), 0);
        const k = E.out(clamp01((t - it.at) / 0.2));
        const y = STRIP.top + slot * (STRIP.h + STRIP.gap) - (1 - k) * (STRIP.h + 60);
        return (
          <div key={it.at} style={{position: 'absolute', left: STRIP.x, top: y, width: STRIP.w, height: STRIP.h, borderRadius: 22, overflow: 'hidden', opacity: k, boxShadow: '0 14px 34px rgba(0,0,0,0.55)', border: `2px solid ${rgba(C.cream, 0.35)}`}}>
            <Img src={staticFile(it.src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: it.pos ?? '50% 50%', transform: `scale(${it.zoom ?? 1.4})`, transformOrigin: it.pos ?? '50% 50%'}} />
            <AbsoluteFill style={{background: `linear-gradient(90deg, transparent 45%, ${rgba('#0E0D0B', 0.7)})`}} />
            <div style={{position: 'absolute', right: 34, top: 0, bottom: 0, display: 'flex', alignItems: 'center', fontFamily: F.smiley, fontSize: 80, color: C.cream, letterSpacing: '0.08em', textShadow: '0 4px 14px rgba(0,0,0,0.7)', whiteSpace: 'nowrap'}}>{it.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const closeupSfx = (items: Closeup[], windows: {at: number; until: number}[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  return [
    ...windows.flatMap((w): SfxHit[] => [{at: f(w.at), name: 'whoosh-soft', volume: 0.2}, ...(Number.isFinite(w.until) ? [{at: f(w.until), name: 'whoosh-soft' as const, volume: 0.18}] : [])]),
    ...items.map((it, i): SfxHit => ({at: f(it.at), name: i % 2 ? 'click2' : 'click', volume: 0.24})),
    ...items.map((it): SfxHit => ({at: f(it.at), name: 'whoosh-fast', volume: 0.14})),
  ];
};

// ── ② 竖卡三连 ──
export type TrioCard = {at: number; /** 图或视频（.mp4 就从卡出现那一刻开始播，静音） */ src: string; title: string; tone?: string; /** 视频从第几秒播 */ from?: number};
const TRIO = {y: 930, w: 290, h: 380, xs: [70, 395, 720]} as const;

export const CardTrio: React.FC<{cards: TrioCard[]; until: number; /** 卡的上沿（默认 930 胸前偏下；人物脸在下半屏时放头顶上方） */ y?: number}> = ({cards, until, y = TRIO.y}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  if (!cards.length || t < cards[0].at || t >= until + 0.25) return null;
  const out = t >= until ? E.in(clamp01((t - until) / 0.25)) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {cards.slice(0, 3).map((c, i) => {
        if (t < c.at) return null;
        const k = E.back(clamp01((t - c.at) / 0.3));
        const tone = c.tone ?? [C.red, C.teal, '#C2701E'][i];
        return (
          <div key={i} style={{position: 'absolute', left: TRIO.xs[i], top: y, width: TRIO.w, height: TRIO.h, borderRadius: 18, overflow: 'hidden', background: tone, border: `3px solid ${rgba('#FFFFFF', 0.75)}`, boxShadow: '0 18px 40px rgba(0,0,0,0.5)', transform: `translateY(${(1 - k) * 420 + out * 420}px) rotate(${mix(-10, 0, k) + (i - 1) * 2}deg)`, opacity: clamp01(k * 3) * (1 - out)}}>
            <div style={{height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.smiley, fontSize: 64, color: C.cream, letterSpacing: '0.08em', textShadow: '0 3px 0 rgba(0,0,0,0.25)'}}>{c.title}</div>
            <div style={{position: 'absolute', left: 12, right: 12, top: 96, bottom: 12, borderRadius: 12, overflow: 'hidden'}}>
              {/\.mp4$/i.test(c.src) ? (
                <Sequence from={Math.round(c.at * fps)} layout="none">
                  <OffthreadVideo src={staticFile(c.src)} muted trimBefore={c.from ? Math.round(c.from * fps) : undefined} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                </Sequence>
              ) : (
                <Img src={staticFile(c.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
              )}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const trioSfx = (cards: TrioCard[], fps: number): SfxHit[] => cards.slice(0, 3).map((c, i): SfxHit => ({at: Math.round(c.at * fps), name: i === 1 ? 'toy-pop' : 'pop', volume: 0.28}));

// ── ③ 城市竖条 ──
export type CityStrip = {at: number; src: string; label: string};
export const CITY_PIP = {x: 50, y: 900, w: 300, h: 380} as const;

/** 人物缩成左下小窗（白边）0.45 秒；离开时放大回满屏 */
export const cityShots = (windows: {at: number; until: number}[]): Shot[] => {
  const md = TRANS / PACE;
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const w of windows) {
    out.push({at: w.at, mode: 'rect', box: {...CITY_PIP}, zoom: 1.5, radius: 18, dur: w.at > 0 ? md : 0.001});
    if (Number.isFinite(w.until)) out.push({at: w.until, mode: 'full', dur: md});
  }
  return out;
};

/** 放 Presenter under：几条竖图并排，新的一条 0.3 秒从右边挤进来 */
export const CityStrips: React.FC<{strips: CityStrip[]; windows: {at: number; until: number}[]}> = ({strips, windows}) => {
  const t = useSec();
  const w = winAt(windows, t);
  if (!w) return null;
  const shown = strips.filter((s) => s.at >= w.at && s.at < w.until && t >= s.at);
  // 每条的“份量”：进来的那条从 0 长到 1
  const weights = shown.map((s, i) => (i === 0 ? 1 : E.inOut(clamp01((t - s.at) / 0.3))));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let x = 0;
  return (
    <AbsoluteFill style={{background: C.stage, opacity: winK(w, t)}}>
      {shown.map((s, i) => {
        const wd = (weights[i] / total) * W;
        const left = x;
        x += wd;
        const lk = E.out(clamp01((t - s.at - 0.15) / 0.25));
        return (
          <div key={s.at} style={{position: 'absolute', left, top: 0, width: wd, height: H, overflow: 'hidden', borderLeft: i > 0 ? `4px solid ${C.stage}` : undefined}}>
            <Img src={staticFile(s.src)} style={{position: 'absolute', left: '50%', top: 0, height: '100%', width: W * 0.9, objectFit: 'cover', transform: `translateX(-50%) scale(${1.05 + 0.04 * clamp01((t - s.at) / 4)})`}} />
            <AbsoluteFill style={{background: `linear-gradient(180deg, ${rgba('#000000', 0.15)}, transparent 40%, ${rgba('#000000', 0.35)})`}} />
            <div style={{position: 'absolute', left: 24, top: 220, writingMode: 'vertical-rl', textOrientation: 'upright', fontFamily: F.smiley, fontSize: 110, lineHeight: 1, color: C.cream, letterSpacing: '0.06em', opacity: lk, transform: `translateY(${(1 - lk) * -40}px)`, textShadow: '0 4px 18px rgba(0,0,0,0.75)'}}>{s.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const citySfx = (strips: CityStrip[], windows: {at: number; until: number}[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  return [
    ...windows.flatMap((w): SfxHit[] => (Number.isFinite(w.until) ? [{at: f(w.until), name: 'whoosh-soft', volume: 0.18}] : [])),
    ...strips.map((s, i): SfxHit => ({at: f(s.at), name: i === 0 ? 'whoosh-soft' : 'whoosh-fast', volume: 0.18})),
    ...strips.map((s): SfxHit => ({at: f(s.at + 0.15), name: 'touch', volume: 0.2})),
  ];
};
