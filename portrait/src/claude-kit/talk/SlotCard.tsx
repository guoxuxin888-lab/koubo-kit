// CK83 竖排清单卡（2026-11-09 从“小Lin说”M05“三大关键”、M08“迪士尼核心问题”、M10“为什么开源”吸收；颜色字体走品牌）。
// 一张竖卡、一个标题、2–4 个空槽：讲到哪个翻出哪个；片子中间插别的画面，过一会儿硬切回来补下一个；
// 人物在两次之间说话时，卡缩成左侧一列小签（side），已经讲过的几条一直挂着。
// 实测（逐帧 d2/S1 S2 S3、频谱）：
//   第一次进：硬切到空卡，卡框 0.13 秒放大落定，空槽每隔 2 帧掉进来一个（关键一 / 关键二 / 关键三，背后一个大“？”）；
//     卡框落定有一声低的落地 + 后面一段轻的空气声（槽掉进来）
//   回访：硬切回来，卡已经是上次的状态，下一个要讲的槽先变亮（提示“要说这个了”），卡带一点 3D 斜；人物圆头像压在卡右上角（调用方放）
//   揭晓：槽里换成答案，刚揭晓那一下金色底，过一会儿退成深色 + 金边
// 作者 2026-11-09 定：人物 ↔ 卡不要硬切 → 换模式 0.45 秒过渡（SLOT_TRANS）：人物缩成头像时卡在后面淡入，人物放大回来时卡在后面淡掉，
//   左侧小签跟着人滑进、0.25 秒淡出；Presenter 镜头配 dur 0.9（乘 PACE 0.5 = 0.45 秒）。
// 标题左对齐、右边让出 190 给压在卡右上角的人物头像（SLOT_AVATAR）。
// 场合：“三大关键”“开店三个坑”“选机油看三点”——一个要讲很久的清单，中间会岔出去讲细节。
import {LightBackdrop, useKitTheme} from '../core/kitTheme';
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type SlotItem = {
  /** 揭晓后的字 */
  text: string;
  /** 揭晓前的占位字（默认“第一 / 第二 …”） */
  hint?: string;
  /** bad = 揭晓时红底（坑、问题），默认金底 */
  tone?: 'good' | 'bad';
};
export type SlotStep = {
  at: number;
  /** full 整卡 · side 左侧小签 · hide */
  mode?: 'full' | 'side' | 'hide';
  /** 揭晓第几个（0 起） */
  reveal?: number;
  /** 先点亮第几个（下一个要讲的） */
  next?: number | null;
};

/** 卡的几何（人物圆头像压在右上角：SLOT_AVATAR） */
export const SLOT_CARD = {x: 170, y: 300, w: 740, slotH: 210} as const;
export const SLOT_AVATAR = {x: SLOT_CARD.x + SLOT_CARD.w - 150, y: SLOT_CARD.y - 70, d: 220} as const;

const HINTS = ['第一', '第二', '第三', '第四'];

/** 换模式的过渡时长（秒），和 Presenter 镜头 dur 0.9 × PACE 对齐 */
export const SLOT_TRANS = 0.45;

type St = {mode: 'full' | 'side' | 'hide'; prevMode: 'full' | 'side' | 'hide'; modeAt: number; fullAt: number; entries: number; revealAt: Map<number, number>; next: number | null; nextAt: number};
const stateAt = (steps: SlotStep[], t: number): St => {
  const s: St = {mode: 'hide', prevMode: 'hide', modeAt: -99, fullAt: -99, entries: 0, revealAt: new Map(), next: null, nextAt: -99};
  for (const st of steps) {
    if (t < st.at) break;
    if (st.mode && st.mode !== s.mode) {
      if (st.mode === 'full') {
        s.entries += 1;
        s.fullAt = st.at;
      }
      s.prevMode = s.mode;
      s.mode = st.mode;
      s.modeAt = st.at;
    }
    if (st.next !== undefined) {
      s.next = st.next;
      s.nextAt = st.at;
    }
    if (st.reveal !== undefined && !s.revealAt.has(st.reveal)) {
      s.revealAt.set(st.reveal, st.at);
      if (s.next === st.reveal) s.next = null;
    }
  }
  return s;
};

/** 第一次进：land + 每个槽一声 click（2 帧一个）；回访：click；揭晓：ding（bad 用 subdrop）；缩成小签：whoosh-soft */
export const slotSfx = (items: SlotItem[], steps: SlotStep[], fps: number): SfxHit[] => {
  const hits: SfxHit[] = [];
  let mode = 'hide';
  let entries = 0;
  for (const st of steps) {
    const f = Math.round(st.at * fps);
    if (st.mode && st.mode !== mode) {
      if (st.mode === 'full') {
        entries += 1;
        if (entries === 1) hits.push({at: f + 1, name: 'land'}, ...items.map((_, i) => ({at: f + 4 + i * 2, name: (i % 2 ? 'click2' : 'click') as 'click' | 'click2', volume: 0.18})));
        else hits.push({at: f, name: 'click'});
      }
      if (st.mode === 'side') hits.push({at: f, name: 'whoosh-soft'});
      mode = st.mode;
    }
    if (st.reveal !== undefined) hits.push({at: f, name: items[st.reveal]?.tone === 'bad' ? 'subdrop' : 'ding'});
  }
  return hits;
};

export const SlotCard: React.FC<{
  title: string;
  items: SlotItem[];
  steps: SlotStep[];
  /** 左侧小签的上沿（人物胸前左边） */
  sideY?: number;
  /** 分层：full 只画整卡（放 Presenter under，头像压在卡上）· over 只画小签（放 Presenter 上面）· all 都画 */
  layer?: 'all' | 'full' | 'over';
}> = ({title, items, steps, sideY = 880, layer = 'all'}) => {
  const t = useSec();
  // 亮色（2026-11-23）：奶油舞台 + 白卡 + 红框；没揭晓的槽淡墨，揭晓闪色照旧，之后退成墨黑字 + 色边。左侧小签本来就是深色实底，照旧
  const lt = useKitTheme().light;
  const s = stateAt(steps, t);
  const since = t - s.modeAt;
  const tk = clamp01(since / SLOT_TRANS);
  const leaving = tk < 1 ? s.prevMode : null;
  // 第一次进卡自己有落下动画；回访时 0.3 秒淡入；离开时人物放大盖过来、卡在后面淡掉
  const fullA = s.mode === 'full' ? (s.entries === 1 ? 1 : E.out(clamp01(since / 0.3))) : leaving === 'full' ? 1 - E.in(tk) : 0;
  // 和 Presenter 同一条 E.inOut：人物落位时小签也到位
  const sideA = s.mode === 'side' ? E.inOut(tk) : leaving === 'side' ? 1 - E.out(clamp01(since / 0.25)) : 0;
  const drawFull = layer !== 'over' && fullA > 0;
  const drawSide = layer !== 'full' && sideA > 0;
  if (!drawFull && !drawSide) return null;
  const list = items.slice(0, 4);
  const toneCol = (it: SlotItem) => (it.tone === 'bad' ? C.red : C.yellow);
  const sideView = () => {
    const k = sideA;
    const shown = list.map((it, i) => ({it, i})).filter(({i}) => s.revealAt.has(i));
    return (
      <AbsoluteFill key="side" style={{pointerEvents: 'none'}}>
        <div style={{position: 'absolute', left: 56, top: sideY, display: 'flex', flexDirection: 'column', gap: 14, opacity: k, transform: `translateX(${(1 - k) * -60}px)`}}>
          <div style={{alignSelf: 'flex-start', padding: '10px 24px', borderRadius: 12, background: C.yellow, fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.ink, whiteSpace: 'nowrap'}}>{title}</div>
          {shown.map(({it, i}) => (
            <div key={i} style={{alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 16, padding: '10px 26px 10px 14px', borderRadius: 12, background: rgba('#0E0D0B', 0.84), borderLeft: `8px solid ${toneCol(it)}`, fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, whiteSpace: 'nowrap', boxShadow: '0 8px 24px rgba(0,0,0,0.45)'}}>
              <span style={{color: toneCol(it)}}>{i + 1}</span>
              {it.text}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    );
  };
  // full：第一次进卡框 0.13 秒落定、槽每 2 帧掉一个；回访淡入、带 3D 斜
  const first = s.entries === 1;
  const sinceIn = t - s.fullAt;
  const frameK = first ? E.back(clamp01(sinceIn / 0.13)) : 1;
  const tilt = first ? 0 : 1;
  const cardH = 190 + list.length * (SLOT_CARD.slotH + 24) + 40;
  const fullView = () => (
    <AbsoluteFill key="full" style={{background: lt ? C.cream : C.stage, opacity: fullA}}>
      {lt ? (
        <LightBackdrop glowAt="50% 40%" />
      ) : (
        <>
          {/* 底：暖黑 + 细网格 */}
          <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.04)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
          <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${rgba(C.yellow, 0.08)}, transparent 60%)`}} />
        </>
      )}
      <div
        style={{
          position: 'absolute',
          left: SLOT_CARD.x,
          top: SLOT_CARD.y,
          width: SLOT_CARD.w,
          height: cardH,
          borderRadius: 26,
          background: lt ? '#FFFFFF' : 'linear-gradient(180deg, rgba(30,28,24,0.97), rgba(16,15,13,0.97))',
          border: lt ? `3px solid ${rgba(C.red, 0.7)}` : `3px solid ${rgba(C.yellow, 0.55)}`,
          boxShadow: lt ? '0 30px 70px rgba(20,20,20,0.16)' : `0 40px 90px rgba(0,0,0,0.6), inset 0 0 0 1px ${rgba(C.cream, 0.08)}`,
          transform: `perspective(1600px) rotateY(${-10 * tilt}deg) rotateX(${3 * tilt}deg) scale(${0.9 + 0.1 * frameK})`,
          transformOrigin: '50% 30%',
          opacity: first ? clamp01(sinceIn / 0.05) : 1,
        }}
      >
        <div style={{height: 170, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', paddingLeft: 50, paddingRight: 190, whiteSpace: 'nowrap', fontFamily: F.smiley, fontWeight: 400, fontSize: Math.min(104, (SLOT_CARD.w - 240) / Math.max(1, [...title].length)), color: lt ? C.red : C.yellow, letterSpacing: '0.06em', textShadow: lt ? 'none' : `0 0 24px ${rgba(C.yellow, 0.35)}`}}>{title}</div>
        {list.map((it, i) => {
          const drop = first ? E.out(clamp01((sinceIn - 0.067 * (i + 1)) / 0.1)) : 1;
          const rAt = s.revealAt.get(i);
          const rev = rAt !== undefined ? E.out(clamp01((t - rAt) / 0.25)) : 0;
          // 刚揭晓 1.2 秒金 / 红底，之后退成深色 + 色边
          const flash = rAt !== undefined ? 1 - E.inOut(clamp01((t - rAt - 1.2) / 0.5)) : 0;
          const isNext = s.next === i && rAt === undefined ? E.out(clamp01((t - s.nextAt) / 0.2)) : 0;
          const col = toneCol(it);
          const bg = rev > 0 ? `linear-gradient(180deg, ${rgba(col, 0.92 * flash + 0.06)}, ${rgba(col, 0.78 * flash + 0.03)})` : lt ? `linear-gradient(180deg, ${rgba(C.ink, 0.05 + 0.04 * isNext)}, ${rgba(C.ink, 0.03 + 0.03 * isNext)})` : `linear-gradient(180deg, ${rgba('#FFFFFF', 0.1 + 0.16 * isNext)}, ${rgba('#FFFFFF', 0.05 + 0.1 * isNext)})`;
          return (
            <div
              key={i}
              style={{
                position: 'relative',
                margin: '0 50px 24px',
                height: SLOT_CARD.slotH,
                borderRadius: 18,
                overflow: 'hidden',
                background: bg,
                border: `2px solid ${rev > 0 ? rgba(col, 0.9) : lt ? rgba(C.ink, 0.14 + 0.36 * isNext) : rgba(C.cream, 0.18 + 0.3 * isNext)}`,
                boxShadow: isNext > 0 ? (lt ? `0 10px ${28 * isNext}px rgba(20,20,20,${0.14 * isNext})` : `0 0 ${36 * isNext}px ${rgba(C.cream, 0.25 * isNext)}`) : rev > 0 ? `0 0 ${30 * flash}px ${rgba(col, 0.5 * flash)}` : undefined,
                opacity: drop,
                transform: `translateY(${(1 - drop) * -40}px)`,
              }}
            >
              {/* 背后的大“？” */}
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.smiley, fontSize: 240, color: lt ? rgba(C.ink, 0.06 * (1 - rev)) : rgba(C.cream, 0.07 * (1 - rev)), lineHeight: 1}}>?</div>
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 500}}>
                <div style={{position: 'absolute', fontFamily: F.smiley, fontWeight: 400, fontSize: 72, color: lt ? rgba(C.ink, 0.45 + 0.4 * isNext) : rgba(C.cream, 0.55 + 0.35 * isNext), transform: `rotateX(${rev * 90}deg)`, opacity: 1 - rev, whiteSpace: 'nowrap'}}>{it.hint ?? HINTS[i]}</div>
                <div style={{position: 'absolute', fontFamily: F.smiley, fontWeight: 400, fontSize: Math.min(100, (SLOT_CARD.w - 180) / Math.max(1, [...it.text].length)), color: flash > 0.5 ? C.ink : lt ? C.ink : C.cream, transform: `rotateX(${(rev - 1) * 90}deg) scale(${1 + 0.08 * (1 - rev)})`, opacity: rev, whiteSpace: 'nowrap'}}>{it.text}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
  return (
    <>
      {drawFull ? fullView() : null}
      {drawSide ? sideView() : null}
    </>
  );
};

/** 演示 / 片子里给 Presenter 用：full 时头像压在卡右上角 */
export const slotAvatarBox = () => ({x: SLOT_AVATAR.x, y: SLOT_AVATAR.y, w: SLOT_AVATAR.d, h: SLOT_AVATAR.d});
