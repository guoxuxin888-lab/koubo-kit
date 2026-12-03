// CK84 3D 浮卡（2026-11-09 从“小Lin说”吸收：M04 亚朵 0:06–0:18 / 2:20、M06 洗衣液 2:19、M09 韩国股市 0:43、M12 AI 眼镜 0:06；
// 只学版式、动作和音效配合，颜色字体走品牌）。
// 竖版讲数据 / 截图 / 报告时的整屏版式：人物硬切成圆头像压在卡的远角，一张浅色卡斜放在暗底上，内容在卡里长出来。
// 实测（逐帧 d3/F1a F1b F1c F2a F5a、频谱）：
//   进场：参考片硬切到卡（没有飞入），卡先接近正放，0.3 秒内转到斜放（M04 6.70–6.97），之后极慢地继续转一点；
//     作者 11-09 定不硬切 → 人物 0.5 秒缩成远角头像，卡和暗底在人物后面 0.3 秒淡进来；退场时卡往下掉、人物同时放大回来；
//   图表先出空坐标轴，0.35 秒后柱子从左到右长出来：3 根时每根间隔约 0.13 秒（M04 7.03 / 7.17 / 7.30），10 根时几乎一帧一根（M04 140.87–141.27），
//     每根约 0.25 秒、略冲过头再回落；长柱时有一串很轻的数字“滴答”（频谱 8.8k / 16k 的短促谐波）；
//   点亮一个数：一条浅色横带 0.1 秒淡入，大数字 0.2 秒从虚到实（M04 9.20–9.40），配一下气声 + 一串滚数的嘀嗒；
//   批注签：一条竖线指到某根柱，小签淡入（M04 142.33）；
//   换状态：参考片同一张卡换个角度 / 缩小正放是硬切（M12 7.95）；作者 2026-11-09 看样片说这里硬切不流畅 → 改成 0.5 秒平滑转过去，
//     头像跟着卡角一起滑（同一条缓动），头像尽量留在原来那一侧；同一窗口里换图表是 0.17 秒叠化（M09 44.17）；
//   出场：卡向下掉出画面 + 缩小，约 0.3 秒（M04 12.27–12.55）。
// 场合：营业额 / 单量走势、后台截图、检测报告、价格对比——要“拿出证据”而且要让观众看清一个数的时候。
// 字：标题得意黑 72（≤ 9 个字），柱下标签和数值得意黑 64；柱子 ≤ 6 根（多了 64 号字放不下）。不画刻度小字。
// 用法：整屏放 Presenter 的 under，人物镜头用 floatShots(steps) 生成（远角圆头像：进场硬切、换角度跟卡一起滑）；音效 floatSfx。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, PACE, clamp01, lerpColor, mix, rgba, useSec} from '../core/time';
import {countText} from '../core/text';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type FloatChart =
  | {kind: 'bars'; title: string; labels: string[]; values: number[]; unit?: string; decimals?: number}
  | {kind: 'line'; title: string; labels: string[]; values: number[]; unit?: string; decimals?: number}
  | {kind: 'image'; title?: string; src: string};

export type FloatAngle = 'l' | 'r' | 'flat';
export type FloatStep = {
  at: number;
  /** 硬切进来 / 换角度（卡在画面里时 0.5 秒平滑转）：'r' 右边离镜头近（头像在左上）、'l' 左边近（头像在右上）、'flat' 正放缩小（头像留在原来那一侧，直接出时在右上） */
  angle?: FloatAngle;
  /** 换第几张图表；卡已经在画面里时是 0.17 秒叠化 */
  show?: number;
  /** 先只出空坐标轴，等后面的 grow 步再长（默认出卡 0.35 秒后自动长） */
  hold?: boolean;
  /** 开始长柱 / 画线 */
  grow?: boolean;
  /** 点亮第几根柱 / 第几个点：其余压暗、一条浅色横带、上方大数字滚出来；null 取消 */
  lit?: number | null;
  /** 批注签：竖线指到第几根柱，一句话；null 取消 */
  note?: {i: number; text: string} | null;
  /** 卡往下掉出画面 */
  hide?: boolean;
};

const ANG = 26; // 斜放角度（度）：参考片约 25–30°
const IN_TURN = 0.3; // 进场从接近正放转到斜放
const AUTO_GROW = 0.35;
const XFADE = 0.17;
const OUT = 0.35;
/** 换角度：0.5 秒，和头像同一条缓动（Presenter 的 dur 乘 PACE 0.5，所以镜头写 1.0） */
const MORPH = 0.5;
const MORPH_EASE = E.out;

/** 卡的位置：上沿 250、下沿 1250（字幕带 1300 起），左右各留 90 */
export const FLOAT_CARD = {x: 90, y: 250, w: 900, h: 1000} as const;

export type AvatarSide = 'l' | 'r';
/** 头像在哪一侧：斜放时在远的那一侧；正放时留在上一个角度那一侧（直接正放出来时在右） */
export const avatarSideOf = (angle: FloatAngle, prev: AvatarSide = 'r'): AvatarSide => (angle === 'r' ? 'l' : angle === 'l' ? 'r' : prev);
/** 圆头像：放在卡离镜头远的那个上角，压住一半；正放缩小时压在缩小后的卡角 */
export const floatAvatarBox = (angle: FloatAngle, side: AvatarSide = avatarSideOf(angle)) =>
  angle === 'flat' ? (side === 'l' ? {x: 80, y: 250, w: 230, h: 230} : {x: 770, y: 250, w: 230, h: 230}) : side === 'l' ? {x: 90, y: 100, w: 230, h: 230} : {x: 760, y: 100, w: 230, h: 230};

type St = {
  vis: boolean;
  visAt: number;
  angle: FloatAngle;
  prevAngle: FloatAngle | null;
  angleAt: number;
  side: AvatarSide;
  prevSide: AvatarSide;
  show: number;
  showAt: number;
  prevShow: number | null;
  growAt: number;
  lit: number | null;
  litAt: number;
  /** 取消点亮时上一个点亮的是谁、何时取消（0.25 秒淡掉，不是一帧消失） */
  unlit: number | null;
  unlitAt: number;
  litMul: number;
  note: {i: number; text: string} | null;
  noteAt: number;
  hideAt: number;
};

const stateAt = (steps: FloatStep[], t: number): St => {
  const s: St = {vis: false, visAt: -99, angle: 'r', prevAngle: null, angleAt: -99, side: 'l', prevSide: 'l', show: 0, showAt: -99, prevShow: null, growAt: Infinity, lit: null, litAt: -99, unlit: null, unlitAt: -99, litMul: 1, note: null, noteAt: -99, hideAt: Infinity};
  for (const st of steps) {
    if (t < st.at) break;
    if (st.hide) {
      s.hideAt = st.at;
      continue;
    }
    const comingIn = !s.vis || s.hideAt <= st.at;
    if (st.angle) {
      if (comingIn) {
        s.vis = true;
        s.visAt = st.at;
        s.hideAt = Infinity;
        s.prevShow = null;
        s.lit = null;
        s.note = null;
        s.showAt = st.at;
        s.growAt = st.hold ? Infinity : st.at + AUTO_GROW;
        s.prevAngle = null;
        s.side = avatarSideOf(st.angle);
        s.prevSide = s.side;
      } else if (st.angle !== s.angle) {
        s.prevAngle = s.angle;
        s.angleAt = st.at;
        s.prevSide = s.side;
        s.side = avatarSideOf(st.angle, s.side);
      }
      s.angle = st.angle;
    }
    if (st.show !== undefined && st.show !== s.show) {
      s.prevShow = comingIn ? null : s.show;
      s.show = st.show;
      s.showAt = st.at;
      s.lit = null;
      s.note = null;
      s.growAt = st.hold ? Infinity : st.at + (comingIn ? AUTO_GROW : XFADE);
    }
    if (st.grow) s.growAt = st.at;
    if (st.lit !== undefined) {
      if (st.lit === null && s.lit !== null) {
        s.unlit = s.lit;
        s.unlitAt = st.at;
      }
      s.lit = st.lit;
      s.litAt = st.at;
    }
    if (st.note !== undefined) {
      s.note = st.note;
      s.noteAt = st.at;
    }
  }
  return s;
};

const fmt = (v: number, d = 0) => v.toFixed(d);
/** 两个 hex 色按比例混合，仍返回 hex（rgba() 只认 hex） */
const mixHex = (a: string, b: string, p: number) => '#' + (lerpColor(a, b, p).match(/\d+/g) ?? []).map((x) => Number(x).toString(16).padStart(2, '0')).join('');

/** 柱子 / 折线的绘图区（卡内坐标） */
const PLOT = {x: 70, y: 300, w: 760, h: 480, labelY: 820};

const barGrowK = (t: number, growAt: number, i: number, n: number) => {
  const stagger = Math.min(0.13, 0.45 / Math.max(n, 1));
  return E.back(clamp01((t - growAt - i * stagger) / 0.25));
};

const Bars: React.FC<{c: Extract<FloatChart, {kind: 'bars'}>; t: number; s: St}> = ({c, t, s}) => {
  const n = Math.min(c.values.length, 6);
  const max = Math.max(...c.values.slice(0, n)) * 1.18;
  const slot = PLOT.w / n;
  const bw = Math.min(150, slot * 0.56);
  const litK = (s.lit !== null ? E.out(clamp01((t - s.litAt) / 0.12)) : 0) * s.litMul;
  const showVals = n <= 4;
  return (
    <>
      {/* 底线 + 三条淡格线（不写刻度小字） */}
      {[0.25, 0.5, 0.75].map((g) => (
        <div key={g} style={{position: 'absolute', left: PLOT.x, top: PLOT.y + PLOT.h * (1 - g), width: PLOT.w, height: 2, background: rgba(C.ink, 0.08)}} />
      ))}
      <div style={{position: 'absolute', left: PLOT.x, top: PLOT.y + PLOT.h, width: PLOT.w, height: 4, borderRadius: 2, background: rgba(C.ink, 0.55)}} />
      {/* 点亮：一条浅色横带在那根柱的高度 */}
      {s.lit !== null && s.lit < n ? (
        <div style={{position: 'absolute', left: PLOT.x - 20, width: PLOT.w + 40, top: PLOT.y + PLOT.h * (1 - c.values[s.lit] / max) - 46, height: 92, borderRadius: 14, background: rgba(C.yellow, 0.26 * litK)}} />
      ) : null}
      {c.values.slice(0, n).map((v, i) => {
        const k = barGrowK(t, s.growAt, i, n);
        const h = Math.max(0, PLOT.h * (v / max) * k);
        const cx = PLOT.x + slot * (i + 0.5);
        const isLit = s.lit === i;
        const dim = s.lit !== null && !isLit ? litK : 0;
        const col = isLit ? mixHex(C.teal, C.yellow, s.litMul) : C.teal;
        const valK = clamp01((t - s.growAt - 0.25) / 0.2);
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: cx - bw / 2, top: PLOT.y + PLOT.h - h, width: bw, height: h, borderRadius: '14px 14px 0 0', background: `linear-gradient(180deg, ${col}, ${rgba(col, 0.78)})`, boxShadow: isLit ? `0 0 ${26 * litK}px ${rgba(C.yellow, 0.55 * litK)}` : undefined, opacity: 1 - 0.6 * dim}} />
            {showVals && (!isLit || s.litMul < 1) && s.note?.i !== i ? (
              <div style={{position: 'absolute', left: cx - slot / 2, width: slot, top: PLOT.y + PLOT.h - h - 82, textAlign: 'center', fontFamily: F.smiley, fontSize: 64, color: rgba(C.ink, 0.85 * (1 - 0.6 * dim)), opacity: valK * (isLit ? 1 - s.litMul : 1), whiteSpace: 'nowrap'}}>{fmt(v, c.decimals)}</div>
            ) : null}
            <div style={{position: 'absolute', left: cx - slot / 2, width: slot, top: PLOT.labelY, textAlign: 'center', fontFamily: F.smiley, fontSize: 64, color: rgba(C.ink, 0.82 * (1 - 0.5 * dim)), whiteSpace: 'nowrap'}}>{c.labels[i]}</div>
          </React.Fragment>
        );
      })}
      {s.lit !== null && s.lit < n ? <LitNumber mul={s.litMul} t={t} at={s.litAt} v={c.values[s.lit]} unit={c.unit} d={c.decimals} cx={PLOT.x + slot * (s.lit + 0.5)} topY={PLOT.y + PLOT.h * (1 - c.values[s.lit] / max)} /> : null}
      {s.note && s.note.i < n ? <Note t={t} at={s.noteAt} text={s.note.text} cx={PLOT.x + slot * (s.note.i + 0.5)} topY={PLOT.y + PLOT.h * (1 - (c.values[s.note.i] / max) * barGrowK(t, s.growAt, s.note.i, n))} /> : null}
    </>
  );
};

/** 折线：从左往右画（1 秒），点随线经过出现 */
const Line: React.FC<{c: Extract<FloatChart, {kind: 'line'}>; t: number; s: St}> = ({c, t, s}) => {
  const n = Math.min(c.values.length, 6);
  const max = Math.max(...c.values.slice(0, n)) * 1.18;
  const min = Math.min(0, ...c.values.slice(0, n));
  const slot = PLOT.w / n;
  const pts = c.values.slice(0, n).map((v, i) => ({x: PLOT.x + slot * (i + 0.5), y: PLOT.y + PLOT.h * (1 - (v - min) / (max - min))}));
  const p = E.inOut(clamp01((t - s.growAt) / 1.0));
  const segs = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y));
  const total = segs.reduce((a, b) => a + b, 0);
  let left = total * p;
  const drawn = [pts[0]];
  for (let i = 0; i < segs.length && left > 0; i++) {
    const f = Math.min(1, left / segs[i]);
    drawn.push({x: mix(pts[i].x, pts[i + 1].x, f), y: mix(pts[i].y, pts[i + 1].y, f)});
    left -= segs[i];
  }
  const reached = (i: number) => {
    const upTo = segs.slice(0, i).reduce((a, b) => a + b, 0);
    return total * p >= upTo - 0.5 && p > 0;
  };
  const litK = (s.lit !== null ? E.out(clamp01((t - s.litAt) / 0.12)) : 0) * s.litMul;
  return (
    <>
      {[0.25, 0.5, 0.75].map((g) => (
        <div key={g} style={{position: 'absolute', left: PLOT.x, top: PLOT.y + PLOT.h * (1 - g), width: PLOT.w, height: 2, background: rgba(C.ink, 0.08)}} />
      ))}
      <div style={{position: 'absolute', left: PLOT.x, top: PLOT.y + PLOT.h, width: PLOT.w, height: 4, borderRadius: 2, background: rgba(C.ink, 0.55)}} />
      {s.lit !== null && s.lit < n ? <div style={{position: 'absolute', left: PLOT.x - 20, width: PLOT.w + 40, top: pts[s.lit].y - 46, height: 92, borderRadius: 14, background: rgba(C.yellow, 0.26 * litK)}} /> : null}
      <svg width={FLOAT_CARD.w} height={FLOAT_CARD.h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        {drawn.length > 1 ? (
          <>
            <path d={`M ${drawn.map((q) => `${q.x} ${q.y}`).join(' L ')} L ${drawn[drawn.length - 1].x} ${PLOT.y + PLOT.h} L ${drawn[0].x} ${PLOT.y + PLOT.h} Z`} fill={rgba(C.red, 0.1)} />
            <polyline points={drawn.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={C.red} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
          </>
        ) : null}
        {pts.map((q, i) =>
          reached(i) ? <circle key={i} cx={q.x} cy={q.y} r={s.lit === i ? 18 : 11} fill={s.lit === i ? C.yellow : C.paper} stroke={s.lit === i ? C.ink : C.red} strokeWidth={6} /> : null,
        )}
      </svg>
      {c.labels.slice(0, n).map((l, i) => (
        <div key={i} style={{position: 'absolute', left: PLOT.x + slot * i, width: slot, top: PLOT.labelY, textAlign: 'center', fontFamily: F.smiley, fontSize: 64, color: rgba(C.ink, 0.82), whiteSpace: 'nowrap'}}>{l}</div>
      ))}
      {s.lit !== null && s.lit < n ? <LitNumber mul={s.litMul} t={t} at={s.litAt} v={c.values[s.lit]} unit={c.unit} d={c.decimals} cx={pts[s.lit].x} topY={pts[s.lit].y} /> : null}
      {s.note && s.note.i < n ? <Note t={t} at={s.noteAt} text={s.note.text} cx={pts[s.note.i].x} topY={pts[s.note.i].y} /> : null}
    </>
  );
};

/** 点亮的大数字：0.2 秒从虚到实，数字 0.6 秒滚到位 */
const LitNumber: React.FC<{t: number; at: number; v: number; unit?: string; d?: number; cx: number; topY: number; mul?: number}> = ({t, at, v, unit, d = 0, cx, topY, mul = 1}) => {
  const k = E.out(clamp01((t - at) / 0.2)) * mul;
  const txt = countText(t, {to: v, from: 0, at, dur: 0.6, decimals: d, sep: false});
  const w = 360;
  const left = Math.max(PLOT.x - 20, Math.min(PLOT.x + PLOT.w + 20 - w, cx - w / 2));
  return (
    <div style={{position: 'absolute', left, width: w, top: Math.max(PLOT.y - 150, topY - 190), display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 6, padding: '8px 0', borderRadius: 18, background: rgba('#FFFFFF', 0.72), border: `2px solid ${rgba(C.ink, 0.1)}`, boxShadow: '0 10px 24px rgba(0,0,0,0.12)', opacity: k, filter: k < 1 ? `blur(${(1 - k) * 10}px)` : undefined}}>
      <span style={{fontFamily: F.smiley, fontSize: 120, lineHeight: 1, color: C.ink}}>{txt}</span>
      {unit ? <span style={{fontFamily: F.smiley, fontSize: 64, color: C.ink}}>{unit}</span> : null}
    </div>
  );
};

/** 批注签：竖线 + 红签淡入（0.15 秒） */
const Note: React.FC<{t: number; at: number; text: string; cx: number; topY: number}> = ({t, at, text, cx, topY}) => {
  const k = E.out(clamp01((t - at) / 0.15));
  const tagY = PLOT.y - 104;
  return (
    <>
      <div style={{position: 'absolute', left: cx - 2, top: tagY + 100, width: 0, height: Math.max(0, topY - tagY - 112), borderLeft: `4px dashed ${rgba(C.red, 0.85)}`, opacity: k}} />
      <div style={{position: 'absolute', left: Math.max(20, Math.min(FLOAT_CARD.w - 20 - 380, cx - 190)), width: 380, top: tagY, display: 'flex', justifyContent: 'center', opacity: k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined}}>
        <div style={{padding: '12px 30px', borderRadius: 16, background: C.red, color: C.cream, fontFamily: F.smiley, fontSize: 64, lineHeight: 1, whiteSpace: 'nowrap', boxShadow: `0 8px 18px ${rgba(C.red, 0.35)}`}}>{text}</div>
      </div>
    </>
  );
};

const ChartBody: React.FC<{c: FloatChart; t: number; s: St; avatarLeft: boolean; titleOp?: number}> = ({c, t, s, avatarLeft, titleOp = 1}) => {
  // 标题避开头像那一侧
  return (
    <AbsoluteFill>
      {c.title ? (
        <div style={{position: 'absolute', top: 64, left: avatarLeft ? 210 : 70, right: avatarLeft ? 60 : 210, fontFamily: F.smiley, fontSize: 72, lineHeight: 1.1, color: C.ink, whiteSpace: 'nowrap', textAlign: avatarLeft ? 'right' : 'left', opacity: titleOp}}>{c.title}</div>
      ) : null}
      {c.title ? <div style={{position: 'absolute', top: 164, left: avatarLeft ? undefined : 70, right: avatarLeft ? 60 : undefined, width: 120, height: 8, borderRadius: 4, background: C.yellow, opacity: titleOp}} /> : null}
      {c.kind === 'bars' ? <Bars c={c} t={t} s={s} /> : c.kind === 'line' ? <Line c={c} t={t} s={s} /> : (
        <div style={{position: 'absolute', left: 50, right: 50, top: c.title ? 210 : 50, bottom: 50, borderRadius: 18, overflow: 'hidden', border: `2px solid ${rgba(C.ink, 0.12)}`, background: '#FFFFFF', opacity: E.out(clamp01((t - s.showAt) / 0.2))}}>
          <Img src={staticFile(c.src)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
        </div>
      )}
    </AbsoluteFill>
  );
};

export const FloatCard: React.FC<{
  charts: FloatChart[];
  steps: FloatStep[];
  /** 暗底换成一张虚化压暗的图（参考片 M06 用相关实物当底） */
  bg?: string;
}> = ({charts, steps, bg}) => {
  const t = useSec();
  const s = stateAt(steps, t);
  if (!s.vis || t >= s.hideAt + Math.max(OUT, MORPH)) return null;
  const since = t - s.visAt;
  const turnK = E.out(clamp01(since / IN_TURN));
  const drift = 1.6 * clamp01(since / 6);
  const pose = (a: FloatAngle, first: boolean) => ({
    rotY: a === 'flat' ? 0 : (a === 'r' ? -1 : 1) * ((first ? mix(ANG * 0.2, ANG, turnK) : ANG) + drift),
    rotX: a === 'flat' ? 0 : 4,
    scale: a === 'flat' ? 0.84 : 1,
  });
  const mk = s.prevAngle ? MORPH_EASE(clamp01((t - s.angleAt) / MORPH)) : 1;
  const to = pose(s.angle, !s.prevAngle);
  const from = s.prevAngle ? pose(s.prevAngle, false) : to;
  const rotY = mix(from.rotY, to.rotY, mk);
  const rotX = mix(from.rotX, to.rotX, mk);
  const scale = mix(from.scale, to.scale, mk);
  // 头像换边时，标题在转到一半时换对齐，前后各淡一下
  const sideNow: AvatarSide = s.side !== s.prevSide && mk < 0.5 ? s.prevSide : s.side;
  const titleOp = s.side !== s.prevSide && s.prevAngle ? Math.abs(1 - 2 * mk) : 1;
  const outK = t >= s.hideAt ? E.in(clamp01((t - s.hideAt) / OUT)) : 0;
  const xf = s.prevShow !== null ? clamp01((t - s.showAt) / XFADE) : 1;
  const fadeK = s.lit === null && s.unlit !== null ? 1 - E.out(clamp01((t - s.unlitAt) / 0.25)) : 0;
  const sEff: St = fadeK > 0 ? {...s, lit: s.unlit, litAt: -99, litMul: fadeK} : s;
  const cur = charts[s.show];
  const prev = s.prevShow !== null ? charts[s.prevShow] : undefined;
  return (
    <AbsoluteFill style={{background: C.stage, overflow: 'hidden', opacity: E.out(clamp01(since / 0.3)) * (t >= s.hideAt ? 1 - E.in(clamp01((t - s.hideAt) / MORPH)) : 1)}}>
      {bg ? (
        <AbsoluteFill style={{overflow: 'hidden'}}>
          <Img src={staticFile(bg)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(26px) brightness(0.42) saturate(0.85)', transform: 'scale(1.2)'}} />
        </AbsoluteFill>
      ) : (
        <>
          <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
          <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 42%, ${rgba(C.teal, 0.16)}, transparent 62%)`}} />
        </>
      )}
      <AbsoluteFill style={{perspective: 1900, perspectiveOrigin: `${W / 2}px 760px`}}>
        <div
          style={{
            position: 'absolute',
            left: FLOAT_CARD.x,
            top: FLOAT_CARD.y,
            width: FLOAT_CARD.w,
            height: FLOAT_CARD.h,
            borderRadius: 30,
            background: C.paper,
            boxShadow: `0 50px 110px rgba(0,0,0,0.6), 0 0 0 1px ${rgba('#FFFFFF', 0.5)} inset`,
            transform: `translateY(${outK * 1500}px) rotateX(${rotX + outK * 14}deg) rotateY(${rotY}deg) scale(${scale * mix(1, 0.88, outK)})`,
            transformOrigin: '50% 50%',
            overflow: 'hidden',
          }}
        >
          {prev && xf < 1 ? (
            <AbsoluteFill style={{opacity: 1 - xf}}>
              <ChartBody c={prev} t={t} s={{...s, lit: null, note: null, growAt: -99}} avatarLeft={sideNow === 'l'} titleOp={titleOp} />
            </AbsoluteFill>
          ) : null}
          {cur ? (
            <AbsoluteFill style={{opacity: xf}}>
              <ChartBody c={cur} t={t} s={sEff} avatarLeft={sideNow === 'l'} titleOp={titleOp} />
            </AbsoluteFill>
          ) : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 人物机位：卡出现时 0.5 秒缩成远角圆头像；换角度时头像跟着卡角滑 0.5 秒；卡往下掉时同时放大回满屏 */
export const floatShots = (steps: FloatStep[], o: {zoom?: number} = {}): Shot[] => {
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  let vis = false;
  let angle: FloatAngle = 'r';
  let side: AvatarSide = 'l';
  for (const st of steps) {
    if (st.hide) {
      if (vis) out.push({at: st.at, mode: 'full', dur: MORPH / PACE});
      vis = false;
      continue;
    }
    if (st.angle) {
      if (vis && st.angle === angle) continue;
      side = vis ? avatarSideOf(st.angle, side) : avatarSideOf(st.angle);
      out.push({at: st.at, mode: 'circle', box: floatAvatarBox(st.angle, side), zoom: o.zoom ?? 2.2, dur: st.at > 0 ? MORPH / PACE : 0.001});
      angle = st.angle;
      vis = true;
    }
  }
  return out;
};

/** 出卡一层气声；换角度一层气声（平滑转）；长柱一串轻点击（≤ 6 声）/ 画线一声气声；点亮：滚数嘀嗒 + 到位一声叮；批注 pop；换图 page2；出场 whoosh-fast */
export const floatSfx = (steps: FloatStep[], charts: FloatChart[], fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  let vis = false;
  let show = 0;
  let growQueued: number | null = null;
  const pushGrow = (at: number) => {
    const c = charts[show];
    if (!c || c.kind === 'image') return;
    const n = Math.min(c.values.length, 6);
    if (c.kind === 'line') {
      hits.push({at: f(at), name: 'whoosh-soft', volume: 0.2}, {at: f(at + 1.0), name: 'pop', volume: 0.22});
      return;
    }
    const stagger = Math.min(0.13, 0.45 / Math.max(n, 1));
    for (let i = 0; i < n; i++) hits.push({at: f(at + i * stagger + 0.12), name: i % 2 ? 'click2' : 'click', volume: 0.16});
  };
  for (const st of steps) {
    if (st.hide) {
      if (vis) hits.push({at: f(st.at), name: 'whoosh-fast', volume: 0.3});
      vis = false;
      continue;
    }
    const comingIn = !vis && !!st.angle;
    if (comingIn) hits.push({at: f(st.at), name: 'whoosh-soft', volume: 0.24});
    else if (st.angle) hits.push({at: f(st.at), name: 'whoosh-soft', volume: 0.26}); // 平滑转一下：气声
    const changed = st.show !== undefined && st.show !== show;
    if (changed) {
      show = st.show as number;
      if (!comingIn) hits.push({at: f(st.at), name: 'page2', volume: 0.3});
    }
    if (st.angle) vis = true;
    if ((comingIn || changed) && !st.hold) growQueued = st.at + (comingIn ? AUTO_GROW : XFADE);
    if (st.grow) growQueued = st.at;
    if (growQueued !== null) {
      pushGrow(growQueued);
      growQueued = null;
    }
    if (st.lit !== undefined && st.lit !== null) hits.push({at: f(st.at), name: 'whoosh-soft', volume: 0.18}, {at: f(st.at), name: 'tick', volume: 0.16}, {at: f(st.at + 0.6), name: 'ding', volume: 0.26});
    if (st.note) hits.push({at: f(st.at), name: 'pop'});
  }
  return hits;
};
