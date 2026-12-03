// CK77 清单逐项点亮（2026-11-08 从 AI 教程参考片 A 2:06–2:10、B 4:40–4:55、6:57 吸收）。
// Checklist：一列要点，没讲到的灰着（或先不出现），讲到哪项那项打黄勾、字变亮；适合“记住这几步”、检查清单、片尾要点。
// PromptChecklist：左边一个编辑框，右边同一份清单；每点亮一项，左边就逐字写进对应那一段（“画面里是谁：……”），
//   讲提示词结构、报价单结构、话术结构都能用。
// cues 用通用 Cue：show 出现（ghosts=false 时用）、mark 打勾、focus 当前项加亮。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {C, F, FRAME, R} from '../core/tokens';
import {E, prog, rgba, springAt, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Icon} from '../core/materials';
import {TypeOn} from '../core/text';
import {useVideoConfig} from 'remotion';
import type {SfxHit} from '../core/sfx';

export type CheckItem = {id: string; zh: string};

const markTime = (cues: Cue[], id: string) => {
  const c = [...cues].sort((a, b) => a.at - b.at).find((k) => (Array.isArray(k.mark) ? k.mark.includes(id) : k.mark === id));
  return c ? c.at : Infinity;
};

export const Checklist: React.FC<{
  items: CheckItem[];
  cues: Cue[];
  title?: string;
  /** 没讲到的先灰着显示（默认）；false = 讲到才出现 */
  ghosts?: boolean;
  appearAt?: number;
  hideAt?: number;
  x?: number;
  y?: number;
  /** 字号，默认 40 */
  size?: number;
  /** 底下垫一块深色玻璃（实拍背景太花时用） */
  plate?: boolean;
}> = ({items, cues, title, ghosts = true, appearAt = 0, hideAt = Infinity, x = FRAME.right.x + 80, y = FRAME.right.y + 160, size = 40, plate = false}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const snap = useCues(cues, items.map((i) => i.id));
  const a = prog(t, appearAt, 0.6, E.out);
  const out = prog(t, hideAt, 0.6, E.in);
  if (a <= 0.001 || out >= 1) return null;
  const row = size * 1.55;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: a * (1 - out),
        padding: plate ? '26px 34px' : 0,
        borderRadius: R.card,
        background: plate ? 'rgba(22,19,16,0.72)' : undefined,
        border: plate ? `1.5px solid ${rgba(C.cream, 0.12)}` : undefined,
        transform: `translateX(${(1 - a) * 24}px)`,
      }}
    >
      {title ? <div style={{fontFamily: F.display, fontSize: size * 0.8, color: C.yellow, marginBottom: size * 0.4, textShadow: plate ? undefined : '0 3px 12px rgba(0,0,0,0.5)'}}>{title}</div> : null}
      {items.map((it, i) => {
        const sn = snap(it.id);
        const vis = ghosts ? prog(t, appearAt + 0.08 * i, 0.5, E.out) : sn.vis;
        const done = sn.mark;
        const pop = springAt(t, markTime(cues, it.id), fps);
        const foc = sn.foc;
        if (vis <= 0.001) return null;
        return (
          <div key={it.id} style={{height: row, display: 'flex', alignItems: 'center', gap: size * 0.35, opacity: vis, transform: `translateX(${(1 - vis) * 16}px)`}}>
            <div
              style={{
                width: size * 0.82,
                height: size * 0.82,
                borderRadius: 999,
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: done > 0.5 ? C.yellow : 'transparent',
                border: done > 0.5 ? 'none' : `2px solid ${rgba(C.cream, 0.35)}`,
                fontFamily: F.mono,
                fontSize: size * 0.42,
                color: rgba(C.cream, 0.5),
                transform: `scale(${done > 0.5 ? 0.6 + 0.4 * pop : 1})`,
              }}
            >
              {done > 0.5 ? <Icon name="check" size={size * 0.55} color={C.ink} stroke={3.4} /> : i + 1}
            </div>
            <div
              style={{
                fontFamily: F.body,
                fontWeight: 800,
                fontSize: size * (1 + 0.06 * foc),
                whiteSpace: 'nowrap',
                color: done > 0.5 || foc > 0.5 ? C.cream : rgba(C.cream, 0.42),
                textShadow: plate ? undefined : '0 3px 12px rgba(0,0,0,0.55)',
              }}
            >
              {it.zh}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export type SourceLine = {id: string; label: string; text: string};

/** 左边编辑框逐段写入 + 右边清单点亮（两边用同一份 cues，mark 某项时写入同 id 那一段） */
export const PromptChecklist: React.FC<{
  lines: SourceLine[];
  cues: Cue[];
  /** 编辑框标题，比如“提示词”“报价单” */
  title?: string;
  listTitle?: string;
  appearAt?: number;
  hideAt?: number;
  /** 每秒写几个字 */
  cps?: number;
}> = ({lines, cues, title, listTitle, appearAt = 0, hideAt = Infinity, cps = 26}) => {
  const t = useSec();
  const a = prog(t, appearAt, 0.6, E.out);
  const out = prog(t, hideAt, 0.6, E.in);
  if (a <= 0.001 || out >= 1) return null;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 130,
          width: 1080,
          height: 720,
          borderRadius: R.card,
          overflow: 'hidden',
          background: '#16141A',
          border: `1.5px solid ${rgba(C.cream, 0.14)}`,
          boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
          opacity: a * (1 - out),
          transform: `translateY(${(1 - a) * 30}px)`,
        }}
      >
        <div style={{height: 54, display: 'flex', alignItems: 'center', padding: '0 24px', gap: 12, background: '#211E26', fontFamily: F.body, fontWeight: 700, fontSize: 22, color: rgba(C.cream, 0.75)}}>
          <div style={{width: 10, height: 10, borderRadius: 5, background: C.yellow}} />
          {title}
        </div>
        <div style={{padding: '24px 32px'}}>
          {lines.map((l) => {
            const at = markTime(cues, l.id);
            if (t < at) return null;
            return (
              <div key={l.id} style={{marginBottom: 14, fontFamily: F.body, fontSize: 28, lineHeight: 1.5, color: rgba(C.cream, 0.9)}}>
                <span style={{fontWeight: 800, color: C.yellow}}>{l.label}：</span>
                <TypeOn text={l.text} t={t} at={at + 0.1} cps={cps} caret={false} />
              </div>
            );
          })}
        </div>
      </div>
      <Checklist items={lines.map((l) => ({id: l.id, zh: l.label}))} cues={cues} title={listTitle} appearAt={appearAt + 0.2} hideAt={hideAt} x={1250} y={170} size={34} plate />
    </>
  );
};

/** 清单音效：每打一个勾轻点一下（两种轮换），全部打完叮一声；写入时加一段打字声 */
export const checklistSfx = (cues: Cue[], total: number, fps: number, typing = false): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const marks = [...cues].filter((c) => c.mark != null).sort((a, b) => a.at - b.at);
  const hits: SfxHit[] = marks.map((c, i) => ({at: f(c.at), name: i % 2 ? 'click2' : 'click'}));
  const count = marks.reduce((n, c) => n + (Array.isArray(c.mark) ? c.mark.length : 1), 0);
  if (count >= total && marks.length) hits.push({at: f(marks[marks.length - 1].at + 0.3), name: 'ding'});
  if (typing) marks.forEach((c) => hits.push({at: f(c.at + 0.1), name: 'typing', volume: 0.1}));
  return hits;
};
