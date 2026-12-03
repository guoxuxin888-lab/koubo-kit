// CK06 两侧对照：人物头部两侧各一张卡（左在墙面，右在视线前方）。
// 讲到哪边哪边亮，另一边压暗；mark 后错的一边划掉、对的一边打勾。
import React from 'react';
import {C, F, FRAME} from '../core/tokens';
import {mix, rgba, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {AbsoluteFill} from 'remotion';
import {Bi, Glass, Icon, fitSize, MetalCard, ObjImg, ObjName, tight} from '../core/materials';
import {prog} from '../core/time';
import {countText} from '../core/text';
import {useKitTheme} from '../core/kitTheme';

export type Side = {
  kicker: string;
  zh: string;
  en?: string;
  /** 数值（可选）：从 0 滚到 value */
  value?: {v: number; suffix?: string; decimals?: number};
  /** good = 对的那边（mark 后打勾），bad = 错的那边（mark 后划掉） */
  tone?: 'good' | 'bad' | 'neutral';
};

const Card: React.FC<{s: Side; snap: ReturnType<ReturnType<typeof useCues>>; t: number; from: 'left' | 'right'; w: number}> = ({s, snap, t, from, w}) => {
  const accent = s.tone === 'good' ? C.teal : s.tone === 'bad' ? C.red : C.yellow;
  const v = snap.vis;
  const m = snap.mark;
  const dir = from === 'left' ? -1 : 1;
  return (
    <div
      style={{
        width: w,
        opacity: v * (1 - 0.5 * snap.dim),
        filter: snap.dim > 0.05 ? `saturate(${1 - 0.7 * snap.dim}) blur(${snap.dim * 1.5}px)` : undefined,
        transform: `translateX(${dir * (1 - v) * 80}px) perspective(1200px) rotateY(${dir * -10 * (1 - snap.foc * 0.6)}deg) scale(${mix(0.94, 1, v) + 0.05 * snap.foc})`,
        transformOrigin: from === 'left' ? '0% 50%' : '100% 50%',
      }}
    >
      <Glass over accent={accent} glow={snap.foc} pad={'28px 34px 32px'}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18}}>
          <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 24, letterSpacing: '0.16em', color: accent}}>{s.kicker}</div>
          {m > 0.01 && s.tone !== 'neutral' ? (
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                background: s.tone === 'good' ? C.teal : C.red,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${m})`,
              }}
            >
              <Icon name={s.tone === 'good' ? 'check' : 'cross'} size={30} stroke={3.2} />
            </div>
          ) : null}
        </div>
        <div style={{position: 'relative', display: 'inline-block'}}>
          <Bi zh={s.zh} en={s.en} size={fitSize(s.zh, w - 72, 64, 34)} color={s.tone === 'bad' && m > 0.5 ? rgba(C.cream, 0.6) : C.cream} />
          {s.tone === 'bad' && m > 0.01 ? (
            <div style={{position: 'absolute', left: -6, top: '34%', height: 6, width: `${m * 104}%`, background: C.red, borderRadius: 3, boxShadow: `0 0 18px ${rgba(C.red, 0.6)}`}} />
          ) : null}
        </div>
        {s.value ? (
          <div style={{marginTop: 18, fontFamily: F.display, fontSize: 84, lineHeight: 1, color: accent}}>
            {countText(t, {to: s.value.v, at: snap.shownAt + 0.2, dur: 1, decimals: s.value.decimals ?? 0})}
            <span style={{fontSize: 40, marginLeft: 6}}>{s.value.suffix}</span>
          </div>
        ) : null}
      </Glass>
    </div>
  );
};

export const FlankCompare: React.FC<{
  left: Side;
  right: Side;
  /** id：'L' / 'R' */
  cues: Cue[];
  until?: number;
  y?: number;
  leftX?: number;
  rightX?: number;
  w?: number;
}> = ({left, right, cues, until = Infinity, y = 150, leftX = FRAME.wall.x + 10, rightX = 1150, w = 470}) => {
  const t = useSec();
  const snap = useCues(cues, ['L', 'R']);
  const out = until === Infinity ? 0 : Math.min(1, Math.max(0, (t - until) / 0.35));
  if (out >= 1) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: 1 - out}}>
      <div style={{position: 'absolute', left: leftX, top: y}}>
        <Card s={left} snap={snap('L')} t={t} from="left" w={w - 20} />
      </div>
      <div style={{position: 'absolute', left: rightX, top: y}}>
        <Card s={right} snap={snap('R')} t={t} from="right" w={w} />
      </div>
    </div>
  );
};

// ── 聚光灯舞台版（2026-10-09 并入 Codex 版的长处）──
// 暗场里两束聚光灯照着左右两张金属卡（各带一个写实物件），中间留给人物圆窗（由 Presenter 的 circle 机位放进来）。
// 讲到哪边哪边变金、灯更亮；mark 后错的一边盖 ✕、对的一边盖 ✓。cue id：'L' / 'R'。
export type StageSide = {kicker: string; zh: string; en?: string; object: ObjName; tone?: 'good' | 'bad' | 'neutral'};

export const SpotlightPair: React.FC<{left: StageSide; right: StageSide; cues: Cue[]; title?: string; enterAt?: number}> = ({left, right, cues, title, enterAt = 0}) => {
  const th = useKitTheme();
  const t = useSec();
  const snap = useCues(cues, ['L', 'R']);
  const enter = prog(t, enterAt, 0.5);
  const CW = 400;
  const CH = 470;
  const Y = 300;
  const side = (s: StageSide, id: 'L' | 'R', x: number) => {
    const sn = snap(id);
    const mk = sn.mark;
    return (
      <React.Fragment key={id}>
        {/* 光锥 */}
        <div
          style={{
            position: 'absolute',
            left: x + CW / 2 - 330,
            top: -40,
            width: 660,
            height: Y + CH + 120,
            clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
            background: `linear-gradient(180deg, rgba(255,230,160,${0.32 + 0.4 * sn.foc}) 0%, rgba(255,215,120,${0.06 + 0.12 * sn.foc}) 70%, transparent 100%)`,
            filter: 'blur(6px)',
            opacity: th.light ? enter * 0.4 : enter,
          }}
        />
        <div style={{position: 'absolute', left: x + CW / 2 - 260, top: Y + CH - 10, width: 520, height: 70, borderRadius: '50%', background: `radial-gradient(ellipse, rgba(255,220,140,${0.18 + 0.3 * sn.foc}), transparent 70%)`, opacity: enter}} />
        <div style={{position: 'absolute', left: x, top: Y + (1 - enter) * 40 - 12 * sn.foc, opacity: enter * (1 - 0.35 * sn.dim), transform: `scale(${1 + 0.04 * sn.foc})`}}>
          <MetalCard w={CW} h={CH} active={sn.foc}>
            <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 30}}>
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 20, letterSpacing: '0.24em', color: sn.foc > 0.5 ? rgba(C.ink, 0.65) : rgba(C.cream, 0.6)}}>{s.kicker}</div>
              <div style={{marginTop: 10, fontFamily: F.display, fontSize: fitSize(s.zh, CW - 50, 58, 30), color: sn.foc > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{tight(s.zh)}</div>
              {s.en ? <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 14, letterSpacing: '0.2em', color: sn.foc > 0.5 ? rgba(C.ink, 0.55) : rgba(C.cream, 0.45)}}>{s.en.toUpperCase()}</div> : null}
              <div style={{marginTop: 'auto', marginBottom: 30}}>
                <ObjImg name={s.object} h={230} />
              </div>
            </div>
          </MetalCard>
          {mk > 0.01 && s.tone && s.tone !== 'neutral' ? (
            <div style={{position: 'absolute', right: -22, top: -22, width: 76, height: 76, borderRadius: 38, background: s.tone === 'good' ? C.teal : C.red, boxShadow: `0 0 0 5px ${C.cream}, 0 10px 24px rgba(0,0,0,0.5)`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${mk})`}}>
              <Icon name={s.tone === 'good' ? 'check' : 'cross'} size={44} stroke={3.6} />
            </div>
          ) : null}
        </div>
      </React.Fragment>
    );
  };
  return (
    <AbsoluteFill style={{background: th.light ? 'radial-gradient(ellipse 80% 70% at 50% 30%, #FFFFFF 0%, #FFF8EF 70%)' : 'radial-gradient(ellipse 80% 70% at 50% 30%, #23201C 0%, #100E0C 70%)'}}>
      {title ? <div style={{position: 'absolute', left: 0, right: 0, top: 60, textAlign: 'center', fontFamily: F.display, fontSize: 44, color: th.light ? C.ink : C.cream, opacity: enter}}>{tight(title)}</div> : null}
      {side(left, 'L', 960 - 230 - CW - 40)}
      {side(right, 'R', 960 + 230 + 40)}
    </AbsoluteFill>
  );
};
