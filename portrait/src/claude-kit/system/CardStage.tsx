// CK53 变体两种（2026-11-09 从竖版字幕参考片 S02《精剪口播效果展示》吸收；颜色字体走品牌）。
// ① CardCaption 居中圆角卡 + 两行字幕：人物缩成画面中间一张竖的圆角卡，底下两行字——第一行白色正常、第二行红色更大（要点）；
//    实测 S02 8.1–9.2：人物卡斜着进来、0.8 秒转正落定（E.out）；第二行 0.1 秒从左往右擦出来带一点虚；背景暗底 + 细纹。
// ② TitleFlank 顶部标题卡 + 两侧巨字夹人：头顶一张暗色标题卡（大标题红 + 一行小标题打字式出），再在人物两边砸两列金色巨字；
//    实测 S02 2.8–4.8：标题卡 0.2 秒从上滑下，小标题 0.3 秒从左往右出；巨字 0.2 秒带动态模糊冲进来再落定（4.5–4.7），左一列右一列，按行读。
// 作者 2026-11-09 定不硬切：人物进卡 / 出卡都是 0.45 秒（cardShots）；卡进来时带 6° 斜，0.6 秒转正。
// 字：两行字幕 64 / 96，标题 120、小标题 64、巨字 190，全部得意黑。
// 场合：①一句话里后半句是重点（“别以为……只是……”），把人框起来让字当主角；②开一个新话题 + 一个强判断（“熬夜 / 有多严重”）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, PACE, clamp01, mix, rgba, useSec} from '../core/time';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export const CARD_BOX = {x: 200, y: 260, w: 680, h: 900} as const;
export const CARD_TRANS = 0.45;

/** 人物镜头：进卡 0.45 秒缩成居中圆角卡（无白边），出卡放大回满屏 */
export const cardShots = (windows: {at: number; until: number}[], zoom = 1.65): Shot[] => {
  const md = CARD_TRANS / PACE;
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const w of windows) {
    out.push({at: w.at, mode: 'rect', box: {...CARD_BOX}, zoom, radius: 36, ring: 0, dur: w.at > 0 ? md : 0.001});
    if (Number.isFinite(w.until)) out.push({at: w.until, mode: 'full', dur: md});
  }
  return out;
};

/** 卡后面的暗底（放 Presenter under）：暖黑 + 斜纹 + 卡的投影 */
export const CardBackdrop: React.FC<{windows: {at: number; until: number}[]}> = ({windows}) => {
  const t = useSec();
  const w = windows.find((x) => t >= x.at && t < x.until + CARD_TRANS);
  if (!w) return null;
  const k = E.out(clamp01((t - w.at) / 0.3)) * (t >= w.until ? 1 - E.in(clamp01((t - w.until) / CARD_TRANS)) : 1);
  return (
    <AbsoluteFill style={{background: C.stage, opacity: k}}>
      <AbsoluteFill style={{backgroundImage: `repeating-linear-gradient(45deg, ${rgba(C.cream, 0.035)} 0 2px, transparent 2px 26px)`}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${rgba(C.yellow, 0.1)}, transparent 60%)`}} />
      <div style={{position: 'absolute', left: CARD_BOX.x, top: CARD_BOX.y, width: CARD_BOX.w, height: CARD_BOX.h, borderRadius: 36, boxShadow: '0 40px 90px rgba(0,0,0,0.7)'}} />
    </AbsoluteFill>
  );
};

/** 卡进来时的 6° 斜：把 Presenter 包在里面用（0.6 秒转正） */
export const CardTilt: React.FC<{windows: {at: number; until: number}[]; children: React.ReactNode}> = ({windows, children}) => {
  const t = useSec();
  const w = windows.find((x) => t >= x.at && t < x.until);
  // 满屏时不斜（不露角）：跟着缩小斜起来，0.3 秒后开始转正，0.8 秒落定
  const shrink = w ? E.inOut(clamp01((t - w.at) / CARD_TRANS)) : 0;
  const settle = w ? E.out(clamp01((t - w.at - 0.3) / 0.5)) : 1;
  const rot = w ? -6 * shrink * (1 - settle) : 0;
  return <AbsoluteFill style={{transform: `rotate(${rot}deg)`, transformOrigin: `${CARD_BOX.x + CARD_BOX.w / 2}px ${CARD_BOX.y + CARD_BOX.h / 2}px`}}>{children}</AbsoluteFill>;
};

export type TwoLine = {at: number; until: number; line1: string; line2?: string; line2At?: number};

/** 两行字幕：第一行白 64，第二行红 96（0.15 秒从左往右擦出、带虚）。放在卡下沿，左对齐 */
export const CardCaption: React.FC<{lines: TwoLine[]}> = ({lines}) => {
  const t = useSec();
  const cur = lines.find((l) => t >= l.at && t < l.until + 0.15);
  if (!cur) return null;
  const out = t >= cur.until ? E.out(clamp01((t - cur.until) / 0.15)) : 0;
  const k1 = E.out(clamp01((t - cur.at) / 0.15));
  const l2At = cur.line2At ?? cur.at;
  const k2 = cur.line2 ? E.out(clamp01((t - l2At) / 0.15)) : 0;
  const left = CARD_BOX.x + 30;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 1 - out}}>
      <div style={{position: 'absolute', left, top: CARD_BOX.y + CARD_BOX.h - 170, fontFamily: F.smiley, fontSize: 64, color: C.cream, opacity: k1, textShadow: '0 3px 10px rgba(0,0,0,0.85)', whiteSpace: 'nowrap'}}>{cur.line1}</div>
      {cur.line2 ? (
        <div style={{position: 'absolute', left, top: CARD_BOX.y + CARD_BOX.h - 90, fontFamily: F.smiley, fontSize: 96, lineHeight: 1.1, color: C.red, whiteSpace: 'nowrap', clipPath: `inset(0 ${(1 - k2) * 100}% 0 0)`, filter: k2 < 1 ? `blur(${(1 - k2) * 6}px)` : undefined, textShadow: `0 0 2px ${C.cream}, 0 4px 14px rgba(0,0,0,0.7)`, WebkitTextStroke: `2px ${rgba('#FFFFFF', 0.85)}`, paintOrder: 'stroke fill'}}>{cur.line2}</div>
      ) : null}
    </AbsoluteFill>
  );
};

export const cardCaptionSfx = (lines: TwoLine[], windows: {at: number; until: number}[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  return [
    ...windows.flatMap((w): SfxHit[] => [{at: f(w.at), name: 'whoosh-soft', volume: 0.22}, ...(Number.isFinite(w.until) ? [{at: f(w.until), name: 'whoosh-soft' as const, volume: 0.18}] : [])]),
    ...lines.filter((l) => l.line2).map((l): SfxHit => ({at: f(l.line2At ?? l.at), name: 'knock', volume: 0.24})),
  ];
};

// ── ② 顶部标题卡 + 两侧巨字夹人 ──
export type TitleFlankSpec = {
  at: number;
  until: number;
  title: string;
  sub?: string;
  /** 小标题出现时间（默认标题后 0.5 秒） */
  subAt?: number;
  /** 两列巨字：左列、右列，每列 1–2 个字（按行读：左上右上、左下右下） */
  flank?: {at: number; left: string; right: string};
};

export const TitleFlank: React.FC<{specs: TitleFlankSpec[]}> = ({specs}) => {
  const t = useSec();
  const s = specs.find((x) => t >= x.at && t < x.until + 0.2);
  if (!s) return null;
  const out = t >= s.until ? E.out(clamp01((t - s.until) / 0.2)) : 0;
  const k = E.out(clamp01((t - s.at) / 0.2));
  const subAt = s.subAt ?? s.at + 0.5;
  const sk = s.sub ? E.out(clamp01((t - subAt) / 0.3)) : 0;
  const col = (text: string, x: number, at: number, i: number) => {
    const fk = E.out(clamp01((t - at - i * 0.05) / 0.2));
    return (
      <div key={i} style={{position: 'absolute', left: x, top: 880, width: 230, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: fk, transform: `scale(${mix(1.6, 1, fk)})`, filter: fk < 1 ? `blur(${(1 - fk) * 18}px)` : undefined}}>
        {[...text].map((ch, j) => (
          <div key={j} style={{fontFamily: F.smiley, fontSize: 190, lineHeight: 1.02, color: C.yellow, textShadow: `0 6px 0 ${rgba('#6B4A00', 0.9)}, 0 12px 30px rgba(0,0,0,0.55)`}}>{ch}</div>
        ))}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 1 - out}}>
      <div style={{position: 'absolute', left: 60, right: 60, top: 110, height: 280, borderRadius: 24, overflow: 'hidden', background: `linear-gradient(180deg, ${rgba('#1B1714', 0.94)}, ${rgba('#0E0D0B', 0.9)})`, border: `2px solid ${rgba(C.cream, 0.18)}`, boxShadow: '0 20px 50px rgba(0,0,0,0.55)', transform: `translateY(${(1 - k) * -320}px)`}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 26, textAlign: 'center', fontFamily: F.smiley, fontSize: 120, lineHeight: 1, color: C.red, letterSpacing: '0.12em', textShadow: `0 0 26px ${rgba(C.red, 0.4)}`}}>{s.title}</div>
        {s.sub ? <div style={{position: 'absolute', left: 0, right: 0, top: 172, textAlign: 'center', fontFamily: F.smiley, fontSize: 64, color: C.cream, clipPath: `inset(0 ${(1 - sk) * 100}% 0 0)`}}>{s.sub}</div> : null}
      </div>
      {s.flank && t >= s.flank.at ? (
        <>
          {col(s.flank.left, 40, s.flank.at, 0)}
          {col(s.flank.right, W - 40 - 230, s.flank.at, 1)}
        </>
      ) : null}
    </AbsoluteFill>
  );
};

export const titleFlankSfx = (specs: TitleFlankSpec[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  return specs.flatMap((s): SfxHit[] => [
    {at: f(s.at), name: 'whoosh-fast', volume: 0.24},
    ...(s.sub ? [{at: f(s.subAt ?? s.at + 0.5), name: 'typing' as const, volume: 0.14}] : []),
    ...(s.flank ? [{at: f(s.flank.at), name: 'impact-deep' as const, volume: 0.3}] : []),
  ]);
};
