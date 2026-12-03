// CK31 象限图：两条坐标轴、四个象限，点按口播落位；镜头推到被讲的那个点，其余变暗。
// 参考 V17 魔力象限图推近到一个点。适合“这几种做法各在哪”的对比。点的位置是观点示意时要标注。
// 竖版：象限图居中放在标题下（800×800），横轴两端的字放进图内两侧。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, prog, rgba, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {tight} from '../core/materials';

export type QPoint = {id: string; x: number; y: number; label: string; color?: string};

const B = {x: 140, y: 420, s: 800};

export const Quadrant: React.FC<{
  xAxis: [string, string];
  yAxis: [string, string];
  /** 四个象限的角标：[右上, 左上, 左下, 右下] */
  corners?: [string, string, string, string];
  points: QPoint[];
  cues: Cue[];
  note?: string;
  backdrop?: BackdropKind;
  title?: string;
}> = ({xAxis, yAxis, corners, points, cues, note, backdrop = 'grid', title}) => {
  const t = useSec();
  const snap = useCues(
    cues,
    points.map((p) => p.id),
  );
  const px = (v: number) => B.x + ((v + 1) / 2) * B.s;
  const py = (v: number) => B.y + ((1 - v) / 2) * B.s;
  // 镜头：最近一次 focus 的点
  const camKeys = [{at: 0, v: 0}];
  const camX = [{at: 0, v: B.x + B.s / 2}];
  const camY = [{at: 0, v: B.y + B.s / 2}];
  cues.forEach((c) => {
    if (c.focus === undefined) return;
    const id = Array.isArray(c.focus) ? c.focus[0] : c.focus;
    const p = points.find((q) => q.id === id);
    camKeys.push({at: c.at, v: p ? 1 : 0});
    camX.push({at: c.at, v: p ? px(p.x) : B.x + B.s / 2});
    camY.push({at: c.at, v: p ? py(p.y) : B.y + B.s / 2});
  });
  const z = track(t, camKeys, 0.9, E.inOut, 0);
  const cx = track(t, camX, 0.9, E.inOut);
  const cy = track(t, camY, 0.9, E.inOut);
  const k = 1 + 0.55 * z;
  const enter = prog(t, 0, 0.6);
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <AbsoluteFill style={{transformOrigin: `${cx}px ${cy}px`, transform: `translate(${(W / 2 - cx) * z * 0.9}px, ${(H / 2 - cy) * z * 0.9}px) scale(${k})`, opacity: enter}}>
        {/* 象限底色 */}
        {[
          [1, 0, C.teal],
          [0, 0, C.khaki],
          [0, 1, C.muted],
          [1, 1, C.red],
        ].map(([qx, qy, c], i) => (
          <div key={i} style={{position: 'absolute', left: B.x + (qx as number) * (B.s / 2), top: B.y + (qy as number) * (B.s / 2), width: B.s / 2, height: B.s / 2, background: rgba(c as string, 0.1), border: `1px solid ${rgba(C.cream, 0.08)}`}}>
            {corners ? (
              <div style={{position: 'absolute', [(qx as number) ? 'right' : 'left']: 16, [(qy as number) ? 'bottom' : 'top']: 14, fontFamily: F.body, fontWeight: 800, fontSize: 20, letterSpacing: '0.1em', color: rgba(C.cream, 0.45)}}>{corners[i]}</div>
            ) : null}
          </div>
        ))}
        {/* 坐标轴 */}
        <div style={{position: 'absolute', left: B.x - 30, top: B.y + B.s / 2 - 1.5, width: B.s + 60, height: 3, background: rgba(C.cream, 0.6)}} />
        <div style={{position: 'absolute', left: B.x + B.s / 2 - 1.5, top: B.y - 30, width: 3, height: B.s + 60, background: rgba(C.cream, 0.6)}} />
        <div style={{position: 'absolute', left: B.x + 12, top: B.y + B.s / 2 + 12, width: 300, fontFamily: F.display, fontSize: 32, color: C.cream}}>{tight(xAxis[0])}</div>
        <div style={{position: 'absolute', left: B.x + B.s - 312, top: B.y + B.s / 2 + 12, width: 300, textAlign: 'right', fontFamily: F.display, fontSize: 32, color: C.cream}}>{tight(xAxis[1])}</div>
        <div style={{position: 'absolute', left: B.x + B.s / 2 - 200, top: B.y + B.s + 40, width: 400, textAlign: 'center', fontFamily: F.display, fontSize: 32, color: C.cream}}>{tight(yAxis[0])}</div>
        <div style={{position: 'absolute', left: B.x + B.s / 2 - 200, top: B.y - 78, width: 400, textAlign: 'center', fontFamily: F.display, fontSize: 32, color: C.cream}}>{tight(yAxis[1])}</div>
        {/* 点 */}
        {points.map((p) => {
          const s = snap(p.id);
          if (s.vis < 0.001) return null;
          const c = p.color ?? C.yellow;
          const right = p.x < 0.55;
          return (
            <div key={p.id} style={{position: 'absolute', left: px(p.x), top: py(p.y), opacity: s.vis * (1 - 0.65 * s.dim)}}>
              <div style={{position: 'absolute', left: -16, top: -16, width: 32, height: 32, borderRadius: 16, background: c, boxShadow: `0 0 0 6px ${rgba(c, 0.25)}, 0 0 ${30 * s.foc}px ${c}`, transform: `scale(${s.vis * (1 + 0.3 * s.foc)})`}} />
              <div
                style={{
                  position: 'absolute',
                  top: -24,
                  [right ? 'left' : 'right']: 30,
                  padding: '6px 16px',
                  borderRadius: 10,
                  background: s.foc > 0.5 ? c : 'rgba(20,18,16,0.85)',
                  color: s.foc > 0.5 ? C.ink : C.cream,
                  fontFamily: F.display,
                  fontSize: 30,
                  whiteSpace: 'nowrap',
                  border: `1.5px solid ${rgba(c, 0.6)}`,
                }}
              >
                {tight(p.label)}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
      {title ? <div style={{position: 'absolute', left: 64, right: 64, top: 200, textAlign: 'center', fontFamily: F.display, fontSize: 60, color: C.cream, opacity: 1 - z}}>{tight(title)}</div> : null}
      {note ? <div style={{position: 'absolute', left: 64, right: 64, top: 1320, textAlign: 'center', fontFamily: F.body, fontSize: 24, color: rgba(C.cream, 0.55)}}>{note}</div> : null}
    </AbsoluteFill>
  );
};
