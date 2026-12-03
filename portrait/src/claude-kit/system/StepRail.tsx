// CK03 步骤轨：竖向清单，跨镜头常驻。竖版默认放在胸前（y 880 起），四行以内不压脸、不压字幕。
// 未讲到的步骤是灰色空槽（ghost），讲到哪条点亮哪条，顺序可以乱；
// 黄色高亮条在当前步骤之间滑动；讲完的打勾。collapse 时只剩编号，贴在左边缘当路标。
import React from 'react';
import {C, F} from '../core/tokens';
import {track, mix, rgba, useSec, E} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Icon, ObjImg, ObjName} from '../core/materials';

export type Step = {id: string; zh: string; en?: string; /** 步骤图标（2026-10-19 加）：3D 图标 icXxx 或写实物件 */ object?: ObjName};

export const StepRail: React.FC<{
  steps: Step[];
  cues: Cue[];
  x?: number;
  y?: number;
  width?: number;
  row?: number;
  /** 未出现的步骤显示为灰色空槽 */
  ghosts?: boolean;
  /** 折叠关键帧：v=1 折叠成编号列 */
  collapse?: {at: number; v: number}[];
  title?: {zh: string; en?: string};
  appearAt?: number;
  /** 步骤文字字号（默认 32；竖版托盘里用 44） */
  size?: number;
}> = ({steps, cues, x = 60, y = 880, width = 620, row = 96, ghosts = true, collapse = [], title, appearAt = 0, size = 32}) => {
  const t = useSec();
  const ids = steps.map((s) => s.id);
  const snap = useCues(cues, ids);
  const col = track(t, collapse.map((k) => ({at: k.at, v: k.v})), 0.6, E.inOut, 0);
  const appear = track(t, [{at: appearAt, v: 1}], 0.6, E.out, 0);
  if (appear <= 0.001) return null;
  const snaps = steps.map((s) => snap(s.id));
  const fsum = snaps.reduce((a, s) => a + s.foc, 0);
  const barY = fsum > 0.001 ? snaps.reduce((a, s, i) => a + s.foc * i * row, 0) / fsum : 0;
  const barOp = Math.min(1, fsum);
  const w = mix(width, 92, col);
  const headH = title ? 86 : 0;
  return (
    <div style={{position: 'absolute', left: x - (1 - appear) * 40, top: y, width: w, opacity: appear}}>
      {title ? (
        <div style={{height: headH, opacity: 1 - col}}>
          <div style={{fontFamily: F.display, fontSize: 36, color: C.cream, whiteSpace: 'nowrap'}}>{title.zh}</div>
          {title.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 13, letterSpacing: '0.24em', color: rgba(C.cream, 0.55)}}>{title.en.toUpperCase()}</div> : null}
        </div>
      ) : null}
      <div style={{position: 'relative'}}>
        {/* 竖向虚线 */}
        <div
          style={{
            position: 'absolute',
            left: 33,
            top: 30,
            height: (steps.length - 1) * row,
            width: 0,
            borderLeft: `2px dashed ${rgba(C.cream, 0.22)}`,
          }}
        />
        {/* 高亮条 */}
        <div
          style={{
            position: 'absolute',
            left: -10,
            top: barY - 8,
            width: w + 20,
            height: 78,
            borderRadius: 16,
            background: `linear-gradient(90deg, ${rgba(C.yellow, 0.95)}, ${rgba(C.yellow, 0.82)})`,
            boxShadow: `0 10px 30px ${rgba(C.yellow, 0.28)}`,
            opacity: barOp,
          }}
        />
        {steps.map((s, i) => {
          const sn = snaps[i];
          const lit = sn.vis;
          const foc = sn.foc;
          const ink = foc > 0.5 ? C.ink : C.cream;
          const ghostOp = ghosts ? 1 : lit;
          return (
            <div key={s.id} style={{position: 'absolute', left: 0, top: i * row, height: 62, width: w, display: 'flex', alignItems: 'center', gap: 18, opacity: ghostOp * (1 - 0.45 * sn.dim)}}>
              <div
                style={{
                  width: 66,
                  height: 62,
                  borderRadius: 14,
                  flex: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: sn.mark > 0.5 ? C.teal : foc > 0.5 ? C.ink : lit > 0.5 ? rgba(C.cream, 0.12) : 'transparent',
                  border: lit > 0.5 ? 'none' : `2px dashed ${rgba(C.cream, 0.28)}`,
                  fontFamily: F.display,
                  fontSize: 32,
                  color: foc > 0.5 ? C.yellow : lit > 0.5 ? C.cream : rgba(C.cream, 0.35),
                  transform: `scale(${1 + 0.06 * foc})`,
                }}
              >
                {sn.mark > 0.5 ? <Icon name="check" size={34} color={C.cream} stroke={3} /> : i + 1}
              </div>
              {/* 步骤图标（可选，3D 图标 / 写实物件）：讲到这步才从剪影变实物 */}
              {s.object ? (
                <div style={{width: 64, height: 64, flex: 'none', marginLeft: -6, marginRight: -6, opacity: (1 - col) * (0.35 + 0.65 * lit), transform: `scale(${1 + 0.1 * foc})`}}>
                  <ObjImg name={s.object} h={64} maxW={64} silhouette={lit > 0.5 ? 0 : 1} />
                </div>
              ) : null}
              <div style={{opacity: 1 - col, overflow: 'hidden', whiteSpace: 'nowrap'}}>
                {lit > 0.02 ? (
                  <div style={{opacity: lit, transform: `translateX(${(1 - lit) * 16}px)`}}>
                    <div style={{fontFamily: F.display, fontSize: size + 4 * foc, lineHeight: 1.05, color: ink}}>{s.zh}</div>
                    {s.en ? (
                      <div style={{marginTop: 4, fontFamily: F.body, fontWeight: 700, fontSize: 12, letterSpacing: '0.2em', color: foc > 0.5 ? rgba(C.ink, 0.6) : rgba(C.cream, 0.5)}}>
                        {s.en.toUpperCase()}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div style={{width: 180, height: 14, borderRadius: 7, background: rgba(C.cream, 0.1)}} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
