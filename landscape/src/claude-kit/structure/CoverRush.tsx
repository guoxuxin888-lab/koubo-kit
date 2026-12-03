// CK85 案例刷屏开场（2026-11-09，拆《Vibe知识大赏教程》参考片 0:00–0:18 入库）。
// 口播不停，画面叠在口播上，五段按音乐小节走：
//   ① cols  人还在画面中间，两侧各两列作品封面（带点赞数）随拍往上 / 往下滚，每拍顿一下；
//   ② wall  中间三列从下面冲上来，黑底铺满，变成整面封面墙（“刷屏”）；
//   ③ spot  墙压暗，顶上打下一束光，挑出的几张封面按半拍依次浮到中间；
//   ④ title 封面退下，墙再暗一点、虚一点，金边暗框里砸下“NOW TRENDING · 主题名”；
//   ⑤ data  墙和标题收走、回到人：四角取景框，左右各一张账号卡（头像、名字、主页数据、三张封面），
//           下面两块大数字牌按拍依次数上去，数完在卡片上圈出那一项；end 时全部滑出。
// 封面用真实主页截图切出来的格子（自带点赞数），账号数字必须是截图上的真实数字。
// 时间都是全片秒（不要包 Sequence）；beat = 60 / BPM。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, TITLE_GRADIENT_STYLE} from '../core/tokens';
import {clamp01, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

const pr = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const EZ = {
  out: (x: number) => 1 - Math.pow(1 - x, 3),
  out5: (x: number) => 1 - Math.pow(1 - x, 5),
  expo: (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  in: (x: number) => x * x * x,
};
const GOLD = '#F0C25A';
const NUM_STYLE: React.CSSProperties = {...TITLE_GRADIENT_STYLE, fontFamily: F.puhui, fontWeight: 900};

export type CoverRushAccount = {
  name: string;
  avatar: string;
  /** 主页上那一行数据，原样写：[{label:'作品', value:'11'}, {label:'获赞', value:'29.6万'}] */
  stats: {label: string; value: string}[];
  /** 数完以后在卡片上圈出 stats 的第几项 */
  ring?: number;
  covers: string[];
  /** 卡片下面的大数字牌（最多 2 块）：从 0 数到 to */
  plates: {en: string; label: string; to: number; decimals?: number; unit: string}[];
  /** 别人的号默认打码：账号名和头像模糊，数字照常显示（是否露名由作者定） */
  mask?: boolean;
};

export type CoverRushTimes = {cols: number; wall: number; spot: number; title: number; data: number; end: number};

export const CoverRush: React.FC<{
  /** 墙上的封面（竖版 3:4 左右），7 列轮流取 */
  items: string[];
  at: CoverRushTimes;
  beat: number;
  /** 一束光挑出来的封面和各自出现的秒 */
  spot?: {items: string[]; at: number[]};
  title: {kicker?: string; text: string};
  /** 左、右两张账号卡 */
  accounts: [CoverRushAccount, CoverRushAccount];
  labels?: {left: string; right: string};
}> = ({items, at, beat, spot, title, accounts, labels = {left: 'VIBE · 知识大赏', right: 'DATA · 主页截图'}}) => {
  const t = useSec();
  if (t < at.cols - 0.3 || t > at.end + 0.5) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {t < at.data + 0.05 && <Wall items={items} at={at} beat={beat} t={t} />}
      {spot && t > at.spot - 0.05 && t < at.title + 0.05 && <Spot spot={spot} at={at} t={t} />}
      {t > at.title - 0.05 && t < at.data + 0.05 && <TitleBox title={title} at={at} t={t} />}
      {t > at.data - 0.05 && <Data accounts={accounts} labels={labels} at={at} beat={beat} t={t} />}
    </AbsoluteFill>
  );
};

// ───────── ①② 封面列 → 封面墙 ─────────
const COLS = 7;
const TW = 250;
const TH = 334;
const GAP = 16;
const X0 = (1920 - (COLS * TW + (COLS - 1) * GAP)) / 2;
const SIDE = [0, 1, 5, 6];

const Wall: React.FC<{items: string[]; at: CoverRushTimes; beat: number; t: number}> = ({items, at, beat, t}) => {
  // 每拍往前推一下（顿挫跟拍），中间匀速漂
  const b = Math.max(0, (t - at.cols) / beat);
  const n = Math.floor(b);
  const step = (n + EZ.out5(Math.min(1, (b - n) / 0.4))) * 26 + (t - at.cols) * 14;
  const back = pr(t, at.wall, at.wall + 0.22);
  const dim = t < at.title ? lerp(1, 0.3, pr(t, at.spot, at.spot + 0.35)) : lerp(0.3, 0.45, pr(t, at.title, at.title + 0.3));
  const blur = t >= at.title ? 3 * pr(t, at.title, at.title + 0.3) : 0;
  const out = pr(t, at.data - 0.24, at.data);
  const perCol = Math.ceil(items.length / COLS);
  const strip = perCol * (TH + GAP);
  return (
    <AbsoluteFill style={{opacity: 1 - EZ.in(out), transform: `scale(${1 + 0.12 * EZ.in(out)})`}}>
      {/* 两侧压暗，封面列读得清；铺满后变成黑底 */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, rgba(6,6,8,0.72) 0%, rgba(6,6,8,0.5) 26%, rgba(6,6,8,0) 34%, rgba(6,6,8,0) 66%, rgba(6,6,8,0.5) 74%, rgba(6,6,8,0.72) 100%)`,
          opacity: pr(t, at.cols - 0.2, at.cols + 0.3) * (1 - back),
        }}
      />
      <AbsoluteFill style={{background: '#08080A', opacity: back}} />
      <AbsoluteFill style={{filter: `brightness(${dim}) blur(${blur}px)`}}>
        {Array.from({length: COLS}, (_, c) => {
          const side = SIDE.includes(c);
          const enterAt = side ? at.cols - 0.25 + (c % 2) * 0.06 : at.wall + (c - 2) * 0.05;
          const e = EZ.expo(pr(t, enterAt, enterAt + 0.5));
          if (e <= 0) return null;
          const dir = c % 2 === 0 ? -1 : 1;
          const enterY = (1 - e) * (dir < 0 ? 1150 : -1150);
          const base = hash(c + 3) * strip;
          const off = (((base + dir * step) % strip) + strip) % strip;
          const x = X0 + c * (TW + GAP);
          const tiles: React.ReactNode[] = [];
          for (let k = -1; k * (TH + GAP) - off < 1080 + TH; k++) {
            const y = k * (TH + GAP) - off;
            const idx = (c + COLS * (((k % perCol) + perCol) % perCol)) % items.length;
            tiles.push(
              <div
                key={k}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y + enterY,
                  width: TW,
                  height: TH,
                  borderRadius: 14,
                  overflow: 'hidden',
                  boxShadow: '0 14px 40px rgba(0,0,0,0.55)',
                  border: '1px solid rgba(255,248,239,0.10)',
                }}
              >
                <Img src={staticFile(items[idx])} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
              </div>,
            );
          }
          return <React.Fragment key={c}>{tiles}</React.Fragment>;
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────── ③ 一束光 ─────────
const Spot: React.FC<{spot: {items: string[]; at: number[]}; at: CoverRushTimes; t: number}> = ({spot, at, t}) => {
  const on = EZ.out(pr(t, at.spot, at.spot + 0.45));
  const off = pr(t, at.title - 0.26, at.title);
  const n = spot.items.length;
  const w = 340;
  const h = 454;
  const push = 1 + 0.03 * pr(t, at.spot, at.title);
  return (
    <AbsoluteFill style={{opacity: 1 - off}}>
      {/* 光锥：顶上一点，往下张开 */}
      <AbsoluteFill
        style={{
          opacity: on,
          background: 'radial-gradient(ellipse 36% 70% at 50% 0%, rgba(255,230,170,0.55) 0%, rgba(255,214,140,0.22) 45%, rgba(0,0,0,0) 78%)',
          clipPath: 'polygon(47% 0%, 53% 0%, 86% 100%, 14% 100%)',
        }}
      />
      <AbsoluteFill style={{opacity: on, background: 'radial-gradient(ellipse 40% 10% at 50% 92%, rgba(255,214,140,0.22), rgba(0,0,0,0) 70%)'}} />
      <AbsoluteFill style={{transform: `scale(${push})`}}>
        {spot.items.map((src, k) => {
          const p = EZ.out5(pr(t, spot.at[k], spot.at[k] + 0.42));
          if (p <= 0) return null;
          const x = 960 + (k - (n - 1) / 2) * (w + 56) - w / 2;
          const y = 540 - h / 2 - 30 + Math.sin((t - spot.at[k]) * 1.6 + k) * 4;
          return (
            <div
              key={k}
              style={{
                position: 'absolute',
                left: x,
                top: y + (1 - p) * 70,
                width: w,
                height: h,
                borderRadius: 18,
                overflow: 'hidden',
                opacity: p,
                transform: `scale(${lerp(0.72, 1, p) * (1 - 0.08 * off)})`,
                filter: `blur(${(1 - p) * 10}px)`,
                boxShadow: `0 30px 80px rgba(0,0,0,0.7), 0 0 0 1.5px rgba(240,194,90,${0.55 * p})`,
              }}
            >
              <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────── ④ 标题 ─────────
const TitleBox: React.FC<{title: {kicker?: string; text: string}; at: CoverRushTimes; t: number}> = ({title, at, t}) => {
  const p = EZ.out5(pr(t, at.title, at.title + 0.38));
  const out = pr(t, at.data - 0.24, at.data);
  const line = EZ.out(pr(t, at.title + 0.05, at.title + 0.6));
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: p * (1 - out)}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 46% 40% at 50% 50%, rgba(0,0,0,0.6), rgba(0,0,0,0) 75%)'}} />
      <div
        style={{
          position: 'relative',
          padding: '34px 84px 40px',
          background: 'rgba(9,9,11,0.86)',
          transform: `scale(${lerp(1.12, 1, p) * (1 + 0.06 * EZ.in(out))})`,
          boxShadow: '0 30px 90px rgba(0,0,0,0.6)',
        }}
      >
        {/* 金边：从左上角描一圈 */}
        <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible'}}>
          <rect x={0} y={0} width="100%" height="100%" fill="none" stroke={GOLD} strokeOpacity={0.85} strokeWidth={1.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - line} />
        </svg>
        {title.kicker && (
          <div style={{fontFamily: F.mono, fontSize: 24, letterSpacing: '0.42em', color: 'rgba(255,248,239,0.78)', textAlign: 'center', marginBottom: 12, opacity: pr(t, at.title + 0.12, at.title + 0.4)}}>
            {title.kicker}
          </div>
        )}
        <div style={{...TITLE_GRADIENT_STYLE, fontSize: 132, lineHeight: 1.1, whiteSpace: 'nowrap', textAlign: 'center'}}>{title.text}</div>
      </div>
    </AbsoluteFill>
  );
};

// ───────── ⑤ 账号数据 ─────────
const fmt = (v: number, d = 0) => v.toFixed(d);

const Data: React.FC<{accounts: [CoverRushAccount, CoverRushAccount]; labels: {left: string; right: string}; at: CoverRushTimes; beat: number; t: number}> = ({accounts, labels, at, beat, t}) => {
  const frame = EZ.out(pr(t, at.data, at.data + 0.35));
  const out = EZ.in(pr(t, at.end - 0.05, at.end + 0.3));
  const corner = (s: React.CSSProperties) => <div style={{position: 'absolute', width: 54, height: 54, borderColor: 'rgba(255,248,239,0.75)', borderStyle: 'solid', borderWidth: 0, ...s}} />;
  return (
    <AbsoluteFill style={{opacity: 1 - out * 0.2}}>
      <AbsoluteFill style={{opacity: frame * (1 - out)}}>
        {corner({left: 34, top: 30, borderLeftWidth: 2, borderTopWidth: 2})}
        {corner({right: 34, top: 30, borderRightWidth: 2, borderTopWidth: 2})}
        {corner({left: 34, bottom: 30, borderLeftWidth: 2, borderBottomWidth: 2})}
        {corner({right: 34, bottom: 30, borderRightWidth: 2, borderBottomWidth: 2})}
        <div style={{position: 'absolute', left: 66, top: 46, fontFamily: F.body, fontWeight: 500, fontSize: 22, letterSpacing: '0.3em', color: 'rgba(255,248,239,0.82)'}}>{labels.left}</div>
        <div style={{position: 'absolute', right: 66, top: 46, fontFamily: F.body, fontWeight: 500, fontSize: 22, letterSpacing: '0.3em', color: 'rgba(255,248,239,0.82)'}}>{labels.right}</div>
      </AbsoluteFill>
      {accounts.map((a, side) => {
        const cardAt = at.data + side * beat;
        const plateAt = (k: number) => at.data + (2 + side * 2 + k) * beat;
        return (
          <React.Fragment key={side}>
            <AccountCard a={a} side={side} t={t} at={cardAt} end={at.end} ringAt={plateAt(0) + 1.0} />
            {a.plates.slice(0, 2).map((pl, k) => (
              <Plate key={k} pl={pl} side={side} row={k} t={t} at={plateAt(k)} end={at.end} />
            ))}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

const CARD_W = 540;
const AccountCard: React.FC<{a: CoverRushAccount; side: number; t: number; at: number; end: number; ringAt: number}> = ({a, side, t, at, end, ringAt}) => {
  const p = EZ.out5(pr(t, at, at + 0.45));
  const out = EZ.in(pr(t, end - 0.05 + side * 0.06, end + 0.3 + side * 0.06));
  const dx = (side === 0 ? -1 : 1) * ((1 - p) * 120 + out * 700);
  const ring = EZ.out(pr(t, ringAt, ringAt + 0.4));
  return (
    <div
      style={{
        position: 'absolute',
        top: 104,
        [side === 0 ? 'left' : 'right']: 64,
        width: CARD_W,
        padding: '22px 24px 22px',
        borderRadius: 16,
        background: 'rgba(16,17,22,0.9)',
        border: '1px solid rgba(255,248,239,0.16)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
        opacity: p,
        transform: `translateX(${dx}px)`,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{width: 78, height: 78, borderRadius: '50%', overflow: 'hidden', border: '2px solid rgba(255,248,239,0.25)', flexShrink: 0}}>
          <Img src={staticFile(a.avatar)} style={{width: '100%', height: '100%', filter: a.mask ? 'blur(9px)' : undefined, transform: a.mask ? 'scale(1.3)' : undefined}} />
        </div>
        <div>
          <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 32, color: C.cream, filter: a.mask ? 'blur(9px)' : undefined}}>{a.name}</div>
          <div style={{display: 'flex', gap: 22, marginTop: 6}}>
            {a.stats.map((s, i) => (
              <div key={i} style={{position: 'relative', fontFamily: F.body, fontSize: 21, color: 'rgba(255,248,239,0.72)', whiteSpace: 'nowrap'}}>
                {s.label} <span style={{color: C.cream, fontWeight: 700}}>{s.value}</span>
                {a.ring === i && (
                  <svg style={{position: 'absolute', left: -12, top: -8, width: 'calc(100% + 24px)', height: 'calc(100% + 16px)', overflow: 'visible'}}>
                    <ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill="none" stroke={GOLD} strokeWidth={2.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ring} />
                  </svg>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{display: 'flex', gap: 10, marginTop: 18}}>
        {a.covers.slice(0, 3).map((src, i) => (
          <div key={i} style={{flex: 1, height: 214, borderRadius: 8, overflow: 'hidden', opacity: pr(t, at + 0.15 + i * 0.08, at + 0.4 + i * 0.08)}}>
            <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          </div>
        ))}
      </div>
    </div>
  );
};

const Plate: React.FC<{pl: CoverRushAccount['plates'][number]; side: number; row: number; t: number; at: number; end: number}> = ({pl, side, row, t, at, end}) => {
  const p = EZ.out5(pr(t, at, at + 0.35));
  const count = EZ.out(pr(t, at + 0.05, at + 0.95));
  const out = EZ.in(pr(t, end + 0.04 * row + side * 0.06, end + 0.32 + 0.04 * row + side * 0.06));
  const left = side === 0;
  const dx = (left ? -1 : 1) * ((1 - p) * 80 + out * 700);
  return (
    <div
      style={{
        position: 'absolute',
        top: 532 + row * 116,
        [left ? 'left' : 'right']: 64,
        display: 'flex',
        flexDirection: left ? 'row' : 'row-reverse',
        alignItems: 'center',
        gap: 22,
        padding: left ? '10px 30px 12px 22px' : '10px 22px 12px 30px',
        background: 'rgba(10,10,13,0.78)',
        [left ? 'borderLeft' : 'borderRight']: `6px solid ${GOLD}`,
        opacity: p,
        transform: `translateX(${dx}px)`,
      }}
    >
      <div style={{textAlign: left ? 'left' : 'right'}}>
        <div style={{fontFamily: F.mono, fontSize: 15, letterSpacing: '0.3em', color: 'rgba(255,248,239,0.6)'}}>{pl.en}</div>
        <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 32, color: C.cream, marginTop: 2}}>{pl.label}</div>
      </div>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 6}}>
        <span style={{...NUM_STYLE, fontSize: 78, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>{fmt(pl.to * count, pl.decimals)}</span>
        <span style={{...NUM_STYLE, fontSize: 38}}>{pl.unit}</span>
      </div>
    </div>
  );
};

/** 配套音效：动作发生那一帧（全片帧号）。同一个声音不连用。 */
export const coverRushSfx = (at: CoverRushTimes, beat: number, spotAt: number[], fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [
    {at: f(Math.max(0, at.cols)), name: 'whoosh-soft', volume: 0.22},
    {at: f(at.wall), name: 'whoosh-cine', volume: 0.3},
    {at: f(at.wall), name: 'impact-deep', volume: 0.3},
    {at: f(at.spot), name: 'sparkle', volume: 0.2},
  ];
  const lands = ['land', 'page2', 'land'] as const;
  spotAt.forEach((s, k) => hits.push({at: f(s), name: lands[k % lands.length], volume: 0.26}));
  hits.push({at: f(at.title), name: 'riser', volume: 0.16}, {at: f(at.title), name: 'impact-deep', volume: 0.42});
  hits.push({at: f(at.data), name: 'whoosh-fast', volume: 0.24}, {at: f(at.data + beat), name: 'whoosh-soft', volume: 0.22});
  for (let k = 0; k < 4; k++) hits.push({at: f(at.data + (2 + k) * beat + 0.05), name: 'tick', volume: 0.14});
  hits.push({at: f(at.data + 4 * beat + 0.95), name: 'ding', volume: 0.22});
  hits.push({at: f(at.end), name: 'whoosh-soft', volume: 0.2});
  return hits;
};
