// CK88 人物框变形 · 竖版样片（作者《普洗精洗投放与复购》实拍前 22 秒，sample/portrait-sample.mp4 + voice-clean.wav）。
// 每出现一块新内容换一次框：讲话以圆为主，“最后记住的是 / 以后不要再来了”这句看表情变上半屏大卡片。
// 画面上的字只取这段口播原话；数字只用口播里说的（昨天投放 12 单、平时自然流每天 7 到 9 单）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {SfxTrack} from '../core/sfx';
import type {SfxHit} from '../core/sfx';
import {C, F} from '../core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../core/time';
import {PORTRAIT_KEEP, PORTRAIT_LINES, PORTRAIT_PAIR_STARTS} from '../data/portrait-lines';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {StageBeat, StageShape, StageShift, autoStage, stageFree, stageSfx} from '../system/StageShift';
import {DemoLabel} from './DemoLabel';

const CAP_OPT = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];

const BEATS: (StageBeat & {until: number})[] = [
  {at: 0, until: 3.279, content: 'none'},
  {at: 3.279, until: 6.899, content: 'center'}, // 让 5 公里的人记住我们这家店
  {at: 6.899, until: 9.209, content: 'below', focus: true}, // 最后记住的是：以后不要再来了
  {at: 9.209, until: 13.046, content: 'below'}, // 回去就跟身边的人到处说
  {at: 13.046, until: 15.497, content: 'below'}, // 花 Q 买来的，全是不好的口碑
  {at: 15.497, until: 19.017, content: 'right'}, // 昨天投放出了 12 单
  {at: 19.017, until: 22.0, content: 'below'}, // 平时自然流 7 到 9 单
];
const KEYS = autoStage(BEATS);
const shapeAt = (t: number): StageShape => [...KEYS].reverse().find((k) => k.at <= t)?.shape ?? 'full';

const Slot: React.FC<{i: number; children: (t: number) => React.ReactNode}> = ({i, children}) => {
  const t = useSec();
  const b = BEATS[i];
  const key = KEYS.find((k) => Math.abs(k.at - b.at) < 0.2);
  const area = key ? stageFree(key.shape) : null;
  if (!area || t < b.at - 0.1 || t > b.until + 0.1) return null;
  const p = prog(t, b.at + 0.12, 0.4);
  const out = 1 - clamp01((t - (b.until - 0.18)) / 0.18);
  return (
    <div style={{position: 'absolute', left: area.x, top: area.y, width: area.w, height: area.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: p * out}}>
      {children(t)}
    </div>
  );
};

const SH = '0 3px 10px rgba(0,0,0,0.6)';
const Kicker: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{fontFamily: F.smiley, fontSize: 56, color: rgba(C.cream, 0.82), marginBottom: 16, textShadow: SH}}>{children}</div>
);
const Big: React.FC<{size?: number; color?: string; at?: number; children: React.ReactNode}> = ({size = 110, color = C.yellow, at, children}) => {
  const t = useSec();
  const p = at === undefined ? 1 : prog(t, at, 0.35, E.back);
  return <div style={{fontFamily: F.smiley, fontSize: size, lineHeight: 1.1, color, textShadow: SH, opacity: clamp01(p * 1.5), transform: `scale(${0.8 + 0.2 * p})`, transformOrigin: 'left center'}}>{children}</div>;
};

const BUBBLES = [{text: '到处说', at: 10.2, x: 40, y: 60}, {text: '这里服务', at: 11.3, x: 380, y: 250}, {text: '不是特别好', at: 12.2, x: 120, y: 450}];

/** 5 公里圆环：圆头像嵌在正中，三圈依次画出来，人点落在圈上 */
const Rings: React.FC<{t: number}> = ({t}) => {
  const cx = 540;
  const cy = 380 + 240;
  const show = clamp01((t - 3.3) / 0.2) * (1 - clamp01((t - 6.72) / 0.18));
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: show}}>
      {[300, 370, 440].map((r, k) => {
        const p = prog(t, 3.45 + k * 0.25, 0.6);
        const len = 2 * Math.PI * r;
        return <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={rgba(C.cream, 0.5 - k * 0.12)} strokeWidth={3} strokeDasharray={`${len * p} ${len}`} transform={`rotate(-90 ${cx} ${cy})`} />;
      })}
      {Array.from({length: 18}, (_, k) => {
        const r = [300, 370, 440][k % 3];
        const a = (k * 47 * Math.PI) / 180;
        const p = prog(t, 4.0 + k * 0.05, 0.3, E.back);
        return <circle key={k} cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={9 * p} fill={k % 4 === 0 ? C.yellow : rgba(C.cream, 0.8)} />;
      })}
      <g opacity={prog(t, 4.66, 0.3)}>
        <rect x={cx - 120} y={cy - 440 - 36} width={240} height={72} rx={36} fill={C.yellow} />
        <text x={cx} y={cy - 440 + 16} textAnchor="middle" fontFamily={F.smiley} fontSize={48} fill={C.ink}>5 公里</text>
      </g>
    </svg>
  );
};

const Content: React.FC = () => {
  const t = useSec();
  return (
    <>
      <Rings t={t} />
      <Slot i={1}>{() => <Big at={5.88} size={96} color={C.cream}>记住我们这家店</Big>}</Slot>
      <Slot i={2}>{() => <Big at={8.28} size={100}>以后不要再来了</Big>}</Slot>
      <Slot i={3}>
        {(tt) => (
          <div style={{position: 'relative', height: 620}}>
            {BUBBLES.map((b) => {
              const p = prog(tt, b.at, 0.35, E.back);
              return (
                <div key={b.text} style={{position: 'absolute', left: b.x, top: b.y, padding: '22px 36px', borderRadius: 40, background: rgba(C.cream, 0.95), fontFamily: F.smiley, fontSize: 64, color: C.ink, opacity: clamp01(p * 1.5), transform: `scale(${0.6 + 0.4 * p})`, transformOrigin: 'left bottom', boxShadow: '0 16px 40px rgba(0,0,0,0.45)'}}>
                  {b.text}
                </div>
              );
            })}
          </div>
        )}
      </Slot>
      <Slot i={4}>{() => (<><Kicker>花Q买来的</Kicker><Big at={14.1} size={104} color={C.red}>全是<br />不好的口碑</Big></>)}</Slot>
      <Slot i={5}>
        {(tt) => {
          const n = Math.round(12 * prog(tt, 17.9, 0.7));
          return (
            <>
              <Kicker>昨天投放出了</Kicker>
              <div style={{display: 'flex', alignItems: 'baseline', gap: 10, opacity: prog(tt, 17.85, 0.2)}}>
                <span style={{fontFamily: F.smiley, fontSize: 220, lineHeight: 1, color: C.yellow, textShadow: SH}}>{n}</span>
                <span style={{fontFamily: F.smiley, fontSize: 80, color: C.cream, textShadow: SH}}>单</span>
              </div>
            </>
          );
        }}
      </Slot>
      <Slot i={6}>
        {(tt) => {
          const rows = [{label: '投放', val: '12 单', w: 1, at: 19.2, col: C.yellow}, {label: '自然流', val: '7到9单', w: 0.66, at: 20.8, col: rgba(C.cream, 0.85)}];
          return (
            <div style={{display: 'flex', flexDirection: 'column', gap: 46}}>
              {rows.map((r) => {
                const p = prog(tt, r.at, 0.55);
                return (
                  <div key={r.label}>
                    <div style={{fontFamily: F.smiley, fontSize: 58, color: C.cream, marginBottom: 12, textShadow: SH, opacity: clamp01(p * 2)}}>{r.label} · <span style={{color: r.col}}>{r.val}</span></div>
                    <div style={{height: 64, width: 860 * r.w * p, borderRadius: 32, background: r.col}} />
                  </div>
                );
              })}
            </div>
          );
        }}
      </Slot>
    </>
  );
};

const Stage: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(110% 70% at 50% 35%, ${C.stage2} 0%, ${C.stage} 70%)`}}>
    <AbsoluteFill style={{backgroundImage: `radial-gradient(${rgba(C.cream, 0.08)} 1.6px, transparent 1.7px)`, backgroundSize: '36px 36px'}} />
    <Content />
  </AbsoluteFill>
);

export const CK88Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const pops: SfxHit[] = BUBBLES.map((b) => ({at: Math.round(b.at * 30), name: 'pop'}));
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StageShift keys={KEYS} under={<Stage />} />
      <SfxTrack hits={[...stageSfx(KEYS), ...pops]} />
      <PortraitCaptions options={CAP_OPT} lines={PORTRAIT_LINES} highlights={HL} />
      <DemoLabel id="CK88" name="人物框变形" note={shapeAt(t)} />
    </AbsoluteFill>
  );
};
export const CK88_FRAMES = 22 * 30;
export const CK88_THUMB = Math.round(10.8 * 30);
