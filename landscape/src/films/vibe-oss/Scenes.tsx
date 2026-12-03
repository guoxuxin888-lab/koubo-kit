// vibe-oss 画面：人物框（CK88）空出来的地方放的内容。时间都是成片秒（= 原片秒，整条一段没剪）。
// 画面上的字只取口播原话和事实表；数字照口播：1 分钟 3 到 8 千、两分钟 6000 到 1 万、排期两个星期起步、
// 三国第 3 集 1 分 40 秒、两小时十分钟、包月 160、一条不到 10 块左右、以前一万现在十几块、以前 3–4 个星期现在 2 个星期（作者 11-09：3–4 周指手搓）。
import React from 'react';
import {AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {C, F, TITLE_GRADIENT_STYLE} from '../../claude-kit/core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../../claude-kit/core/time';
import {StageBeat, StageKey, StageShape, autoStage, stageFree} from '../../claude-kit/system/StageShift';
import {beatGrid, onBeat} from '../../claude-kit/core/beat';
import {SpotlightPair, StageSide} from '../../claude-kit/talk/FlankCompare';

/** 配乐 100 BPM、从成片 0 秒起（projects/vibe-oss/edit/music/score.mjs → music.timeline.json）。作者 11-09：画面动作卡到音乐拍子上 */
export const G = beatGrid(100);
/** 画面动作的秒 → 最近的半拍（最多挪 0.15 秒） */
export const B = (sec: number) => onBeat(sec, G);

const P = (n: string) => `projects/vibe-oss/${n}`;
export const CLIPS = [
  '01-dark-gold', '02-candlelight', '03-red-stage', '04-spotlight', '05-plaster', '06-line-figure', '07-ornate', '08-neon-graph',
  '09-big-number', '10-blueprint', '11-cinnabar', '12-vase-mural', '13-shadow-puppet', '14-layered-silhouette', '15-flat-infographic',
  '15b-geo-narrative', '16-flat-people', '17-nature', '18-oil-painting', '19-glowing-orbs', '20-chat-contrast', '21-cold-particles', '22-pixel-curve',
];
const cover = (id: string) => staticFile(P(`gallery/${id}.jpg`));
const clip = (id: string, small = false) => staticFile(P(`gallery/${small ? 's/' : ''}${id}.mp4`));
const f = (s: number) => Math.round(s * 30);

// ── 换框：每出现一块新内容换一次（作者定：讲话以圆为主，重点 / 看表情变大卡片） ─────────────
export const BEATS: (StageBeat & {until: number})[] = [
  {at: 0, until: 8.53, content: 'wide'}, // 23 段画面
  {at: 8.53, until: 12.1, content: 'right'}, // 门槛拉到最低
  {at: 12.1, until: 15.93, content: 'left', focus: true}, // 直接开源，免费拿去用
  {at: 15.93, until: 22.53, content: 'left'}, // 以前：找动画公司，一分钟 3 到 8 千
  {at: 22.53, until: 28.47, content: 'wide'}, // 两分钟 6000 到 1 万，排期两个星期起步
  {at: 28.47, until: 31.17, content: 'right', focus: true}, // 钻木取火
  {at: 31.17, until: 35.73, content: 'left'}, // 现在：三国第 3 集 1 分 40 秒
  {at: 35.73, until: 40.1, content: 'wide'}, // 两个小时十分钟出片
  {at: 40.1, until: 45.93, content: 'right'}, // 包月 160，一条不到 10 块
  {at: 45.93, until: 54.7, shape: 'circle-c'}, // 以前 / 现在：CK06 聚光灯两张卡，人在中间
  {at: 54.7, until: 58.5, content: 'wide'}, // 22 种画风
  {at: 58.5, until: 65.7, content: 'right'}, // 一种一种点
  {at: 65.7, until: 69.6, content: 'wide'}, // 讲历史、哲学、心理学，总有一款
  {at: 69.6, until: 73.33, content: 'left'}, // 每一种都有示意片，挑一种
  {at: 73.33, until: 77.83, content: 'right'}, // 原创音乐音效
  {at: 77.83, until: 81.83, content: 'wide'}, // 两个 AI 技能
  {at: 81.83, until: 90.0, content: 'left'}, // 怎么用：地址发给 AI
  {at: 90.0, until: 98.9, content: 'wide'}, // 15 秒样片 → 全片
  {at: 98.9, until: 102.17, content: 'none', focus: true}, // 新时代，改变是最痛苦的
  {at: 102.17, until: 105.5, content: 'right', focus: true}, // 打火机 / 火柴
  {at: 105.5, until: 118.6, shape: 'circle-tl'}, // 片尾链接
];
export const SPEECH_END = 112.62;
/** 本片人离镜头近、还常往前凑，圆窗里人物放大倍数降到 0.85，头顶不被裁 */
export const KEYS: StageKey[] = [...autoStage(BEATS), {at: SPEECH_END - 0.3, shape: 'hidden' as const}].map((k) => (k.shape === 'circle-c' && Math.abs(k.at - 45.85) < 0.2 ? {...k, box: {x: 810, y: 350, w: 300, h: 300}, zoom: 1.25} : k)) // CK06 两张卡中间的圆
  .map((k) => (k.shape.startsWith('circle') ? {...k, zoom: k.zoom ?? 0.85} : k))
  .map((k, i) => (i === 0 ? k : {...k, at: B(k.at)}));
const shapeOf = (at: number): StageShape => [...KEYS].reverse().find((k) => k.at <= at + 0.2)?.shape ?? 'full';

const Slot: React.FC<{i: number; children: (t: number) => React.ReactNode; center?: boolean}> = ({i, children, center = false}) => {
  const t = useSec();
  const b = BEATS[i];
  const area = stageFree(shapeOf(b.at));
  if (!area || t < b.at - 0.1 || t > b.until + 0.1) return null;
  const p = prog(t, b.at + 0.12, 0.4);
  const out = 1 - clamp01((t - (b.until - 0.2)) / 0.2);
  return (
    <div style={{position: 'absolute', left: area.x, top: area.y, width: area.w, height: area.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: center ? 'center' : 'flex-start', opacity: p * out, transform: `translateY(${(1 - p) * 24}px)`}}>
      {children(t)}
    </div>
  );
};

const Kicker: React.FC<{children: React.ReactNode; at?: number}> = ({children, at}) => {
  const t = useSec();
  const p = at === undefined ? 1 : prog(t, at, 0.3);
  return <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 42, color: rgba(C.cream, 0.74), letterSpacing: 2, marginBottom: 18, opacity: p}}>{children}</div>;
};
const Big: React.FC<{size?: number; at?: number; children: React.ReactNode}> = ({size = 128, at, children}) => {
  const t = useSec();
  const p = at === undefined ? 1 : prog(t, at, 0.35, E.back);
  return <div style={{...TITLE_GRADIENT_STYLE, fontSize: size, lineHeight: 1.12, opacity: clamp01(p * 1.6), transform: `scale(${0.86 + 0.14 * p})`, transformOrigin: 'left center', whiteSpace: 'nowrap'}}>{children}</div>;
};
const Pill: React.FC<{at: number; children: React.ReactNode; gold?: boolean; size?: number}> = ({at, children, gold = false, size = 48}) => {
  const t = useSec();
  const p = prog(t, at, 0.3, E.back);
  return (
    <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '14px 30px', borderRadius: 16, background: gold ? C.yellow : rgba(C.cream, 0.08), border: `2px solid ${gold ? C.yellow : rgba(C.cream, 0.32)}`, fontFamily: F.body, fontWeight: 800, fontSize: size, color: gold ? C.ink : C.cream, opacity: clamp01(p * 1.6), transform: `translateY(${(1 - p) * 26}px) scale(${0.86 + 0.14 * p})`, whiteSpace: 'nowrap'}}>
      {children}
    </div>
  );
};

// ── 底：暖黑舞台 + 点阵，开头 23 格同时在播 ───────────────────────────────
const GRID = {cols: 6, w: 300, h: 169, gap: 12, x: 30, y: 184};
const gridXY = (k: number) => ({x: GRID.x + (k % GRID.cols) * (GRID.w + GRID.gap), y: GRID.y + Math.floor(k / GRID.cols) * (GRID.h + GRID.gap)});
/** 右上那格空着：人物圆头像在那里 */
const GRID_SLOTS = Array.from({length: 24}, (_, k) => k).filter((k) => k !== 5);

const OpenGrid: React.FC = () => {
  const t = useSec();
  if (t > 9.1) return null;
  const fall = prog(t, B(8.4), 0.6, E.in);
  return (
    <AbsoluteFill>
      {CLIPS.map((id, i) => {
        const {x, y} = gridXY(GRID_SLOTS[i]);
        const p = prog(t, 0.05 + i * 0.03, 0.35, E.back);
        const drop = fall * (380 + (i % 6) * 60);
        return (
          <div key={id} style={{position: 'absolute', left: x, top: y + drop, width: GRID.w, height: GRID.h, borderRadius: 10, overflow: 'hidden', border: `1px solid ${rgba(C.cream, 0.18)}`, opacity: clamp01(p * 1.5) * (1 - fall), transform: `scale(${(0.7 + 0.3 * p) * (1 - 0.35 * fall)})`, boxShadow: '0 10px 26px rgba(0,0,0,0.5)'}}>
            <Loop durationInFrames={f(8)}>
              <OffthreadVideo src={clip(id, true)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </Loop>
          </div>
        );
      })}
      <NoBand t={t} />
    </AbsoluteFill>
  );
};

const NO = [{text: '画师', at: B(2.3)}, {text: '剪辑', at: B(3.13)}, {text: '版权歌曲', at: B(4.9)}];
const NoBand: React.FC<{t: number}> = ({t}) => {
  const band = prog(t, B(2.15), 0.25) * (1 - prog(t, B(8.45), 0.25));
  if (band <= 0) return null;
  const ai = prog(t, B(6.6), 0.35, E.back);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 432, height: 210, background: 'rgba(12,10,8,0.88)', borderTop: `1px solid ${rgba(C.yellow, 0.4)}`, borderBottom: `1px solid ${rgba(C.yellow, 0.4)}`, opacity: band, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 46}}>
      {NO.map((n) => {
        const p = prog(t, n.at, 0.28, E.back);
        const fade = 1 - ai;
        return (
          <div key={n.text} style={{display: 'flex', alignItems: 'center', gap: 14, opacity: clamp01(p * 1.6) * fade, transform: `scale(${1.25 - 0.25 * p})`}}>
            <span style={{fontFamily: F.body, fontWeight: 900, fontSize: 64, color: C.red}}>✕</span>
            <span style={{fontFamily: F.body, fontWeight: 900, fontSize: 64, color: C.cream}}>{n.text}</span>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ai}}>
        <div style={{padding: '10px 36px', borderRadius: 14, background: 'rgba(12,10,8,0.96)', ...TITLE_GRADIENT_STYLE, fontSize: 104, transform: `scale(${0.8 + 0.2 * ai})`}}>全是 AI 写代码做出来的</div>
      </div>
    </div>
  );
};

export const Under: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(120% 90% at 50% 40%, ${C.stage2} 0%, ${C.stage} 70%)`}}>
    <AbsoluteFill style={{backgroundImage: `radial-gradient(${rgba(C.cream, 0.07)} 1.5px, transparent 1.6px)`, backgroundSize: '34px 34px'}} />
    <OpenGrid />
    <ComparePairs />
  </AbsoluteFill>
);

// ── 各段内容 ──────────────────────────────────────────────────────────
/** 门槛折线（作者 11-09 否了柱子，要折线、高动态、音效到位）：高位往前爬（做视频的门槛），
 *  “真的被拉到了”开始往下掉、越掉越快拖着光点，“最低了”砸到底：冲击波 + 震屏 + 底线闪光 + “最低”大字砸下。 */
const DROP = {draw: B(8.85), fall: B(9.93), hit: onBeat(11.37, G, {div: 1, maxShift: 0.15})};
export const DROP_HIT = DROP.hit;
export const DROP_DRAW = DROP.draw;
const CW = 1000;
const CH = 640;
const PAD = {l: 70, r: 40, t: 70, b: 90};
const X0 = PAD.l;
const X1 = CW - PAD.r - 40;
const PLATEAU_X = X0 + (X1 - X0) * 0.48;
const LINE_PTS = (() => {
  const pts: {x: number; y: number}[] = [];
  const top = PAD.t + 40;
  const floor = CH - PAD.b - 18;
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const x = X0 + (X1 - X0) * u;
    let y: number;
    if (x <= PLATEAU_X) y = top + 14 * Math.sin(u * 40) * Math.cos(u * 17) + 6 * Math.sin(u * 91);
    else {
      const q = (x - PLATEAU_X) / (X1 - PLATEAU_X);
      y = top + (floor - top) * Math.pow(q, 0.55); // 一离开高位就陡降
    }
    pts.push({x, y});
  }
  return pts;
})();
const PLATEAU_N = LINE_PTS.findIndex((p) => p.x > PLATEAU_X);

const LineDrop: React.FC<{t: number}> = ({t}) => {
  // 揭开到第几个点：高位段匀速画，下落段加速
  const a = prog(t, DROP.draw, DROP.fall - DROP.draw, E.linear);
  const b = prog(t, DROP.fall, DROP.hit - DROP.fall, (x) => x * x * x);
  const n = t < DROP.fall ? Math.max(1, Math.round(a * PLATEAU_N)) : PLATEAU_N + Math.round(b * (LINE_PTS.length - 1 - PLATEAU_N));
  const shown = LINE_PTS.slice(0, n + 1);
  const head = shown[shown.length - 1];
  const d = shown.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${d} L${head.x.toFixed(1)} ${CH - PAD.b} L${PAD.l} ${CH - PAD.b} Z`;
  const axis = prog(t, B(8.8), 0.35);
  const hit = t >= DROP.hit;
  const since = t - DROP.hit;
  const shake = hit && since < 0.35 ? Math.sin(since * 90) * 16 * (1 - since / 0.35) : 0;
  const ring = hit ? clamp01(since / 0.55) : 0;
  const flash = hit ? Math.max(0, 1 - since / 0.25) : 0;
  const falling = t >= DROP.fall && !hit;
  const label = prog(t, DROP.hit + 0.04, 0.32, E.back);
  return (
    <div style={{position: 'relative', width: CW, height: CH, transform: `translate(${shake}px, ${shake * 0.6}px)`}}>
      <svg width={CW} height={CH} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <linearGradient id="dropStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={C.red} />
            <stop offset="0.5" stopColor="#FF6A3D" />
            <stop offset="1" stopColor={C.yellow} />
          </linearGradient>
          <linearGradient id="dropArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.red} stopOpacity={0.32} />
            <stop offset="1" stopColor={C.red} stopOpacity={0} />
          </linearGradient>
          <filter id="dropGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
        </defs>
        {[0, 1, 2, 3, 4].map((k) => {
          const y = PAD.t + ((CH - PAD.t - PAD.b) * k) / 4;
          return <line key={k} x1={PAD.l} x2={PAD.l + (CW - PAD.l - PAD.r) * axis} y1={y} y2={y} stroke={rgba(C.cream, 0.07)} strokeWidth={2} />;
        })}
        <line x1={PAD.l} x2={PAD.l} y1={CH - PAD.b} y2={CH - PAD.b - (CH - PAD.t - PAD.b) * axis} stroke={rgba(C.cream, 0.5)} strokeWidth={3} />
        <line x1={PAD.l} x2={PAD.l + (CW - PAD.l - PAD.r) * axis} y1={CH - PAD.b} y2={CH - PAD.b} stroke={rgba(C.cream, 0.5 + 0.5 * flash)} strokeWidth={3} />
        <text x={PAD.l - 14} y={PAD.t - 22} fontFamily={F.body} fontWeight={800} fontSize={34} fill={rgba(C.cream, 0.8 * axis)}>做视频的门槛</text>
        <text x={PAD.l + 6} y={CH - PAD.b + 52} fontFamily={F.body} fontWeight={800} fontSize={34} fill={rgba(C.cream, 0.6 * axis)}>以前</text>
        <text x={CW - PAD.r - 70} y={CH - PAD.b + 52} fontFamily={F.body} fontWeight={800} fontSize={34} fill={C.yellow} opacity={prog(t, DROP.hit - 0.1, 0.2)}>现在</text>
        {n > 1 ? (
          <>
            <path d={area} fill="url(#dropArea)" />
            <path d={d} fill="none" stroke="url(#dropStroke)" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} filter="url(#dropGlow)" />
            <path d={d} fill="none" stroke="url(#dropStroke)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : null}
        {falling
          ? Array.from({length: 10}, (_, k) => {
              const p = shown[Math.max(0, shown.length - 1 - k * 2)];
              return <circle key={k} cx={p.x + Math.sin(k * 2.1 + t * 30) * 8} cy={p.y - k * 4} r={6 - k * 0.45} fill={rgba(C.yellow, 0.75 - k * 0.07)} />;
            })
          : null}
        <circle cx={head.x} cy={head.y} r={26} fill={rgba(hit ? C.yellow : C.red, 0.35)} filter="url(#dropGlow)" />
        <circle cx={head.x} cy={head.y} r={hit ? 14 : 11} fill={hit ? C.yellow : '#FF8A5C'} />
        {hit ? (
          <>
            <circle cx={head.x} cy={head.y} r={30 + 220 * E.out(ring)} fill="none" stroke={rgba(C.yellow, 0.9 * (1 - ring))} strokeWidth={6 * (1 - ring) + 1} />
            <circle cx={head.x} cy={head.y} r={20 + 120 * E.out(ring)} fill="none" stroke={rgba(C.cream, 0.7 * (1 - ring))} strokeWidth={3} />
            <line x1={PAD.l} x2={CW - PAD.r} y1={CH - PAD.b} y2={CH - PAD.b} stroke={rgba(C.yellow, flash)} strokeWidth={6} filter="url(#dropGlow)" />
            {Array.from({length: 14}, (_, k) => {
              const ang = Math.PI + (k / 13) * Math.PI;
              const r = 40 + 200 * E.out(ring);
              return <circle key={k} cx={head.x + Math.cos(ang) * r} cy={head.y + Math.sin(ang) * r * 0.7} r={5 * (1 - ring)} fill={C.yellow} />;
            })}
          </>
        ) : null}
      </svg>
      <div style={{position: 'absolute', left: head.x - 330, top: head.y - 250, opacity: clamp01(label * 1.6), transform: `scale(${1.5 - 0.5 * label})`, transformOrigin: '90% 90%'}}>
        <div style={{...TITLE_GRADIENT_STYLE, fontSize: 170, lineHeight: 1}}>最低</div>
      </div>
    </div>
  );
};

/** 钻木取火：木板上一根木棍来回搓，冒烟，一点火星 */
const FireDrill: React.FC<{t: number}> = ({t}) => {
  const rub = Math.sin(t * 34) * 16;
  const ember = 0.35 + 0.35 * Math.abs(Math.sin(t * 9));
  return (
    <svg width={620} height={420} viewBox="0 0 620 420">
      <defs>
        <radialGradient id="ember"><stop offset="0" stopColor="#FFB347" stopOpacity={ember} /><stop offset="1" stopColor="#FF6A00" stopOpacity={0} /></radialGradient>
      </defs>
      {[0, 1, 2, 3].map((k) => {
        const q = ((t * 0.7 + k * 0.25) % 1);
        return <circle key={k} cx={310 + Math.sin(q * 6 + k) * 30} cy={300 - q * 230} r={18 + q * 40} fill={rgba(C.cream, 0.16 * (1 - q))} />;
      })}
      <ellipse cx={310} cy={318} rx={60} ry={22} fill="url(#ember)" />
      <rect x={90} y={318} width={440} height={46} rx={10} fill="#6B4A2E" stroke="#3E2A18" strokeWidth={4} />
      <g transform={`translate(${rub} 0) rotate(${rub * 0.4} 310 318)`}>
        <rect x={298} y={70} width={24} height={252} rx={10} fill="#A77B4F" stroke="#5C3E22" strokeWidth={4} />
      </g>
    </svg>
  );
};

const Timer: React.FC<{t: number}> = ({t}) => {
  const p = prog(t, B(37.7), 1.7, E.inOut);
  const sec = Math.round(p * (2 * 3600 + 10 * 60));
  const hh = Math.floor(sec / 3600);
  const mm = Math.floor((sec % 3600) / 60);
  const ss = sec % 60;
  const done = prog(t, B(39.45), 0.3, E.back);
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
      <div style={{display: 'flex', gap: 24}}>
        <Pill at={B(36.0)}>稿子 ✓</Pill>
        <Pill at={B(36.9)}>配音 ✓</Pill>
      </div>
      <div style={{fontFamily: F.mono, fontWeight: 700, fontSize: 200, color: done > 0.5 ? C.yellow : C.cream, letterSpacing: 4, opacity: prog(t, B(37.5), 0.25)}}>
        {hh}:{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}
      </div>
      <div style={{opacity: clamp01(done * 1.5), transform: `scale(${0.85 + 0.15 * done})`, transformOrigin: 'left center'}}><Big size={96}>直接出片</Big></div>
    </div>
  );
};

const Row: React.FC<{label: string; at: number; children: React.ReactNode}> = ({label, at, children}) => {
  const t = useSec();
  const p = prog(t, at, 0.35);
  return (
    <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 40, padding: '26px 40px', borderBottom: `1px solid ${rgba(C.cream, 0.14)}`, opacity: p, transform: `translateX(${(1 - p) * 40}px)`}}>
      <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 46, color: rgba(C.cream, 0.8)}}>{label}</span>
      {children}
    </div>
  );
};

/** 以前 / 现在：CK06 两侧对照 · 聚光灯舞台（作者 11-09 点名用库里的对比模板）。
 *  人物圆头像在两张卡中间；两轮：费用（一万 → 十几块）、周期（手搓 3–4 个星期 → 2 个星期）。讲到哪边哪边变金，“现在”说出来后“以前”盖 ✕、“现在”盖 ✓。
 *  垫在人物下面（Under），时间都已对拍。 */
const PAIR_IN = B(45.93);
const PAIR_SWAP = B(49.83);
const PAIR_OUT = 54.7;
export const PAIR_CUES = {
  a: {focusL: B(46.3), focusR: B(48.4), markL: B(48.7), markR: B(49.3)},
  b: {focusL: B(50.4), focusR: B(52.6), markL: B(52.9), markR: B(53.5)},
};
export const PAIR_SWAP_AT = PAIR_SWAP;
const PairRound: React.FC<{from: number; until: number; c: (typeof PAIR_CUES)['a']; title: string; left: StageSide; right: StageSide}> = ({from, until, c, title, left, right}) => {
  const t = useSec();
  const out = prog(t, until - from - 0.22, 0.22);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <SpotlightPair
        enterAt={0.05}
        title={title}
        left={left}
        right={right}
        cues={[
          {at: c.focusL - from, focus: 'L'},
          {at: c.focusR - from, focus: 'R'},
          {at: c.markL - from, mark: 'L'},
          {at: c.markR - from, mark: 'R'},
        ]}
      />
    </AbsoluteFill>
  );
};
const ComparePairs: React.FC = () => (
  <>
    <Sequence from={f(PAIR_IN)} durationInFrames={f(PAIR_SWAP - PAIR_IN) + 2}>
      <PairRound from={PAIR_IN} until={PAIR_SWAP} c={PAIR_CUES.a} title="做一条视频的费用" left={{kicker: '以前', zh: '一万', object: 'vi-usage-receipt', tone: 'bad'}} right={{kicker: '现在', zh: '十几块', object: 'vi-budget-reserve-jar', tone: 'good'}} />
    </Sequence>
    <Sequence from={f(PAIR_SWAP)} durationInFrames={f(PAIR_OUT - PAIR_SWAP) + 2}>
      <PairRound from={PAIR_SWAP} until={PAIR_OUT} c={PAIR_CUES.b} title="做一条视频的周期" left={{kicker: '以前 · 手搓', zh: '3–4个星期', object: 'vi-timeline-spool', tone: 'bad'}} right={{kicker: '现在', zh: '2个星期', object: 'vi-latency-stopwatch', tone: 'good'}} />
    </Sequence>
  </>
);

const CoverWall: React.FC<{t: number; at: number; cols: number; w: number; pick?: number; pickAt?: number}> = ({t, at, cols, w, pick, pickAt = 0}) => {
  const h = Math.round((w * 9) / 16);
  const g = 12;
  const lift = pick === undefined ? 0 : prog(t, pickAt, 0.45, E.back);
  return (
    <div style={{position: 'relative', width: cols * w + (cols - 1) * g, height: Math.ceil(CLIPS.length / cols) * (h + g)}}>
      {CLIPS.map((id, i) => {
        const p = prog(t, at + i * 0.025, 0.3, E.back);
        const me = i === pick;
        const s = me ? 1 + 1.3 * lift : 1;
        return (
          <div key={id} style={{position: 'absolute', left: (i % cols) * (w + g), top: Math.floor(i / cols) * (h + g), width: w, height: h, borderRadius: 8, overflow: 'hidden', opacity: clamp01(p * 1.6) * (pick !== undefined && !me ? 1 - 0.6 * lift : 1), transform: `scale(${(0.6 + 0.4 * p) * s})`, zIndex: me ? 2 : 1, border: me ? `${3 / s}px solid ${rgba(C.yellow, lift)}` : `1px solid ${rgba(C.cream, 0.16)}`, boxShadow: me ? `0 20px 50px rgba(0,0,0,${0.6 * lift})` : undefined}}>
            <Img src={cover(id)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          </div>
        );
      })}
    </div>
  );
};

const STYLE_SHOW = [
  {at: B(58.5), id: '01-dark-gold', name: '01 暗金物证'},
  {at: B(59.87), id: '03-red-stage', name: '03 红黑舞台'},
  {at: B(61.17), id: '13-shadow-puppet', name: '13 皮影剪纸'},
  {at: B(62.23), id: '12-vase-mural', name: '12 古希腊陶罐'},
  {at: B(63.67), id: '10-blueprint', name: '10 建筑蓝图'},
  {at: B(64.83), id: '08-neon-graph', name: '08 霓虹线图'},
];
export const STYLE_SWITCHES = STYLE_SHOW.map((s) => s.at);
const StyleWindow: React.FC<{t: number}> = ({t}) => {
  const W0 = 1180;
  const H0 = Math.round((W0 * 9) / 16);
  return (
    <div style={{position: 'relative', width: W0, height: H0, borderRadius: 18, overflow: 'hidden', border: `2px solid ${rgba(C.cream, 0.3)}`, boxShadow: '0 30px 70px rgba(0,0,0,0.6)', alignSelf: 'center'}}>
      {STYLE_SHOW.map((s, k) => {
        const until = STYLE_SHOW[k + 1]?.at ?? 65.75;
        if (t < s.at - 0.05 || t >= until) return null;
        const p = prog(t, s.at, 0.22);
        return (
          <Sequence key={s.id} from={f(s.at)} durationInFrames={f(until - s.at) + 2} layout="none">
            <div style={{position: 'absolute', inset: 0, transform: `scale(${1.06 - 0.06 * p})`, opacity: clamp01(0.4 + p)}}>
              <OffthreadVideo src={clip(s.id)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
            <div style={{position: 'absolute', left: 26, bottom: 24, padding: '10px 24px', borderRadius: 12, background: 'rgba(10,9,8,0.82)', border: `1px solid ${rgba(C.yellow, 0.6)}`, fontFamily: F.body, fontWeight: 900, fontSize: 46, color: C.cream, transform: `translateX(${(1 - p) * -30}px)`}}>{s.name}</div>
          </Sequence>
        );
      })}
    </div>
  );
};

const Flipper: React.FC<{t: number}> = ({t}) => {
  const start = B(68.03);
  if (t < start) return null;
  const step = Math.min(CLIPS.length - 1, Math.floor((t - start) / 0.055));
  const id = CLIPS[(step + 14) % CLIPS.length];
  const p = prog(t, start, 0.25);
  return (
    <div style={{width: 640, height: 360, borderRadius: 16, overflow: 'hidden', border: `3px solid ${rgba(C.yellow, 0.8)}`, opacity: p, boxShadow: '0 24px 60px rgba(0,0,0,0.6)'}}>
      <Img src={cover(id)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>
  );
};

const Wave: React.FC<{t: number}> = ({t}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 8, height: 220}}>
    {Array.from({length: 44}, (_, k) => {
      const v = 0.25 + 0.75 * Math.abs(Math.sin(t * 3.1 + k * 0.55) * Math.cos(t * 1.7 + k * 0.23));
      const p = prog(t, 73.5 + k * 0.012, 0.3);
      return <div key={k} style={{width: 12, height: 210 * v * p, borderRadius: 6, background: k % 7 === 3 ? C.yellow : rgba(C.cream, 0.7)}} />;
    })}
  </div>
);

const SkillCard: React.FC<{at: number; title: string; name: string; desc: string}> = ({at, title, name, desc}) => {
  const t = useSec();
  const p = prog(t, at, 0.35, E.back);
  return (
    <div style={{width: 560, padding: '34px 40px', borderRadius: 22, background: rgba(C.cream, 0.06), border: `2px solid ${rgba(C.yellow, 0.7)}`, opacity: clamp01(p * 1.6), transform: `translateY(${(1 - p) * 40}px)`}}>
      <div style={{...TITLE_GRADIENT_STYLE, fontSize: 96}}>{title}</div>
      <div style={{fontFamily: F.mono, fontSize: 32, color: C.yellow, marginTop: 10}}>{name}</div>
      <div style={{fontFamily: F.body, fontWeight: 600, fontSize: 32, color: rgba(C.cream, 0.7), marginTop: 14}}>{desc}</div>
    </div>
  );
};

export const LINK = 'github.com/guoxuxin888-lab/vibe-studio';
const TYPE_AT = B(82.9);
const TYPE_END = B(84.9);
export const ENTER_AT = B(85.05);
const Chat: React.FC<{t: number}> = ({t}) => {
  const n = Math.round(LINK.length * prog(t, TYPE_AT, TYPE_END - TYPE_AT, E.linear));
  const sent = t >= ENTER_AT;
  const msg = (text: string, at: number, ok = false) => {
    const p = prog(t, at, 0.3, E.back);
    return <div style={{alignSelf: 'flex-start', padding: '14px 24px', borderRadius: 16, background: ok ? rgba(C.green, 0.2) : rgba(C.cream, 0.08), border: `1px solid ${ok ? C.green : rgba(C.cream, 0.2)}`, fontFamily: F.body, fontWeight: 700, fontSize: 36, color: ok ? '#9BE3C3' : C.cream, opacity: clamp01(p * 1.6), transform: `translateY(${(1 - p) * 20}px)`}}>{text}</div>;
  };
  return (
    <div style={{width: 1000, display: 'flex', flexDirection: 'column', gap: 18}}>
      <div style={{padding: 28, borderRadius: 22, background: 'rgba(20,18,15,0.95)', border: `1px solid ${rgba(C.cream, 0.2)}`, display: 'flex', flexDirection: 'column', gap: 16, minHeight: 360}}>
        <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 30, color: rgba(C.cream, 0.55)}}>你的 AI</div>
        {sent ? <div style={{alignSelf: 'flex-end', padding: '14px 24px', borderRadius: 16, background: C.yellow, fontFamily: F.mono, fontWeight: 700, fontSize: 32, color: C.ink}}>{LINK}</div> : null}
        {msg('正在读取说明…', B(85.93))}
        {msg('正在自己安装…', B(86.7))}
        {msg('✓ 装好了', B(87.45), true)}
        <div style={{flex: 1}} />
        <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '16px 22px', borderRadius: 14, border: `2px solid ${t >= TYPE_AT - 0.3 && !sent ? C.yellow : rgba(C.cream, 0.25)}`}}>
          <span style={{flex: 1, fontFamily: F.mono, fontSize: 32, color: C.cream, whiteSpace: 'nowrap', overflow: 'hidden'}}>{sent ? '' : LINK.slice(0, n)}{!sent && Math.floor(t * 2) % 2 === 0 ? '▍' : ''}</span>
          <span style={{padding: '8px 18px', borderRadius: 10, background: sent ? rgba(C.cream, 0.15) : C.yellow, fontFamily: F.body, fontWeight: 800, fontSize: 28, color: sent ? C.cream : C.ink}}>回车</span>
        </div>
      </div>
      <div style={{display: 'flex', gap: 20, alignItems: 'center'}}>
        <Pill at={B(88.2)} size={40}>Codex</Pill>
        <Pill at={B(88.9)} size={40}>WorkBuddy</Pill>
        <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 36, color: rgba(C.cream, 0.7), opacity: prog(t, B(89.2), 0.3)}}>都能装</span>
      </div>
    </div>
  );
};

const FLOW = [
  {at: B(90.2), text: '说你想讲什么'},
  {at: B(92.5), text: '15 秒样片', clip: '15b-geo-narrative'},
  {at: B(95.3), text: '定风格'},
  {at: B(96.6), text: '出全片'},
];
export const FLOW_TIMES = FLOW.map((x) => x.at);
const Flow: React.FC<{t: number}> = ({t}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 22, alignSelf: 'center'}}>
    {FLOW.map((s, k) => {
      const p = prog(t, s.at, 0.35, E.back);
      const big = s.clip !== undefined;
      return (
        <React.Fragment key={s.text}>
          {k > 0 ? <div style={{fontFamily: F.body, fontWeight: 900, fontSize: 56, color: C.yellow, opacity: prog(t, s.at - 0.15, 0.2)}}>→</div> : null}
          <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: clamp01(p * 1.6), transform: `scale(${0.8 + 0.2 * p})`}}>
            {big ? (
              <div style={{width: 400, height: 225, borderRadius: 14, overflow: 'hidden', border: `3px solid ${C.yellow}`}}>
                <Sequence from={f(s.at)} layout="none">
                  <Loop durationInFrames={f(8)} layout="none">
                    <OffthreadVideo src={clip(s.clip!)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
                  </Loop>
                </Sequence>
              </div>
            ) : null}
            <div style={{padding: '16px 28px', borderRadius: 16, background: k === FLOW.length - 1 ? C.yellow : rgba(C.cream, 0.08), border: `2px solid ${k === FLOW.length - 1 ? C.yellow : rgba(C.cream, 0.3)}`, fontFamily: F.body, fontWeight: 800, fontSize: 44, color: k === FLOW.length - 1 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{s.text}</div>
          </div>
        </React.Fragment>
      );
    })}
  </div>
);

/** 打火机：咔一声点着（全片唯一的大音效），火光铺开；“火柴”灰下去 */
export const IGNITE_AT = onBeat(103.25, G, {div: 1, maxShift: 0.15});
const Flame: React.FC<{t: number; at: number; scale?: number}> = ({t, at, scale = 1}) => {
  const p = prog(t, at, 0.25, E.back);
  const fl = 1 + 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37);
  return (
    <svg width={160 * scale} height={220 * scale} viewBox="0 0 160 220" style={{overflow: 'visible'}}>
      <defs>
        <radialGradient id="flameGlow"><stop offset="0" stopColor="#FFC870" stopOpacity={0.55 * p} /><stop offset="1" stopColor="#FF7A1A" stopOpacity={0} /></radialGradient>
        <linearGradient id="flameBody" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#FF5A1F" /><stop offset="0.55" stopColor="#FFB03A" /><stop offset="1" stopColor="#FFF1B8" /></linearGradient>
      </defs>
      <circle cx={80} cy={150} r={150 * p} fill="url(#flameGlow)" />
      <g transform={`translate(80 200) scale(${p * fl} ${p * (fl + 0.05)}) translate(-80 -200)`}>
        <path d="M80 40 C112 92 122 132 104 172 C96 190 64 190 56 172 C38 132 52 100 80 40 Z" fill="url(#flameBody)" />
        <path d="M80 104 C94 128 96 150 88 170 C84 178 76 178 72 170 C64 150 68 128 80 104 Z" fill="#FFF8DC" opacity={0.9} />
      </g>
    </svg>
  );
};
const Lighter: React.FC<{t: number}> = ({t}) => {
  const lit = t >= IGNITE_AT;
  const glow = prog(t, IGNITE_AT, 0.4);
  const match = prog(t, B(104.3), 0.35);
  return (
    <div style={{position: 'relative', width: 1000, height: 700}}>
      <div style={{position: 'absolute', left: -200, top: -150, width: 1400, height: 1000, background: `radial-gradient(40% 40% at 34% 42%, rgba(255,170,70,${0.22 * glow}) 0%, transparent 70%)`}} />
      <div style={{position: 'absolute', left: 200, top: 60}}>{lit ? <Flame t={t} at={IGNITE_AT} scale={1.3} /> : null}</div>
      <svg width={300} height={340} style={{position: 'absolute', left: 156, top: 330}} viewBox="0 0 300 340">
        <rect x={70} y={0} width={160} height={70} rx={10} fill="#C9C2B6" stroke="#7A746A" strokeWidth={4} />
        {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={100 + k * 25} cy={35} r={7} fill="#7A746A" />)}
        <rect x={60} y={64} width={180} height={260} rx={26} fill={C.red} stroke="#7E0D0B" strokeWidth={4} />
        <rect x={90} y={100} width={30} height={190} rx={12} fill="rgba(255,255,255,0.18)" />
      </svg>
      <div style={{position: 'absolute', left: 560, top: 250, opacity: prog(t, B(102.6), 0.3)}}><Big size={150}>打火机</Big></div>
      <div style={{position: 'absolute', left: 560, top: 470, display: 'flex', alignItems: 'center', gap: 20, opacity: match * (1 - 0.5 * prog(t, B(104.9), 0.4))}}>
        <svg width={170} height={40} viewBox="0 0 170 40"><rect x={0} y={16} width={140} height={10} rx={4} fill="#C9A26B" /><ellipse cx={150} cy={21} rx={18} ry={14} fill="#7E2A1A" /></svg>
        <span style={{position: 'relative', fontFamily: F.display, fontSize: 84, color: rgba(C.cream, 0.6)}}>
          火柴
          <span style={{position: 'absolute', left: -8, right: -8, top: '52%', height: 6, background: rgba(C.cream, 0.7), transform: `scaleX(${prog(t, B(104.9), 0.3)})`, transformOrigin: 'left'}} />
        </span>
      </div>
    </div>
  );
};

/** 片尾：链接整屏放大，口播说完停 6 秒 */
export const END_HOLD = 6;
const EndCard: React.FC = () => {
  const t = useSec();
  if (t < 105.5) return null;
  const p = prog(t, B(106.3), 0.45);
  const tip = prog(t, B(108.2), 0.35);
  const tags = prog(t, B(110.0), 0.35);
  return (
    <AbsoluteFill style={{opacity: prog(t, B(105.5), 0.3)}}>
      <div style={{position: 'absolute', right: 120, top: 60}}><Flame t={t} at={B(105.6)} scale={0.8} /></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34}}>
        <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 48, color: rgba(C.cream, 0.78)}}>打火机就在这里 · 免费开源</div>
        <div style={{padding: '34px 56px', borderRadius: 26, background: 'rgba(20,18,15,0.95)', border: `3px solid ${C.yellow}`, fontFamily: F.mono, fontWeight: 700, fontSize: 76, color: C.yellow, letterSpacing: 1, opacity: p, transform: `scale(${0.9 + 0.1 * p})`, boxShadow: `0 0 80px ${rgba(C.yellow, 0.18)}`}}>{LINK}</div>
        <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 52, color: C.cream, opacity: tip, transform: `translateY(${(1 - tip) * 20}px)`}}>把链接发给你的 AI，让它自己装</div>
        <div style={{display: 'flex', gap: 22, opacity: tags, marginTop: 10}}>
          {['22 种画风', '原创音乐音效', '写稿 + 做片两个技能'].map((x) => (
            <span key={x} style={{padding: '10px 26px', borderRadius: 999, border: `2px solid ${rgba(C.cream, 0.3)}`, fontFamily: F.body, fontWeight: 700, fontSize: 36, color: rgba(C.cream, 0.85)}}>{x}</span>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Over: React.FC = () => (
  <>
    <Slot i={1}>{(t) => <LineDrop t={t} />}</Slot>
    <Slot i={2}>{() => (<><Kicker>我把这套东西</Kicker><Big size={150} at={B(12.5)}>直接开源</Big><div style={{marginTop: 30}}><Pill at={B(14.1)} gold size={56}>免费拿去用</Pill></div></>)}</Slot>
    <Slot i={3}>
      {() => (
        <>
          <Kicker>以前</Kicker>
          <Big size={96} at={B(16.2)}>做一条2分钟知识动画</Big>
          <div style={{marginTop: 26}}><Pill at={B(18.45)}>找动画公司</Pill></div>
          <div style={{marginTop: 40, display: 'flex', alignItems: 'baseline', gap: 18}}>
            <Kicker at={B(19.6)}>起码1分钟</Kicker>
            <Big size={120} at={B(20.9)}>3到8千</Big>
          </div>
        </>
      )}
    </Slot>
    <Slot i={4}>
      {() => (
        <>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 30}}>
            <Kicker>两分钟</Kicker>
            <Big size={170} at={B(24.4)}>6000–1万</Big>
          </div>
          <div style={{marginTop: 40, display: 'flex', alignItems: 'baseline', gap: 30}}>
            <Kicker at={B(25.7)}>排期</Kicker>
            <Big size={110} at={B(26.4)}>两个星期起步</Big>
          </div>
        </>
      )}
    </Slot>
    <Slot i={5}>{(t) => (<><Kicker>说白了，那就是</Kicker><FireDrill t={t} /><Big size={120} at={B(29.6)}>钻木取火</Big></>)}</Slot>
    <Slot i={6}>{() => (<><Kicker>现在呢</Kicker><Big size={130} at={B(32.3)}>三国演义第3集</Big><div style={{marginTop: 30}}><Pill at={B(34.4)} gold size={60}>1分40秒</Pill></div></>)}</Slot>
    <Slot i={7}>{(t) => <Timer t={t} />}</Slot>
    <Slot i={8}>
      {() => (
        <div style={{width: 1040, borderRadius: 24, background: rgba(C.cream, 0.05), border: `1px solid ${rgba(C.cream, 0.18)}`, overflow: 'hidden'}}>
          <Row label="包月会员" at={B(40.5)}><Big size={110}>160元</Big></Row>
          <Row label="算下来一条视频" at={B(42.7)}><Big size={110} at={B(44.6)}>不到10块</Big></Row>
        </div>
      )}
    </Slot>
    <Slot i={10}>{(t) => (<><div style={{display: 'flex', alignItems: 'baseline', gap: 24, marginBottom: 26}}><Kicker>里面有什么</Kicker><Big size={110} at={B(56.9)}>22种画风</Big></div><CoverWall t={t} at={B(56.9)} cols={6} w={210} /></>)}</Slot>
    <Slot i={11}>{(t) => <StyleWindow t={t} />}</Slot>
    <Slot i={12}>
      {(t) => (
        <div style={{display: 'flex', flexDirection: 'column', gap: 34}}>
          <div style={{display: 'flex', gap: 24}}>
            <Pill at={B(65.75)} size={56}>讲历史</Pill>
            <Pill at={B(66.35)} size={56}>讲哲学</Pill>
            <Pill at={B(67.0)} size={56}>讲心理学</Pill>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 40}}>
            <Flipper t={t} />
            <div style={{opacity: prog(t, B(68.6), 0.3)}}><Big size={96}>总有一款<br />对得上</Big></div>
          </div>
        </div>
      )}
    </Slot>
    <Slot i={13}>{(t) => (<><Kicker>每一种都有现成的示意片</Kicker><CoverWall t={t} at={B(69.7)} cols={5} w={190} pick={14} pickAt={B(71.6)} /><div style={{marginTop: 20, opacity: prog(t, B(71.9), 0.3)}}><Big size={84}>挑一种就能开做</Big></div></>)}</Slot>
    <Slot i={14}>
      {(t) => (
        <>
          <Big size={104} at={B(73.5)}>原创音乐音效</Big>
          <Wave t={t} />
          <div style={{display: 'flex', gap: 24, marginTop: 10}}>
            <Pill at={B(75.2)}>不用找歌</Pill>
            <Pill at={B(76.4)} gold>不怕版权</Pill>
          </div>
        </>
      )}
    </Slot>
    <Slot i={15} center>
      {() => (
        <>
          <Kicker>还有两个 AI 技能</Kicker>
          <div style={{display: 'flex', gap: 46}}>
            <SkillCard at={B(79.4)} title="写稿" name="vibe-content-planner" desc="选题、稿子、核事实" />
            <SkillCard at={B(80.6)} title="做片" name="vibe-video-producer" desc="画风、配乐、动效、出片" />
          </div>
        </>
      )}
    </Slot>
    <Slot i={16}>{(t) => (<><Kicker>怎么用？一句话</Kicker><Chat t={t} /></>)}</Slot>
    <Slot i={17}>{(t) => (<><Kicker>装好了，跟它说你想讲什么</Kicker><Flow t={t} /></>)}</Slot>
    <Slot i={19}>{(t) => <Lighter t={t} />}</Slot>
    <EndCard />
  </>
);
