// CK75 报错卡 · 真相拆解（2026-11-08 从 AI 教程参考片 B 3:02–3:17 吸收）。
// 三拍：① 红色报错卡弹出，报错里的关键词刷黄；② 冒一个误会气泡（“文件不完整？”）+ 一个歪着的章（“先别重下”）；
// ③ 报错退下，真相登场：一根绿色长条写着“完整 ✓”，尾巴上多出一截红的（“+85 字节”），镜头推到尾巴；
// 可选 ④ 一刀截掉尾巴，红块甩走，留下干净的绿条。适合“报错/故障灯/扣费单看着吓人，其实是另一回事”。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {C, F, R} from '../core/tokens';
import {E, prog, rgba, track, useSec} from '../core/time';
import {Icon} from '../core/materials';
import type {SfxHit} from '../core/sfx';

export type ErrorTruthPlan = {
  error: {at: number; title: string; lines: string[]; /** 报错里要刷黄的那段原文 */ highlight?: string; highlightAt?: number};
  myth?: {at: number; text: string};
  stamp?: {at: number; text: string};
  truth?: {
    at: number;
    /** 条上方的小字：文件名、零件名 */
    caption?: string;
    /** 条里写的结论 */
    label: string;
    tail?: {at: number; text: string};
    /** 截掉尾巴 */
    cutAt?: number;
    cutNote?: string;
  };
};

const hlLine = (line: string, key: string | undefined, p: number) => {
  if (!key || !line.includes(key)) return line;
  const i = line.indexOf(key);
  return (
    <>
      {line.slice(0, i)}
      <span style={{borderRadius: 6, padding: '0 4px', backgroundImage: `linear-gradient(90deg, ${rgba(C.yellow, 0.85)} ${p * 100}%, transparent ${p * 100}%)`, color: p > 0.5 ? C.ink : undefined}}>{key}</span>
      {line.slice(i + key.length)}
    </>
  );
};

export const ErrorTruth: React.FC<{plan: ErrorTruthPlan; hideAt?: number; x?: number; y?: number; width?: number}> = ({plan, hideAt = Infinity, x = 200, y = 150, width = 1520}) => {
  const t = useSec();
  const {error, myth, stamp, truth} = plan;
  const out = prog(t, hideAt, 0.6, E.in);
  if (t < error.at || out >= 1) return null;
  const tIn = truth ? prog(t, truth.at, 0.6, E.out) : 0;
  const errA = prog(t, error.at, 0.5, E.back) * (1 - tIn);
  const hl = prog(t, error.highlightAt ?? error.at + 0.6, 0.6, E.out);
  const mythP = myth ? prog(t, myth.at, 0.5, E.back) * (1 - tIn) : 0;
  const stampP = stamp ? prog(t, stamp.at, 0.35, E.in) * (1 - tIn) : 0;
  const barW = width - 260;
  const tailW = 200;
  const grow = truth ? prog(t, truth.at + 0.15, 1.2, E.inOut) : 0;
  const tailP = truth?.tail ? prog(t, truth.tail.at, 0.5, E.back) : 0;
  const cut = truth?.cutAt != null ? prog(t, truth.cutAt + 0.25, 0.8, E.in) : 0;
  const knife = truth?.cutAt != null ? prog(t, truth.cutAt, 0.4, E.out) : 0;
  const zoom = truth?.tail ? track(t, [{at: truth.tail.at, v: 1}, ...(truth.cutAt != null ? [{at: truth.cutAt + 0.9, v: 0}] : [])], 1.2, E.inOut, 0) : 0;
  const barY = 300;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height: 700, opacity: 1 - out}}>
      {/* ① 报错卡 */}
      {errA > 0.001 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: width - 300,
            padding: '26px 34px',
            borderRadius: R.card,
            background: 'rgba(120,24,28,0.86)',
            border: `2px solid ${rgba('#FF6B6B', 0.8)}`,
            boxShadow: '0 24px 70px rgba(0,0,0,0.5)',
            opacity: Math.min(1, errA),
            transform: `scale(${0.92 + 0.08 * errA})`,
            transformOrigin: 'left top',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 14, fontFamily: F.body, fontWeight: 800, fontSize: 34, color: C.cream}}>
            <Icon name="warn" size={38} color="#FFD2CF" stroke={2.6} />
            {error.title}
          </div>
          {error.lines.map((l, i) => (
            <div key={i} style={{marginTop: i ? 6 : 16, fontFamily: F.mono, fontSize: 28, lineHeight: 1.45, color: rgba(C.cream, 0.88), whiteSpace: 'pre-wrap'}}>
              {hlLine(l, error.highlight, hl)}
            </div>
          ))}
        </div>
      ) : null}
      {/* ② 误会气泡 + 章 */}
      {mythP > 0.001 && myth ? (
        <div style={{position: 'absolute', left: 380, top: 300, padding: '12px 26px', borderRadius: 999, background: 'rgba(22,19,16,0.95)', border: `2px solid ${rgba(C.cream, 0.5)}`, fontFamily: F.body, fontWeight: 800, fontSize: 32, color: C.cream, opacity: Math.min(1, mythP), transform: `scale(${0.6 + 0.4 * mythP})`, transformOrigin: 'left center'}}>
          {myth.text}
        </div>
      ) : null}
      {stampP > 0.001 && stamp ? (
        <div
          style={{
            position: 'absolute',
            left: 560,
            top: 400,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 30px',
            borderRadius: 14,
            background: C.yellow,
            fontFamily: F.display,
            fontSize: 50,
            color: C.ink,
            boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
            opacity: Math.min(1, stampP * 1.5),
            transform: `rotate(-7deg) scale(${1.8 - 0.8 * stampP})`,
          }}
        >
          <Icon name="ban" size={44} color={C.ink} stroke={3} />
          {stamp.text}
        </div>
      ) : null}
      {/* ③ 真相：绿条 + 多出来的尾巴 */}
      {truth && tIn > 0.001 ? (
        <div style={{position: 'absolute', left: 40, top: barY, width: barW + tailW, opacity: tIn, transform: `scale(${1 + 0.22 * zoom})`, transformOrigin: `${barW}px 50%`}}>
          {truth.caption ? <div style={{fontFamily: F.mono, fontSize: 26, color: rgba(C.cream, 0.7), marginBottom: 14}}>{truth.caption}</div> : null}
          <div style={{position: 'relative', height: 76}}>
            <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: barW * grow, borderRadius: '14px 0 0 14px', background: C.green, display: 'flex', alignItems: 'center', paddingLeft: 26, boxSizing: 'border-box', overflow: 'hidden'}}>
              <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 32, color: C.ink, whiteSpace: 'nowrap', opacity: grow > 0.3 ? 1 : 0}}>{truth.label}</span>
            </div>
            {truth.tail && tailP > 0.001 ? (
              <div
                style={{
                  position: 'absolute',
                  left: barW + 4,
                  top: 0,
                  bottom: 0,
                  width: tailW - 8,
                  borderRadius: '0 14px 14px 0',
                  background: C.red,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: F.body,
                  fontWeight: 800,
                  fontSize: 28,
                  color: C.cream,
                  whiteSpace: 'nowrap',
                  opacity: Math.min(1, tailP) * (1 - cut),
                  transform: `translate(${cut * 160}px, ${cut * 60}px) rotate(${cut * 14}deg) scaleX(${Math.min(1, tailP)})`,
                  transformOrigin: 'left center',
                }}
              >
                {truth.tail.text}
              </div>
            ) : null}
            {/* 刀口 */}
            {knife > 0.001 && knife < 1 ? <div style={{position: 'absolute', left: barW - 1, top: -50 + 120 * knife, width: 6, height: 60, borderRadius: 3, background: C.yellow, boxShadow: `0 0 16px ${rgba(C.yellow, 0.8)}`}} /> : null}
          </div>
          {truth.cutNote && cut > 0.5 ? (
            <div style={{marginTop: 26, display: 'inline-block', padding: '8px 22px', borderRadius: 10, background: rgba(C.green, 0.2), border: `2px solid ${C.green}`, fontFamily: F.body, fontWeight: 800, fontSize: 28, color: C.cream, opacity: (cut - 0.5) * 2}}>{truth.cutNote}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

/** 报错真相音效：报错弹出、刷黄、误会气泡、章砸下、绿条长出来、尾巴弹出、一刀截掉 */
export const errorTruthSfx = (plan: ErrorTruthPlan, fps: number): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const {error, myth, stamp, truth} = plan;
  const hits: SfxHit[] = [{at: f(error.at), name: 'fail'}, {at: f(error.highlightAt ?? error.at + 0.6), name: 'marker', volume: 0.22}];
  if (myth) hits.push({at: f(myth.at), name: 'pop'});
  if (stamp) hits.push({at: f(stamp.at + 0.17), name: 'stamp'});
  if (truth) {
    hits.push({at: f(truth.at), name: 'whoosh-soft'}, {at: f(truth.at + 0.75), name: 'success', volume: 0.22});
    if (truth.tail) hits.push({at: f(truth.tail.at), name: 'pop'}, {at: f(truth.tail.at + 0.05), name: 'whoosh-cine', volume: 0.2});
    if (truth.cutAt != null) hits.push({at: f(truth.cutAt + 0.1), name: 'snap'}, {at: f(truth.cutAt + 0.3), name: 'whoosh-fast'});
  }
  return hits;
};
