// CK27 设备框：一台通用手机（不带品牌）斜放，屏幕里放录屏 / 截图（可裁切某一块），
// 旁边的功能胶囊按口播依次亮起（参考 V02 手机里的图表、V17 手机 + 功能胶囊、V12 操作录屏）。
// 竖版：手机放左边（x 60），胶囊竖排在右边（宽 470）。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {mix, prog, rgba, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Icon, IconName, fitSize, tight} from '../core/materials';

export type Pill = {id: string; zh: string; en?: string; icon?: IconName; color?: string};

const PH = {w: 430, h: 880, r: 64, bezel: 16};

export const DeviceFrame: React.FC<{
  media: {kind: 'video' | 'image'; src: string; from?: number; native: {w: number; h: number}; crop?: {x: number; y: number; w: number; h: number}};
  pills?: Pill[];
  cues?: Cue[];
  label?: {zh: string; en?: string};
  enterAt?: number;
  x?: number;
  y?: number;
  backdrop?: BackdropKind;
}> = ({media, pills = [], cues = [], label, enterAt = 0, x = 60, y = 330, backdrop = 'binary'}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const snap = useCues(
    cues,
    pills.map((p) => p.id),
  );
  const enter = prog(t, enterAt, 0.6);
  const sw = PH.w - PH.bezel * 2;
  const sh = PH.h - PH.bezel * 2;
  const crop = media.crop ?? {x: 0, y: 0, w: media.native.w, h: media.native.h};
  const k = Math.max(sw / crop.w, sh / crop.h);
  const mw = media.native.w * k;
  const mh = media.native.h * k;
  const mx = -crop.x * k + (sw - crop.w * k) / 2;
  const my = -crop.y * k + (sh - crop.h * k) / 2;
  const float = Math.sin(t * 1.3) * 6;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y + float,
          width: PH.w,
          height: PH.h,
          perspective: 1600,
          opacity: enter,
          filter: enter < 1 ? `blur(${(1 - enter) * 10}px)` : undefined,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: PH.r,
            background: 'linear-gradient(150deg, #3A3733 0%, #1A1816 55%, #2C2926 100%)',
            boxShadow: '0 60px 120px rgba(0,0,0,0.65), inset 0 0 0 2px rgba(255,255,255,0.12)',
            transform: `rotateY(${mix(22, 10, enter)}deg) rotateX(4deg) rotateZ(-2deg) translateY(${(1 - enter) * 80}px)`,
            padding: PH.bezel,
            boxSizing: 'border-box',
          }}
        >
          <div style={{position: 'relative', width: sw, height: sh, borderRadius: PH.r - PH.bezel, overflow: 'hidden', background: '#000'}}>
            <div style={{position: 'absolute', left: mx, top: my, width: mw, height: mh}}>
              {media.kind === 'video' ? (
                <OffthreadVideo src={staticFile(media.src)} trimBefore={Math.round((media.from ?? 0) * fps)} muted style={{width: '100%', height: '100%'}} />
              ) : (
                <Img src={staticFile(media.src)} style={{width: '100%', height: '100%'}} />
              )}
            </div>
            {/* 刘海 + 玻璃反光 */}
            <div style={{position: 'absolute', left: sw / 2 - 60, top: 14, width: 120, height: 32, borderRadius: 16, background: '#000'}} />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,0.14) 0%, transparent 35%)', pointerEvents: 'none'}} />
          </div>
        </div>
        {label ? (
          <div style={{position: 'absolute', left: 30, top: -66, padding: '8px 20px', borderRadius: 12, background: C.teal, color: C.cream, fontFamily: F.display, fontSize: 30, whiteSpace: 'nowrap', opacity: prog(t, enterAt + 0.3, 0.4)}}>
            {tight(label.zh)}
            {label.en ? <span style={{marginLeft: 10, fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.18em', opacity: 0.7}}>{label.en.toUpperCase()}</span> : null}
          </div>
        ) : null}
      </div>
      {/* 胶囊 */}
      <div style={{position: 'absolute', left: x + PH.w + 40, top: y + 160}}>
        {pills.map((p, i) => {
          const s = snap(p.id);
          if (s.vis < 0.001) return null;
          const c = p.color ?? C.yellow;
          return (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                marginBottom: 30,
                padding: '20px 30px',
                width: 470,
                boxSizing: 'border-box',
                borderRadius: 20,
                background: s.foc > 0.5 ? `linear-gradient(90deg, ${rgba(c, 0.95)}, ${rgba(c, 0.75)})` : 'rgba(24,22,19,0.88)',
                border: `2px solid ${rgba(c, 0.35 + 0.6 * Math.max(s.foc, s.mark))}`,
                boxShadow: s.foc > 0.01 ? `0 0 ${40 * s.foc}px ${rgba(c, 0.45)}` : '0 14px 34px rgba(0,0,0,0.4)',
                opacity: s.vis * (1 - 0.5 * s.dim),
                transform: `translateX(${(1 - s.vis) * -40}px) translateY(${(1 - s.vis) * 20}px)`,
                filter: s.vis < 1 ? `blur(${(1 - s.vis) * 6}px)` : undefined,
              }}
            >
              <div style={{width: 58, height: 58, borderRadius: 16, flex: 'none', background: s.foc > 0.5 ? rgba(C.ink, 0.85) : rgba(c, 0.18), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name={s.mark > 0.5 ? 'check' : p.icon ?? 'spark'} size={32} color={s.foc > 0.5 ? c : C.cream} stroke={2.6} />
              </div>
              <div>
                <div style={{fontFamily: F.display, fontSize: fitSize(p.zh, 330, 40, 24), color: s.foc > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{tight(p.zh)}</div>
                {p.en ? <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 13, letterSpacing: '0.2em', color: s.foc > 0.5 ? rgba(C.ink, 0.6) : rgba(C.cream, 0.5)}}>{p.en.toUpperCase()}</div> : null}
              </div>
            </div>
          );
        })}
        {/* 连接线：从手机屏幕边缘连到每个胶囊 */}
        <svg width={40} height={pills.length * 130} style={{position: 'absolute', left: -40, top: 0, overflow: 'visible'}}>
          {pills.map((p, i) => {
            const s = snap(p.id);
            return s.vis > 0.01 ? (
              <path key={p.id} d={`M 0 200 C 22 200, 18 ${i * 130 + 50}, 40 ${i * 130 + 50}`} stroke={rgba(C.cream, 0.35 * s.vis)} strokeWidth={2} strokeDasharray="6 8" fill="none" />
            ) : null;
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
