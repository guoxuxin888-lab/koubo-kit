// CK81 竖向母图（2026-11-09 从“小Lin说·私募信贷”M03 0:36–5:49 吸收；参考 M05 IDM 竖链、M10 融资表同理）。
// 一张竖着的关系 / 流向图讲一整条片：节点（门店 / 车主 / 厂家…）用通道连起来，通道里箭头一直在流（谁把钱 / 人 / 货给谁）；
// 片子里反复回来看这张图，每次只改一处：加一个节点、通道换方向、节点换名字、旁边贴一张注释签、聚焦某一处其余压暗。
// 实测（逐帧 d2/G1 G2）：进图、回访都是硬切，图已经是上次的状态（不是每次重画）；通道里的箭头和人群圆点一直在动；
//   新元素 0.2–0.3 秒弹出；人物同时缩成头像（右上圆 / 左侧方窗），由调用方用 Presenter 或 BandStage 管。
// 场合：讲“钱 / 客 / 货怎么流”“谁欠谁”“一条链断在哪”，而且要讲好几分钟、中间插别的画面再回来。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type MapNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  /** plate 名牌 · crowd 一群人（圆点堆，适合“车主 / 投资人”这种很多个）· icon 圆形图标 + 名字 */
  kind?: 'plate' | 'crowd' | 'icon';
  color?: string;
  /** kind icon 的图（3D 图标 ICON_AUTO / VI 图标路径） */
  icon?: string;
};
export type MapLink = {id: string; from: string; to: string; label?: string; color?: string};
export type MapNote = {id: string; node: string; text: string; side?: 'l' | 'r'; dy?: number; color?: string};
export type MapFlow = 'forward' | 'back' | 'stop';
export type MapStep = {
  at: number;
  /** 这一步出现的节点 / 通道 / 注释签 id */
  show?: string[];
  hide?: string[];
  /** 聚焦：只亮这几个，其余压暗；null 取消聚焦 */
  focus?: string[] | null;
  /** 节点 / 通道换字（翻牌） */
  relabel?: Record<string, string>;
  /** 通道流向：forward 从 from 流向 to，back 反过来，stop 停 */
  flow?: Record<string, MapFlow>;
};

type St = {
  shown: Map<string, number>; // id → 出现时刻
  hidden: Map<string, number>;
  label: Map<string, {text: string; prev?: string; at: number}>;
  focus: {ids: string[] | null; at: number; prev: string[] | null};
  flow: Map<string, MapFlow>;
};

const stateAt = (steps: MapStep[], t: number): St => {
  const s: St = {shown: new Map(), hidden: new Map(), label: new Map(), focus: {ids: null, at: -99, prev: null}, flow: new Map()};
  for (const st of steps) {
    if (t < st.at) break;
    st.show?.forEach((id) => {
      if (!s.shown.has(id) || s.hidden.has(id)) s.shown.set(id, st.at);
      s.hidden.delete(id);
    });
    st.hide?.forEach((id) => s.hidden.set(id, st.at));
    if (st.focus !== undefined) s.focus = {ids: st.focus, at: st.at, prev: s.focus.ids};
    Object.entries(st.relabel ?? {}).forEach(([id, text]) => s.label.set(id, {text, prev: s.label.get(id)?.text, at: st.at}));
    Object.entries(st.flow ?? {}).forEach(([id, f]) => s.flow.set(id, f));
  }
  return s;
};

/** 每一步一个声：出现东西 pop，换字 snap，只改聚焦 click（参考片：新元素弹出有轻声，回访硬切无声） */
export const mapSfx = (steps: MapStep[], fps: number): SfxHit[] =>
  steps.flatMap((st): SfxHit[] => {
    const f = Math.round(st.at * fps);
    if (st.relabel && Object.keys(st.relabel).length) return [{at: f, name: 'snap' as const}];
    if (st.show?.length) return [{at: f, name: 'pop' as const}];
    if (st.focus !== undefined || st.flow) return [{at: f, name: 'click' as const}];
    return [];
  });

// 固定种子随机（圆点堆位置）
const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const dimOf = (id: string, s: St, t: number) => {
  const k = E.out(clamp01((t - s.focus.at) / 0.3));
  const inSet = (ids: string[] | null) => (ids === null ? 1 : ids.includes(id) ? 1 : 0.28);
  return inSet(s.focus.prev) + (inSet(s.focus.ids) - inSet(s.focus.prev)) * k;
};

const Label: React.FC<{id: string; base: string; s: St; t: number; size?: number; color?: string; vertical?: boolean}> = ({id, base, s, t, size = 64, color = C.cream, vertical}) => {
  const l = s.label.get(id);
  const text = l?.text ?? base;
  const k = l ? E.out(clamp01((t - l.at) / 0.3)) : 1;
  const prev = l?.prev ?? base;
  const st: React.CSSProperties = {fontFamily: F.smiley, fontWeight: 400, fontSize: size, color, lineHeight: 1.05, whiteSpace: vertical ? 'normal' : 'nowrap', textAlign: 'center', ...(vertical ? {width: size * 1.05, wordBreak: 'break-all'} : {})};
  if (k >= 1) return <div style={st}>{text}</div>;
  return (
    <div style={{position: 'relative', perspective: 500}}>
      <div style={{...st, transform: `rotateX(${k * 90}deg)`, opacity: 1 - k, position: 'absolute', left: 0, right: 0}}>{prev}</div>
      <div style={{...st, transform: `rotateX(${(k - 1) * 90}deg)`, opacity: k}}>{text}</div>
    </div>
  );
};

const NodeView: React.FC<{n: MapNode; s: St; t: number}> = ({n, s, t}) => {
  const at = s.shown.get(n.id)!;
  const hideAt = s.hidden.get(n.id);
  const inK = E.back(clamp01((t - at) / 0.28));
  const out = hideAt !== undefined ? E.in(clamp01((t - hideAt) / 0.25)) : 0;
  const op = Math.min(clamp01((t - at) / 0.15), 1 - out) * dimOf(n.id, s, t);
  const col = n.color ?? C.teal;
  const lit = s.focus.ids?.includes(n.id) ? E.out(clamp01((t - s.focus.at) / 0.3)) : 0;
  const scale = (0.82 + 0.18 * inK) * (1 + 0.04 * lit);
  if (n.kind === 'crowd') {
    const N = 26;
    return (
      <div style={{position: 'absolute', left: n.x, top: n.y, opacity: op, transform: `translate(-50%,-50%) scale(${scale})`}}>
        {Array.from({length: N}, (_, i) => {
          const a = rnd(i + n.x) * Math.PI * 2;
          const r = 90 + rnd(i * 3 + n.y) * 200;
          const d = 34 + rnd(i * 7) * 64;
          const bob = Math.sin(t * 1.6 + i) * 6;
          const k = E.out(clamp01((t - at - i * 0.012) / 0.3));
          return <div key={i} style={{position: 'absolute', left: Math.cos(a) * r * 1.25 - d / 2, top: Math.sin(a) * r * 0.62 - d / 2 + bob, width: d, height: d, borderRadius: '50%', background: rgba(col, 0.35 + rnd(i * 11) * 0.5), transform: `scale(${k})`, boxShadow: `0 0 18px ${rgba(col, 0.35)}`}} />;
        })}
        <div style={{position: 'absolute', left: 0, top: 0, transform: 'translate(-50%,-50%)', textShadow: '0 4px 18px rgba(0,0,0,0.85)'}}>
          <Label id={n.id} base={n.label} s={s} t={t} size={88} />
        </div>
      </div>
    );
  }
  if (n.kind === 'icon') {
    return (
      <div style={{position: 'absolute', left: n.x, top: n.y, opacity: op, transform: `translate(-50%,-50%) scale(${scale})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
        <div style={{width: 210, height: 210, borderRadius: '50%', background: rgba('#FFFFFF', 0.08), border: `3px solid ${rgba(col, 0.9)}`, boxShadow: `0 0 ${20 + 30 * lit}px ${rgba(col, 0.35 + 0.4 * lit)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
          {n.icon ? <Img src={staticFile(n.icon)} style={{width: 170, height: 170, objectFit: 'contain'}} /> : null}
        </div>
        <Label id={n.id} base={n.label} s={s} t={t} />
      </div>
    );
  }
  return (
    <div style={{position: 'absolute', left: n.x, top: n.y, opacity: op, transform: `translate(-50%,-50%) scale(${scale})`, padding: '22px 40px', borderRadius: 16, background: 'linear-gradient(180deg, rgba(40,44,58,0.96), rgba(22,24,32,0.96))', border: `2px solid ${rgba(col, 0.7 + 0.3 * lit)}`, boxShadow: `0 14px 40px rgba(0,0,0,0.55), 0 0 ${16 + 34 * lit}px ${rgba(col, 0.25 + 0.45 * lit)}`}}>
      <Label id={n.id} base={n.label} s={s} t={t} />
    </div>
  );
};

/** 通道：两条虚线轨 + 一直在流的箭头 + 竖排字签 */
/** 通道两端离节点中心多远：icon 下面有名字（下 200 / 上 125），crowd 90，plate 75 */
const reach = (n: MapNode, down: boolean, gap?: number) => gap ?? (n.kind === 'icon' ? (down ? 200 : 125) : n.kind === 'crowd' ? 95 : 75);

const LinkView: React.FC<{l: MapLink; a: MapNode; b: MapNode; s: St; t: number; gap?: number}> = ({l, a, b, s, t, gap}) => {
  const at = s.shown.get(l.id)!;
  const hideAt = s.hidden.get(l.id);
  const out = hideAt !== undefined ? E.in(clamp01((t - hideAt) / 0.25)) : 0;
  const draw = E.out(clamp01((t - at) / 0.4));
  const op = (1 - out) * dimOf(l.id, s, t);
  const col = l.color ?? C.green;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const g0 = reach(a, dy > 0, gap);
  const g1 = reach(b, dy < 0, gap);
  const L = Math.max(0, len - g0 - g1);
  const flow = s.flow.get(l.id) ?? 'forward';
  const half = 52;
  const spacing = 86;
  const speed = flow === 'stop' ? 0 : 150;
  const shift = (((t - at) * speed) % spacing + spacing) % spacing;
  const labelText = s.label.get(l.id)?.text ?? l.label;
  const labelLen = labelText ? [...labelText].length * 68 + 40 : 0; // 竖排时字签沿通道的长度
  // 通道太短（放下字签后两头不够各 2 个箭头）：字签挪到通道旁边横排，箭头占满通道
  const beside = !!labelText && L < labelLen + 4 * spacing;
  const chevrons: number[] = [];
  for (let p = -spacing; p < L + spacing; p += spacing) {
    const pos = flow === 'back' ? L - (p + shift) : p + shift;
    if (pos < 10 || pos > L * draw - 10) continue;
    if (labelLen && !beside && Math.abs(pos - L / 2) < labelLen / 2 + 20) continue;
    chevrons.push(pos);
  }
  const dir = flow === 'back' ? -1 : 1;
  return (
    <div style={{position: 'absolute', left: a.x, top: a.y, width: 0, height: 0, transform: `rotate(${ang}deg)`, opacity: op}}>
      <svg style={{position: 'absolute', left: g0, top: -half - 8, overflow: 'visible'}} width={Math.max(1, L)} height={half * 2 + 16}>
        {[8, half * 2 + 8].map((y) => (
          <line key={y} x1={0} y1={y} x2={L * draw} y2={y} stroke={rgba(col, 0.85)} strokeWidth={5} strokeDasharray="22 12" strokeDashoffset={-((t - at) * (flow === 'stop' ? 0 : 40)) * dir} />
        ))}
        {chevrons.map((p, i) => {
          const fade = clamp01(Math.min(p, L - p) / 60);
          const x = p;
          const y = half + 8;
          const w = 22 * dir;
          return <polyline key={i} points={`${x - w},${y - 26} ${x + w},${y} ${x - w},${y + 26}`} fill="none" stroke={rgba(col, 0.95 * fade)} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />;
        })}
      </svg>
      {labelText ? (
        <div style={{position: 'absolute', left: g0 + L / 2, top: beside ? -(half + 26) : 0, transform: beside ? `rotate(${-ang}deg) translate(0, -50%)` : `translate(-50%,-50%) rotate(${-ang}deg)`, transformOrigin: '0 0', opacity: clamp01((draw - 0.5) * 2)}}>
          <div style={{padding: beside ? '10px 22px' : '14px 12px', borderRadius: 12, background: rgba('#0E0D0B', 0.9), border: `2px solid ${rgba(col, 0.6)}`}}>
            <Label id={l.id} base={l.label ?? ''} s={s} t={t} vertical={!beside && Math.abs(Math.abs(ang) - 90) < 30} color={rgba(C.cream, 0.95)} />
          </div>
        </div>
      ) : null}
    </div>
  );
};

const NoteView: React.FC<{n: MapNote; node: MapNode; s: St; t: number}> = ({n, node, s, t}) => {
  const at = s.shown.get(n.id)!;
  const hideAt = s.hidden.get(n.id);
  const out = hideAt !== undefined ? E.in(clamp01((t - hideAt) / 0.25)) : 0;
  const k = E.back(clamp01((t - at) / 0.3));
  const side = n.side ?? 'r';
  const col = n.color ?? C.red;
  return (
    <div style={{position: 'absolute', left: side === 'r' ? node.x + 180 : undefined, right: side === 'l' ? W - node.x + 180 : undefined, top: node.y + (n.dy ?? 0), transform: `translateY(-50%) translateX(${(1 - k) * (side === 'r' ? 40 : -40)}px) rotate(${side === 'r' ? 2 : -2}deg)`, opacity: Math.min(k, 1 - out) * dimOf(n.id, s, t), padding: '16px 28px', borderRadius: 12, background: col, boxShadow: '0 10px 28px rgba(0,0,0,0.5)', fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, whiteSpace: 'nowrap'}}>
      <Label id={n.id} base={n.text} s={s} t={t} />
    </div>
  );
};

/** 进出过渡时长（秒），和 Presenter 镜头 dur 0.9 × PACE 对齐 */
export const MAP_TRANS = 0.45;

export const MotherMap: React.FC<{
  nodes: MapNode[];
  links: MapLink[];
  notes?: MapNote[];
  steps: MapStep[];
  /** 出现的时段（回访时是上次的状态）；不写 = 一直在。作者 2026-11-09 定不硬切：进 0.3 秒淡入 + 稍放大，出 0.45 秒淡掉（人物放大盖过来），
   *  Presenter 镜头配 dur 0.9（× PACE = 0.45 秒） */
  windows?: {at: number; until: number}[];
  /** 底图（压暗虚化当背景，参考片用一张大楼照片） */
  bg?: string;
  /** 通道两端离节点中心的距离（不写按节点种类自动算） */
  gap?: number;
}> = ({nodes, links, notes = [], steps, windows, bg, gap}) => {
  const t = useSec();
  // 当前窗口的可见度：进 0.3 秒淡入，出 MAP_TRANS 秒淡掉
  const vis = windows ? Math.max(0, ...windows.map((w) => (t < w.at || t >= w.until + MAP_TRANS ? 0 : t < w.until ? E.out(clamp01((t - w.at) / 0.3)) : 1 - E.in(clamp01((t - w.until) / MAP_TRANS))))) : 1;
  if (vis <= 0) return null;
  const s = stateAt(steps, t);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <AbsoluteFill style={{background: C.stage, opacity: vis}}>
      {bg ? (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(5px) brightness(0.26) saturate(0.6)', transform: 'scale(1.06)'}} />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, transparent 30%, ${rgba('#000000', 0.55)} 100%)`}} />
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${0.96 + 0.04 * vis})`, transformOrigin: '50% 45%'}}>
        {links.filter((l) => s.shown.has(l.id) && byId.has(l.from) && byId.has(l.to)).map((l) => (
          <LinkView key={l.id} l={l} a={byId.get(l.from)!} b={byId.get(l.to)!} s={s} t={t} gap={gap} />
        ))}
        {nodes.filter((n) => s.shown.has(n.id)).map((n) => (
          <NodeView key={n.id} n={n} s={s} t={t} />
        ))}
        {notes.filter((n) => s.shown.has(n.id) && byId.has(n.node)).map((n) => (
          <NoteView key={n.id} n={n} node={byId.get(n.node)!} s={s} t={t} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
