// CK23 引语卡：人物头像 + 大引号 + 中文引语（关键词马克笔）+ 原句小字 + 署名。
// 参考 V12 / V14 / V22：引语逐句出现，关键词黄底；人物在卡片左下压角。
// 引语必须是当事人原话（或注明“大意”），组件只负责排版。
// 竖版：默认整宽压在胸前（x 60 / y 860 / 宽 960），不再侧倾。
import React from 'react';
import {Img, staticFile, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {Glass, tight, fitSize} from '../core/materials';
import {Marker} from '../core/text';

export type QuoteLine = {at: number; text: string; mark?: string};

export const QuoteCard: React.FC<{
  lines: QuoteLine[];
  /** 原句（外文原话，或“原话大意”说明） */
  original?: string;
  name: string;
  role?: string;
  portrait?: string;
  at?: number;
  until?: number;
  x?: number;
  y?: number;
  w?: number;
  over?: boolean;
}> = ({lines, original, name, role, portrait, at = 0, until = Infinity, x = 60, y = 860, w = 960, over = true}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  if (t < at) return null;
  const enter = prog(t, at, 0.5);
  const out = prog(t, until, 0.4, E.in);
  if (out >= 1) return null;
  const pop = springAt(t, at + 0.1, fps, SPR.snappy);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        opacity: enter * (1 - out),
        filter: enter < 1 ? `blur(${(1 - enter) * 8}px)` : undefined,
        transform: `translateY(${(1 - enter) * 24}px)`,
      }}
    >
      <Glass over={over} accent={C.yellow} glow={0.35} pad="44px 48px 40px 52px">
        <div style={{position: 'absolute', left: 26, top: -14, fontFamily: 'Georgia, serif', fontSize: 190, lineHeight: 1, color: rgba(C.yellow, 0.85)}}>“</div>
        <div style={{position: 'relative', marginTop: 54}}>
          {lines.map((l, i) => {
            const p = prog(t, l.at, 0.5);
            const parts = l.mark && l.text.includes(l.mark) ? l.text.split(l.mark) : [l.text];
            return (
              <div
                key={i}
                style={{
                  fontFamily: F.display,
                  fontSize: fitSize(l.text, w - 120, 64, 34),
                  whiteSpace: 'nowrap',
                  lineHeight: 1.35,
                  color: C.cream,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 14}px)`,
                  marginBottom: 6,
                }}
              >
                {parts.length > 1 ? (
                  <>
                    {tight(parts[0])}
                    <Marker p={prog(t, l.at + 0.35, 0.7, E.inOut)} color={C.yellow} style={{color: C.cream}}>
                      {tight(l.mark!)}
                    </Marker>
                    {tight(parts[1])}
                  </>
                ) : (
                  tight(l.text)
                )}
              </div>
            );
          })}
        </div>
        {original ? (
          <div style={{marginTop: 18, fontFamily: F.body, fontSize: 20, lineHeight: 1.5, color: rgba(C.cream, 0.55), opacity: prog(t, lines[lines.length - 1]?.at ?? at, 0.6)}}>{original}</div>
        ) : null}
        <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 30}}>
          {portrait ? (
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: 42,
                overflow: 'hidden',
                flex: 'none',
                boxShadow: `0 0 0 4px ${C.cream}, 0 0 0 8px ${rgba(C.red, 0.85)}`,
                transform: `scale(${pop})`,
              }}
            >
              <Img src={staticFile(portrait)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
          ) : null}
          <div style={{opacity: mix(0, 1, pop)}}>
            <div style={{fontFamily: F.display, fontSize: 34, color: C.cream}}>—— {tight(name)}</div>
            {role ? <div style={{marginTop: 4, fontFamily: F.body, fontSize: 20, color: rgba(C.cream, 0.6)}}>{role}</div> : null}
          </div>
        </div>
      </Glass>
    </div>
  );
};
