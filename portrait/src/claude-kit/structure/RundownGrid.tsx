// CK97 盘点母图（目录网格）——2026-11-29 从竖版不露脸参考片 4 条吸收（v1 / v2 / v4 GitHub 涨星榜、v3 11 月 AI 大事；
// 只学动作、版式关系和场合，颜色字体走品牌）。拆解和场合表：library/gallery/analysis/ref-20261129-portrait-faceless/。
// 参考片实测（每秒 10 帧细拆 v1_gridzoom、v1_recap、v3_endwall）：
//   汇聚：截图从四周歪着飞进来，约 0.7 秒排成网格，标题随后落下（v1 2.0–2.8、v3 262.8–264.2）；
//   聚光：口播点到哪个项目，那格亮边、其余压暗，跟着口播换（v1 6.3–8.3）；
//   进入：选中格约 0.4 秒放大成主画面，其余虚掉（v1 8.4–9.0）；讲完退回网格、下一格亮，再进下一个（每项都回来一次 = 母图回访）；
//   收尾：回到网格，口播说到哪个就在那格上盖一个词，格子压暗（v1 192–200）。
//   参考片的音效很轻：汇聚有一声“嗖”，其余靠配乐；这里按本库规矩配（rundownSfx）。
// 场合：“这期 / 这个月盘点 N 个…”“第 X 个”“一共 N 个，3 个管…剩下的管…”。不露脸片整条靠它串；真人片人物缩成右上（或左上）圆头像，不放右下。
// 用法：整屏放 Presenter 的 under；人物镜头 rundownShots(steps)；音效 rundownSfx(steps, fps)。
//   进入某项后，下面的内容（CK14b 名次名牌等）由调用方叠上去：主图框是 RUNDOWN_HERO，下面从 RUNDOWN_BELOW 起到 y 1250 都空着。
// 留白（作者 2026-11-29 看竖版样帧定）：左右各留 90，网格和主图都在 y 1250 以上，主图和下面的名牌隔 70。
// 字：标题得意黑 96（≤ 7 字）；格子上的名字、盖的词、序号都是得意黑 64（名字 ≤ 4 字）。2–9 格；图按原比例完整放进格子（contain），空处垫同一张图的虚化，不裁内容。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, FRAME} from '../core/tokens';
import {E, PACE, clamp01, mix, rgba, track, useSec} from '../core/time';
import {LightBackdrop, useKitTheme} from '../core/kitTheme';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type RundownItem = {
  /** 截图 / 封面（public 下的路径） */
  img: string;
  /** 格子下沿的名字，≤ 4 字（得意黑 64） */
  label?: string;
};

export type RundownTone = 'accent' | 'red' | 'teal';
export type RundownStep = {
  at: number;
  /** 汇聚：截图飞成网格、标题落下 */
  show?: boolean;
  /** 聚光：这几格亮边、其余压暗；null = 全部恢复 */
  spot?: number[] | null;
  /** 放大进入第几格（0 起）：0.45 秒放大到 RUNDOWN_HERO，其余虚掉 */
  enter?: number;
  /** 退回网格 */
  back?: boolean;
  /** 在第 i 格上盖一个词（≤ 4 字），格子压暗；收尾总结用 */
  mark?: {i: number; text: string; tone?: RundownTone};
  /** 收走 */
  hide?: boolean;
};

export type RundownPerson = 'tr' | 'tl' | 'none';

/** 进入某项时主图的位置：头像下面、内容区上半 */
export const RUNDOWN_HERO = {x: 90, y: 360, w: 900, h: 400} as const;
/** 主图下面空出来给名牌 / 证据的起点（到 FRAME.captionTop 为止） */
export const RUNDOWN_BELOW = 830;
/** 人物圆头像（真人片）：右上或左上，230 */
export const rundownAvatarBox = (p: Exclude<RundownPerson, 'none'>) => (p === 'tl' ? {x: 60, y: 104, w: 230, h: 230} : {x: 790, y: 104, w: 230, h: 230});

const AREA = {x: 90, y: 420, w: 900, bottom: 1250};
const GAP = 24;
const FLY = 0.55; // 每格飞入时长（秒，不乘 PACE：要看清是“飞进来排好”）
const STAGGER = 0.05;
const ZOOM = 0.9; // track 的 dur 乘 PACE 0.5 = 0.45 秒
const OUT = 0.35;

type Rect = {x: number; y: number; w: number; h: number};

/** 2–4 格两列，5–9 格三列；格子按 3:4 竖封面算，放不下就压扁（图 contain，不裁） */
export const rundownRects = (n: number): Rect[] => {
  const cols = n <= 4 ? Math.min(2, n) : 3;
  const rows = Math.ceil(n / cols);
  const w = (AREA.w - GAP * (cols - 1)) / cols;
  const hMax = (AREA.bottom - AREA.y - GAP * (rows - 1)) / rows;
  const h = Math.min((w * 4) / 3, hMax);
  const totalH = rows * h + GAP * (rows - 1);
  const y0 = AREA.y + (AREA.bottom - AREA.y - totalH) / 2;
  const out: Rect[] = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    const c = i - r * cols;
    const rowW = inRow * w + GAP * (inRow - 1);
    out.push({x: AREA.x + (AREA.w - rowW) / 2 + c * (w + GAP), y: y0 + r * (h + GAP), w, h});
  }
  return out;
};

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type St = {
  showAt: number;
  hideAt: number;
  spotKeys: {at: number; set: number[] | null}[];
  zoomKeys: {at: number; i: number | null}[];
  marks: {at: number; i: number; text: string; tone: RundownTone}[];
};

const collect = (steps: RundownStep[]): St => {
  const s: St = {showAt: Infinity, hideAt: Infinity, spotKeys: [], zoomKeys: [], marks: []};
  for (const st of [...steps].sort((a, b) => a.at - b.at)) {
    if (st.show && !Number.isFinite(s.showAt)) s.showAt = st.at;
    if (st.hide) s.hideAt = st.at;
    if (st.spot !== undefined) s.spotKeys.push({at: st.at, set: st.spot});
    if (st.enter !== undefined) s.zoomKeys.push({at: st.at, i: st.enter});
    if (st.back) s.zoomKeys.push({at: st.at, i: null});
    if (st.mark) s.marks.push({at: st.at, i: st.mark.i, text: st.mark.text, tone: st.mark.tone ?? 'accent'});
  }
  return s;
};

const toneColor = (tone: RundownTone, lt: boolean) => (tone === 'red' ? C.red : tone === 'teal' ? C.teal : lt ? C.red : C.yellow);

export const RundownGrid: React.FC<{
  items: RundownItem[];
  steps: RundownStep[];
  /** 标题 ≤ 7 字（真人片头像在右上时标题靠左） */
  title?: string;
  /** 人物头像在哪：tr 右上（默认）、tl 左上、none 不露脸片（标题居中） */
  person?: RundownPerson;
}> = ({items, steps, title, person = 'tr'}) => {
  const t = useSec();
  const lt = useKitTheme().light;
  const s = collect(steps);
  if (t < s.showAt || t >= s.hideAt + OUT + items.length * 0.03 + 0.1) return null;
  const n = Math.min(items.length, 9);
  const rects = rundownRects(n);
  const fg = lt ? C.ink : C.cream;
  const accent = lt ? C.red : C.yellow;

  // 放大：每格一条 0→1 的轨道；任一格放大时其余格淡出、虚掉
  const zoomOf = (i: number) => track(t, s.zoomKeys.map((k) => ({at: k.at, v: k.i === i ? 1 : 0})), ZOOM, E.inOut, 0);
  const zooms = Array.from({length: n}, (_, i) => zoomOf(i));
  const zMax = Math.max(0, ...zooms);
  // 聚光：每格 1 = 亮边，0 = 普通，-1 = 压暗
  const spotOf = (i: number) => track(t, s.spotKeys.map((k) => ({at: k.at, v: k.set === null ? 0 : k.set.includes(i) ? 1 : -1})), 0.6, E.out, 0);
  const outK = (i: number) => (t >= s.hideAt ? E.in(clamp01((t - s.hideAt - i * 0.03) / OUT)) : 0);
  const titleIn = E.out(clamp01((t - s.showAt - 0.35) / 0.3));
  const titleOp = titleIn * (1 - zMax) * (1 - outK(0));
  const titleAlign = person === 'none' ? 'center' : person === 'tl' ? 'right' : 'left';

  const drawOrder = Array.from({length: n}, (_, i) => i).sort((a, b) => zooms[a] - zooms[b]);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {lt ? (
        <LightBackdrop />
      ) : (
        <>
          <AbsoluteFill style={{background: C.stage}} />
          <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
          <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${rgba(C.yellow, 0.07)}, transparent 62%)`}} />
        </>
      )}
      {title ? (
        <div
          style={{
            position: 'absolute',
            left: person === 'tl' ? 330 : 90,
            right: person === 'tr' ? 330 : 90,
            top: 200,
            textAlign: titleAlign,
            fontFamily: F.smiley,
            fontSize: 96,
            lineHeight: 1.05,
            color: fg,
            whiteSpace: 'nowrap',
            opacity: titleOp,
            transform: `translateY(${(1 - titleIn) * -36}px)`,
            textShadow: lt ? 'none' : '0 4px 12px rgba(0,0,0,0.6)',
          }}
        >
          {title}
        </div>
      ) : null}
      {drawOrder.map((i) => {
        const it = items[i];
        const r = rects[i];
        const fly = E.out(clamp01((t - s.showAt - i * STAGGER) / FLY));
        const z = zooms[i];
        const others = zMax - z; // 别的格在放大时，这格淡出
        const sp = spotOf(i);
        const lit = Math.max(0, sp);
        const dim = Math.max(0, -sp);
        const ok = outK(i);
        // 飞入：从画面外歪着进来
        const sx = (hash(i + 1) - 0.5) * 1500;
        const sy = (hash(i + 11) > 0.5 ? 1 : -1) * (900 + hash(i + 5) * 500);
        const rot = (hash(i + 3) - 0.5) * 36 * (1 - fly);
        const x = mix(r.x, RUNDOWN_HERO.x, z);
        const y = mix(r.y, RUNDOWN_HERO.y, z);
        const w = mix(r.w, RUNDOWN_HERO.w, z);
        const h = mix(r.h, RUNDOWN_HERO.h, z);
        const mark = [...s.marks].reverse().find((m) => m.i === i && t >= m.at);
        const mp = mark ? E.back(clamp01((t - mark.at) / 0.26)) : 0;
        const op = fly * (1 - ok) * (1 - Math.min(1, others * 1.4));
        if (op <= 0.002) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: w,
              height: h,
              borderRadius: mix(18, 26, z),
              overflow: 'hidden',
              opacity: op,
              background: lt ? C.paper : C.stage2,
              transform: `translate(${(1 - fly) * sx}px, ${(1 - fly) * sy + ok * 90}px) rotate(${rot}deg) scale(${(1 - ok * 0.1) * (1 - others * 0.06)})`,
              filter: others > 0.01 ? `blur(${others * 10}px)` : undefined,
              boxShadow: [
                lt ? `0 18px 40px rgba(20,20,20,0.16)` : '0 22px 48px rgba(0,0,0,0.5)',
                lit > 0.01 ? `0 0 0 ${6 * lit}px ${rgba(accent, 0.95 * lit)}` : `0 0 0 1.5px ${lt ? rgba(C.ink, 0.12) : C.line}`,
                lit > 0.01 ? `0 0 ${40 * lit}px ${rgba(accent, 0.45 * lit)}` : '',
              ]
                .filter(Boolean)
                .join(', '),
            }}
          >
            <Img src={staticFile(it.img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(18px) brightness(0.55) saturate(0.9)', transform: 'scale(1.15)'}} />
            <Img src={staticFile(it.img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'}} />
            {/* 压暗：聚光时没点到的格 / 盖了词的格 */}
            <div style={{position: 'absolute', inset: 0, background: lt ? rgba(C.cream, 0.62 * dim + 0.5 * mp) : rgba('#0C0B0A', 0.62 * dim + 0.55 * mp)}} />
            {/* 序号 */}
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: 12,
                minWidth: 84,
                height: 78,
                padding: '0 14px',
                boxSizing: 'border-box',
                borderRadius: 14,
                background: lit > 0.5 ? accent : rgba(lt ? C.ink : '#0C0B0A', 0.78),
                color: lit > 0.5 ? (lt ? C.cream : C.ink) : C.cream,
                fontFamily: F.smiley,
                fontSize: 64,
                lineHeight: '78px',
                textAlign: 'center',
                opacity: 1 - z,
              }}
            >
              {i + 1}
            </div>
            {it.label ? (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '40px 14px 12px',
                  background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.78) 62%)',
                  textAlign: 'center',
                  fontFamily: F.smiley,
                  fontSize: 64,
                  lineHeight: 1,
                  color: C.cream,
                  whiteSpace: 'nowrap',
                  opacity: (1 - z) * (1 - mp),
                }}
              >
                {it.label}
              </div>
            ) : null}
            {mark ? (
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div
                  style={{
                    padding: '12px 22px',
                    borderRadius: 14,
                    background: toneColor(mark.tone, lt),
                    color: mark.tone === 'accent' && !lt ? C.ink : C.cream,
                    fontFamily: F.smiley,
                    fontSize: 64,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    transform: `scale(${mix(1.6, 1, mp)}) rotate(-4deg)`,
                    opacity: clamp01(mp * 3),
                    boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
                  }}
                >
                  {mark.text}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物机位：网格出来时 0.45 秒缩成右上（或左上）圆头像，收走时放大回满屏；person none 时不出镜头 */
export const rundownShots = (steps: RundownStep[], o: {person?: Exclude<RundownPerson, 'none'>; zoom?: number} = {}): Shot[] => {
  const s = collect(steps);
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  if (!Number.isFinite(s.showAt)) return out;
  out.push({at: s.showAt, mode: 'circle', box: rundownAvatarBox(o.person ?? 'tr'), zoom: o.zoom ?? 2.2, dur: s.showAt > 0 ? 0.45 / PACE : 0.001});
  if (Number.isFinite(s.hideAt)) out.push({at: s.hideAt, mode: 'full', dur: 0.45 / PACE});
  return out;
};

/** 音效：汇聚一声气声 + 落定；换聚光一下轻点；进入快气声、退回轻气声；盖词每个 pop，最后一个叮；收走快气声 */
export const rundownSfx = (steps: RundownStep[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  const sorted = [...steps].sort((a, b) => a.at - b.at);
  const lastMark = [...sorted].reverse().find((st) => st.mark);
  for (const st of sorted) {
    if (st.show) hits.push({at: f(st.at), name: 'whoosh-soft', volume: 0.26}, {at: f(st.at + 0.5), name: 'land', volume: 0.22});
    if (st.spot) hits.push({at: f(st.at), name: 'click', volume: 0.2});
    if (st.enter !== undefined) hits.push({at: f(st.at), name: 'whoosh-fast', volume: 0.3});
    if (st.back) hits.push({at: f(st.at), name: 'whoosh-soft', volume: 0.22});
    if (st.mark) hits.push(st === lastMark ? {at: f(st.at + 0.04), name: 'ding', volume: 0.28} : {at: f(st.at), name: 'pop', volume: 0.26});
    if (st.hide) hits.push({at: f(st.at), name: 'whoosh-fast', volume: 0.26});
  }
  return hits;
};

/** 方便用：某项讲完后 FRAME.captionTop 以上还剩多高 */
export const RUNDOWN_BELOW_H = FRAME.captionTop - 30 - RUNDOWN_BELOW;
