// CK27 设备框 · 写实版（2026-10-09 并入 Codex 版的长处）
// 写实笔记本 / 显示器斜放在聚光灯下，背后一个超大的灰色关键词；录屏或截图按屏幕透视贴在屏幕上，
// 讲到时界面“从屏幕里展开”铺成大画面（四个角从屏幕位置连续变到画面位置）。
// 竖版：设备放在中上部，展开后整宽铺在上半屏（宽 1000），背后大字按宽度缩。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, mix, prog, rgba, track, useSec} from '../core/time';
import {OBJ, tight} from '../core/materials';
import {mixQuad, Quad, quadMatrix} from '../core/quad';

// 屏幕四角（物件图原始像素，图宽 640）。按 public/claude-kit/objects 下的图量的。
const DEVICES = {
  laptop: {src: OBJ.laptop, w: 640, h: 586, screen: {tl: [199, 17], tr: [631, 44], bl: [186, 322], br: [613, 357]} as Quad},
  monitor: {src: OBJ.monitor, w: 640, h: 616, screen: {tl: [9, 51], tr: [627, 27], bl: [8, 423], br: [626, 455]} as Quad},
};

export const DeviceShow: React.FC<{
  device?: keyof typeof DEVICES;
  media: {kind: 'video' | 'image'; src: string; from?: number; native: {w: number; h: number}};
  bigWord?: string;
  kicker?: string;
  /** 展开后的标题 */
  openTitle?: string;
  enterAt?: number;
  expandAt?: number;
  /** 设备显示高度（px） */
  height?: number;
  cx?: number;
  cy?: number;
}> = ({device = 'laptop', media, bigWord, kicker, openTitle, enterAt = 0, expandAt = Infinity, height = 620, cx = W / 2, cy = 780}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const D = DEVICES[device];
  const k = height / D.h;
  const dw = D.w * k;
  const enter = prog(t, enterAt, 0.6);
  const float = Math.sin(t * 1.1) * 5 * (1 - prog(t, expandAt, 0.3));
  const ex = track(t, [{at: expandAt, v: 1}], 0.9, E.inOut, 0);
  const left = cx - dw / 2;
  const top = cy - height / 2 + (1 - enter) * 60 + float;
  // 屏幕四角 → 画面坐标
  const sq = (p: [number, number]): [number, number] => [left + p[0] * k, top + p[1] * k];
  const devQuad: Quad = {tl: sq(D.screen.tl as [number, number]), tr: sq(D.screen.tr as [number, number]), bl: sq(D.screen.bl as [number, number]), br: sq(D.screen.br as [number, number])};
  const fw = W - 80;
  const fh = (fw * media.native.h) / media.native.w;
  const fx = (W - fw) / 2;
  const fy = 520;
  const fullQuad: Quad = {tl: [fx, fy], tr: [fx + fw, fy], bl: [fx, fy + fh], br: [fx + fw, fy + fh]};
  const q = mixQuad(devQuad, fullQuad, ex);
  const MW = 1600;
  const MH = (MW * media.native.h) / media.native.w;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 35%, #26221D 0%, #0F0D0B 72%)', overflow: 'hidden'}}>
      {bigWord ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: cy - 230,
            textAlign: 'center',
            fontFamily: F.display,
            fontSize: Math.min(300, Math.floor((W - 40) / Math.max(1, (bigWord ?? '').length))),
            lineHeight: 1,
            whiteSpace: 'nowrap',
            backgroundImage: 'linear-gradient(180deg, #8C8780 0%, #4A4640 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            opacity: enter * (1 - ex) * 0.9,
            transform: `scale(${mix(1.08, 1, enter)})`,
          }}
        >
          {tight(bigWord)}
        </div>
      ) : null}
      {kicker ? <div style={{position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center', fontFamily: F.display, fontSize: 52, color: C.cream, opacity: enter * (1 - ex)}}>{tight(kicker)}</div> : null}
      {/* 聚光 */}
      <div style={{position: 'absolute', left: cx - 420, top: -60, width: 840, height: cy + 380, clipPath: 'polygon(40% 0, 60% 0, 100% 100%, 0 100%)', background: 'linear-gradient(180deg, rgba(255,225,150,0.30), rgba(255,215,130,0.05) 75%, transparent)', filter: 'blur(8px)', opacity: enter * (1 - ex)}} />
      <div style={{position: 'absolute', left: cx - 380, top: top + height - 40, width: 760, height: 90, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(0,0,0,0.6), transparent 70%)', opacity: enter * (1 - ex)}} />
      {/* 设备 */}
      <div style={{position: 'absolute', left, top, width: dw, height, opacity: enter * (1 - ex), transform: `scale(${1 - 0.08 * ex})`, transformOrigin: '50% 40%'}}>
        <Img src={staticFile(D.src)} style={{width: dw, height}} />
      </div>
      {/* 屏幕内容（贴透视） */}
      <div style={{position: 'absolute', left: 0, top: 0, width: MW, height: MH, transformOrigin: '0 0', transform: quadMatrix(MW, MH, q), opacity: enter, borderRadius: 10 * ex, overflow: 'hidden', boxShadow: ex > 0.05 ? `0 40px 100px rgba(0,0,0,${0.6 * ex})` : undefined}}>
        {media.kind === 'video' ? (
          <OffthreadVideo src={staticFile(media.src)} trimBefore={Math.round((media.from ?? 0) * fps)} muted style={{width: MW, height: MH}} />
        ) : (
          <Img src={staticFile(media.src)} style={{width: MW, height: MH}} />
        )}
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(120deg, rgba(255,255,255,0.12), transparent 40%)', opacity: 1 - ex}} />
      </div>
      {openTitle ? <div style={{position: 'absolute', left: 0, right: 0, top: 420, textAlign: 'center', fontFamily: F.display, fontSize: 48, color: C.cream, opacity: prog(t, expandAt + 0.5, 0.4)}}>{tight(openTitle)}</div> : null}
    </AbsoluteFill>
  );
};
