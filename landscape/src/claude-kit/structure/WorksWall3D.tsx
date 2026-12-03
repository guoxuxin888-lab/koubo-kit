// CK79 3D 作品墙（2026-11-09 按 MotionGit Kinetic Tech 原 Demo 0:04.65–0:10.78 的 A 组逐帧和源码 core/scenes/broll.js 复刻，MIT 许可）。
// 一段 20 个“半拍”（100 BPM 时正好 6 秒）的作品秀，口播停下、音乐进鼓那一拍开始：
//   ① 白闪 + 画面其实是墙正中那一格（放大 6.4 倍），0.6 秒内指数缓动拉远到 0.62 倍；其余格子按离中心的距离一圈圈亮起，左下“PLAYING ALL 12 / 62”跟着数；
//   ② 墙仰 18°、侧倾 −4°，往左慢慢平移；每隔一个半拍换一个侧转角度甩一下（6 组角度轮换），带一点正弦晃动；
//      每次甩动随机约 4.5% 的格子往前弹出、放大 1.25 倍、描金边再落回；每个重拍镜头轻推 2.5%；第 3 个半拍一道金光扫过；
//   ③ 倒数第 6 个半拍（落在拍上）：墙压暗、中心垫暗晕，大数字从 0 数到总数并从 1.5 倍缩回，下面一行小字；
//   ④ 倒数第 2 个半拍：字退场，整面墙边转 40° 边被吸进中心，放射线往里飞、中心光变大，最后 0.08 秒淡出。
// 格子里放图片（截图、封面、PPT 页）；每格的图会慢慢漂移，看起来是“活的”。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, TITLE_GRADIENT_STYLE} from '../core/tokens';
import {clamp01, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

const pr = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const EZ = {
  out: (x: number) => 1 - Math.pow(1 - x, 3),
  out5: (x: number) => 1 - Math.pow(1 - x, 5),
  expo: (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  in: (x: number) => x * x * x,
};

export type WorksWallItem = {src: string};

export const WorksWall3D: React.FC<{
  items: WorksWallItem[];
  /** 进鼓那一拍（白闪、开始拉远） */
  at: number;
  /** 一个“半拍”的秒数：100 BPM 时 0.3；整段 = 20 个半拍 */
  unit: number;
  /** 一开始占满画面、最后被吸进去的那件（items 下标） */
  heroIndex?: number;
  /** 大数字：数到多少、下面一行小字、再下面一行更小的字 */
  counter: {total: number; caption: string; sub?: string};
  /** 左下角的计数标签，比如“PLAYING ALL”“页 · 一次生成” */
  tagLabel?: string;
  cols?: number;
  count?: number;
}> = ({items, at, unit, heroIndex = 0, counter, tagLabel = 'PLAYING ALL', cols = 11, count = 77}) => {
  const t = useSec();
  const L = 20;
  const u = (k: number) => at + Math.min(k, L - 1) * unit;
  const end = at + L * unit;
  if (t < at - 0.01 || t >= end) return null;

  const TW = 300;
  const TH = 169;
  const GAP = 12;
  const rows = Math.ceil(count / cols);
  const W = cols * (TW + GAP) - GAP;
  const H = rows * (TH + GAP) - GAP;
  const cells = Array.from({length: count}, (_, i) => ({i, cx: (i % cols) - (cols - 1) / 2, cy: Math.floor(i / cols) - (rows - 1) / 2}));
  // 离中心近的先放，中心那格是主作品
  const order = [...cells].sort((a, b) => Math.hypot(a.cx, a.cy * 1.6) - Math.hypot(b.cx, b.cy * 1.6));
  const map: Record<number, number> = {};
  order.forEach((c, r) => (map[c.i] = (heroIndex + r) % items.length));

  const el = t - at;
  const pull = EZ.expo(pr(t, u(0) + 0.12, u(2)));
  const zoom = lerp(1920 / TW, 0.62, pull);
  const pan = (t - u(2)) * 60;
  const suck = EZ.in(pr(t, u(L - 2), end));
  // 每拍甩一次（偶数个半拍 = 有底鼓的拍；原 Demo 的节拍表错半拍，照抄会甩在两拍中间）
  const downs = Array.from({length: L}, (_, i) => i).filter((i) => i >= 4 && i % 2 === 0).map(u);
  const di = downs.filter((b) => t >= b).length;
  const SW: [number, number][] = [[-16, 0], [14, 0.06], [-10, -0.04], [18, 0.08], [-14, 0.02], [8, 0.1]];
  const prevS = di ? SW[(di - 1) % SW.length] : SW[0];
  const curS = di ? SW[di % SW.length] : SW[0];
  const sw = di ? EZ.expo(pr(t, downs[di - 1], downs[di - 1] + 0.28)) : 0;
  const swY = di ? lerp(prevS[0], curS[0], sw) : -16;
  const swZ = di ? lerp(prevS[1], curS[1], sw) : 0;
  const rx = lerp(0, 18, pull) - suck * 10;
  const ry = lerp(0, swY, pull) + Math.sin(el * 0.9) * 3 * pull;
  const rz = lerp(0, -4, pull);
  const scale = zoom * (1 + swZ * pull) * (1 - suck * 0.97);
  const dimL = pr(t, u(L - 6) - 0.1, u(L - 6) + 0.15) * (1 - pr(t, u(L - 2), u(L - 2) + 0.1));
  const dark = suck * 0.5 + dimL * 0.62;
  // 每个重拍（4 个半拍）镜头轻推
  const lastDown = Math.floor(Math.max(0, el) / (unit * 4)) * unit * 4 + at;
  const punchP = pr(t, lastDown, lastDown + 0.35);
  const punch = punchP > 0 && punchP < 1 ? 1 + 0.025 * (1 - EZ.out(punchP)) : 1;
  // 计数
  const cp = pr(t, u(L - 6), u(L - 4));
  const labO = clamp01(cp * 3) * (1 - pr(t, u(L - 2), u(L - 2) + 0.2));
  const labS = 1 + (1 - EZ.out5(pr(t, u(L - 6), u(L - 6) + 0.25))) * 0.5;
  const shown = Math.min(counter.total, Math.round(pr(t, u(1), u(4)) * counter.total));
  const flash = Math.exp(-Math.max(0, el) * (2.6 / 0.18)) * 0.8;
  const sweepP = pr(t, u(3), u(3) + 0.6);
  const fxK = pr(t, u(L - 2), end);

  return (
    <AbsoluteFill style={{background: '#050505', overflow: 'hidden', opacity: 1 - pr(t, end - 0.08, end)}}>
      <AbsoluteFill style={{transform: `scale(${punch})`}}>
        {/* 3D 墙 */}
        <AbsoluteFill style={{perspective: 1400, perspectiveOrigin: '50% 50%'}}>
          <div
            style={{
              position: 'absolute',
              left: 960 - W / 2,
              top: 540 - H / 2,
              width: W,
              height: H,
              transformStyle: 'preserve-3d',
              transform: `translate(${(-pan * pull * (1 - suck)).toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${(rz + suck * 40).toFixed(2)}deg) scale(${scale.toFixed(4)})`,
            }}
          >
            {cells.map((c) => {
              const d = Math.hypot(c.cx, c.cy * 1.6);
              const center = c.cx === 0 && c.cy === 0;
              const on = center ? 1 : pr(t, u(1) + d * 0.07, u(1) + 0.15 + d * 0.07);
              if (on <= 0.01) return null;
              const popK = di && hash(c.i * 3.7 + di) < 0.045 ? 1 - EZ.out(pr(t, downs[di - 1], downs[di - 1] + 0.6)) * 0.6 : 0;
              const it = items[map[c.i]];
              // 每格的图慢慢漂移，看起来是活的
              const drift = Math.sin(el * 0.8 + c.i) * 3;
              return (
                <div
                  key={c.i}
                  style={{
                    position: 'absolute',
                    left: (c.i % cols) * (TW + GAP),
                    top: Math.floor(c.i / cols) * (TH + GAP),
                    width: TW,
                    height: TH,
                    borderRadius: 6,
                    overflow: 'hidden',
                    background: '#0b0c0e',
                    opacity: on,
                    outline: popK > 0 ? `3px solid ${rgba(C.yellow, 0.95)}` : `1px solid ${rgba(C.cream, 0.12)}`,
                    // 原 Demo 往前推 160px；这里墙仰得更近，推太远会在墙上留黑洞，改 60px
                    transform: popK > 0 ? `translateZ(${(popK * 60).toFixed(1)}px) scale(${(1 + popK * 0.25).toFixed(3)})` : undefined,
                    zIndex: popK > 0 ? 5 : 1,
                  }}
                >
                  <Img src={staticFile(it.src)} style={{width: '108%', height: '108%', objectFit: 'cover', transform: `translate(${-4 + drift}%, -4%)`}} />
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
        {/* 压暗（不用 filter，保留 3D 弹出） */}
        <AbsoluteFill style={{background: '#000', opacity: dark}} />
        {/* 金光扫过 */}
        {sweepP > 0 && sweepP < 1 ? (
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: lerp(-100, 2020, sweepP < 0.5 ? 4 * sweepP ** 3 : 1 - Math.pow(-2 * sweepP + 2, 3) / 2) - 220,
              width: 222,
              background: `linear-gradient(90deg, rgba(245,185,46,0), rgba(245,185,46,0.45))`,
              borderRight: '2px solid rgba(255,255,255,0.9)',
              mixBlendMode: 'screen',
            }}
          />
        ) : null}
        {/* 吸入：放射线 + 中心光 */}
        {fxK > 0 ? (
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, mixBlendMode: 'screen'}}>
            {Array.from({length: 160}).map((_, i) => {
              const a = hash(i * 1.3 + 4) * 6.2832;
              const sp = 0.6 + hash(i * 2.9 + 4) * 1.4;
              const ph = (t * sp * 1.6 + hash(i * 7.7 + 4)) % 1;
              const r0 = lerp(1300, 80, ph);
              const len = 40 + hash(i * 5.1) * 180;
              const r1 = r0 + len;
              const o = fxK * (0.15 + 0.5 * hash(i * 3.3)) * Math.sin(Math.PI * ph);
              return <line key={i} x1={960 + Math.cos(a) * r0} y1={540 + Math.sin(a) * r0} x2={960 + Math.cos(a) * r1} y2={540 + Math.sin(a) * r1} stroke={`rgba(200,215,255,${o.toFixed(3)})`} strokeWidth={1 + hash(i) * 1.5} />;
            })}
            <defs>
              <radialGradient id="ck79glow">
                <stop offset="0%" stopColor="rgba(255,255,255,1)" />
                <stop offset="18%" stopColor="rgba(170,200,255,0.9)" />
                <stop offset="100%" stopColor="rgba(170,200,255,0)" />
              </radialGradient>
            </defs>
            <circle cx={960} cy={540} r={lerp(40, 360, fxK)} fill="url(#ck79glow)" opacity={fxK} />
          </svg>
        ) : null}
        {/* 计数大字 */}
        {dimL > 0.01 ? <AbsoluteFill style={{background: 'radial-gradient(ellipse 34% 30% at 50% 48%, rgba(5,5,5,0.88), rgba(5,5,5,0))', opacity: dimL}} /> : null}
        {labO > 0.01 ? (
          <div style={{position: 'absolute', left: 0, right: 0, top: 520, transform: `translateY(-50%) scale(${labS})`, opacity: labO, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
            <div style={{...TITLE_GRADIENT_STYLE, fontFamily: F.puhui, fontWeight: 900, fontSize: 220, lineHeight: 1, filter: 'drop-shadow(0 6px 0 rgba(0,0,0,0.55))'}}>{String(Math.round(EZ.out(cp) * counter.total)).padStart(2, '0')}</div>
            <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, letterSpacing: '0.3em', color: C.yellow}}>{counter.caption}</div>
            {counter.sub ? <div style={{fontFamily: F.mono, fontSize: 18, letterSpacing: '0.24em', color: rgba(C.cream, 0.55)}}>{counter.sub}</div> : null}
          </div>
        ) : null}
        {/* 左下计数标签 */}
        <div style={{position: 'absolute', left: 72, top: 1012, fontFamily: F.mono, fontWeight: 700, fontSize: 20, letterSpacing: '0.24em', color: rgba(C.cream, 0.75), opacity: pr(t, u(1), u(1) + 0.2) * (1 - suck)}}>
          {tagLabel} · <span style={{color: C.yellow}}>{String(shown).padStart(2, '0')}</span> / {counter.total}
        </div>
      </AbsoluteFill>
      {/* 白闪 */}
      <AbsoluteFill style={{background: '#FFFFFF', opacity: flash}} />
    </AbsoluteFill>
  );
};

/** 作品墙的音效（按原 Demo）：进鼓重击、拉远一声风、隔一个半拍一声轻点（左右交替用两种点击）、计数、吸入 */
export const worksWallSfx = (at: number, unit: number, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const L = 20;
  const u = (k: number) => at + k * unit;
  const hits: SfxHit[] = [
    {at: f(at), name: 'impact-deep', volume: 0.4},
    {at: f(u(0) + 0.12), name: 'whoosh-cine', volume: 0.3},
  ];
  for (let k = 4; k < L - 6; k += 2) hits.push({at: f(u(k)), name: k % 4 === 0 ? 'click' : 'click2', volume: 0.12});
  hits.push({at: f(u(L - 6)), name: 'tick', volume: 0.22}, {at: f(u(L - 4)), name: 'ding', volume: 0.25});
  hits.push({at: f(at + L * unit), name: 'riser', volume: 0.14});
  return hits;
};
