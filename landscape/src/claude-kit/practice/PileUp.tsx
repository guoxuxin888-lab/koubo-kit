// CK43 物件雨堆积（2026-10-18 拆《Agent + Remotion》参考片 1:35–1:42）
// 东西一件件从画面上方掉下来，互相碰撞、滚动，最后在桌面上堆成一堆。“越堆越多”“每天这么多事”“工具攒了一大堆”。
// 物理是提前按固定种子算好的（60Hz 定步长），所以逐帧确定：拖动时间轴、30/60fps 渲染、重复渲染结果都一样。
// 物件用透明底 PNG（写实物件 OBJ.xxx）；碰撞按圆近似，物件越接近方/圆越自然。时间单位：秒（相对所在 Sequence）。
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {W} from '../core/tokens';
import {clamp01, prog, rgba, useSec} from '../core/time';
import {Backdrop} from '../core/backdrop';
import {Bi} from '../core/materials';

export type PileItem = {src: string; /** 显示高度（px） */ size: number; /** 碰撞半径占显示尺寸的比例，默认 0.42 */ r?: number};

export type PileUpProps = {
  /** 物件池：按顺序循环取 */
  items: PileItem[];
  count: number;
  /** 第一件落下的时刻、间隔（秒） */
  at?: number;
  interval?: number;
  /** 落点范围（画面 x） */
  xMin?: number;
  xMax?: number;
  /** 桌面高度（画面 y） */
  floorY?: number;
  /** 左右挡板 */
  walls?: [number, number];
  /** 模拟时长（秒）：≥ 本段长度 */
  duration: number;
  seed?: number;
  gravity?: number;
  /** 桌面：画一道桌沿 + 地面阴影 */
  desk?: boolean;
  title?: string;
  sub?: string;
  bg?: 'stage' | 'none';
};

type Body = {x: number; y: number; vx: number; vy: number; a: number; w: number; r: number; m: number; spawn: number; item: number};

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
};

const HZ = 60;

/** 提前算好整段物理：frames[step][i] = [x, y, angle]；impacts = 每件第一次落地 / 砸到别的东西的时刻（音效用） */
export const simulatePile = (p: PileUpProps) => {
  const {items, count, at = 0, interval = 0.18, xMin = 560, xMax = 1360, floorY = 900, walls = [180, W - 180], duration, seed = 7, gravity = 3200} = p;
  const rand = rng(seed);
  const bodies: Body[] = Array.from({length: count}, (_, i) => {
    const it = items[i % items.length];
    const r = it.size * (it.r ?? 0.42);
    return {x: xMin + rand() * (xMax - xMin), y: -r - 40 - rand() * 160, vx: (rand() - 0.5) * 260, vy: 200 + rand() * 200, a: (rand() - 0.5) * 1.2, w: (rand() - 0.5) * 6, r, m: r * r, spawn: at + i * interval, item: i % items.length};
  });
  const steps = Math.ceil(duration * HZ) + 1;
  const frames: Float32Array[] = [];
  const impact: number[] = Array(count).fill(Infinity);
  const dt = 1 / HZ;
  for (let s = 0; s < steps; s++) {
    const time = s * dt;
    const live = bodies.filter((b) => time >= b.spawn);
    for (const b of live) {
      b.vy += gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.w * dt;
      b.w *= 0.992;
    }
    for (let it = 0; it < 6; it++) {
      for (let i = 0; i < live.length; i++) {
        const A = live[i];
        for (let j = i + 1; j < live.length; j++) {
          const B = live[j];
          const dx = B.x - A.x;
          const dy = B.y - A.y;
          const min = A.r + B.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min || d2 < 1e-6) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const pen = min - d;
          const ia = B.m / (A.m + B.m);
          const ib = A.m / (A.m + B.m);
          A.x -= nx * pen * ia;
          A.y -= ny * pen * ia;
          B.x += nx * pen * ib;
          B.y += ny * pen * ib;
          const rvx = B.vx - A.vx;
          const rvy = B.vy - A.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const e = 0.18;
            const jn = (-(1 + e) * vn) / (1 / A.m + 1 / B.m);
            A.vx -= (jn * nx) / A.m;
            A.vy -= (jn * ny) / A.m;
            B.vx += (jn * nx) / B.m;
            B.vy += (jn * ny) / B.m;
            // 切向摩擦 → 转动
            const tx = -ny;
            const ty = nx;
            const vt = rvx * tx + rvy * ty;
            A.vx += tx * vt * 0.08;
            A.vy += ty * vt * 0.08;
            B.vx -= tx * vt * 0.08;
            B.vy -= ty * vt * 0.08;
            A.w += (vt / A.r) * 0.12;
            B.w -= (vt / B.r) * 0.12;
            if (-vn > 260) {
              const ka = bodies.indexOf(A);
              const kb = bodies.indexOf(B);
              impact[ka] = Math.min(impact[ka], time);
              impact[kb] = Math.min(impact[kb], time);
            }
          }
        }
      }
      for (const b of live) {
        if (b.y + b.r > floorY) {
          if (b.vy > 260) impact[bodies.indexOf(b)] = Math.min(impact[bodies.indexOf(b)], time);
          b.y = floorY - b.r;
          if (b.vy > 0) b.vy = -b.vy * 0.22;
          b.vx *= 0.9;
          b.w = b.w * 0.6 + (b.vx / b.r) * 0.4;
        }
        if (b.x - b.r < walls[0]) {
          b.x = walls[0] + b.r;
          b.vx = Math.abs(b.vx) * 0.3;
        }
        if (b.x + b.r > walls[1]) {
          b.x = walls[1] - b.r;
          b.vx = -Math.abs(b.vx) * 0.3;
        }
      }
    }
    // 静止的东西慢慢“睡着”，避免堆里一直抖
    for (const b of live) {
      if (Math.hypot(b.vx, b.vy) < 40) {
        b.vx *= 0.8;
        b.vy *= 0.8;
        b.w *= 0.8;
      }
    }
    const f = new Float32Array(count * 3);
    bodies.forEach((b, i) => {
      f[i * 3] = b.x;
      f[i * 3 + 1] = b.y;
      f[i * 3 + 2] = b.a;
    });
    frames.push(f);
  }
  return {frames, impacts: impact, spawns: bodies.map((b) => b.spawn), radii: bodies.map((b) => b.r), itemOf: bodies.map((b) => b.item)};
};

export const PileUp: React.FC<PileUpProps> = (props) => {
  const t = useSec();
  const {items, floorY = 900, desk = true, title, sub, bg = 'stage'} = props;
  const sim = useMemo(() => simulatePile(props), [JSON.stringify({...props, title: undefined, sub: undefined})]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = Math.max(0, Math.min(sim.frames.length - 1, Math.round(t * HZ)));
  const f = sim.frames[step];
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      {bg === 'stage' ? <Backdrop kind="stage" /> : null}
      {desk ? (
        <>
          <div style={{position: 'absolute', left: 0, right: 0, top: floorY, bottom: 0, background: 'linear-gradient(180deg, #4A3526 0%, #2B1F17 60%, #1A130E 100%)'}} />
          <div style={{position: 'absolute', left: 0, right: 0, top: floorY - 1, height: 3, background: rgba('#F2C9A0', 0.35)}} />
        </>
      ) : null}
      {title ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 70, display: 'flex', justifyContent: 'center', opacity: prog(t, 0.1, 0.6)}}>
          <Bi zh={title} en={sub} size={60} align="center" />
        </div>
      ) : null}
      {sim.spawns.map((sp, i) => {
        if (t < sp) return null;
        const x = f[i * 3];
        const y = f[i * 3 + 1];
        const a = f[i * 3 + 2];
        const it = items[sim.itemOf[i]];
        const near = clamp01(1 - (floorY - (y + sim.radii[i])) / 160);
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x - sim.radii[i], top: floorY - 10, width: sim.radii[i] * 2, height: 20, borderRadius: '50%', background: 'rgba(0,0,0,0.5)', filter: 'blur(8px)', opacity: near * 0.8}} />
            <Img
              src={staticFile(it.src)}
              style={{position: 'absolute', left: x, top: y, height: it.size, transform: `translate(-50%,-50%) rotate(${a}rad)`, filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.45))'}}
            />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/** 堆积音效挑点：按时间排序后每隔 every 件取一次，避免一秒里塞太多声音 */
export const pileHits = (props: PileUpProps, every = 3) =>
  simulatePile(props)
    .impacts.filter((x) => Number.isFinite(x))
    .sort((a, b) => a - b)
    .filter((_, i) => i % every === 0);
