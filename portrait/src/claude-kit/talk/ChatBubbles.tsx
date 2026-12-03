// CK56 对话气泡（2026-10-20 从参考片第二批 07 第五种、09 三角式、04 交替头像吸收；颜色字体不学）。
// 头像左右交替，气泡先弹出一个白框，再逐字打出内容，一条条往下排；超过屏幕时整列往上推。
// 场合：复述一段对话（客户问 / 我答、老板说 / 员工说）、评论区问答、私信截图的“重演”。真实对话要有出处，不编。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type ChatMsg = {side: 'l' | 'r'; text: string; title?: string; avatar?: string; at?: number};
const FS = 64;
const BW = 740;
const AV = 140;
const linesOf = (s: string) => Math.max(1, Math.ceil(([...s].length * FS * 1.02) / (BW - 64)));
const hOf = (m: ChatMsg) => 40 + (m.title ? FS * 1.25 : 0) + linesOf(m.text) * FS * 1.3;
const timeOf = (msgs: ChatMsg[], at: number, gap: number) => msgs.map((m, i) => m.at ?? at + i * gap);
/** 每条气泡一个 pop，打字起一个短 typing（1 秒最多 2 个声） */
export const chatSfx = (msgs: ChatMsg[], at: number, gap: number, fps: number): SfxHit[] =>
  timeOf(msgs, at, gap).flatMap((s) => [
    {at: Math.round(s * fps), name: 'pop' as const},
    {at: Math.round((s + 0.25) * fps), name: 'typing' as const, volume: 0.1},
  ]);

export const ChatBubbles: React.FC<{msgs: ChatMsg[]; at: number; gap?: number; until?: number; avatarL?: string; avatarR?: string; top?: number; bottom?: number}> = ({msgs, at, gap = 1.3, until, avatarL = 'claude-kit/portrait.jpg', avatarR = 'claude-kit/portrait.jpg', top = 260, bottom = 1560}) => {
  const t = useSec();
  const A = timeOf(msgs, at, gap);
  const out = until !== undefined ? E.in(clamp01((t - until) / 0.35)) : 0;
  if (t < at || out >= 1) return null;
  const ys: number[] = [];
  let y = 0;
  msgs.forEach((m) => {
    ys.push(y);
    y += Math.max(hOf(m), AV) + 40;
  });
  // 当前最后一条的下沿超出 bottom 就整列上推
  let shown = 0;
  A.forEach((s, i) => {
    if (t >= s) shown = i;
  });
  const need = ys[shown] + Math.max(hOf(msgs[shown]), AV);
  const push = Math.max(0, top + need - bottom);
  const pushK = E.inOut(clamp01((t - A[shown]) / 0.4));
  const prevNeed = shown > 0 ? ys[shown - 1] + Math.max(hOf(msgs[shown - 1]), AV) : 0;
  const prevPush = Math.max(0, top + prevNeed - bottom);
  const dy = prevPush + (push - prevPush) * pushK;
  return (
    <AbsoluteFill style={{opacity: 1 - out, pointerEvents: 'none'}}>
      {msgs.map((m, i) => {
        const k = clamp01((t - A[i]) / 0.3);
        if (k <= 0) return null;
        const pop = E.out(k);
        const left = m.side === 'l';
        const chars = [...m.text];
        const typed = Math.floor(clamp01((t - A[i] - 0.25) / Math.max(0.3, chars.length * 0.035)) * chars.length);
        const titleK = clamp01((t - A[i] - 0.15) / 0.2);
        const bh = hOf(m);
        const yy = top + ys[i] - dy;
        const ax = left ? 50 : W - 50 - AV;
        const bx = left ? 50 + AV + 26 : W - 50 - AV - 26 - BW;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: ax, top: yy, width: AV, height: AV, borderRadius: AV / 2, overflow: 'hidden', border: `5px solid ${C.cream}`, boxShadow: '0 10px 26px rgba(0,0,0,0.5)', transform: `scale(${pop})`}}>
              <Img src={staticFile(m.avatar ?? (left ? avatarL : avatarR))} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
            <div
              style={{
                position: 'absolute',
                left: bx,
                top: yy,
                width: BW,
                height: bh,
                borderRadius: 26,
                background: left ? C.cream : C.yellow,
                boxShadow: '0 14px 34px rgba(0,0,0,0.45)',
                transformOrigin: left ? '0% 0%' : '100% 0%',
                transform: `scale(${0.3 + 0.7 * pop})`,
                opacity: Math.min(1, k * 3),
                padding: '20px 32px',
                boxSizing: 'border-box',
              }}
            >
              {m.title ? <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: FS, color: left ? C.red : C.ink, opacity: titleK, lineHeight: 1.2, whiteSpace: 'nowrap'}}>{m.title}</div> : null}
              <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: FS, color: C.ink, lineHeight: 1.3, wordBreak: 'break-all'}}>
                {chars.slice(0, typed).join('')}
                <span style={{color: rgba(C.ink, 0)}}>{chars.slice(typed).join('')}</span>
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
