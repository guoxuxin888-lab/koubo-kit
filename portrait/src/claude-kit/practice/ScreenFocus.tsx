// CK20 录屏聚焦：录屏放进一个窗口，斜放在暗场里；镜头推到要看的区域，区域外压暗，
// 区域框上贴步骤签；可以在某一步冻结画面（录屏在滚、但要讲的那一屏需要停住时）。
// 区域坐标用录屏原始像素；默认1920×1080，可同时传native/maxSize保留其他原生比例。
import React from 'react';
import {AbsoluteFill, Freeze, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, mix, prog, rgba, track, useSec} from '../core/time';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Icon, tight} from '../core/materials';

export type Region = {x: number; y: number; w: number; h: number};
export type ScreenShot = {
  at: number;
  /** 录屏从第几秒开始 */
  from: number;
  /** false = 冻结在 from 这一帧 */
  play?: boolean;
  /** 聚焦区域；不写 = 看整屏 */
  region?: Region;
  label?: string;
  /** 区域旁的说明（大字） */
  note?: string;
};

// 竖版：录屏窗口整宽（1000），放在上半屏（中心 y 800）；推近时区域也落在 y 800
const WIN = {w: 1000, h: 563 + 44};
const SCALE = 1000 / 1920;
const CYS = 800;

export const ScreenFocus: React.FC<{
  src: string;
  /** 原生像素尺寸；与maxSize同时提供时启用按比例窗口 */
  native?: {w: number; h: number};
  /** 原生视频内容最大尺寸（不含44px窗口栏）；与native同时提供 */
  maxSize?: {w: number; h: number};
  shots: ScreenShot[];
  dur: number;
  title?: string;
  backdrop?: BackdropKind;
  /** 窗口暗色主题（录屏本身是暗色界面时） */
  dark?: boolean;
}> = ({src, native, maxSize, shots, dur, title, backdrop = 'grid', dark = false}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  // 未完整指定新几何时沿用旧WIN/SCALE与1920×1080，保持已交付默认画面。
  const customGeometry = native !== undefined && maxSize !== undefined;
  const sourceNative = customGeometry ? native : {w: 1920, h: 1080};
  const scale = customGeometry ? Math.min(maxSize.w / native.w, maxSize.h / native.h) : SCALE;
  const win = customGeometry ? {w: native.w * scale, h: native.h * scale + 44} : WIN;
  // 机位：整屏 = 窗口居中略斜；区域 = 推到区域中心，区域宽占画面约 62%
  const winX = (W - win.w) / 2;
  const winY = CYS - win.h / 2;
  const geo = shots.map((s) => {
    if (!s.region) return {cx: W / 2, cy: CYS, k: 1, ry: -7, rx: 5};
    const r = s.region;
    const cx = winX + (r.x + r.w / 2) * scale;
    const cy = winY + 44 + (r.y + r.h / 2) * scale;
    const k = Math.min(2.8, Math.max(1.05, Math.min((W * 0.9) / (r.w * scale), 700 / (r.h * scale))));
    return {cx, cy, k, ry: -4, rx: 3};
  });
  const tr = (f: 'cx' | 'cy' | 'k' | 'ry' | 'rx') => track(t, shots.map((s, i) => ({at: s.at, v: geo[i][f]})), 0.9, E.inOut, geo[0][f]);
  const cx = tr('cx');
  const cy = tr('cy');
  const k = tr('k');
  const ry = tr('ry');
  const rx = tr('rx');
  const enter = prog(t, 0, 0.8);
  // 当前区域（框随机位插值）
  const regKeys = (f: keyof Region) => shots.map((s) => ({at: s.at, v: s.region ? s.region[f] : f === 'w' ? sourceNative.w : f === 'h' ? sourceNative.h : 0}));
  const rX = track(t, regKeys('x'), 0.9, E.inOut);
  const rY = track(t, regKeys('y'), 0.9, E.inOut);
  const rW = track(t, regKeys('w'), 0.9, E.inOut);
  const rH = track(t, regKeys('h'), 0.9, E.inOut);
  const focusOn = track(t, shots.map((s) => ({at: s.at, v: s.region ? 1 : 0})), 0.6, E.out, 0);
  let cur = 0;
  shots.forEach((s, i) => {
    if (t >= s.at) cur = i;
  });
  const shot = shots[cur];
  const labelP = prog(t, shot.at + 0.5, 0.4);
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <AbsoluteFill style={{perspective: 2200}}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: H,
            transformOrigin: `${cx}px ${cy}px`,
            transform: `translate(${W / 2 - cx}px, ${CYS - cy}px) scale(${k * mix(0.9, 1, enter)}) rotateY(${ry}deg) rotateX(${rx}deg)`,
            opacity: enter,
          }}
        >
          {/* 窗口 */}
          <div
            style={{
              position: 'absolute',
              left: winX,
              top: winY,
              width: win.w,
              height: win.h,
              borderRadius: 18,
              overflow: 'hidden',
              background: dark ? '#1E1E1E' : '#FFFFFF',
              boxShadow: '0 50px 120px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(255,255,255,0.12)',
            }}
          >
            <div style={{height: 44, background: dark ? '#2A2A2A' : '#ECE7DF', display: 'flex', alignItems: 'center', gap: 9, padding: '0 18px'}}>
              {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
                <div key={c} style={{width: 14, height: 14, borderRadius: 7, background: c}} />
              ))}
              {title ? <div style={{marginLeft: 16, fontFamily: F.body, fontSize: 18, fontWeight: 700, color: dark ? rgba(C.cream, 0.6) : rgba(C.ink, 0.55)}}>{title}</div> : null}
            </div>
            <div style={{position: 'relative', width: win.w, height: win.h - 44}}>
              {shots.map((s, i) => {
                const start = Math.round(s.at * fps);
                const end = Math.round((shots[i + 1]?.at ?? dur) * fps);
                const video = <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(s.from * fps)} muted style={customGeometry ? {width: sourceNative.w * scale, height: sourceNative.h * scale} : {width: '100%', height: '100%'}} />;
                return (
                  <Sequence key={i} from={start} durationInFrames={Math.max(1, end - start)} layout="none">
                    <div style={{position: 'absolute', inset: 0}}>{s.play === false ? <Freeze frame={0}>{video}</Freeze> : video}</div>
                  </Sequence>
                );
              })}
              {/* 区域外压暗 + 区域框 */}
              {focusOn > 0.01 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: rX * scale - 10,
                    top: rY * scale - 10,
                    width: rW * scale + 20,
                    height: rH * scale + 20,
                    borderRadius: 12,
                    border: `${3 / k + 1}px solid ${rgba(C.yellow, focusOn)}`,
                    boxShadow: `0 0 0 4000px rgba(10,9,8,${0.58 * focusOn}), 0 0 ${30 / k}px ${rgba(C.yellow, 0.5 * focusOn)}`,
                  }}
                />
              ) : null}
            </div>
          </div>
        </div>
      </AbsoluteFill>
      {/* 步骤签：屏幕空间，不跟镜头缩放 */}
      {shot.label ? (
        <div style={{position: 'absolute', left: 64, top: 200, opacity: labelP, transform: `translateX(${(1 - labelP) * -30}px)`, display: 'flex', alignItems: 'center', gap: 14}}>
          <div style={{width: 54, height: 54, borderRadius: 14, background: C.yellow, color: C.ink, fontFamily: F.display, fontSize: 32, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{cur + 1}</div>
          <div style={{padding: '10px 22px', borderRadius: 12, background: 'rgba(16,14,12,0.86)', border: `1.5px solid ${rgba(C.yellow, 0.5)}`, fontFamily: F.display, fontSize: 36, color: C.cream, whiteSpace: 'nowrap'}}>{tight(shot.label)}</div>
        </div>
      ) : null}
      {shot.note ? (
        <div
          style={{
            position: 'absolute',
            left: 60,
            right: 60,
            top: 1150,
            opacity: prog(t, shot.at + 0.8, 0.4),
            transform: `translateY(${(1 - prog(t, shot.at + 0.8, 0.4)) * 20}px)`,
            padding: '20px 28px',
            borderRadius: 16,
            background: C.red,
            color: C.cream,
            fontFamily: F.display,
            fontSize: 40,
            lineHeight: 1.25,
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
            display: 'flex',
            gap: 14,
            alignItems: 'center',
          }}
        >
          <Icon name="warn" size={40} stroke={2.6} />
          <span>{tight(shot.note)}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** 结果对比：两段录屏并排，左“之前”右“之后”，讲到哪边哪边推前。 */
export const ResultSplit: React.FC<{
  /** crop：只看录屏的这一块（原始像素），放大铺满卡片 */
  before: {src: string; from: number; label: string; dark?: boolean; crop?: Region};
  after: {src: string; from: number; label: string; dark?: boolean; crop?: Region};
  /** 'L' | 'R' | null 的聚焦时间点 */
  focus: {at: number; side: 'L' | 'R' | null}[];
  backdrop?: BackdropKind;
}> = ({before, after, focus, backdrop = 'grid'}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const fl = track(t, focus.map((f) => ({at: f.at, v: f.side === 'L' ? 1 : 0})), 0.6, E.inOut, 0);
  const fr = track(t, focus.map((f) => ({at: f.at, v: f.side === 'R' ? 1 : 0})), 0.6, E.inOut, 0);
  const enter = prog(t, 0, 0.8);
  const Card: React.FC<{s: typeof before; side: 'L' | 'R'; f: number; other: number}> = ({s, side, f, other}) => {
    // 竖版：之前在上、之后在下
    const w = 860;
    const h = 500;
    const x = (W - w) / 2;
    const crop = s.crop ?? {x: 0, y: 0, w: 1920, h: 1080};
    const k = Math.max(w / crop.w, (h - 40) / crop.h);
    const vx = -crop.x * k + (w - crop.w * k) / 2;
    const vy = -crop.y * k + (h - 40 - crop.h * k) / 2;
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: side === 'L' ? 290 : 880,
          width: w,
          height: h,
          transformOrigin: side === 'L' ? '50% 100%' : '50% 0%',
          transform: `perspective(1800px) rotateX(${(side === 'L' ? -10 : 10) * (1 - f)}deg) scale(${1 + 0.1 * f - 0.06 * other}) translateY(${(1 - enter) * 60}px)`,
          opacity: enter * (1 - 0.45 * other),
          zIndex: f > other ? 2 : 1,
        }}
      >
        <div style={{position: 'absolute', left: 0, top: -64, display: 'flex', alignItems: 'center', gap: 12}}>
          <div style={{padding: '8px 20px', borderRadius: 10, background: side === 'L' ? C.red : C.teal, color: C.cream, fontFamily: F.display, fontSize: 34}}>{tight(s.label)}</div>
        </div>
        <div style={{position: 'relative', width: w, height: h, borderRadius: 16, overflow: 'hidden', background: s.dark ? '#1E1E1E' : '#fff', boxShadow: `0 40px 90px rgba(0,0,0,0.55), 0 0 0 ${2 + 2 * f}px ${rgba(side === 'L' ? C.red : C.teal, 0.3 + 0.6 * f)}`}}>
          <div style={{height: 40, background: s.dark ? '#2A2A2A' : '#ECE7DF', display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px'}}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
              <div key={c} style={{width: 12, height: 12, borderRadius: 6, background: c}} />
            ))}
          </div>
          <div style={{position: 'relative', width: w, height: h - 40, overflow: 'hidden'}}>
            <OffthreadVideo src={staticFile(s.src)} trimBefore={Math.round(s.from * fps)} muted style={{position: 'absolute', left: vx, top: vy, width: 1920 * k, height: 1080 * k}} />
          </div>
        </div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <Card s={before} side="L" f={fl} other={fr} />
      <Card s={after} side="R" f={fr} other={fl} />
      <div style={{position: 'absolute', left: W - 150, top: 795, width: 80, height: 80, borderRadius: 40, background: C.yellow, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: enter, zIndex: 3, boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>
        <Icon name="down" size={44} color={C.ink} stroke={3} />
      </div>
    </AbsoluteFill>
  );
};
