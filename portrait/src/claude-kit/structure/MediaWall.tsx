// CK35 媒体墙走廊（2026-10-09 并入 Codex 版的长处）
// 暗场空间里两侧悬着一墙截图 / 录屏卡片，镜头往里穿行，每到一站停在一张卡前、它的名字亮起；
// 最后落到一台写实显示器上，屏幕里播放要讲的那段录屏。适合“这期用到的东西 / 我试过的这些工具”目录式开场。
// 竖版：卡宽 620、两侧墙往中间收，卡片和显示器都放在画面中上部。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, prog, rgba, track, useSec} from '../core/time';
import {Backdrop} from '../core/backdrop';
import {CamKey, Place, Stage3D, useCam} from '../core/camera';
import {OBJ, tight} from '../core/materials';
import {QPt, quadMatrix} from '../core/quad';

export type WallItem = {id: string; src: string; native: {w: number; h: number}; label: string; side: 'L' | 'R'; y?: number};

const CARD_W = 620;
const MID_Y = 860; // 卡片 / 显示器中心 y
const STEP = 700; // 相邻两张卡的纵深间距
const MON = {w: 640, h: 616, screen: {tl: [9, 51], tr: [627, 27], bl: [8, 423], br: [626, 455]} as const};

export const MediaWall: React.FC<{
  items: WallItem[];
  /** 依次停靠的卡片（id），每站停留时间由 at 决定 */
  stops: {at: number; id: string}[];
  /** 最后落到显示器 */
  final?: {at: number; video: string; from?: number; native: {w: number; h: number}; label: string};
  title?: string;
}> = ({items, stops, final, title}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const pos = items.map((it, i) => {
    const h = (CARD_W * it.native.h) / it.native.w;
    const z = -400 - i * STEP;
    const x = it.side === 'L' ? W / 2 - 380 - CARD_W / 2 : W / 2 + 380 - CARD_W / 2;
    const y = MID_Y - h / 2 + (it.y ?? 0);
    return {it, h, z, x, y};
  });
  const monZ = -400 - items.length * STEP - 300;
  const monH = 760;
  const monW = (MON.w * monH) / MON.h;
  const keys: CamKey[] = [{at: 0, x: W / 2, y: MID_Y, z: 0, ry: 0}];
  stops.forEach((s) => {
    const p = pos.find((q) => q.it.id === s.id);
    if (!p) return;
    keys.push({at: s.at, x: p.x + CARD_W / 2, y: p.y + p.h / 2 - 20, z: -p.z - 330, ry: 0});
  });
  if (final) keys.push({at: final.at, x: W / 2, y: MID_Y, z: -monZ - 470, ry: 0});
  const cam = useCam(keys, 1.3);
  const cur = stops.filter((s) => s.at <= t).pop();
  const finalP = final ? prog(t, final.at + 0.4, 0.5) : 0;
  return (
    <AbsoluteFill>
      <Backdrop kind="stars" />
      <Stage3D cam={cam} perspective={1500} drift={0.5}>
        {pos.map(({it, h, z, x, y}) => {
          // 镜头已经穿过 / 快要穿过的卡片淡出，避免糊在镜头前
          const depth = z + cam.z;
          const fade = Math.max(0, Math.min(1, (-60 - depth) / 220));
          if (fade <= 0.001) return null;
          const on = cur?.id === it.id ? track(t, [{at: cur.at + 0.5, v: 1}], 0.4, E.out, 0) : 0;
          return (
            <Place key={it.id} x={x} y={y} w={CARD_W} h={h} z={z} ry={it.side === 'L' ? 28 : -28} opacity={fade}>
              <div style={{width: CARD_W, height: h, borderRadius: 12, overflow: 'hidden', boxShadow: `0 30px 80px rgba(0,0,0,0.7), 0 0 0 ${1.5 + 3 * on}px ${on > 0.01 ? rgba(C.yellow, 0.9) : 'rgba(255,255,255,0.18)'}`}}>
                <Img src={staticFile(it.src)} style={{width: CARD_W, height: h, display: 'block'}} />
              </div>
              <div style={{position: 'absolute', left: 0, top: h + 16, padding: '6px 16px', borderRadius: 10, background: on > 0.5 ? C.yellow : 'rgba(16,14,12,0.85)', color: on > 0.5 ? C.ink : rgba(C.cream, 0.8), fontFamily: F.display, fontSize: 30, whiteSpace: 'nowrap'}}>{tight(it.label)}</div>
            </Place>
          );
        })}
        {final ? (
          <Place x={W / 2 - monW / 2} y={MID_Y - monH / 2} w={monW} h={monH} z={monZ}>
            <Img src={staticFile(OBJ.monitor)} style={{width: monW, height: monH}} />
            {(() => {
              const k = monH / MON.h;
              const s = MON.screen;
              const sc = (p: readonly number[]): QPt => [p[0] * k, p[1] * k];
              const q = {tl: sc(s.tl), tr: sc(s.tr), bl: sc(s.bl), br: sc(s.br)};
              const MW = 1280;
              const MH = (MW * final.native.h) / final.native.w;
              return (
                <div style={{position: 'absolute', left: 0, top: 0, width: MW, height: MH, transformOrigin: '0 0', transform: quadMatrix(MW, MH, q)}}>
                  <OffthreadVideo src={staticFile(final.video)} trimBefore={Math.round((final.from ?? 0) * fps)} muted style={{width: MW, height: MH}} />
                </div>
              );
            })()}
          </Place>
        ) : null}
      </Stage3D>
      {title ? <div style={{position: 'absolute', left: 60, right: 60, top: 200, textAlign: 'center', fontFamily: F.display, fontSize: 56, color: C.cream, opacity: 1 - finalP}}>{tight(title)}</div> : null}
      {final ? <div style={{position: 'absolute', left: 0, right: 0, top: 260, textAlign: 'center', fontFamily: F.display, fontSize: 52, color: C.cream, opacity: finalP}}>{tight(final.label)}</div> : null}
    </AbsoluteFill>
  );
};
