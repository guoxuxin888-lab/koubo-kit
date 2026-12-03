// CK42 物件飞进容器（2026-10-18 拆《Agent + Remotion》参考片 1:14–1:17）
// 一个容器（文件夹 / 工具箱）放在画面中下方；要收进去的东西一件件在它上方弹出来，排成一道弧，每件拉一条虚线箭头指向容器口；
// 讲到“全放进去”时依次沿弧线飞进去，进口时缩小消失，容器每吃进一件就弹一下；全部收完容器亮一下。
// 用在：“资料全放一个地方”“这些活全交给我们”“一个工具箱装下所有技能”。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {clamp01, E, mix, prog, rgba, useSec} from '../core/time';
import {Bi} from '../core/materials';
import {Backdrop} from '../core/backdrop';

export type CollectItem = {
  id: string;
  /** public 路径（写实物件用 OBJ.xxx） */
  src: string;
  /** 弹出来的时刻 */
  at: number;
  /** 显示高度，默认 150 */
  size?: number;
  /** 自定义位置（画面坐标，中心）；不给就自动排成弧 */
  x?: number;
  y?: number;
  /** 物件下方的小字 */
  label?: string;
};

export type CollectIntoProps = {
  container: {src: string; x?: number; y?: number; h?: number; /** 容器口相对容器中心的位置（像素） */ mouth?: [number, number]};
  items: CollectItem[];
  /** 开始往里收；每件间隔 stagger 秒 */
  collectAt?: number;
  stagger?: number;
  /** 一件飞多久（秒，不乘 PACE：要看得清飞进去） */
  flight?: number;
  arrows?: boolean;
  title?: string;
  sub?: string;
  /** 背景：'stage' 暗场；或者一张图（public 路径） */
  bg?: 'stage' | string;
};

/** 每件飞进去的时刻（音效 / 画面对位用） */
export const collectTimes = (items: CollectItem[], collectAt: number, stagger = 0.16, flight = 0.62) =>
  items.map((_, i) => ({start: collectAt + i * stagger, land: collectAt + i * stagger + flight}));

export const CollectInto: React.FC<CollectIntoProps> = ({container, items, collectAt, stagger = 0.16, flight = 0.62, arrows = true, title, sub, bg = 'stage'}) => {
  const t = useSec();
  const cx = container.x ?? W / 2;
  const cy = container.y ?? 1080;
  const ch = container.h ?? 380;
  const mouth: [number, number] = [cx + (container.mouth?.[0] ?? 0), cy + (container.mouth?.[1] ?? -ch * 0.18)];
  const n = items.length;

  // 自动弧：在容器上方左右展开
  const pos = items.map((it, i) => {
    if (it.x != null && it.y != null) return [it.x, it.y] as [number, number];
    const a = n === 1 ? -Math.PI / 2 : mix(-Math.PI * 0.93, -Math.PI * 0.07, i / (n - 1));
    // 竖版：弧更高更窄
    return [cx + Math.cos(a) * 390, cy - 130 + Math.sin(a) * 560] as [number, number];
  });
  const times = collectAt != null ? collectTimes(items, collectAt, stagger, flight) : null;

  // 容器弹一下：每件落进去时
  const bump = times ? times.reduce((a, tm) => a + Math.max(0, Math.sin(Math.PI * clamp01((t - tm.land) / 0.22))) * 0.06, 0) : 0;
  const allIn = times ? prog(t, times[times.length - 1].land, 0.8) : 0;
  const cIn = prog(t, 0, 0.8, E.out);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {bg === 'stage' ? <Backdrop kind="stage" /> : <AbsoluteFill><Img src={staticFile(bg)} style={{width: W, height: H, objectFit: 'cover'}} /></AbsoluteFill>}
      {title ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 190, display: 'flex', justifyContent: 'center', opacity: prog(t, 0.1, 0.6)}}>
          <Bi zh={title} en={sub} size={60} align="center" />
        </div>
      ) : null}
      {/* 虚线箭头 */}
      {arrows ? (
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          {items.map((it, i) => {
            const [x, y] = pos[i];
            const show = prog(t, it.at + 0.15, 0.6);
            const gone = times ? prog(t, times[i].start - 0.1, 0.3, E.in) : 0;
            const a = show * (1 - gone);
            if (a <= 0.01) return null;
            const mx = (x + mouth[0]) / 2 + (x < mouth[0] ? -40 : 40);
            const my = (y + mouth[1]) / 2 - 60;
            const dx = mouth[0] - x;
            const dy = mouth[1] - y;
            const L = Math.hypot(dx, dy);
            const ux = dx / L;
            const uy = dy / L;
            const sx = x + ux * 95;
            const sy = y + uy * 95;
            const ex = mouth[0] - ux * 70;
            const ey = mouth[1] - uy * 70;
            return (
              <g key={it.id} opacity={a}>
                <path d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`} fill="none" stroke={rgba(C.cream, 0.7)} strokeWidth={3} strokeDasharray="10 9" strokeDashoffset={-t * 40} />
                <circle cx={ex} cy={ey} r={6} fill={rgba(C.cream, 0.85)} />
              </g>
            );
          })}
        </svg>
      ) : null}
      {/* 容器 */}
      <Img
        src={staticFile(container.src)}
        style={{
          position: 'absolute',
          left: cx,
          top: cy,
          height: ch,
          transform: `translate(-50%,-50%) translateY(${mix(80, 0, cIn)}px) scale(${1 + bump}, ${1 - bump * 0.6})`,
          transformOrigin: '50% 85%',
          opacity: cIn,
          filter: `drop-shadow(0 30px 30px rgba(0,0,0,0.55)) drop-shadow(0 0 ${60 * allIn}px ${rgba(C.yellow, 0.45 * allIn)})`,
        }}
      />
      {/* 物件 */}
      {items.map((it, i) => {
        const appear = prog(t, it.at, 0.5, E.back);
        if (appear <= 0.001) return null;
        const size = it.size ?? 150;
        const [x0, y0] = pos[i];
        let x = x0;
        let y = y0;
        let s = mix(0.5, 1, appear);
        let op = clamp01(appear * 2);
        let rot = Math.sin(i * 1.7) * 6;
        if (times) {
          const u = E.inOut(clamp01((t - times[i].start) / flight));
          if (u > 0) {
            const qx = (x0 + mouth[0]) / 2 + (x0 < mouth[0] ? -60 : 60);
            const qy = Math.min(y0, mouth[1]) - 180;
            const v = 1 - u;
            x = v * v * x0 + 2 * v * u * qx + u * u * mouth[0];
            y = v * v * y0 + 2 * v * u * qy + u * u * mouth[1];
            s = mix(1, 0.32, clamp01((u - 0.55) / 0.45));
            op = 1 - clamp01((u - 0.8) / 0.2);
            rot += (x0 < mouth[0] ? 1 : -1) * 40 * u;
          }
        }
        if (op <= 0.001) return null;
        return (
          <div key={it.id} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: op}}>
            <Img src={staticFile(it.src)} style={{height: size, display: 'block', filter: 'drop-shadow(0 16px 18px rgba(0,0,0,0.5))'}} />
            {it.label ? (
              <div style={{position: 'absolute', left: '50%', top: size + 8, transform: 'translateX(-50%)', fontFamily: F.body, fontWeight: 800, fontSize: 24, color: C.cream, whiteSpace: 'nowrap', opacity: times ? 1 - clamp01((t - times[i].start) / 0.2) : 1}}>{it.label}</div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
