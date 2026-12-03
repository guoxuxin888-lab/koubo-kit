// CK86 人群汇聚（2026-11-09 从“小Lin说”M08 迪士尼代理权 1:31–1:43、3:39 吸收；只学版式、动作和音效配合，颜色字体走品牌）。
// 讲“一个人 / 一家店 ↔ 一大群人”：主角是中间一个圆头像（就是口播的人自己，Presenter 缩进去），上下两片小人头像一直轻轻漂；
// 两侧挂数据（标签 + 数字）；“汇聚”是两道光束从人群射向中间（或从中间射出去），光束上写一个词，数字跟着滚。
// 实测（逐帧 b2/G1 G2 fG、频谱）：
//   人群和主角是硬切进来的（M08 91.0）；人群小头像几十个，上下各一片，位置一直慢慢漂；
//   光束 0.13–0.2 秒从中间长出去 / 从外面长进来（98.40–98.53），光束上一个小词（代理权）；
//   数字在光束出来约 0.8 秒后开始滚：1% → 10% 用 1.3 秒，每档约 0.13 秒（99.27–100.33）；股权那边不动；
//   频谱：光束出来没有单独的重音效，人声接着说；滚数字时有很轻的一串嘀嗒。
// 作者 2026-11-09 定不硬切：人物 0.45 秒缩成中间的圆头像（crowdShots），人群在后面淡进来；离开时人物放大盖过来、人群淡掉。
// 场合：5 公里里的人 / 老客户 / 会员 / 口碑——“很多人”和“一个人 / 一家店”之间的关系：拉进来（in）、传出去（out），
//   tint 把人群一片片染红（坏口碑传开）或染金（会员越来越多）。
// 字：标签 64、数字 120，得意黑；光束上的词 64。人群小头像不写字。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, PACE, clamp01, lerpColor, mix, rgba, useSec} from '../core/time';
import {countText} from '../core/text';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';
import {useKitTheme} from '../core/kitTheme';

export type CrowdStat = {side: 'l' | 'r'; label: string; value: string; /** 出现时间（0.2 秒从虚到实），不写 = 跟着画面一起出 */ at?: number; count?: {at: number; to: number; from?: number; decimals?: number; unit?: string; dur?: number}};
export type CrowdStep = {
  at: number;
  /** 光束：in 人群射向中间、out 中间射向人群、null 收起 */
  beams?: 'in' | 'out' | null;
  /** 光束上的词 */
  beamLabel?: string;
  /** 人群染色：red 坏口碑、gold 会员 / 好口碑、null 回到原色；从中间往外 1 秒染开 */
  tint?: 'red' | 'gold' | null;
};

/** 中间主角圆头像的位置（人物镜头 crowdShots 用） */
export const CROWD_CENTER = {x: 540, y: 820, d: 300} as const;
export const crowdAvatarBox = () => ({x: CROWD_CENTER.x - CROWD_CENTER.d / 2, y: CROWD_CENTER.y - CROWD_CENTER.d / 2, w: CROWD_CENTER.d, h: CROWD_CENTER.d});
export const CROWD_TRANS = 0.45;

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** 人群成员：上片 y 150–560，下片 y 1060–1290（字幕带 1300 起），中间留给主角和两侧数据 */
const members = (n: number) =>
  Array.from({length: n}, (_, i) => {
    const top = i % 2 === 0;
    const x = 70 + rnd(i * 3.1) * (W - 140);
    const y = top ? 150 + rnd(i * 5.7) * 410 : 1060 + rnd(i * 7.3) * 230;
    const d = 78 + rnd(i * 9.1) * 52;
    return {x, y, d, top, ph: rnd(i * 2.3) * 6.28, dist: Math.hypot(x - CROWD_CENTER.x, y - CROWD_CENTER.y)};
  });

type St = {beams: 'in' | 'out' | null; beamsAt: number; beamLabel?: string; tint: 'red' | 'gold' | null; tintAt: number; prevTint: 'red' | 'gold' | null};
const stateAt = (steps: CrowdStep[], t: number): St => {
  const s: St = {beams: null, beamsAt: -99, tint: null, tintAt: -99, prevTint: null};
  for (const st of steps) {
    if (t < st.at) break;
    if (st.beams !== undefined) {
      s.beams = st.beams;
      s.beamsAt = st.at;
      if (st.beamLabel !== undefined) s.beamLabel = st.beamLabel;
    }
    if (st.tint !== undefined) {
      s.prevTint = s.tint;
      s.tint = st.tint;
      s.tintAt = st.at;
    }
  }
  return s;
};

const TINT = {red: C.red, gold: C.yellow} as const;
/** 两个 hex 色按比例混合，仍返回 hex（rgba() 只认 hex） */
const mixHex = (a: string, b: string, p: number) => '#' + (lerpColor(a, b, p).match(/\d+/g) ?? []).map((x) => Number(x).toString(16).padStart(2, '0')).join('');

/** 小人头像：圆底 + 头和肩膀的剪影 */
const Member: React.FC<{d: number; col: string; glow: number; light?: boolean}> = ({d, col, glow, light = false}) => (
  <div style={{width: d, height: d, borderRadius: '50%', overflow: 'hidden', background: light ? `radial-gradient(circle at 50% 35%, ${rgba(col, 0.3)}, ${rgba('#FFFFFF', 0.96)} 75%)` : `radial-gradient(circle at 50% 35%, ${rgba(col, 0.55)}, ${rgba('#1A1512', 0.95)} 75%)`, border: `2px solid ${rgba(col, 0.55 + 0.4 * glow)}`, boxShadow: glow > 0 ? `0 0 ${22 * glow}px ${rgba(col, 0.6 * glow)}` : light ? '0 6px 14px rgba(20,20,20,0.14)' : '0 6px 14px rgba(0,0,0,0.5)'}}>
    <svg width={d} height={d} viewBox="0 0 100 100">
      <circle cx="50" cy="40" r="17" fill={light ? rgba(col, 0.75) : rgba('#F6E9DA', 0.72)} />
      <path d="M18 100 C20 72 34 62 50 62 C66 62 80 72 82 100 Z" fill={light ? rgba(col, 0.62) : rgba('#F6E9DA', 0.62)} />
    </svg>
  </div>
);

/** 一道光束：中间窄、人群那头宽的三角，从 from 长到 to */
const Beam: React.FC<{dir: 'up' | 'down'; k: number; label?: string; labelK: number; light?: boolean}> = ({dir, k, label, labelK, light = false}) => {
  const cx = CROWD_CENTER.x;
  const near = dir === 'up' ? CROWD_CENTER.y - CROWD_CENTER.d / 2 - 10 : CROWD_CENTER.y + CROWD_CENTER.d / 2 + 10;
  const far = dir === 'up' ? 520 : 1110;
  const len = Math.abs(far - near) * k;
  const end = dir === 'up' ? near - len : near + len;
  const halfFar = 330 * k;
  const pts = `${cx - 34},${near} ${cx + 34},${near} ${cx + halfFar},${end} ${cx - halfFar},${end}`;
  const id = `beam-${dir}`;
  return (
    <>
      <svg width={W} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <defs>
          <linearGradient id={id} x1="0" y1={near} x2="0" y2={far} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={C.red} stopOpacity={0.85} />
            <stop offset="1" stopColor={C.red} stopOpacity={0.12} />
          </linearGradient>
        </defs>
        <polygon points={pts} fill={`url(#${id})`} />
      </svg>
      {label ? (
        <div style={{position: 'absolute', left: cx - 200, width: 400, top: (dir === 'up' ? near - 130 : near + 46), textAlign: 'center', fontFamily: F.smiley, fontSize: 64, color: light ? C.ink : C.cream, opacity: labelK, textShadow: light ? 'none' : '0 3px 12px rgba(0,0,0,0.8)'}}>{label}</div>
      ) : null}
    </>
  );
};

export const CrowdGather: React.FC<{
  stats?: CrowdStat[];
  steps: CrowdStep[];
  /** 人群人数（默认 34） */
  count?: number;
  /** 出现的时段：进 0.3 秒淡入，出 CROWD_TRANS 秒淡掉（人物放大盖过来） */
  windows?: {at: number; until: number}[];
}> = ({stats = [], steps, count = 34, windows}) => {
  const t = useSec();
  // 亮色（2026-11-23）：奶油底、白底小人、墨黑字；红光束、红光圈照旧
  const lt = useKitTheme().light;
  const vis = windows ? Math.max(0, ...windows.map((w) => (t < w.at || t >= w.until + CROWD_TRANS ? 0 : t < w.until ? E.out(clamp01((t - w.at) / 0.3)) : 1 - E.in(clamp01((t - w.until) / CROWD_TRANS))))) : 1;
  if (vis <= 0) return null;
  const s = stateAt(steps, t);
  const ms = members(count);
  const maxDist = Math.max(...ms.map((m) => m.dist));
  const beamK = s.beams ? E.out(clamp01((t - s.beamsAt) / 0.18)) : 0;
  const labelK = s.beams ? E.out(clamp01((t - s.beamsAt - 0.15) / 0.2)) : 0;
  return (
    <AbsoluteFill style={{background: lt ? C.cream : C.stage, opacity: vis}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 43%, ${rgba(C.red, lt ? 0.08 : 0.16)}, transparent 55%)`}} />
      {ms.map((m, i) => {
        // 染色从中间往外 1 秒染开（离中心越远越晚）
        const tk = s.tint || s.prevTint ? clamp01((t - s.tintAt - (m.dist / maxDist) * 0.8) / 0.25) : 1;
        const from = s.prevTint ? TINT[s.prevTint] : '#8C7A6B';
        const to = s.tint ? TINT[s.tint] : '#8C7A6B';
        const hex = mixHex(from, to, tk);
        const glow = s.tint ? tk : 0;
        const dx = Math.sin(t * 0.6 + m.ph) * 8;
        const dy = Math.cos(t * 0.5 + m.ph) * 6;
        // 光束射进来时人群往中间轻轻挪一点
        const pull = s.beams === 'in' ? 0.04 * beamK : 0;
        const x = mix(m.x, CROWD_CENTER.x, pull) + dx;
        const y = mix(m.y, CROWD_CENTER.y, pull) + dy;
        const inK = E.out(clamp01(((windows ? t - (windows.find((w) => t >= w.at && t < w.until + CROWD_TRANS)?.at ?? 0) : t) - i * 0.012) / 0.3));
        return (
          <div key={i} style={{position: 'absolute', left: x - m.d / 2, top: y - m.d / 2, transform: `scale(${0.6 + 0.4 * inK})`, opacity: inK}}>
            <Member d={m.d} col={hex} glow={glow} light={lt} />
          </div>
        );
      })}
      {s.beams ? (
        <>
          <Beam dir="up" k={beamK} label={s.beamLabel} labelK={labelK} light={lt} />
          <Beam dir="down" k={beamK} label={s.beamLabel} labelK={labelK} light={lt} />
        </>
      ) : null}
      {/* 主角头像后面的光圈（头像本身是 Presenter 圆窗） */}
      <div style={{position: 'absolute', left: CROWD_CENTER.x - CROWD_CENTER.d / 2 - 16, top: CROWD_CENTER.y - CROWD_CENTER.d / 2 - 16, width: CROWD_CENTER.d + 32, height: CROWD_CENTER.d + 32, borderRadius: '50%', boxShadow: `0 0 60px ${rgba(C.red, 0.45)}`, border: lt ? '3px solid #FFFFFF' : `3px solid ${rgba(C.cream, 0.5)}`}} />
      {stats.map((st, i) => {
        const val = st.count && t >= st.count.at ? countText(t, {to: st.count.to, from: st.count.from ?? 0, at: st.count.at, dur: st.count.dur ?? 1.3, decimals: st.count.decimals ?? 0, sep: false}) + (st.count.unit ?? '') : st.value;
        if (st.at !== undefined && t < st.at) return null;
        const sk = st.at !== undefined ? E.out(clamp01((t - st.at) / 0.2)) : 1;
        const x = st.side === 'l' ? 40 : CROWD_CENTER.x + CROWD_CENTER.d / 2 + 30;
        const boxW = CROWD_CENTER.x - CROWD_CENTER.d / 2 - 70;
        const valSize = Math.max(64, Math.min(120, boxW / Math.max(1, [...val].length)));
        return (
          <div key={i} style={{position: 'absolute', left: x, width: boxW, top: CROWD_CENTER.y - 110, textAlign: st.side === 'l' ? 'right' : 'left', opacity: sk, filter: sk < 1 ? `blur(${(1 - sk) * 10}px)` : undefined}}>
            <div style={{fontFamily: F.smiley, fontSize: 64, color: C.red, lineHeight: 1.1}}>{st.label}</div>
            <div style={{fontFamily: F.smiley, fontSize: valSize, color: lt ? C.ink : C.cream, lineHeight: 1, whiteSpace: 'nowrap', textShadow: lt ? 'none' : '0 4px 16px rgba(0,0,0,0.6)'}}>{val}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物镜头：进人群时 0.45 秒缩成中间的圆头像，出来时放大回满屏（windows 和 CrowdGather 同一份） */
export const crowdShots = (windows: {at: number; until: number}[], zoom = 2.0): Shot[] => {
  const md = CROWD_TRANS / PACE;
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const w of windows) {
    out.push({at: w.at, mode: 'circle', box: crowdAvatarBox(), zoom, dur: w.at > 0 ? md : 0.001});
    if (Number.isFinite(w.until)) out.push({at: w.until, mode: 'full', dur: md});
  }
  return out;
};

/** 进出一层轻气声；光束一下气声（参考片光束没重音效）；染色一下 subdrop（坏）/ ding（好）；数字滚动 tick */
export const crowdSfx = (steps: CrowdStep[], windows: {at: number; until: number}[], stats: CrowdStat[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  for (const w of windows) {
    if (w.at > 0) hits.push({at: f(w.at), name: 'whoosh-soft', volume: 0.2});
    if (Number.isFinite(w.until)) hits.push({at: f(w.until), name: 'whoosh-soft', volume: 0.18});
  }
  for (const st of steps) {
    if (st.beams) hits.push({at: f(st.at), name: 'whoosh-fast', volume: 0.22});
    if (st.tint === 'red') hits.push({at: f(st.at), name: 'subdrop', volume: 0.22});
    if (st.tint === 'gold') hits.push({at: f(st.at), name: 'ding', volume: 0.26});
  }
  for (const s of stats) if (s.count) hits.push({at: f(s.count.at), name: 'tick', volume: 0.16});
  return hits;
};
