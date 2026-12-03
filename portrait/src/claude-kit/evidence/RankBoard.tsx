// CK14 排行榜：玻璃榜单斜放，前几名先是剪影 + 问号；镜头从榜尾往榜首推，按口播一名一名揭晓。
// cue 约定：show = 行出现（剪影）；mark = 揭晓；focus = 高亮。镜头自动跟随最近揭晓的那一行。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, track, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {Place, Stage3D} from '../core/camera';
import {Bi, Glass, Icon, tight} from '../core/materials';
import {countText} from '../core/text';

export type RankRow = {id: string; name: string; sub?: string; v: number; tag?: string; color?: string};

const ROW = 128;
// 竖版：榜单宽 960，从 y 330 开始
const BOARD = {w: 960, x: (W - 960) / 2, y: 330, head: 170};

export const RankBoard: React.FC<{
  title: {zh: string; en?: string};
  /** 按名次排好：第 1 名在最前 */
  rows: RankRow[];
  cues: Cue[];
  unit?: string;
  /** 条形长度按数值（默认）还是反过来（数值越小越好时用） */
  invert?: boolean;
  overviewAt?: number;
  source?: string;
  backdrop?: BackdropKind;
  enterAt?: number;
}> = ({title, rows, cues, unit = '', invert = false, overviewAt = Infinity, source, backdrop = 'stars', enterAt = 0}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const snap = useCues(
    cues,
    rows.map((r) => r.id),
  );
  const snaps = rows.map((r) => snap(r.id));
  const boardH = BOARD.head + rows.length * ROW + 90;
  const maxV = Math.max(...rows.map((r) => r.v));
  const minV = Math.min(...rows.map((r) => r.v));
  // 镜头：跟随最近揭晓的行；overviewAt 后拉远看全榜
  const marked = rows
    .map((r, i) => ({i, at: snaps[i].markedAt}))
    .filter((x) => x.at !== Infinity)
    .sort((a, b) => a.at - b.at);
  const rowY = (i: number) => BOARD.y + BOARD.head + i * ROW + ROW / 2;
  const keys = [
    {at: enterAt, v: rowY(rows.length - 1)},
    ...marked.map((m) => ({at: m.at - 0.15, v: rowY(m.i)})),
    ...(overviewAt !== Infinity ? [{at: overviewAt, v: BOARD.y + boardH / 2}] : []),
  ];
  const camY = track(t, keys, 1.0, E.inOut, keys[0].v);
  const zoomKeys = [{at: enterAt, v: 160}, ...(overviewAt !== Infinity ? [{at: overviewAt, v: 10}] : [])];
  const camZ = track(t, zoomKeys, 1.2, E.inOut, 160);
  const enter = springAt(t, enterAt, fps, SPR.soft);
  const cam = {x: W / 2, y: camY, z: camZ, rx: 14, ry: -9, rz: 0};
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <Stage3D cam={cam} drift={0.6}>
        <Place x={BOARD.x} y={BOARD.y} w={BOARD.w} h={boardH} opacity={enter} z={mix(-300, 0, enter)}>
          <Glass w={BOARD.w} h={boardH} pad="46px 54px" accent={C.yellow} glow={0.25}>
            <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: BOARD.head - 46}}>
              <Bi zh={title.zh} en={title.en} size={60} />
              {source ? <div style={{fontFamily: F.body, fontSize: 18, color: rgba(C.cream, 0.45), marginBottom: 10}}>来源：{source}</div> : null}
            </div>
            {rows.map((r, i) => {
              const s = snaps[i];
              const rev = prog(t, s.markedAt, 0.65, E.inOut);
              const hidden = rev < 0.5;
              const accent = r.color ?? (i === 0 ? C.yellow : C.cream);
              const ratio = invert ? minV / r.v : r.v / maxV;
              const barP = springAt(t, s.markedAt + 0.2, fps, SPR.soft);
              return (
                <div
                  key={r.id}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: BOARD.head - 46 + i * ROW,
                    height: ROW - 18,
                    opacity: s.vis * (1 - 0.5 * s.dim),
                    transform: `perspective(1000px) rotateX(${(rev < 0.5 ? rev : rev - 1) * 180}deg) translateY(${(1 - s.vis) * 30}px)`,
                    borderRadius: 18,
                    background: s.foc > 0.01 ? rgba(C.yellow, 0.16 * s.foc) : rgba(C.cream, 0.05),
                    border: `1.5px solid ${s.foc > 0.01 ? rgba(C.yellow, 0.7 * s.foc) : rgba(C.cream, 0.08)}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 26,
                    padding: '0 30px',
                  }}
                >
                  <div style={{width: 76, fontFamily: F.display, fontSize: 64, color: i === 0 ? C.yellow : rgba(C.cream, 0.85), textAlign: 'center'}}>{i + 1}</div>
                  <div
                    style={{
                      width: 78,
                      height: 78,
                      borderRadius: 39,
                      flex: 'none',
                      background: hidden ? rgba(C.cream, 0.08) : `radial-gradient(circle at 30% 25%, ${rgba(accent, 0.7)}, ${rgba(accent, 0.2)})`,
                      border: `2px solid ${hidden ? rgba(C.cream, 0.18) : accent}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: F.display,
                      fontSize: 34,
                      color: C.ink,
                    }}
                  >
                    {hidden ? <Icon name="user" size={46} color={rgba(C.cream, 0.4)} /> : (r.tag ?? r.name.slice(0, 1))}
                  </div>
                  <div style={{width: 260, flex: 'none'}}>
                    {hidden ? (
                      <div style={{fontFamily: F.display, fontSize: 44, color: rgba(C.cream, 0.4), letterSpacing: 6}}>???</div>
                    ) : (
                      <>
                        <div style={{fontFamily: F.display, fontSize: 40, color: C.cream, whiteSpace: 'nowrap'}}>{tight(r.name)}</div>
                        {r.sub ? <div style={{fontFamily: F.body, fontSize: 19, color: rgba(C.cream, 0.55), marginTop: 4}}>{r.sub}</div> : null}
                      </>
                    )}
                  </div>
                  <div style={{flex: 1, height: 26, borderRadius: 13, background: rgba(C.cream, 0.08), overflow: 'hidden'}}>
                    {!hidden ? <div style={{width: `${ratio * barP * 100}%`, height: '100%', borderRadius: 13, background: `linear-gradient(90deg, ${rgba(accent, 0.55)}, ${accent})`}} /> : null}
                  </div>
                  <div style={{width: 170, textAlign: 'right', fontFamily: F.display, fontSize: 46, color: i === 0 ? C.yellow : C.cream, whiteSpace: 'nowrap'}}>
                    {hidden ? '' : countText(t, {to: r.v, at: s.markedAt + 0.2, dur: 0.9})}
                    {!hidden && unit ? <span style={{fontFamily: F.body, fontWeight: 700, fontSize: 20, marginLeft: 6, color: rgba(C.cream, 0.6)}}>{unit}</span> : null}
                  </div>
                </div>
              );
            })}
          </Glass>
        </Place>
      </Stage3D>
    </AbsoluteFill>
  );
};
