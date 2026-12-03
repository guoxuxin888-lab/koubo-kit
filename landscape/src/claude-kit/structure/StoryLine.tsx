// CK39 故事线穿行（2026-10-18 拆《Agent + Remotion》参考片 0:35–0:47、1:06–1:10）
// 一片留白空间里一条曲线，卡片一张张挂在线上（每张底下一个节点 + 编号小标）。一个小球沿线往前跑，镜头跟着它从一张卡飞到下一张；
// 停在卡前 = look（卡占画面约一半）；推进去 = enter（卡片铺满全屏，卡里的内容就是这一段的正片）；再拉出来继续飞。
// 卡片在世界里就是 1920×1080，所以推进去以后内容是原尺寸、不糊。
// 用在：2018 创业故事一站一站讲、跑过的门店串讲、本期目录。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {clamp01, E, mix, PACE, prog, rgba, track, useSec} from '../core/time';
import {tight} from '../core/materials';

export type StoryCard = {
  id: string;
  /** 节点小标，例如 “01 拼贴叙事” */
  label: string;
  /** 卡片内容：图片 / 视频（public 路径），或任意节点 */
  src?: string;
  video?: string;
  videoFrom?: number;
  node?: React.ReactNode;
  /** 卡片背景色（内容没铺满时） */
  bg?: string;
  /** 在线上的位置偏移（世界坐标，默认按序号自动排） */
  dx?: number;
  dy?: number;
  /** 卡片自身的小倾角（度） */
  tilt?: number;
};

export type StoryStop = {at: number; id: string; mode?: 'look' | 'enter' | 'overview'};

const CW = W;
const CH = H;
const GAP = 2900; // 相邻两张卡的中心距（世界坐标）

type P = [number, number];

/** Catmull-Rom → 三次贝塞尔：返回每段的四个控制点 */
const segments = (pts: P[]): [P, P, P, P][] => {
  const out: [P, P, P, P][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    out.push([p1, c1, c2, p2]);
  }
  return out;
};

const bez = ([a, b, c, d]: [P, P, P, P], u: number): P => {
  const v = 1 - u;
  return [
    v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0],
    v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1],
  ];
};

export const StoryLine: React.FC<{
  cards: StoryCard[];
  stops: StoryStop[];
  theme?: 'light' | 'dark';
  /** Keep the composition backdrop visible; existing callers keep their original background. */
  transparent?: boolean;
  /** 左上角的总标题（概览时显示） */
  title?: string;
  /** 镜头一段飞多久（秒，按 PACE 前的口径） */
  fly?: number;
}> = ({cards, stops, theme = 'light', title, fly = 1.6, transparent = false}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const light = theme === 'light';

  // 世界坐标：卡片中心沿一条起伏的线排开；节点在卡片左下方
  const centers: P[] = cards.map((c, i) => [i * GAP + (c.dx ?? 0), (i % 2 === 0 ? 0 : 520) + (c.dy ?? 0)]);
  const nodes: P[] = centers.map(([x, y]) => [x - CW * 0.18, y + CH / 2 + 260]);
  // 线从第一个节点左侧更远处进来，到最后一个节点右侧继续延伸出去
  const linePts: P[] = [[nodes[0][0] - 2600, nodes[0][1] + 900], ...nodes, [nodes[nodes.length - 1][0] + 2600, nodes[nodes.length - 1][1] - 700]];
  const segs = segments(linePts);
  const d = segs.map((s, i) => `${i === 0 ? `M${s[0][0]},${s[0][1]}` : ''} C${s[1][0]},${s[1][1]} ${s[2][0]},${s[2][1]} ${s[3][0]},${s[3][1]}`).join(' ');
  const minX = Math.min(...linePts.map((p) => p[0])) - 400;
  const minY = Math.min(...linePts.map((p) => p[1]), ...centers.map((c) => c[1] - CH)) - 400;
  const maxX = Math.max(...linePts.map((p) => p[0])) + 400;
  const maxY = Math.max(...linePts.map((p) => p[1]), ...centers.map((c) => c[1] + CH)) + 400;

  const idx = (id: string) => Math.max(0, cards.findIndex((c) => c.id === id));
  const sorted = [...stops].sort((a, b) => a.at - b.at);

  // 镜头：look = 卡宽占画面 ~52%，并把节点一起带进画面；enter = 卡片铺满
  const camFor = (s: StoryStop) => {
    const [cx, cy] = centers[idx(s.id)];
    if (s.mode === 'enter') return {x: cx, y: cy, z: 1};
    if (s.mode === 'overview') return {x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: Math.min(W / (maxX - minX), H / (maxY - minY))};
    return {x: cx - 120, y: cy + 160, z: 0.5};
  };
  const first = sorted[0] ? camFor(sorted[0]) : {x: centers[0][0], y: centers[0][1], z: 0.5};
  const keysOf = (f: 'x' | 'y' | 'z') => sorted.map((s) => ({at: s.at, v: camFor(s)[f], dur: s.mode === 'enter' || sorted[sorted.indexOf(s) - 1]?.mode === 'enter' ? fly * 0.75 : fly, ease: E.inOut}));
  const cx = track(t, keysOf('x'), fly, E.inOut, first.x);
  const cy = track(t, keysOf('y'), fly, E.inOut, first.y);
  const z = track(t, keysOf('z'), fly, E.inOut, first.z);
  // 飞行中镜头微微侧倾，停下回正
  const moving = sorted.reduce((a, s, i) => (i > 0 ? a + Math.sin(Math.PI * clamp01((t - s.at) / (fly * PACE))) : a), 0);
  const roll = -2.2 * moving;

  // 小球：沿线从上一站节点跑到这一站节点（它比镜头早一点到）
  const cur = sorted.filter((s) => s.at <= t).pop();
  const prevI = (() => {
    const k = cur ? sorted.indexOf(cur) : -1;
    return k > 0 ? idx(sorted[k - 1].id) : cur ? idx(cur.id) : 0;
  })();
  const curI = cur ? idx(cur.id) : 0;
  const run = cur ? prog(t, cur.at, fly * 0.85, E.inOut) : 0;
  const ball = (() => {
    // linePts 里节点 i 的下标是 i+1；段 k 连接 linePts[k] → linePts[k+1]
    const a = prevI + 1;
    const b = curI + 1;
    if (a === b) return linePts[a];
    const pos = mix(a, b, run);
    const k = Math.min(segs.length - 1, Math.floor(pos));
    return bez(segs[k], pos - k);
  })();

  const lineColor = light ? 'rgba(60,52,44,0.55)' : rgba(C.cream, 0.4);
  const faint = light ? 'rgba(60,52,44,0.10)' : rgba(C.cream, 0.08);

  return (
    <AbsoluteFill style={{background: transparent ? undefined : light ? 'radial-gradient(ellipse at 50% 40%, #FAF8F4 0%, #EAE6DF 100%)' : `radial-gradient(ellipse at 50% 40%, ${C.stage2} 0%, ${C.stage} 100%)`, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1,
          height: 1,
          transformOrigin: '0 0',
          transform: `translate(${W / 2}px, ${H / 2}px) rotate(${roll}deg) scale(${z}) translate(${-cx}px, ${-cy}px)`,
        }}
      >
        {/* 背景里几条淡淡的弧线，给空间一点纵深 */}
        <svg style={{position: 'absolute', left: minX, top: minY, overflow: 'visible'}} width={maxX - minX} height={maxY - minY} viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}>
          {[0, 1, 2].map((k) => (
            <path key={k} d={d} fill="none" stroke={faint} strokeWidth={6} transform={`translate(${(k - 1) * 900}, ${-1300 - k * 700}) scale(1, ${0.6 + k * 0.2})`} />
          ))}
          <path d={d} fill="none" stroke={lineColor} strokeWidth={7} strokeLinecap="round" />
          {nodes.map(([nx, ny], i) => (
            <g key={i}>
              <circle cx={nx} cy={ny} r={26} fill={light ? '#F7F5F1' : C.stage2} stroke={lineColor} strokeWidth={5} />
              <circle cx={nx} cy={ny} r={10} fill={i === curI && run > 0.9 ? C.red : lineColor} />
            </g>
          ))}
          {/* 跑在前面的小球 */}
          <circle cx={ball[0]} cy={ball[1] + 6} r={36} fill="rgba(0,0,0,0.12)" />
          <circle cx={ball[0]} cy={ball[1]} r={34} fill={light ? '#8C8F79' : C.yellow} />
          <circle cx={ball[0] - 10} cy={ball[1] - 12} r={10} fill="rgba(255,255,255,0.45)" />
        </svg>
        {cards.map((c, i) => {
          const [x, y] = centers[i];
          const [nx, ny] = nodes[i];
          const on = i === curI ? clamp01(run * 1.4 - 0.2) : 0;
          return (
            <React.Fragment key={c.id}>
              <div
                style={{
                  position: 'absolute',
                  left: x - CW / 2,
                  top: y - CH / 2,
                  width: CW,
                  height: CH,
                  borderRadius: 28 * (1 - (z > 0.9 && i === curI ? clamp01((z - 0.9) * 10) : 0)),
                  overflow: 'hidden',
                  background: c.bg ?? (light ? '#F2EEE7' : C.stage2),
                  transform: `rotate(${(c.tilt ?? 0) * (1 - on)}deg)`,
                  boxShadow: light ? `0 60px 140px rgba(60,44,28,${0.18 + 0.1 * on}), 0 8px 20px rgba(60,44,28,0.10)` : `0 60px 140px rgba(0,0,0,0.6)`,
                }}
              >
                {c.node ?? null}
                {c.src ? <Img src={staticFile(c.src)} style={{width: CW, height: CH, objectFit: 'cover', display: 'block'}} /> : null}
                {c.video ? <OffthreadVideo src={staticFile(c.video)} muted trimBefore={Math.round((c.videoFrom ?? 0) * fps)} style={{width: CW, height: CH, objectFit: 'cover'}} /> : null}
              </div>
              {(() => {
                // 节点小标：编号徽章 + 无衬线粗体名字，放在白色胶囊里，避开节点上的小球（2026-10-18 作者反馈“文字不便于阅读”）
                const m = c.label.match(/^(\d+)\s*(.*)$/);
                const num = m ? m[1] : null;
                const name = m ? m[2] : c.label;
                const active = on > 0.5;
                return (
                  <div
                    style={{
                      position: 'absolute',
                      left: nx + 74,
                      top: ny - 62,
                      height: 124,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 22,
                      padding: num ? '0 40px 0 14px' : '0 40px',
                      borderRadius: 62,
                      background: light ? '#FFFFFF' : 'rgba(40,36,32,0.92)',
                      border: `2px solid ${active ? C.red : light ? 'rgba(30,28,26,0.10)' : C.line}`,
                      boxShadow: light ? '0 14px 34px rgba(60,44,28,0.14)' : '0 14px 34px rgba(0,0,0,0.45)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {num ? (
                      <div style={{width: 92, height: 92, borderRadius: 46, background: active ? C.red : light ? '#1E1C1A' : C.cream, color: active ? '#fff' : light ? '#fff' : C.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.mono, fontWeight: 700, fontSize: 46}}>{num}</div>
                    ) : null}
                    <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 68, letterSpacing: 1, color: light ? '#1E1C1A' : C.cream}}>{name}</div>
                  </div>
                );
              })()}
            </React.Fragment>
          );
        })}
      </div>
      {title ? (
        <div style={{position: 'absolute', left: 64, top: 52, fontFamily: F.display, fontSize: 40, color: light ? '#1E1C1A' : C.cream, opacity: 1 - clamp01((z - 0.55) * 4)}}>{tight(title)}</div>
      ) : null}
    </AbsoluteFill>
  );
};
