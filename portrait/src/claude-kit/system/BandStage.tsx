// CK80 中带素材（2026-11-09 从“小Lin说”12 条竖版财经口播吸收：只学版式、切法和音效配合，颜色字体走品牌）。
// 竖版 B-roll 的默认版式：人不离场。
//   person  人物满屏（半身，同 Presenter full）
//   band    横版素材放中间一条带（默认 y 400–1280），背后是同一素材放大虚化压暗铺满；人物缩成右上圆头像（仍是同一条口播，嘴在动）
// 实测（拆解 sheets/、逐帧 d2/B1 B2 B3）：人物 ↔ 中带是硬切（同一帧换完，头像也同一帧出现，没有缩放动画）；
//   中带里一句话常连切 2–4 个镜头，也是硬切；素材自己有运动，静图给慢推；字幕在带下方（y≈1370，正好是 CK47 的位置）。
//   切换处没有听到单独的音效，靠人声接住。
// 作者 2026-11-09 定：不照参考片硬切 → 人物 ↔ 中带 0.45 秒过渡（BAND_TRANS）：人物缩成头像的同时，中带从中线往上下打开、虚化底淡入；
//   回到人物时反过来；中带里连切的镜头 0.2 秒叠化。动起来了就配一层轻气声（cutSfx 默认开），章节签换字一声 click。
// 常驻章节签：左上一块签（打开市场 / 风控功能…），跨人物镜头和中带一直挂，换段才换字（M07 2:01–4:48、M10 1:41–6:13）。
// 场合：讲到一件事要给“看得见的东西”（门店实拍、施工过程、新闻画面），又不想让人消失；横素材直接用，不用裁成竖的。
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, staticFile} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, PACE, clamp01, rgba, useSec} from '../core/time';
import {Presenter, Shot, SourceFocus, SourceFocusKey} from '../core/presenter';
import {GradeKind} from '../core/grade';
import type {SfxHit} from '../core/sfx';
import {useKitTheme} from '../core/kitTheme';

export type BandClip = {src: string; kind?: 'video' | 'image'; from?: number};
/** 一段：从 at 开始，到下一段开始为止。clip 为空 = 人物满屏 */
export type BandSeg = {at: number; clip?: BandClip};
export type BandTag = {at: number; text: string};

/** 中带几何（演示里量的参考片：带高约 850–930，比 16:9 高，横素材按 cover 裁两边） */
export const BAND = {y: 400, h: 880, avatar: {x: 740, y: 250, d: 250}, captionBottom: 500} as const;

const isVideo = (c: BandClip) => c.kind === 'video' || /\.(mp4|mov|webm)$/i.test(c.src);

const ClipView: React.FC<{c: BandClip; t: number; dur: number; style?: React.CSSProperties}> = ({c, t, dur, style}) =>
  isVideo(c) ? (
    <OffthreadVideo src={staticFile(c.src)} muted trimBefore={c.from ? Math.round(c.from * 30) : undefined} style={{width: '100%', height: '100%', objectFit: 'cover', ...style}} />
  ) : (
    // 静图慢推：一段里从 1.0 推到 1.06
    <Img src={staticFile(c.src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + 0.06 * clamp01(t / Math.max(dur, 0.5))})`, ...style}} />
  );

/** 人物 ↔ 中带的过渡时长（秒），镜头 dur = BAND_TRANS / PACE */
export const BAND_TRANS = 0.45;
const CLIP_XFADE = 0.2;

/** 当前段 */
const segAt = (segs: BandSeg[], t: number) => {
  let i = -1;
  for (let k = 0; k < segs.length; k++) if (t >= segs[k].at) i = k;
  return i;
};

/** 常驻章节签：深色底 + 黄色竖条 + 得意黑 64；换字时上下翻 0.25 秒 */
export const BandTagView: React.FC<{tags: BandTag[]; x?: number; y?: number}> = ({tags, x = 56, y = 176}) => {
  const t = useSec();
  // 亮色（2026-11-23）：墨黑实底 + 品牌红竖条 + 奶油字，软投影——压在人身上、落在奶油舞台上都看得清
  const lt = useKitTheme().light;
  let i = -1;
  for (let k = 0; k < tags.length; k++) if (t >= tags[k].at) i = k;
  if (i < 0 || !tags[i].text) return null;
  const k = E.out(clamp01((t - tags[i].at) / 0.25));
  return (
    <div style={{position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'stretch', height: 104, borderRadius: 14, overflow: 'hidden', background: lt ? C.ink : rgba('#0E0D0B', 0.82), boxShadow: lt ? '0 10px 26px rgba(20,20,20,0.22)' : '0 10px 30px rgba(0,0,0,0.45)', border: lt ? 'none' : `1px solid ${rgba(C.cream, 0.16)}`, transform: `perspective(600px) rotateX(${(1 - k) * 80}deg)`, transformOrigin: '50% 0%', opacity: 0.3 + 0.7 * k}}>
      <div style={{width: 14, background: lt ? C.red : C.yellow}} />
      <div style={{padding: '0 30px 0 24px', display: 'flex', alignItems: 'center', fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, letterSpacing: '0.04em', whiteSpace: 'nowrap'}}>{tags[i].text}</div>
    </div>
  );
};

/** 章节签换字一声 click；人物 ↔ 中带一层轻气声（cutSfx: false 关掉） */
export const bandSfx = (o: {tags?: BandTag[]; segs?: BandSeg[]; cutSfx?: boolean}, fps: number): SfxHit[] => [
  ...(o.tags ?? []).filter((x) => x.text).map((x) => ({at: Math.round(x.at * fps), name: 'click' as const})),
  ...(o.cutSfx !== false ? (o.segs ?? []).filter((s, i, a) => i > 0 && !!s.clip !== !!a[i - 1].clip).map((s) => ({at: Math.round(s.at * fps), name: 'whoosh-soft' as const, volume: 0.18})) : []),
];

export const BandStage: React.FC<{
  segs: BandSeg[];
  tags?: BandTag[];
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
  /** 头像放左上还是右上（有章节签时默认右上） */
  avatarSide?: 'l' | 'r';
  /** 带的上沿和高度（素材是真 16:9 想不裁时传 h 608） */
  bandY?: number;
  bandH?: number;
  /** 盖在最上面（字幕、CK52 花字） */
  children?: React.ReactNode;
}> = ({segs, tags = [], src, from = 0, native, audio, sourceFocus, sourceFocusTrack, fullZoom, grade, muted, avatarSide = 'r', bandY = BAND.y, bandH = BAND.h, children}) => {
  const t = useSec();
  const i = segAt(segs, t);
  const cur = i >= 0 ? segs[i] : undefined;
  const next = i >= 0 ? segs[i + 1] : undefined;
  // 中带开合：最近一次“有素材 ↔ 没素材”切换的时间
  let changeAt = -99;
  for (let k = i; k > 0; k--) if (!!segs[k].clip !== !!segs[k - 1].clip) { changeAt = segs[k].at; break; }
  const tk = clamp01((t - changeAt) / BAND_TRANS);
  // 打开跟人物同一条 E.inOut；合上用 E.in：人物放大盖过来之前中带一直在，不露黑
  const open = cur?.clip ? (changeAt < -90 ? 1 : E.inOut(tk)) : changeAt < -90 ? 0 : 1 - E.in(tk);
  // 要画的素材：当前段的；正在合上时用上一个有素材的段
  let clipIdx = -1;
  for (let k = i; k >= 0; k--) if (segs[k].clip) { clipIdx = k; break; }
  const clipSeg = open > 0 && clipIdx >= 0 ? segs[clipIdx] : undefined;
  const segT = clipSeg ? t - clipSeg.at : 0;
  const segDur = clipSeg && segs[clipIdx + 1] ? segs[clipIdx + 1].at - clipSeg.at : 4;
  // 中带里连切：前一个镜头 0.2 秒叠化过去
  const prevSeg = clipSeg && clipIdx > 0 && segs[clipIdx - 1].clip && t - clipSeg.at < CLIP_XFADE ? segs[clipIdx - 1] : undefined;
  const xf = prevSeg ? E.out(clamp01((t - clipSeg!.at) / CLIP_XFADE)) : 1;
  const d = BAND.avatar.d;
  const ax = avatarSide === 'r' ? BAND.avatar.x : W - BAND.avatar.x - d;
  // 人物 ↔ 头像 0.45 秒过渡（第一段从 0 开始不动画）
  const md = BAND_TRANS / PACE;
  const shots: Shot[] = (segs.length ? segs : [{at: 0}]).map((s, k) => {
    const dur = k === 0 ? 0.001 : md;
    return s.clip ? {at: s.at, mode: 'circle', box: {x: ax, y: BAND.avatar.y, w: d, h: d}, zoom: 2.2, dur} : {at: s.at, mode: 'full', dur};
  });
  const clip = clipSeg?.clip;
  const cut = (1 - open) * bandH / 2;
  return (
    <AbsoluteFill style={{background: C.stage}}>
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
        under={
          clip ? (
            <AbsoluteFill>
              {/* 底：同一素材放大、虚化、压暗，加一层细网点 */}
              <AbsoluteFill style={{overflow: 'hidden', opacity: open}}>
                {prevSeg?.clip && xf < 1 ? <ClipView c={prevSeg.clip} t={t - prevSeg.at} dur={4} style={{position: 'absolute', inset: 0, filter: 'blur(28px) brightness(0.38) saturate(0.85)', transform: 'scale(1.25)'}} /> : null}
                <div style={{position: 'absolute', inset: 0, opacity: xf}}>
                  <ClipView c={clip} t={segT} dur={segDur} style={{filter: 'blur(28px) brightness(0.38) saturate(0.85)', transform: 'scale(1.25)'}} />
                </div>
              </AbsoluteFill>
              <AbsoluteFill style={{opacity: open, backgroundImage: `radial-gradient(${rgba('#000000', 0.35)} 1.2px, transparent 1.6px)`, backgroundSize: '7px 7px'}} />
              {/* 中带：上下沿 3% 羽化进底色 */}
              <div style={{position: 'absolute', left: 0, top: bandY, width: W, height: bandH, overflow: 'hidden', clipPath: `inset(${cut}px 0 ${cut}px 0)`, WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 3%, #000 97%, transparent 100%)', maskImage: 'linear-gradient(to bottom, transparent 0%, #000 3%, #000 97%, transparent 100%)'}}>
                {prevSeg?.clip && xf < 1 ? <div style={{position: 'absolute', inset: 0}}><ClipView c={prevSeg.clip} t={t - prevSeg.at} dur={4} /></div> : null}
                <div style={{position: 'absolute', inset: 0, opacity: xf}}>
                  <ClipView c={clip} t={segT} dur={segDur} />
                </div>
              </div>
            </AbsoluteFill>
          ) : null
        }
      />
      <BandTagView tags={tags} />
      {children}
    </AbsoluteFill>
  );
};
