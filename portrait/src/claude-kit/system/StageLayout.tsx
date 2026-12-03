// CK53 人物 × 画面 主次版式（2026-10-20 从参考片 10 / 09 / 11 吸收：只学“谁是主角 → 人物框放哪”和框之间怎么变，颜色字体不学）。
// 一个 Presenter（人声不断）+ 一个画面层，按 steps 在 8 个预设之间缓动变形（0.45 秒）：
//   full       人物满屏（默认）
//   top        上画面、下人物（人和画面一样重要；字幕放两块的接缝）
//   bottom     上人物、下画面（同 CK51 SplitStage 的骨架）
//   mediaMain  画面为主：画面满屏，人物缩成小卡压在画面下沿，字幕在小卡下面
//   personMain 人物为主：人物满屏，画面做成小卡压在人物下方
//   center     人物居中：背景换成虚化的画面，人物圆框居中，可加弧形字（arc）
//   corner     人物在边角：画面横条放中间，人物圆头像右上，左上一行大字标题（title）
//   lowRight   画面满屏，人物方窗放右下（讲解截图 / 文档时）
//   pieces     蒙版切块：人物大块在上 + 一块局部特写（手、产品）错开放右下，突出细节
// 场合：口播里要“给画面让位”的时候按主次挑；同一条片子来回切 2–3 种就够，切换落在句子之间。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, clamp01, rgba, track, useSec} from '../core/time';
import {Presenter, Shot, SourceFocus, SourceFocusKey} from '../core/presenter';
import {GradeKind} from '../core/grade';

export type StagePreset = 'full' | 'top' | 'bottom' | 'mediaMain' | 'personMain' | 'center' | 'corner' | 'lowRight' | 'pieces';
export type StageMedia = {src: string; kind?: 'video' | 'image'; from?: number};
export type StageStep = {
  at: number;
  layout: StagePreset;
  /** 这一步画面层放什么（不写沿用上一步） */
  media?: StageMedia;
  /** corner：左上大字标题 */
  title?: string;
  /** center：圆框下方的弧形字 */
  arc?: string;
  /** center：圆框上方的弧形字 */
  arcTop?: string;
  /** 弧形字出现时刻（对准口播说到它；不写 = 这一步开始后 0.35 / 0.25 秒） */
  arcAt?: number;
  arcTopAt?: number;
  /** 覆盖这一步的人物镜头（近景原片要调小倍数、或用预设外的位置；画面框仍按 layout） */
  shot?: Omit<Shot, 'at'>;
};

type Box = {x: number; y: number; w: number; h: number; r: number};
/** 每个预设：人物镜头 + 画面框（op 0 = 画面不显示）+ 画面要不要虚化 */
const PRESET: Record<StagePreset, {shot: Omit<Shot, 'at'>; media: Box & {op: number; blur: number; dim: number}}> = {
  full: {shot: {mode: 'full'}, media: {x: 0, y: 0, w: W, h: H, r: 0, op: 0, blur: 0, dim: 0}},
  top: {shot: {mode: 'rect', box: {x: 0, y: 860, w: W, h: H - 860}, zoom: 1.15, radius: 0, ring: 0}, media: {x: 0, y: 0, w: W, h: 860, r: 0, op: 1, blur: 0, dim: 0}},
  bottom: {shot: {mode: 'rect', box: {x: 0, y: 0, w: W, h: 1000}, zoom: 1.2, radius: 0, ring: 0}, media: {x: 0, y: 1000, w: W, h: H - 1000, r: 0, op: 1, blur: 0, dim: 0}},
  mediaMain: {shot: {mode: 'rect', box: {x: 390, y: 1130, w: 300, h: 360}, zoom: 1.7}, media: {x: 0, y: 0, w: W, h: H, r: 0, op: 1, blur: 0, dim: 0.12}},
  personMain: {shot: {mode: 'full'}, media: {x: 140, y: 1150, w: 800, h: 450, r: 26, op: 1, blur: 0, dim: 0}},
  center: {shot: {mode: 'circle', box: {x: 290, y: 560, w: 500, h: 500}, zoom: 2.3}, media: {x: 0, y: 0, w: W, h: H, r: 0, op: 1, blur: 22, dim: 0.45}},
  corner: {shot: {mode: 'circle', box: {x: 770, y: 190, w: 250, h: 250}, zoom: 2.6}, media: {x: 0, y: 560, w: W, h: 760, r: 0, op: 1, blur: 0, dim: 0}},
  lowRight: {shot: {mode: 'rect', box: {x: 610, y: 1080, w: 410, h: 520}, zoom: 1.35}, media: {x: 0, y: 0, w: W, h: H, r: 0, op: 1, blur: 0, dim: 0.1}},
  pieces: {shot: {mode: 'rect', box: {x: 110, y: 330, w: 860, h: 760}, zoom: 1.15, radius: 26}, media: {x: 0, y: 0, w: W, h: H, r: 0, op: 1, blur: 26, dim: 0.6}},
};
/** 每个预设普通字幕建议放的高度（字幕中线 y）：给 PortraitCaptions / CK52 盒子参考 */
export const STAGE_CAPTION_Y: Record<StagePreset, number> = {
  full: 1450, top: 860, bottom: 1000, mediaMain: 1560, personMain: 1450, center: 1220, corner: 1400, lowRight: 1450, pieces: 1660,
};
const DUR = 0.45;

const MediaView: React.FC<{m: StageMedia}> = ({m}) =>
  m.kind === 'video' || /\.(mp4|mov|webm)$/i.test(m.src) ? (
    <OffthreadVideo src={staticFile(m.src)} muted trimBefore={m.from ? Math.round(m.from * 30) : undefined} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  ) : (
    <Img src={staticFile(m.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  );

/** 沿圆弧排字（顶部 / 底部），逐字转进来 */
export const ArcText: React.FC<{text: string; cx: number; cy: number; r: number; side?: 'top' | 'bottom'; at: number; size?: number; color?: string; until?: number; font?: string; weight?: number}> = ({text, cx, cy, r, side = 'bottom', at, size = 76, color = C.cream, until, font = F.smiley, weight = 400}) => {
  const t = useSec();
  if (t < at) return null;
  const ch = [...text];
  const step = (size * 1.05) / r; // 每个字占的弧度
  const span = step * (ch.length - 1);
  const out = until !== undefined ? clamp01((t - until) / 0.3) : 0;
  if (out >= 1) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 1 - out}}>
      {ch.map((c, i) => {
        const k = E.out(clamp01((t - at - i * 0.05) / 0.35));
        // bottom：从左到右是 +π/2 往两边；字头朝外（朝下）会倒，所以底部字头朝圆心
        const a = side === 'bottom' ? Math.PI / 2 + span / 2 - i * step : -Math.PI / 2 - span / 2 + i * step;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        const rot = side === 'bottom' ? (a * 180) / Math.PI - 90 : (a * 180) / Math.PI + 90;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: `translate(-50%, -50%) rotate(${rot + (1 - k) * (side === 'bottom' ? 40 : -40)}deg) scale(${0.6 + 0.4 * k})`,
              opacity: k,
              fontFamily: font, fontWeight: weight,
              fontSize: size,
              color,
              textShadow: '0 4px 14px rgba(0,0,0,0.6)',
              whiteSpace: 'nowrap',
            }}
          >
            {c}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const StageLayout: React.FC<{
  steps: StageStep[];
  /** 口播原片（同 Presenter） */
  src?: string;
  from?: number;
  native?: {w: number; h: number};
  audio?: string;
  sourceFocus?: SourceFocus;
  sourceFocusTrack?: SourceFocusKey[];
  fullZoom?: number;
  grade?: GradeKind;
  muted?: boolean;
  /** pieces 的局部特写对准原片哪里（原片像素；默认脸下方 330px，半身机位大约是手；全身机位传 detailFocus） */
  detailFocus?: SourceFocus;
  /** 盖在最上面（字幕、CK52 花字） */
  children?: React.ReactNode;
  /** 弧形字 / 角标题的字体（F 的键，默认 smiley 得意黑）；puhui 自动用 900 */
  textFont?: keyof typeof F;
}> = ({steps, src, from = 0, native, audio, sourceFocus, sourceFocusTrack, fullZoom, grade, muted, detailFocus, children, textFont = 'smiley'}) => {
  const tf = {fontFamily: F[textFont], fontWeight: textFont === 'puhui' ? 900 : textFont === 'body' ? 800 : 400};
  const t = useSec();
  const shots: Shot[] = steps.map((s) => ({at: s.at, dur: DUR, ...(s.shot ?? PRESET[s.layout].shot)}));
  const pick = (f: keyof (typeof PRESET)['full']['media']) =>
    track(
      t,
      steps.map((s) => ({at: s.at, v: PRESET[s.layout].media[f], dur: DUR})),
      DUR,
      E.inOut,
      PRESET[steps[0].layout].media[f],
    );
  const m = {x: pick('x'), y: pick('y'), w: pick('w'), h: pick('h'), r: pick('r'), op: pick('op'), blur: pick('blur'), dim: pick('dim')};
  // 当前 / 上一个画面素材（换素材时 0.3 秒叠化）
  let cur = -1;
  steps.forEach((s, i) => {
    if (t >= s.at) cur = i;
  });
  const mediaAt = (idx: number): {m?: StageMedia; at: number} => {
    for (let i = idx; i >= 0; i--) if (steps[i].media) return {m: steps[i].media, at: steps[i].at};
    return {at: 0};
  };
  const now = mediaAt(Math.max(0, cur));
  const prev = now.at > 0 ? mediaAt(steps.findIndex((s) => s.at === now.at) - 1) : {at: 0};
  const xf = clamp01((t - now.at) / 0.3);
  const step = steps[Math.max(0, cur)];
  const stepK = E.out(clamp01((t - step.at - 0.2) / 0.4));
  const piecesK = step.layout === 'pieces' ? E.inOut(clamp01((t - step.at - 0.25) / 0.45)) : 0;
  const ctr = PRESET.center.shot.box!;
  const mediaLayer = (
    <div style={{position: 'absolute', left: m.x, top: m.y, width: m.w, height: m.h, borderRadius: m.r, overflow: 'hidden', opacity: m.op, background: C.stage, boxShadow: m.r > 1 ? '0 20px 50px rgba(0,0,0,0.5)' : undefined}}>
      <div style={{position: 'absolute', inset: -40, filter: m.blur > 0.5 ? `blur(${m.blur}px)` : undefined}}>
        {prev.m && xf < 1 ? (
          <AbsoluteFill>
            <MediaView m={prev.m} />
          </AbsoluteFill>
        ) : null}
        {now.m ? (
          <AbsoluteFill style={{opacity: prev.m ? xf : 1}}>
            <MediaView m={now.m} />
          </AbsoluteFill>
        ) : null}
      </div>
      {m.dim > 0.01 ? <AbsoluteFill style={{background: rgba('#000000', m.dim)}} /> : null}
    </div>
  );
  // personMain：画面小卡要压在人物上面，其余画面在人物下面
  const mediaOnTop = step.layout === 'personMain';
  // 不铺底色：调用方下面垫的东西（结构段画面）在人物缩小时要露出来
  return (
    <AbsoluteFill>
      <Presenter
        shots={shots}
        src={src}
        from={from}
        native={native}
        audio={audio}
        sourceFocus={sourceFocus}
        sourceFocusTrack={sourceFocusTrack}
        fullZoom={fullZoom}
        grade={grade}
        muted={muted}
        under={mediaOnTop ? undefined : mediaLayer}
        over={mediaOnTop ? mediaLayer : undefined}
      />
      {piecesK > 0 ? (
        <div style={{position: 'absolute', left: 560, top: 1130, width: 400, height: 400, opacity: piecesK, transform: `translateY(${(1 - piecesK) * 60}px)`}}>
          <Presenter
            shots={[{at: 0, mode: 'rect', box: {x: 0, y: 0, w: 400, h: 400}, zoom: 2.4, radius: 22}]}
            src={src}
            from={from}
            native={native}
            sourceFocus={detailFocus ?? {x: (sourceFocus?.x ?? 490), y: (sourceFocus?.y ?? 640) + 330}}
            fullZoom={fullZoom}
            grade={grade}
            muted
          />
        </div>
      ) : null}
      {step.layout === 'corner' && step.title ? (
        <div style={{position: 'absolute', left: 60, top: 250, width: 680, ...tf, fontSize: 104, lineHeight: 1.08, color: C.cream, textShadow: '0 6px 18px rgba(0,0,0,0.55)', opacity: stepK, transform: `translateX(${(1 - stepK) * -40}px)`}}>
          {step.title}
        </div>
      ) : null}
      {step.layout === 'center' && step.arc ? <ArcText text={step.arc} cx={ctr.x + ctr.w / 2} cy={ctr.y + ctr.h / 2} r={ctr.w / 2 + 64} side="bottom" at={step.arcAt ?? step.at + 0.35} font={tf.fontFamily} weight={tf.fontWeight} /> : null}
      {step.layout === 'center' && step.arcTop ? <ArcText text={step.arcTop} cx={ctr.x + ctr.w / 2} cy={ctr.y + ctr.h / 2} r={ctr.w / 2 + 64} side="top" at={step.arcTopAt ?? step.at + 0.25} color={C.yellow} font={tf.fontFamily} weight={tf.fontWeight} /> : null}
      {children}
    </AbsoluteFill>
  );
};
