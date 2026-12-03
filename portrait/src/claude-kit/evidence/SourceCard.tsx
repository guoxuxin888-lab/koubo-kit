// CK26 截图证据卡：一张截图（新闻页 / 推文 / 网页 / 聊天记录）斜放在暗场，
// 镜头推到要看的那块；高亮框“一帧出现”（实测 V11/V15），旁边弹出数字卡（带连接线），底部压译文 / 批注条。
// 坐标都用截图原始像素。
// 竖版：截图整宽放在字幕上方（中心 y 800），数字卡放在高亮处正下方，批注条压在字幕上方；来源小字在平台顶栏下。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, H, W} from '../core/tokens';

const CY = 800; // 截图中心 y（竖版：字幕上方）
import {E, mix, prog, rgba, track, useSec} from '../core/time';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {tight, fitSize} from '../core/materials';

export type Box = {x: number; y: number; w: number; h: number};

export const SourceCard: React.FC<{
  src: string;
  native: {w: number; h: number};
  /** 来源说明（左上小字），必须写清出处 */
  source: string;
  /** 镜头：region 为空 = 看整张 */
  focus: {at: number; region?: Box}[];
  highlights?: (Box & {at: number; color?: string})[];
  callouts?: {at: number; anchor: {x: number; y: number}; title: string; value: string; side?: 'L' | 'R'}[];
  strip?: {at: number; until?: number; label: string; text: string};
  backdrop?: BackdropKind;
  enterAt?: number;
  /** 来源说明放哪：左上（默认）或左下（左上有章节签时） */
  sourceCorner?: 'tl' | 'bl';
}> = ({src, native, source, focus, highlights = [], callouts = [], strip, backdrop = 'grid', enterAt = 0, sourceCorner = 'tl'}) => {
  const t = useSec();
  // 整张截图按宽 960 放在画面里
  const base = Math.min(960 / native.w, 1000 / native.h);
  const geo = focus.map((f) => {
    if (!f.region) return {cx: native.w / 2, cy: native.h / 2, k: 1};
    const r = f.region;
    const k = Math.min(3, Math.max(1, Math.min((W * 0.88) / (r.w * base), 640 / (r.h * base))));
    return {cx: r.x + r.w / 2, cy: r.y + r.h / 2, k};
  });
  const tr = (f: 'cx' | 'cy' | 'k') => track(t, focus.map((x, i) => ({at: x.at, v: geo[i][f]})), 0.9, E.inOut, geo[0][f]);
  const cx = tr('cx');
  const cy = tr('cy');
  const k = tr('k');
  const tilt = track(t, focus.map((x) => ({at: x.at, v: x.region ? 0.35 : 1})), 0.9, E.inOut, 1);
  const enter = prog(t, enterAt, 0.6);
  // 截图坐标 → 屏幕坐标
  const sx = (x: number) => W / 2 + (x - cx) * base * k;
  const sy = (y: number) => CY + (y - cy) * base * k;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <AbsoluteFill style={{perspective: 2000}}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: H,
            transformOrigin: `50% ${CY}px`,
            transform: `rotateY(${-6 * tilt}deg) rotateX(${5 * tilt}deg) scale(${mix(0.92, 1, enter)})`,
            opacity: enter,
            filter: enter < 1 ? `blur(${(1 - enter) * 8}px)` : undefined,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: W / 2 - cx * base * k,
              top: CY - cy * base * k,
              width: native.w * base * k,
              height: native.h * base * k,
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 40px 100px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(255,255,255,0.15)',
            }}
          >
            <Img src={staticFile(src)} style={{width: '100%', height: '100%', display: 'block'}} />
          </div>
          {highlights.map((h, i) =>
            t >= h.at ? (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: sx(h.x) - 6,
                  top: sy(h.y) - 6,
                  width: h.w * base * k + 12,
                  height: h.h * base * k + 12,
                  borderRadius: 8,
                  border: `4px solid ${h.color ?? C.red}`,
                  background: rgba(h.color ?? C.yellow, 0.12),
                  boxShadow: `0 0 24px ${rgba(h.color ?? C.red, 0.45)}`,
                }}
              />
            ) : null,
          )}
        </div>
      </AbsoluteFill>
      {/* 数字卡：屏幕空间，连接线指回截图上的锚点 */}
      {callouts.map((c, i) => {
        if (t < c.at) return null;
        const p = prog(t, c.at, 0.3);
        const ax = sx(c.anchor.x);
        const ay = sy(c.anchor.y);
        const right = (c.side ?? 'R') === 'R';
        const bx = Math.max(60, Math.min(W - 420, right ? ax - 60 : ax - 300));
        const by = Math.min(1160, ay + 110);
        return (
          <React.Fragment key={i}>
            <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
              <circle cx={ax} cy={ay} r={9} fill={C.yellow} />
              <path d={`M ${ax} ${ay} L ${ax} ${by}`} stroke={C.yellow} strokeWidth={3} fill="none" opacity={p} />
            </svg>
            <div
              style={{
                position: 'absolute',
                left: bx,
                top: by,
                width: 360,
                padding: '18px 24px',
                borderRadius: 16,
                background: `linear-gradient(180deg, ${C.cream}, ${C.paper})`,
                boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
                opacity: p,
                filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined,
                transform: 'rotate(-2deg)',
              }}
            >
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 22, color: rgba(C.ink, 0.6)}}>{c.title}</div>
              <div style={{marginTop: 6, fontFamily: F.display, fontSize: fitSize(c.value, 310, 56, 30), lineHeight: 1.05, color: C.ink, whiteSpace: 'nowrap'}}>{tight(c.value)}</div>
            </div>
          </React.Fragment>
        );
      })}
      <div style={{position: 'absolute', left: 60, ...(sourceCorner === 'tl' ? {top: 176} : {top: 1250}), maxWidth: W - 120, padding: '8px 16px', borderRadius: 8, background: 'rgba(16,14,12,0.75)', fontFamily: F.body, fontSize: 22, color: rgba(C.cream, 0.75), opacity: enter}}>
        来源：{source}
      </div>
      {strip
        ? (() => {
            const p = prog(t, strip.at, 0.5);
            const o = strip.until ? prog(t, strip.until, 0.3, E.in) : 0;
            if (p <= 0 || o >= 1) return null;
            return (
              <div style={{position: 'absolute', left: 60, right: 60, top: 1150, display: 'flex', justifyContent: 'center', opacity: 1 - o}}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 20,
                    maxWidth: 960,
                    padding: '18px 34px',
                    borderRadius: 14,
                    background: 'rgba(60,58,54,0.9)',
                    backdropFilter: 'blur(8px)',
                    clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
                    boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
                  }}
                >
                  <span style={{flex: 'none', padding: '4px 12px', borderRadius: 8, background: C.yellow, color: C.ink, fontFamily: F.body, fontWeight: 800, fontSize: 22}}>{strip.label}</span>
                  <span style={{fontFamily: F.display, fontSize: 40, lineHeight: 1.3, color: C.cream}}>{tight(strip.text)}</span>
                </div>
              </div>
            );
          })()
        : null}
    </AbsoluteFill>
  );
};
