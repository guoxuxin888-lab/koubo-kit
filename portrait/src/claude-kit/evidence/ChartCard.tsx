// CK13 图表卡：白色图表卡斜放在暗场里。柱状图按口播长出、聚焦某根、两根之间拉“倍数”弧线；
// 折线图从左往右画、区间高亮、关键点钉标签。数据和来源都由调用方提供。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {CamKey, Place, Stage3D, useCam} from '../core/camera';
import {Paper, tight} from '../core/materials';
import {countText} from '../core/text';

export type Bar = {id: string; label: string; v: number; color?: string; sub?: string};
export type Pt = {label: string; v: number};

type Common = {
  title: string;
  unit?: string;
  source?: string;
  enterAt?: number;
  cam?: CamKey[];
  backdrop?: BackdropKind;
  max?: number;
};

// 竖版：卡片 960×900，放在中上部（y 330）
const CARD = {w: 960, h: 900, padL: 100, padR: 50, padT: 180, padB: 130};
const CARD_Y = 330;
const PW = CARD.w - CARD.padL - CARD.padR;
const PH = CARD.h - CARD.padT - CARD.padB;

const Frame: React.FC<Common & {children: React.ReactNode; enter: number}> = ({title, unit, source, enter, children, cam, backdrop = 'stage'}) => {
  const camera = useCam(cam ?? [{at: 0, x: W / 2, y: CARD_Y + CARD.h / 2, z: 30, rx: 8, ry: -9}]);
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <Stage3D cam={camera} drift={0.8}>
        <Place x={(W - CARD.w) / 2} y={CARD_Y} w={CARD.w} h={CARD.h} rx={mix(40, 0, enter)} ry={mix(-30, 0, enter)} z={mix(-400, 0, enter)} opacity={Math.min(1, enter * 1.5)} origin="50% 100%">
          <Paper w={CARD.w} h={CARD.h} pad={0}>
            <div style={{position: 'absolute', left: 56, top: 48, display: 'flex', alignItems: 'center', gap: 16}}>
              <div style={{width: 12, height: 46, borderRadius: 3, background: C.teal}} />
              <div style={{fontFamily: F.display, fontSize: 48, color: C.ink, whiteSpace: 'nowrap'}}>{tight(title)}</div>
              {unit ? <div style={{fontFamily: F.body, fontSize: 22, color: rgba(C.ink, 0.5), marginLeft: 6}}>单位：{unit}</div> : null}
            </div>
            {children}
            {source ? (
              <div style={{position: 'absolute', left: 56, bottom: 26, fontFamily: F.body, fontSize: 19, color: rgba(C.ink, 0.5), opacity: enter}}>来源：{source}</div>
            ) : null}
          </Paper>
        </Place>
      </Stage3D>
    </AbsoluteFill>
  );
};

const Grid: React.FC<{max: number; ticks?: number}> = ({max, ticks = 4}) => (
  <>
    {Array.from({length: ticks + 1}).map((_, i) => {
      const y = CARD.padT + PH - (PH * i) / ticks;
      return (
        <React.Fragment key={i}>
          <div style={{position: 'absolute', left: CARD.padL, width: PW, top: y, height: i === 0 ? 2.5 : 1.5, background: i === 0 ? rgba(C.ink, 0.6) : rgba(C.ink, 0.1)}} />
          <div style={{position: 'absolute', left: 0, width: CARD.padL - 18, top: y - 14, textAlign: 'right', fontFamily: F.body, fontSize: 20, color: rgba(C.ink, 0.45)}}>
            {Math.round((max * i) / ticks)}
          </div>
        </React.Fragment>
      );
    })}
  </>
);

export const BarChart: React.FC<
  Common & {
    bars: Bar[];
    /** id = 柱子 id */
    cues: Cue[];
    /** 两根柱子之间的倍数弧线 */
    ratio?: {at: number; from: string; to: string; text: string};
  }
> = (props) => {
  const {bars, cues, ratio, enterAt = 0, max: maxIn} = props;
  const t = useSec();
  const {fps} = useVideoConfig();
  const enter = springAt(t, enterAt, fps, SPR.soft);
  const snap = useCues(
    cues,
    bars.map((b) => b.id),
  );
  const max = maxIn ?? Math.ceil((Math.max(...bars.map((b) => b.v)) * 1.15) / 100) * 100;
  const slot = PW / bars.length;
  const bw = Math.min(170, slot * 0.52);
  const anyFocus = bars.some((b) => snap(b.id).foc > 0.01);
  const geo = bars.map((b, i) => {
    const s = snap(b.id);
    const grow = springAt(t, s.shownAt, fps, SPR.snappy);
    const h = (b.v / max) * PH * grow;
    const x = CARD.padL + slot * i + (slot - bw) / 2;
    return {b, s, h, x, grow};
  });
  const rf = ratio ? geo.find((g) => g.b.id === ratio.from) : undefined;
  const rt = ratio ? geo.find((g) => g.b.id === ratio.to) : undefined;
  const rp = ratio ? prog(t, ratio.at, 0.8, E.inOut) : 0;
  return (
    <Frame {...props} enter={enter}>
      <Grid max={max} />
      {geo.map(({b, s, h, x}) => {
        const color = b.color ?? C.red;
        const fill = anyFocus ? (s.foc > 0.5 ? color : '#CFC6BA') : color;
        return (
          <React.Fragment key={b.id}>
            <div
              style={{
                position: 'absolute',
                left: x,
                width: bw,
                top: CARD.padT + PH - h,
                height: h,
                borderRadius: '10px 10px 0 0',
                background: `linear-gradient(180deg, ${fill} 0%, ${rgba(fill.startsWith('#') ? fill : '#CFC6BA', 0.82)} 100%)`,
                boxShadow: s.foc > 0.01 ? `0 0 0 ${3 * s.foc}px ${rgba(C.ink, 0.85)}, 0 16px 34px ${rgba(color, 0.35 * s.foc)}` : undefined,
                transform: `scaleX(${1 + 0.06 * s.foc})`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: x - 40,
                width: bw + 80,
                top: CARD.padT + PH - h - 62,
                textAlign: 'center',
                fontFamily: F.display,
                fontSize: 46 + 8 * s.foc,
                color: anyFocus && s.foc < 0.5 ? rgba(C.ink, 0.45) : C.ink,
                opacity: s.vis,
              }}
            >
              {countText(t, {to: b.v, at: s.shownAt, dur: 0.9})}
            </div>
            <div style={{position: 'absolute', left: x - 60, width: bw + 120, top: CARD.padT + PH + 18, textAlign: 'center', opacity: s.vis}}>
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 26, color: C.ink}}>{b.label}</div>
              {b.sub ? <div style={{fontFamily: F.body, fontSize: 18, color: rgba(C.ink, 0.5), marginTop: 2}}>{b.sub}</div> : null}
            </div>
          </React.Fragment>
        );
      })}
      {ratio && rf && rt && rp > 0 ? (
        <RatioArc x1={rf.x + bw + 30} y1={CARD.padT + PH - rf.h - 36} x2={rt.x + bw / 2} y2={CARD.padT + PH - rt.h - 78} p={rp} text={ratio.text} />
      ) : null}
    </Frame>
  );
};

const RatioArc: React.FC<{x1: number; y1: number; x2: number; y2: number; p: number; text: string}> = ({x1, y1, x2, y2, p, text}) => {
  // 先横着走，再拐下去：不会碰到标题
  const d = `M ${x1} ${y1} C ${x2} ${y1}, ${x2} ${y1}, ${x2} ${y2}`;
  const len = Math.abs(x2 - x1) + Math.abs(y2 - y1) + 40;
  const mx = x1 + (x2 - x1) * 0.42;
  const my = y1;
  return (
    <>
      <svg width={CARD.w} height={CARD.h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <defs>
          <marker id="ra-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={C.red} />
          </marker>
        </defs>
        <path d={d} fill="none" stroke={C.red} strokeWidth={5} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} markerEnd={p > 0.95 ? 'url(#ra-head)' : undefined} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: mx,
          top: my,
          transform: `translate(-50%, -50%) scale(${Math.min(1, p * 1.4)})`,
          padding: '10px 26px',
          borderRadius: 999,
          background: C.red,
          color: C.cream,
          fontFamily: F.display,
          fontSize: 40,
          whiteSpace: 'nowrap',
          boxShadow: `0 12px 30px ${rgba(C.red, 0.4)}`,
        }}
      >
        {tight(text)}
      </div>
    </>
  );
};

export const LineChart: React.FC<
  Common & {
    points: Pt[];
    drawAt?: number;
    drawDur?: number;
    band?: {at: number; from: number; to: number; label: string; color?: string};
    pins?: {at: number; i: number; label: string; color?: string}[];
    color?: string;
  }
> = (props) => {
  const {points, drawAt = 0.6, drawDur = 2, band, pins = [], color = C.red, enterAt = 0, max: maxIn} = props;
  const t = useSec();
  const {fps} = useVideoConfig();
  const enter = springAt(t, enterAt, fps, SPR.soft);
  const max = maxIn ?? Math.ceil((Math.max(...points.map((p) => p.v)) * 1.15) / 10) * 10;
  const xs = points.map((_, i) => CARD.padL + 30 + ((PW - 60) * i) / Math.max(1, points.length - 1));
  const ys = points.map((p) => CARD.padT + PH - (p.v / max) * PH);
  const dp = prog(t, drawAt, drawDur, E.inOut);
  const path = xs.map((x, i) => `${i ? 'L' : 'M'} ${x} ${ys[i]}`).join(' ');
  const area = `${path} L ${xs[xs.length - 1]} ${CARD.padT + PH} L ${xs[0]} ${CARD.padT + PH} Z`;
  const len = xs.reduce((a, x, i) => (i ? a + Math.hypot(x - xs[i - 1], ys[i] - ys[i - 1]) : 0), 0);
  const clipX = xs[0] + (xs[xs.length - 1] - xs[0]) * dp;
  const bp = band ? prog(t, band.at, 0.6) : 0;
  return (
    <Frame {...props} enter={enter}>
      <Grid max={max} />
      {band && bp > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: xs[band.from],
            width: (xs[band.to] - xs[band.from]) * bp,
            top: CARD.padT - 10,
            height: PH + 10,
            background: rgba(band.color ?? C.yellow, 0.22),
            borderLeft: `3px dashed ${rgba(band.color ?? C.yellow, 0.9)}`,
            borderRight: bp > 0.98 ? `3px dashed ${rgba(band.color ?? C.yellow, 0.9)}` : undefined,
          }}
        >
          <div style={{position: 'absolute', left: 12, top: 10, fontFamily: F.body, fontWeight: 800, fontSize: 24, color: C.ink, whiteSpace: 'nowrap', opacity: bp}}>{band.label}</div>
        </div>
      ) : null}
      <svg width={CARD.w} height={CARD.h} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <linearGradient id="lc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <clipPath id="lc-clip">
            <rect x={0} y={0} width={clipX} height={CARD.h} />
          </clipPath>
        </defs>
        <path d={area} fill="url(#lc-area)" clipPath="url(#lc-clip)" />
        <path d={path} fill="none" stroke={color} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - dp)} />
      </svg>
      {points.map((p, i) => (
        <div key={i} style={{position: 'absolute', left: xs[i] - 60, width: 120, top: CARD.padT + PH + 18, textAlign: 'center', fontFamily: F.body, fontSize: 20, color: rgba(C.ink, 0.55)}}>
          {p.label}
        </div>
      ))}
      {pins.map((pin, k) => {
        const s = springAt(t, pin.at, fps, SPR.bouncy);
        if (s <= 0.001) return null;
        const pc = pin.color ?? C.ink;
        return (
          <React.Fragment key={k}>
            <div style={{position: 'absolute', left: xs[pin.i] - 12, top: ys[pin.i] - 12, width: 24, height: 24, borderRadius: 12, background: C.cream, border: `6px solid ${pc}`, transform: `scale(${s})`}} />
            <div
              style={{
                position: 'absolute',
                left: xs[pin.i],
                top: ys[pin.i] - 40,
                transform: `translate(-50%, -100%) scale(${s})`,
                transformOrigin: '50% 100%',
                padding: '8px 18px',
                borderRadius: 12,
                background: pc,
                color: C.cream,
                fontFamily: F.body,
                fontWeight: 800,
                fontSize: 24,
                whiteSpace: 'nowrap',
              }}
            >
              {pin.label}
            </div>
          </React.Fragment>
        );
      })}
    </Frame>
  );
};
