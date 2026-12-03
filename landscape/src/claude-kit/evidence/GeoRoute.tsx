// CK46 门店路线（2026-10-18 拆《Agent + Remotion》参考片 0:25–0:35）
// 一张地图像卡片一样从斜躺着立起来 → 镜头扎进去，跟着车头沿路线走，走过的路变成蓝线 → 到终点弹出落点卡 →
// 以终点为圆心扩出一圈“X 公里”辐射圈，镜头拉远把整圈装进画面。用在《主播跑门店》出发→到店、门店方圆 5 公里。
// 底图：map 传一张真实地图截图（public 路径，route 用这张图的像素坐标描）；不传就画一张“示意底图”（不含任何真实地名，调用方要挂 AIBadge kind="sim"）。
// 真实门店路线必须用真实地址描点，不要凭印象画一条路。时间单位：秒（相对所在 Sequence）。
import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {clamp01, E, mix, prog, rgba, useSec} from '../core/time';
import {tight} from '../core/materials';

type Pt = [number, number];

export type GeoRouteProps = {
  /** 地图截图；不传 = 示意底图 */
  map?: string;
  /** 地图的像素尺寸（世界坐标） */
  mapSize?: [number, number];
  /** 路线（地图像素坐标） */
  route: Pt[];
  from?: {label: string};
  to?: {label: string; note?: string};
  /** 地图立起来 */
  enterAt?: number;
  /** 开始走、走多久（秒，不乘 PACE） */
  driveAt?: number;
  driveDur?: number;
  /** 跟车时的放大倍数 */
  followZoom?: number;
  /** 辐射圈：半径（地图像素）与文字 */
  radius?: {at: number; r: number; label: string};
  /** 左上角信息卡 */
  info?: {title: string; left: {big: string; small?: string}; right: {big: string; small?: string}; note?: string};
  vehicle?: 'car' | 'dot';
};

const lenOf = (pts: Pt[]) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
const at = (pts: Pt[], d: number): {p: Pt; ang: number; upto: Pt[]} => {
  let acc = 0;
  const upto: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + s >= d) {
      const u = s > 0 ? clamp01((d - acc) / s) : 0;
      const p: Pt = [mix(pts[i - 1][0], pts[i][0], u), mix(pts[i - 1][1], pts[i][1], u)];
      upto.push(p);
      return {p, ang: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), upto};
    }
    acc += s;
    upto.push(pts[i]);
  }
  const n = pts.length;
  return {p: pts[n - 1], ang: Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]), upto};
};

/** 示意底图：主干道、支路、一条河、几块绿地。固定种子，不含任何地名。 */
export const SchematicMap: React.FC<{w: number; h: number; seed?: number}> = ({w, h, seed = 3}) => {
  const els = useMemo(() => {
    const r = (i: number) => {
      const x = Math.sin(i * 91.7 + seed * 13.1) * 43758.5453;
      return x - Math.floor(x);
    };
    const minor: string[] = [];
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * w + r(i) * 60;
      minor.push(`M${x},0 L${x + (r(i + 50) - 0.5) * 160},${h}`);
      const y = (i / 26) * h + r(i + 100) * 50;
      minor.push(`M0,${y} L${w},${y + (r(i + 150) - 0.5) * 120}`);
    }
    const parks = Array.from({length: 7}, (_, i) => ({x: r(i + 200) * w, y: r(i + 210) * h, rx: 120 + r(i + 220) * 220, ry: 80 + r(i + 230) * 160}));
    return {minor, parks};
  }, [w, h, seed]);
  return (
    <svg width={w} height={h} style={{display: 'block'}}>
      <rect width={w} height={h} fill="#EEF0EA" />
      {els.parks.map((p, i) => (
        <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill="#CFE6C4" />
      ))}
      <path d={`M${-50},${h * 0.72} C${w * 0.25},${h * 0.6} ${w * 0.4},${h * 0.95} ${w * 0.62},${h * 0.78} S${w * 0.9},${h * 0.5} ${w + 50},${h * 0.58}`} fill="none" stroke="#B9DAF2" strokeWidth={70} />
      {els.minor.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#FFFFFF" strokeWidth={9} />
      ))}
      {[0.2, 0.45, 0.7].map((f, i) => (
        <path key={`h${i}`} d={`M0,${h * f} L${w},${h * f + (i - 1) * 80}`} fill="none" stroke="#F6D79A" strokeWidth={26} strokeLinecap="round" />
      ))}
      {[0.22, 0.5, 0.8].map((f, i) => (
        <path key={`v${i}`} d={`M${w * f},0 L${w * f + (i - 1) * 120},${h}`} fill="none" stroke="#F6D79A" strokeWidth={26} strokeLinecap="round" />
      ))}
    </svg>
  );
};

/** 示意底图上的主干道交点（demo 用来描一条沿路走的路线） */
export const schematicCross = (w: number, h: number, vi: number, hi: number): Pt => {
  const vf = [0.22, 0.5, 0.8][vi];
  const hf = [0.2, 0.45, 0.7][hi];
  // 横路 y(x) = h·hf + (hi−1)·80·x/w；竖路 x(y) = w·vf + (vi−1)·120·y/h。斜率都很小，迭代几次就收敛
  let x = w * vf;
  let y = h * hf;
  for (let k = 0; k < 6; k++) {
    y = h * hf + ((hi - 1) * 80 * x) / w;
    x = w * vf + ((vi - 1) * 120 * y) / h;
  }
  return [x, y];
};

const Car: React.FC<{ang: number}> = ({ang}) => (
  <g transform={`rotate(${(ang * 180) / Math.PI})`}>
    <rect x={-34} y={-18} width={68} height={36} rx={12} fill={C.red} stroke="#fff" strokeWidth={4} />
    <rect x={4} y={-13} width={18} height={26} rx={5} fill="rgba(255,255,255,0.75)" />
    <rect x={-26} y={-13} width={12} height={26} rx={4} fill="rgba(255,255,255,0.45)" />
  </g>
);

export const GeoRoute: React.FC<GeoRouteProps> = ({
  map,
  mapSize = [3600, 2200],
  route,
  from,
  to,
  enterAt = 0,
  driveAt = 1.4,
  driveDur = 3.2,
  followZoom = 1.5,
  radius,
  info,
  vehicle = 'car',
}) => {
  const t = useSec();
  const [mw, mh] = mapSize;
  const L = lenOf(route);
  const drive = E.inOut(clamp01((t - driveAt) / driveDur));
  const head = at(route, drive * L);
  const arriveAt = driveAt + driveDur;

  // 镜头：概览 → 跟车 → 到点 → （辐射圈）拉远
  const xs = route.map((p) => p[0]);
  const ys = route.map((p) => p[1]);
  const bx = [Math.min(...xs), Math.max(...xs)];
  const by = [Math.min(...ys), Math.max(...ys)];
  const ov = {x: (bx[0] + bx[1]) / 2, y: (by[0] + by[1]) / 2, z: Math.min((W * 0.7) / Math.max(1, bx[1] - bx[0]), (H * 0.6) / Math.max(1, by[1] - by[0]), 1.2)};
  const follow = prog(t, driveAt - 0.3, 1.4, E.inOut) * (1 - prog(t, arriveAt + 0.4, 1.6, E.inOut));
  const end = route[route.length - 1];
  const settle = prog(t, arriveAt + 0.4, 1.6, E.inOut);
  let cx = mix(mix(ov.x, end[0], settle), head.p[0], follow);
  let cy = mix(mix(ov.y, end[1], settle), head.p[1], follow);
  let z = mix(mix(ov.z, followZoom * 0.85, settle), followZoom, follow);
  const rad = radius ? E.out(clamp01((t - radius.at) / 1.4)) : 0;
  if (radius) {
    const fit = Math.min(W, H) / (radius.r * 2.6);
    const k = prog(t, radius.at - 0.1, 1.6, E.inOut);
    cx = mix(cx, end[0], k);
    cy = mix(cy, end[1], k);
    z = mix(z, fit, k);
  }

  // 视野不出地图边：能装下时把镜头中心夹在地图范围内
  const hw = W / 2 / z;
  const hh = H / 2 / z;
  if (mw > hw * 2) cx = Math.max(hw, Math.min(mw - hw, cx));
  if (mh > hh * 2) cy = Math.max(hh, Math.min(mh - hh, cy));

  // 地图卡立起来
  const up = prog(t, enterAt, 1.6, E.out);
  const tilt = mix(58, 0, up);
  const cardScale = mix(0.55, 1, up);
  const roll = mix(-10, 0, up);
  const corner = mix(60, 0, prog(t, enterAt + 0.6, 1.2));

  const arrive = prog(t, arriveAt, 0.6, E.back);
  const infoA = info ? prog(t, enterAt + 0.5, 0.7) * (1 - prog(t, driveAt + 0.3, 0.6, E.in)) : 0;

  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #F2F3F6 0%, #DCDEE4 100%)', perspective: 2000, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `rotateX(${tilt}deg) rotateZ(${roll}deg) scale(${cardScale})`, transformOrigin: '50% 60%', borderRadius: corner, overflow: 'hidden', boxShadow: '0 40px 120px rgba(30,30,50,0.25)'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: mw, height: mh, transformOrigin: '0 0', transform: `translate(${W / 2}px, ${H / 2}px) scale(${z}) translate(${-cx}px, ${-cy}px)`}}>
          {map ? <Img src={staticFile(map)} style={{width: mw, height: mh, display: 'block'}} /> : <SchematicMap w={mw} h={mh} />}
          <svg width={mw} height={mh} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
            {radius && rad > 0 ? (
              <>
                <circle cx={end[0]} cy={end[1]} r={radius.r * rad} fill={rgba(C.red, 0.08)} stroke={rgba(C.red, 0.75)} strokeWidth={4 / z} strokeDasharray={`${14 / z} ${10 / z}`} />
                {[0, 1].map((k) => {
                  const ph = ((t - radius.at) * 0.5 + k * 0.5) % 1;
                  return t > radius.at ? <circle key={k} cx={end[0]} cy={end[1]} r={radius.r * ph} fill="none" stroke={rgba(C.red, 0.35 * (1 - ph))} strokeWidth={6 / z} /> : null;
                })}
              </>
            ) : null}
            <polyline points={route.map((p) => p.join(',')).join(' ')} fill="none" stroke="rgba(40,90,200,0.18)" strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" strokeDasharray="4 18" />
            {drive > 0 ? (
              <>
                <polyline points={head.upto.map((p) => p.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={22} strokeLinejoin="round" strokeLinecap="round" />
                <polyline points={head.upto.map((p) => p.join(',')).join(' ')} fill="none" stroke="#2F7BEA" strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" />
              </>
            ) : null}
            <circle cx={route[0][0]} cy={route[0][1]} r={16} fill="#fff" stroke="#2F7BEA" strokeWidth={7} />
            <g transform={`translate(${end[0]},${end[1]})`} opacity={prog(t, enterAt + 0.4, 0.5)}>
              <path d="M0,0 C-26,-34 -30,-46 -30,-60 A30,30 0 1 1 30,-60 C30,-46 26,-34 0,0 Z" fill={C.red} stroke="#fff" strokeWidth={5} transform={`scale(${1 + 0.25 * arrive * (1 - arrive)})`} />
              <circle cx={0} cy={-60} r={11} fill="#fff" />
            </g>
            {drive > 0 && drive < 1 ? (
              <g transform={`translate(${head.p[0]},${head.p[1]}) scale(${1 / Math.max(0.6, z)})`}>
                {vehicle === 'car' ? <Car ang={head.ang} /> : <circle r={18} fill="#2F7BEA" stroke="#fff" strokeWidth={6} />}
              </g>
            ) : null}
          </svg>
          {/* 起终点标签（不随缩放变大太多） */}
          {from ? (
            <div style={{position: 'absolute', left: route[0][0], top: route[0][1] + 26, transform: `translateX(-50%) scale(${1 / Math.max(0.7, z)})`, transformOrigin: '50% 0', padding: '6px 14px', borderRadius: 10, background: '#fff', boxShadow: '0 6px 16px rgba(0,0,0,0.15)', fontFamily: F.body, fontWeight: 800, fontSize: 24, color: '#1E1C1A', whiteSpace: 'nowrap'}}>{from.label}</div>
          ) : null}
          {to ? (
            <div
              style={{
                position: 'absolute',
                left: end[0] + 46,
                top: end[1] - 120,
                transform: `scale(${(arrive * 1) / Math.max(0.7, z)})`,
                transformOrigin: '0 50%',
                padding: '14px 22px',
                borderRadius: 16,
                background: '#fff',
                boxShadow: '0 14px 34px rgba(0,0,0,0.18)',
                fontFamily: F.body,
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div style={{width: 34, height: 34, borderRadius: 17, background: '#2F7BEA', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 22}}>✓</div>
              <div>
                <div style={{fontWeight: 900, fontSize: 28, color: '#1E1C1A'}}>{to.label}</div>
                {to.note ? <div style={{fontSize: 18, color: 'rgba(30,28,26,0.55)', marginTop: 2}}>{to.note}</div> : null}
              </div>
            </div>
          ) : null}
          {radius && rad > 0.3 ? (
            <div style={{position: 'absolute', left: end[0] + radius.r * 0.71, top: end[1] - radius.r * 0.71, transform: `translate(-10%,-110%) scale(${1 / Math.max(0.3, z)})`, transformOrigin: '0 100%', padding: '8px 18px', borderRadius: 999, background: C.red, color: '#fff', fontFamily: F.display, fontSize: 34, opacity: clamp01((rad - 0.3) * 3), whiteSpace: 'nowrap'}}>{tight(radius.label)}</div>
          ) : null}
        </div>
      </AbsoluteFill>
      {info && infoA > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            left: W / 2 - 520,
            top: H / 2 - 170,
            width: 1040,
            padding: '30px 44px',
            boxSizing: 'border-box',
            borderRadius: 30,
            background: 'rgba(255,255,255,0.78)',
            backdropFilter: 'blur(18px)',
            boxShadow: '0 30px 80px rgba(30,30,60,0.22)',
            transform: `perspective(1600px) rotateX(${mix(30, 0, infoA)}deg) translateY(${mix(60, 0, infoA)}px)`,
            opacity: infoA,
            color: '#1E1C1A',
            fontFamily: F.body,
          }}
        >
          <div style={{fontSize: 22, fontWeight: 700, letterSpacing: '0.2em', color: 'rgba(30,28,26,0.5)'}}>{info.title}</div>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 14}}>
            <div>
              <div style={{fontFamily: F.display, fontSize: 84, lineHeight: 1}}>{tight(info.left.big)}</div>
              {info.left.small ? <div style={{fontSize: 24, marginTop: 8, color: 'rgba(30,28,26,0.6)'}}>{info.left.small}</div> : null}
            </div>
            <div style={{flex: 1, height: 3, margin: '0 40px 44px', background: 'linear-gradient(90deg, #2F7BEA, rgba(47,123,234,0.2))', borderRadius: 2}} />
            <div style={{textAlign: 'right'}}>
              <div style={{fontFamily: F.display, fontSize: 84, lineHeight: 1}}>{tight(info.right.big)}</div>
              {info.right.small ? <div style={{fontSize: 24, marginTop: 8, color: 'rgba(30,28,26,0.6)'}}>{info.right.small}</div> : null}
            </div>
          </div>
          {info.note ? <div style={{marginTop: 18, fontSize: 24, color: '#2F7BEA', fontWeight: 800, textAlign: 'right'}}>{info.note}</div> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
