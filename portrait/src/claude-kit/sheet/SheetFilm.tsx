// 片表渲染器（竖版，2026-11-13 第 1 期）：读 film.json 直接出片。写片子的人（或模型）只填片表，不碰这个文件。
// 这里定死的东西（片表里改不了，所以也错不了）：
//   · 人物框：每种镜头用什么形状、进出内容用 0.45 秒顺滑（glide）、讲话之间换形状用 0.3 秒轻弹（snap）；取景按脸框自动算
//   · 字幕动效放哪：按这一刻人物框的形状进空位；整句都写进动效的那一行普通字幕让位
//   · 声音：人声 / 音乐 / 音效的比例和余量；换镜头、每样东西出来、字幕动效各带什么声；全片只留一个大音效
import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F, W as CW} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import {SfxHit, SfxTrack} from '../core/sfx';
import {PortraitCaptions, inkAmount} from '../system/PortraitCaptions';
import {StageFace, StageKey, StageShift, naturalFrame, stageFree, stageSfx} from '../system/StageShift';
import {CaptionFX, FxPiece, fx, fxKeys, fxSfx} from '../system/CaptionFX';
import {BandTag, BandTagView} from '../system/BandStage';
import {CAPTION_SLOT, fxSlot} from '../system/slots';
import {TagLayout, tagSfx} from '../structure/TagLayout';
import {SlotCard, SlotStep, slotAvatarBox, slotSfx} from '../talk/SlotCard';
import {SHOWDOWN, Showdown, ShowdownSpec, showdownSfx} from '../talk/Showdown';
import {CrowdGather, CrowdStat, CrowdStep, crowdAvatarBox, crowdSfx} from '../structure/CrowdGather';
import {KitThemeProvider, LIGHT_FX, LightBackdrop, useKitTheme} from '../core/kitTheme';
// 2026-12-01 竖版不露脸参考片 8 个新模板接片表
import {RUNDOWN_HERO, RundownGrid, RundownItem, RundownStep, rundownAvatarBox, rundownSfx} from '../structure/RundownGrid';
import {RankPlate, RankPlateItem, rankSfx} from '../evidence/RankPlate';
import {CommentBox, CommentCue, commentSfx} from '../talk/CommentBox';
import {StatCard, StatStack, statSfx} from '../talk/StatStack';
import {StampLayer, StampMark, stampSfx} from '../talk/StampLayer';
import {ChevronSpec, EventChevrons, chevronSfx, chevronTops} from '../structure/EventChevrons';
import {HeadlineSpec, HeadlineStack, headSfx} from '../talk/HeadlineStack';
import {VersusNumber, VersusSide, VersusSpec, versusSfx} from '../talk/VersusNumber';
import {Cap, KIT2_BLOCKS, Plan, PlanBlock, PlanFx, PlanStamp, Sheet, checkSheet, makeTimeline} from './core';

export type SheetMedia = {aroll: {w: number; h: number; dur: number}; face?: StageFace | null; faceTrack?: {at: number; x: number; y: number}[]};
type Box = {x: number; y: number; w: number; h: number};

const HEADROOM = 0.7;
const SFX_GAIN = 1.6 * HEADROOM;
const TRANS = 0.45;
const PROOF_AVATAR: Box = {x: 790, y: 150, w: 240, h: 240};
const CROWD_SIDE: Box = {x: 30, y: 790, w: 340, h: 130};
/** 只放关键词时（2026-12-02）：近景 / 推近原来只能占字幕位，现在关键词放字幕上面这一条（下巴到字幕之间），字幕照常出 */
const KEY_BAND: Box = {x: 70, y: 1010, w: 940, h: 270};
/** 整屏内容镜头（盘点母图、数字卡……内容占 y 270–1250）：关键词放顶上这一条 */
const KEY_TOP_BAND: Box = {x: 70, y: 110, w: 940, h: 150};
const norm = (s: string) => s.replace(/[\s，。！？、；：,.!?;:…—“”"']/g, '');
const isVideo = (src: string) => /\.(mp4|mov|webm)$/i.test(src);
const CARD_FREE = stageFree('card')!;

// ── 放真画面：中带（成片片段 2.09:1 用矮带，截图用高带）──
type Seg = {at: number; src: string; from?: number; pos?: string};
type Win = {at: number; until: number; y: number; h: number};
const ProofBand: React.FC<{wins: Win[]; segs: Seg[]; card?: boolean}> = ({wins, segs: all, card = false}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const th = useKitTheme();
  const w = wins.find((x) => t >= x.at && t < x.until + TRANS);
  if (!w) return null;
  // 打开跟人物同一条缓动；合上用 E.in（人物放大盖过来之前一直在，不露黑）
  const open = t < w.until ? E.inOut(clamp01((t - w.at) / TRANS)) : 1 - E.in(clamp01((t - w.until) / TRANS));
  const cut = ((1 - open) * w.h) / 2;
  const segs = all.filter((s) => s.at >= w.at - 0.01 && s.at < w.until);
  let i = 0;
  for (let k = 0; k < segs.length; k++) if (t >= segs[k].at) i = k;
  // 前一段只在 0.2 秒叠化里留着：视频整幅放进带子后上下有空，前一段一直垫在下面会从空里露出来（11-14 “做分析”上下露出前一张白色截图）
  const show = i > 0 && t - segs[i].at < 0.25 ? segs.slice(i - 1, i + 1) : segs.slice(i, i + 1);
  const layer = (s: Seg, blurred: boolean) => {
    const xf = s === segs[i] && i > 0 ? E.out(clamp01((t - s.at) / 0.2)) : 1;
    // 亮色（卡片里）：模糊底不压暗，当毛玻璃
    const blur = blurred ? (th.light ? {filter: 'blur(28px) brightness(1.05) saturate(0.7)', transform: 'scale(1.3)'} : {filter: 'blur(28px) brightness(0.35) saturate(0.8)', transform: 'scale(1.3)'}) : {};
    const push = 1 + 0.05 * clamp01((t - s.at) / 4);
    return (
      <Sequence key={s.src + s.at + String(blurred)} from={Math.round(s.at * fps)} layout="none">
        <div style={{position: 'absolute', inset: 0, opacity: xf}}>
          {isVideo(s.src) ? (
            // 清楚的那层整幅放进带子（contain）：横版成片截出来是 2.09:1，混了截图的带子是 1080×640（1.69:1），铺满会把左右切掉两成（11-14 作者指出“做分析”显示不全）；上下空出来的地方露后面那层模糊底
            <OffthreadVideo src={staticFile(s.src)} muted trimBefore={s.from ? Math.round(s.from * fps) : undefined} style={{width: '100%', height: '100%', objectFit: blurred ? 'cover' : 'contain', ...blur}} />
          ) : (
            <Img src={staticFile(s.src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: s.pos ?? '50% 50%', ...(blurred ? blur : {transform: `scale(${push})`, transformOrigin: s.pos ?? '50% 50%'})}} />
          )}
        </div>
      </Sequence>
    );
  };
  if (card)
    return (
      <div style={{position: 'absolute', left: 70, top: w.y, width: CW - 140, height: w.h, borderRadius: 28, overflow: 'hidden', opacity: open, transform: `scale(${0.94 + 0.06 * open})`, boxShadow: th.shadow('0 18px 48px rgba(0,0,0,0.55)'), border: th.light ? `2px solid ${rgba(C.ink, 0.1)}` : `2px solid ${rgba(C.cream, 0.18)}`, background: th.light ? '#FFFFFF' : C.stage}}>
        <AbsoluteFill style={{overflow: 'hidden'}}>{show.map((s) => layer(s, true))}</AbsoluteFill>
        <AbsoluteFill>{show.map((s) => layer(s, false))}</AbsoluteFill>
      </div>
    );
  // 亮色：后面不铺模糊画面（压一层奶油会发灰），就是奶油舞台；带子垫暖黑底 + 软投影，像一张横放的屏幕
  if (th.light)
    return (
      <AbsoluteFill>
        <LightBackdrop />
        <div style={{position: 'absolute', left: 0, top: w.y + cut, width: CW, height: Math.max(0, w.h - 2 * cut), background: C.stage, boxShadow: '0 18px 44px rgba(20,20,20,0.2)'}} />
        <div style={{position: 'absolute', left: 0, top: w.y, width: CW, height: w.h, overflow: 'hidden', clipPath: `inset(${cut}px 0 ${cut}px 0)`}}>{show.map((s) => layer(s, false))}</div>
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <AbsoluteFill style={{overflow: 'hidden', opacity: open}}>{show.map((s) => layer(s, true))}</AbsoluteFill>
      <div style={{position: 'absolute', left: 0, top: w.y, width: CW, height: w.h, overflow: 'hidden', clipPath: `inset(${cut}px 0 ${cut}px 0)`}}>{show.map((s) => layer(s, false))}</div>
    </AbsoluteFill>
  );
};

const StageBackdrop: React.FC = () => {
  const th = useKitTheme();
  if (th.light)
    return (
      <AbsoluteFill>
        <LightBackdrop />
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, ${rgba(C.yellow, 0.1)}, transparent 60%)`}} />
    </AbsoluteFill>
  );
};
// ── 片表 → 各个模板要的参数 ──
const isContent = (b?: PlanBlock) => !!b && b.type !== 'talk';
// 放真画面 layout face（2026-11-15 作者要求）：人物全屏不缩、按原片位置不往上提，真画面放在脸上面或下面空出来的那块（哪块大用哪块），
// 字幕放在真画面和脸之间。两块都放不下（< 240 px）就退回中带 + 右上圆头像
const CH = 1920;
type FaceLay = {y: number; h: number; capBottom: number; capY: number; capH: number};
const faceLayOf = (media: SheetMedia): FaceLay | null => {
  if (!media.face) return null;
  const n = naturalFrame(media.face, {w: media.aroll.w, h: media.aroll.h});
  const TOP = 300; // 左上章节签（176–280）下面
  const SAFE = 1420; // 再往下是平台的文案和按钮
  const above = {y: TOP, h: Math.round(n.top - 130 - TOP), capBottom: Math.round(CH - (n.top - 20)), capY: Math.round(n.top - 125), capH: 100};
  const belowY = Math.round(n.bottom + 110);
  const below = {y: belowY, h: SAFE - belowY, capBottom: Math.round(CH - (belowY - 15)), capY: Math.round(n.bottom + 8), capH: 95};
  const best = above.h >= below.h ? above : below;
  return best.h >= 240 ? best : null;
};
const isFaceProof = (b: PlanBlock, lay: FaceLay | null): lay is FaceLay => b.type === 'proof' && b.p.layout === 'face' && !!lay;
const bandOf = (b: PlanBlock): {y: number; h: number} => (b.p.items.every((it: any) => isVideo(it.clip)) ? {y: 470, h: 516} : {y: 430, h: 640});

const keysOf = (plan: Plan, lay: FaceLay | null = null): StageKey[] =>
  plan.blocks.map((b, k): StageKey => {
    const prev = plan.blocks[k - 1];
    const feel = k === 0 ? undefined : isContent(b) || isContent(prev) ? 'glide' : 'snap';
    switch (b.type) {
      case 'proof':
        return isFaceProof(b, lay) ? {at: b.t0, shape: 'full-nat', feel} : {at: b.t0, shape: 'circle-tr', box: PROOF_AVATAR, feel};
      case 'list':
        return {at: b.t0, shape: 'circle-tr', feel};
      case 'slots':
        return {at: b.t0, shape: 'circle-tr', box: slotAvatarBox(), feel};
      case 'scene':
        return {at: b.t0, shape: 'card', box: SHOWDOWN.cardBox, feel};
      case 'crowd':
        return {at: b.t0, shape: 'circle-c', box: crowdAvatarBox(), feel};
      default:
        // 2026-12-01 新的整屏内容镜头：人物缩成右上 230 的小圆（模板按这个位置排的版）
        if (KIT2_BLOCKS.includes(b.type)) return {at: b.t0, shape: 'circle-tr', box: KIT2_AVATAR, feel};
        return {at: b.t0, shape: b.p.shape, feel};
    }
  });

// ── 2026-12-01 新镜头：片表 → 模板参数 ──
const KIT2_AVATAR = rundownAvatarBox('tr');
/** 整屏内容的显隐：fade = 镜头开始 0.3 秒淡入（自带舞台底的模板，免得底色一跳）；结束后 0.45 秒淡出，人物框同时变回去 */
const Gate: React.FC<{t0: number; t1: number; fade?: boolean; children: React.ReactNode}> = ({t0, t1, fade = true, children}) => {
  const t = useSec();
  if (t < t0 - 0.02 || t > t1 + TRANS + 0.05) return null;
  const op = Math.min(fade ? E.out(clamp01((t - t0) / 0.3)) : 1, 1 - E.in(clamp01((t - t1) / TRANS)));
  return <AbsoluteFill style={{opacity: op}}>{children}</AbsoluteFill>;
};
/** 盘点母图：第一次是汇聚；后面再出现 = 回到网格（items 沿用、上一次放大进入的那格退回去） */
const rundownOf = (plan: Plan, b: PlanBlock, dir: string): {items: RundownItem[]; steps: RundownStep[]; title?: string} => {
  const prevs = plan.blocks.filter((x) => x.type === 'rundown' && x.t0 < b.t0);
  const src = [b, ...[...prevs].reverse()].find((x) => x.p.items?.length);
  const items: RundownItem[] = (src?.p.items ?? []).map((it: any) => ({img: `${dir}/${it.clip}`, label: it.label}));
  const last = prevs[prevs.length - 1];
  const steps: RundownStep[] = prevs.length
    ? [{at: b.t0 - 100, show: true}, ...(last?.p.enter ? [{at: b.t0 - 100, enter: last.p.enter - 1}, {at: b.t0, back: true}] : [])]
    : [{at: b.t0, show: true}];
  for (const s of b.p.spots ?? []) steps.push({at: s.at, spot: [s.item - 1]});
  for (const m of b.p.marks ?? []) steps.push({at: m.at, mark: {i: m.item - 1, text: m.text, tone: m.tone}});
  if (b.p.enter) steps.push({at: Math.max(b.t0 + 0.6, b.t1 - 0.45), enter: b.p.enter - 1});
  return {items, steps, title: b.p.title};
};
const rankOf = (plan: Plan, k: number, dir: string): RankPlateItem[] => {
  const b = plan.blocks[k];
  const prev = plan.blocks[k - 1];
  const img = `${dir}/${b.p.clip}`;
  const cut = prev?.type === 'rundown' && !!prev.p.enter && rundownOf(plan, prev, dir).items[prev.p.enter - 1]?.img === img;
  const st = b.p.stat;
  return [{at: b.t0 + 0.12, until: b.t1, rank: b.p.rank, name: b.p.name, ...(st ? {stat: {label: st.label, value: st.value, unit: st.unit, decimals: st.decimals}} : {}), tag: b.p.tag, img, imgCut: cut}];
};
const COMMENT_TOP = 600;
const commentOf = (b: PlanBlock): CommentCue[] => [{at: b.t0, keyword: b.p.keyword, big: b.p.big, typeAt: Math.max(0.3, (b.p.at ?? b.t0 + 0.5) - b.t0)}];
const statsOf = (b: PlanBlock): StatCard[] => b.p.items.map((it: any): StatCard => ({at: it.at, label: it.label, value: it.value ?? it.show, unit: it.unit, decimals: it.decimals, tone: it.tone}));
const chevronOf = (b: PlanBlock): ChevronSpec => ({at: b.t0 + 0.05, until: b.t1, title: b.p.title, events: b.p.items.map((it: any) => ({at: it.at, date: it.date, text: it.text, tone: it.tone ?? 'turn'}))});
/** 开头大字超过 6 个字分两行 */
const twoLines = (s: string) => {
  const cs = Array.from(s);
  return cs.length <= 6 ? s : `${cs.slice(0, Math.ceil(cs.length / 2)).join('')}\n${cs.slice(Math.ceil(cs.length / 2)).join('')}`;
};
const headsOf = (b: PlanBlock, dir: string): HeadlineSpec => ({
  ...(b.p.intro ? {intro: {at: b.t0 + 0.05, text: twoLines(b.p.intro)}} : {}),
  items: b.p.items.map((it: any) => ({at: it.at, title: it.title, img: `${dir}/${it.clip}`})),
  until: b.t1,
});
const sideOf = (x: any): VersusSide => ({label: x.label, value: x.value ?? x.show ?? '', unit: x.unit, decimals: x.decimals});
const versusOf = (b: PlanBlock): VersusSpec => ({
  at: b.t0 + 0.1,
  top: sideOf(b.p.top),
  bottomAt: b.p.bottom.at,
  bottom: {...sideOf(b.p.bottom), tone: b.p.bottom.tone},
  ...(b.p.verdict ? {verdict: {text: b.p.verdict.text, at: b.p.verdict.at}} : {}),
  until: b.t1,
});
/** 盖章落在哪：按它盖在什么镜头上定（卡片 / 主图的右上角；讲话时在胸前） */
const stampMarkOf = (s: PlanStamp, plan: Plan, lay: FaceLay | null, closeUp: boolean): StampMark => {
  const b = plan.blocks.find((x) => x.i === s.host)!;
  const items: any[] = b.p.items ?? [];
  const shown = Math.max(1, items.filter((it) => it.at <= s.at + 0.05).length);
  const xy = (() => {
    switch (b.type) {
      case 'rank':
        return {x: RUNDOWN_HERO.x + RUNDOWN_HERO.w - 150, y: RUNDOWN_HERO.y + 50};
      case 'stats':
        return {x: 790, y: 1240 - 250 + 30};
      case 'versus':
        return {x: 830, y: 380 + 300 + 100 + 30};
      case 'timeline':
        return {x: 880, y: chevronTops(items.length, !!b.p.title)[shown - 1] + 30};
      case 'heads':
        return {x: 850, y: 380 + (shown - 1) * (84 + 22) + 104 + 70 + 50};
      case 'rundown':
        return {x: 540, y: 860};
      case 'comment':
        return {x: 820, y: COMMENT_TOP + 20};
      case 'proof':
        return isFaceProof(b, lay) ? {x: 820, y: lay.y + 40} : {x: 820, y: bandOf(b).y + 40};
      default:
        return b.p.shape === 'card' ? {x: 540, y: 1165} : {x: 540, y: closeUp || b.p.shape === 'push' ? 1210 : 1090};
    }
  })();
  return {at: s.at, until: s.until - 0.05, text: s.text, tone: s.tone, ...xy};
};

/** 亮色：字幕区（画面下半截）落在奶油舞台上的时段——人物全屏 / 原片全屏 / 推近时压在人身上，别的形状（大卡片、圆头像、内容镜头）都在舞台上。
 *  保留原片（录屏）按画面比例算：画面装不下字幕区就整片都在舞台上 */
const ON_PERSON = new Set(['full', 'full-nat', 'push']);
const inkWinsOf = (plan: Plan, keys: StageKey[], media: SheetMedia): {at: number; until: number}[] => {
  if (plan.preserveSource) {
    const vh = Math.min(CH, (CW * media.aroll.h) / media.aroll.w);
    return (CH + vh) / 2 < CH - 500 + 10 ? [{at: 0, until: Infinity}] : [];
  }
  const out: {at: number; until: number}[] = [];
  keys.forEach((k, i) => {
    if (ON_PERSON.has(k.shape)) return;
    const until = keys[i + 1]?.at ?? Infinity;
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev.until - k.at) < 0.01) prev.until = until;
    else out.push({at: k.at, until});
  });
  return out;
};

const duelOf = (b: PlanBlock, prev: PlanBlock | undefined, beat: number): ShowdownSpec => ({
  at: b.t0,
  charge: b.p.cues.charge,
  reveal: b.p.cues.reveal,
  fire: b.p.cues.fire ?? b.p.cues.reveal + 0.3,
  until: b.t1 - 0.2, // 提前收，下一块出来时下面已经空了
  shots: 9,
  shotEvery: beat / 6,
  stickAt: b.p.cues.stick,
  left: {label: b.p.left, labelAt: b.p.leftAt, ...(prev?.type === 'talk' && prev.p.shape === 'card' ? {labelFrom: {x: 540, y: CARD_FREE.y + CARD_FREE.h / 2}} : {})},
  right: {label: b.p.right, litAt: b.p.cues.lit},
});
const crowdOf = (b: PlanBlock, last: boolean) => {
  const steps: CrowdStep[] = [];
  if (b.p.beam) steps.push({at: b.t0 + 0.6, beams: 'in', beamLabel: b.p.beam});
  if (b.p.tint) steps.push({at: b.p.tint.at, tint: b.p.tint.color});
  const stats: CrowdStat[] = b.p.stat ? [{side: 'l', label: b.p.stat.label, value: '', at: b.p.stat.at}] : [];
  return {steps: steps.sort((x, y) => x.at - y.at), stats, windows: [{at: b.t0, until: last ? Infinity : b.t1}]};
};
const slotStepsOf = (b: PlanBlock): SlotStep[] => [
  {at: b.t0, mode: 'full', next: 0},
  ...b.p.items.map((it: any, i: number): SlotStep => ({at: it.at, reveal: i, ...(i + 1 < b.p.items.length ? {next: i + 1} : {})})),
  {at: b.t1, mode: 'hide'},
];

/** 字号：窄盒子里默认算出来的会小于字幕，按版式放大 */
const fxU = (layout: string, box: Box): number | undefined => (layout === 'block' ? Math.round(box.w / 5) : layout === 'punct' ? (box.h >= 300 ? undefined : 104) : layout === 'act' && box.w < 400 ? 95 : ['typeGrow', 'cta'].includes(layout) && box.h < 260 ? 118 : undefined);
const count = (s: string) => Array.from(s.replace(/\s/g, '')).length;

type Group = {box: Box; pieces: FxPiece[]; hide: number[]; at: number};
const fxGroupOf = (f: PlanFx, plan: Plan, keys: StageKey[], caps: Cap[], media: SheetMedia, tl: ReturnType<typeof makeTimeline>): Group => {
  const b = [...plan.blocks].reverse().find((x) => x.t0 <= f.at + 0.05) ?? plan.blocks[0];
  const lay = faceLayOf(media);
  const keyMode = plan.fxText !== 'line';
  const slot0 =
    plan.preserveSource || KIT2_BLOCKS.includes(b.type)
      ? {box: CAPTION_SLOT, replacesCaption: true}
      : b.type === 'crowd'
      ? {box: CROWD_SIDE, replacesCaption: false}
      : isFaceProof(b, lay)
      ? {box: {x: 70, y: lay.capY, w: 940, h: lay.capH}, replacesCaption: true}
      : fxSlot(keys, f.at, {face: media.face ?? undefined, native: {w: media.aroll.w, h: media.aroll.h}, merge: !!f.merge, ...(b.type === 'proof' ? {contentBottom: bandOf(b).y + bandOf(b).h} : {})});
  // 只放关键词（2026-12-02 默认）：字幕照常出，原来要占字幕位的，关键词放到字幕上面那一条（整屏内容镜头放顶上那一条）
  const slot = keyMode && slot0.replacesCaption ? {box: KIT2_BLOCKS.includes(b.type) ? KEY_TOP_BAND : KEY_BAND, replacesCaption: false} : slot0;
  const box = slot.box;
  const p = f.p;
  /** 用给定的主字号排一遍 */
  const make = (u: number | undefined): FxPiece[] => {
    const o = {at: f.at, t2: f.t2, until: f.until, u};
    let pieces: FxPiece[];
    switch (f.layout) {
      case 'punct':
        pieces = fx.punct(box, {...o, lead: p.lead, key: p.key, mark: p.mark});
        break;
      case 'flipSwap':
        pieces = fx.flipSwap(box, {...o, at: Math.max(0, f.at - 0.2), from: p.from, to: p.to});
        break;
      case 'echo':
        pieces = fx.echo(box, {...o, lead: p.lead, key: p.key});
        break;
      case 'gather': {
        // 每个词在说到它的时候出来；说到总结词前 0.3 秒一起聚拢
        const ats = (p.words as string[]).map((w, i) => {
          for (const n of f.lines) {
            const t = tl.wordIn(n + 1, w);
            if (t !== null) return t;
          }
          return f.at + i * 0.5;
        });
        pieces = fx.gather(box, {...o, at: ats[0], ats, t2: f.t2 - 0.3, words: p.words, key: p.key});
        break;
      }
      case 'stackCollapse':
        pieces = fx.stackCollapse(box, {...o, lead: p.lead, key: p.key});
        break;
      case 'block':
        pieces = fx.block(box, {...o, text: p.text, key: p.key, gapEm: p.gapEm});
        break;
      case 'typeGrow':
        pieces = fx.typeGrow(box, {...o, lead: p.lead, key: p.key});
        break;
      case 'leadKey':
        pieces = fx.leadKey(box, {...o, lead: p.lead, key: p.key});
        break;
      case 'keyUnder':
        pieces = fx.keyUnder(box, {...o, key: p.key, sub: p.sub});
        break;
      case 'cta':
        pieces = fx.cta(box, {...o, words: p.words});
        break;
      // 2026-11-14 字幕排版系统开放的版式
      case 'insert':
        pieces = fx.insert(box, {...o, left: p.left, mid: p.mid, right: p.right});
        break;
      case 'stagger2':
        pieces = fx.stagger2(box, {...o, top: p.top, bottom: p.bottom, key: p.key, keyPosition: p.keyPosition});
        break;
      case 'zipperInsert':
        pieces = fx.zipperInsert(box, {...o, key: p.key, mid: p.mid});
        break;
      case 'keyThenLine':
        pieces = fx.keyThenLine(box, {...o, key: p.key, line: p.sentence});
        break;
      case 'maskOver':
        pieces = fx.maskOver(box, {...o, key: p.key, sub: p.sub});
        break;
      case 'fadeBase':
        pieces = fx.fadeBase(box, {...o, key: p.key, sub: p.sub});
        break;
      case 'keyCaption':
        pieces = fx.keyCaption(box, {...o, key: p.key, sub: p.sub});
        break;
      case 'tilt3d':
        pieces = fx.tilt3d(box, {...o, key: p.key, sub: p.sub});
        break;
      case 'underlay':
        pieces = fx.underlay(box, {...o, big: p.big, top: p.top});
        break;
      case 'laserOver':
        pieces = fx.laserOver(box, {...o, line: p.sentence, key: p.key});
        break;
      case 'spinRecolor':
        pieces = fx.spinRecolor(box, {...o, line: p.sentence, from: p.from, to: p.to});
        break;
      case 'settle':
        pieces = fx.settle(box, {...o, key: p.key, lead: p.lead, next: p.next});
        break;
      case 'converge':
        pieces = fx.converge(box, {...o, left: p.left, right: p.right, key: p.key, keyAt: f.t2});
        break;
      case 'list':
        pieces = fx.list(box, {...o, key: p.key, items: p.items});
        break;
      case 'cascadeSum':
        pieces = fx.cascadeSum(box, {...o, items: p.items, sum: p.sum});
        break;
      case 'vertical':
        pieces = fx.vertical(box, {...o, key: p.key, note: p.note});
        break;
      case 'splitFly':
        pieces = fx.splitFly(box, {...o, first: p.first, mid: p.mid, last: p.last});
        break;
      case 'underlayPair':
        pieces = fx.underlayPair(box, {...o, big: p.big, left: p.left, right: p.right});
        break;
      default:
        pieces = fx.act(box, {...o, text: p.text, kind: p.kind});
    }
    return pieces;
  };
  // 字太宽会冲出画面：按每块字的实际左右边界量（并排的版式如打字机长出来、色块、句中插入，要量整行），超出空位就按比例缩小主字号再排，最多六遍（铺垫小字有最小字号，缩得慢）
  const span = (pcs: FxPiece[]) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const x of pcs) {
      if (!x.text || (x.opacity ?? 1) < 0.5) continue;
      const w = Array.from(x.text).length * (x.size ?? 0) * 1.02 + (x.block ? (x.size ?? 0) * 0.55 : 0);
      const l = x.align === 'center' ? x.x - w / 2 : x.align === 'right' ? x.x - w : x.x;
      lo = Math.min(lo, l);
      hi = Math.max(hi, l + w);
    }
    // 右边 y 1000–1640 是平台的点赞、评论按钮（x 940 以右）：空位碰到这一段，字的右边界收到 930
    const right = box.y < 1640 && box.y + box.h > 1000 ? Math.min(box.w * 0.99, 930 - box.x) : box.w * 0.99;
    return Number.isFinite(lo) ? Math.max((hi - lo) / (box.w * 0.96), hi / right, lo < 0 ? (box.w - lo) / box.w : 0) : 0;
  };
  const u0 = fxU(f.layout, box) ?? Math.min(box.w / 6.2, box.h / 2.6);
  let u = u0;
  let pieces = make(fxU(f.layout, box));
  for (let k = 0; k < 6; k++) {
    const over = span(pieces);
    if (over <= 1) break;
    u = Math.round(u / over);
    pieces = make(u);
  }
  // 残影之类的片段自己带收走时间，统一卡在这处动效的 until 上
  pieces = pieces.map((pc) => ({...pc, until: Math.min(pc.until ?? Infinity, f.until)}));
  if (keyMode) {
    // 有重点词（key / to / big / sum / text）的：只留重点词那几段（“我在前面”这种铺垫半句也去掉）；
    // 没有单个重点词的（cta、list、gather 这类几个词并列）：留 ≤ 6 个字的段（fxKeys）。剩下的在空位里重新上下居中
    const keyText = norm(String(p.key ?? p.to ?? p.big ?? p.sum ?? p.text ?? ''));
    const kept = keyText ? pieces.filter((pc) => !pc.text || !!pc.shape || !!pc.key || keyText.includes(norm(pc.text)) || norm(pc.text).includes(keyText)) : fxKeys(pieces);
    const words = kept.filter((pc) => pc.text && !pc.shape && (pc.opacity ?? 1) >= 0.5);
    // 只剩一个关键词：版式原来为了放下铺垫半句把它缩小了，放回大字（≤ 130，横向放得下），居中
    if (words.length === 1 && kept.length < pieces.length) {
      const w0 = words[0];
      const size = Math.max(w0.size, Math.min(130, Math.floor((box.w * 0.88) / Math.max(1, count(w0.text))), Math.floor(box.h * 0.6)));
      const r = size / w0.size;
      // 同一个词的残影（echo 的淡影）跟着主词一起挪、一起放大，保持原来的相对位置
      const same = (pc: FxPiece) => !!pc.text && norm(pc.text) === norm(w0.text);
      return {box, pieces: kept.map((pc) => (same(pc) ? {...pc, size: pc.size * r, x: box.w / 2 + (pc.x - w0.x) * r, y: box.h / 2 + (pc.y - w0.y) * r, align: 'center' as const, move: undefined} : pc.shape ? {...pc, y: pc.y + (box.h / 2 - w0.y)} : pc)), hide: [], at: f.at};
    }
    if (words.length && kept.length < pieces.length) {
      const top = Math.min(...words.map((pc) => pc.y - pc.size / 2));
      const bottom = Math.max(...words.map((pc) => pc.y + pc.size / 2));
      const dy = box.h / 2 - (top + bottom) / 2;
      pieces = kept.map((pc) => ({...pc, y: pc.y + dy}));
    } else pieces = kept;
    return {box, pieces, hide: [], at: f.at};
  }
  // 让位：放在字幕位，或者动效已经把这几行的字基本写全了
  const shown = Object.values(p).flatMap((v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []));
  const cover = count(shown.filter((s) => !['？', '！'].includes(s) && !/^(droop|shock|flash|bounce|idea|shake|yes|no|auto)$/.test(s)).join('')) / Math.max(1, count(f.lines.map((n) => caps[n].text).join('')));
  const hide = f.replace === 'yes' || f.merge || (f.replace === 'auto' && (slot.replacesCaption || cover >= 0.7)) ? f.lines : [];
  return {box, pieces, hide, at: f.at};
};

const sfxOf = (plan: Plan, keys: StageKey[], fps: number, beat: number, groups: Group[]): SfxHit[] => {
  const fr = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  // 换框：只给人物自己换形状的那几下（snap / 推近）挂声
  hits.push(...stageSfx(keys, fps).filter((h) => keys.some((k) => (k.feel === 'snap' || k.shape === 'push') && fr(k.at) === h.at)));
  plan.blocks.forEach((b, k) => {
    const prev = plan.blocks[k - 1];
    if (k && (['proof', 'list', 'slots'].includes(b.type) || (b.type === 'talk' && isContent(prev)))) hits.push({at: fr(b.t0), name: 'whoosh-soft', volume: 0.18});
    if (b.type === 'proof') b.p.items.slice(1).forEach((it: any, i: number) => hits.push({at: fr(it.at), name: i % 2 ? 'click2' : 'click', volume: 0.2}));
    if (b.type === 'list') hits.push(...tagSfx({items: b.p.items.map((it: any) => ({text: it.text})), arrange: 'column', at: b.t0, ats: b.p.items.map((it: any) => it.at)}, fps));
    if (b.type === 'slots') hits.push(...slotSfx(b.p.items.map((it: any) => ({text: it.text})), slotStepsOf(b), fps));
    if (b.type === 'scene') {
      const spec = duelOf(b, prev, beat);
      if (spec.left?.labelAt !== undefined) hits.push({at: fr(spec.left.labelAt), name: 'touch', volume: 0.22});
      // 枪声常盖在人声上：第一发原样，后面压到七成
      const all = showdownSfx(spec, fps);
      const first = all.findIndex((x) => x.name === 'gunshot');
      hits.push(...all.map((h, i) => (h.name === 'gunshot' && i !== first ? {...h, volume: (h.volume ?? 0.25) * 0.7} : h)));
    }
    if (b.type === 'crowd') {
      const c = crowdOf(b, k === plan.blocks.length - 1);
      hits.push(...crowdSfx(c.steps, c.windows, c.stats, fps));
    }
    // 2026-12-01 新镜头：每个模板自带的音效（声音挂在动作上）；回到网格那一下之前的“汇聚”声不要（发生在镜头开始以前）
    if (b.type === 'rundown') hits.push(...rundownSfx(rundownOf(plan, b, '').steps, fps).filter((h) => h.at >= fr(b.t0) - 1));
    if (b.type === 'rank') hits.push(...rankSfx(rankOf(plan, k, ''), fps));
    if (b.type === 'comment') hits.push(...commentSfx(commentOf(b), fps));
    if (b.type === 'stats') hits.push({at: fr(b.t0), name: 'whoosh-soft', volume: 0.18}, ...statSfx(statsOf(b), fps));
    if (b.type === 'timeline') hits.push(...chevronSfx(chevronOf(b), fps));
    if (b.type === 'heads') hits.push(...headSfx(headsOf(b, ''), fps));
    if (b.type === 'versus') hits.push(...versusSfx(versusOf(b), fps));
  });
  if (plan.stamps?.length) hits.push(...stampSfx(plan.stamps.map((s) => stampMarkOf(s, plan, null, false)), fps));
  if (plan.big !== null) hits.push({at: fr(plan.big), name: 'riser', volume: 0.26}, {at: fr(plan.big), name: 'impact-deep', volume: 0.34});
  hits.push(...fxSfx(groups.flatMap((g) => g.pieces), fps));
  hits.push(...punchSfx(plan, fps));
  return hits;
};

/** 推镜音效（2026-11-23）：推近 = 低频重音 + 短风声，几套轮换不连用；缓推 = 电影感风声；拉回 = 轻风声，下一句是转折时用下坠音 */
const PUNCH_IN: SfxHit['name'][][] = [['impact-deep', 'whoosh-fast'], ['bassdrop', 'whoosh-fast'], ['stinger'], ['impact-deep', 'whoosh-cine']];
const punchSfx = (plan: Plan, fps: number): SfxHit[] => {
  const fr = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [];
  let n = 0;
  for (const p of plan.punches ?? []) {
    if (p.mode === 'ease') hits.push({at: fr(p.at + 0.4), name: 'whoosh-cine', volume: 0.16});
    else {
      const set = PUNCH_IN[n++ % PUNCH_IN.length];
      set.forEach((name, i) => hits.push({at: fr(p.at), name, volume: i ? 0.16 : name === 'stinger' ? 0.2 : 0.24}));
    }
    hits.push(p.turn ? {at: fr(p.until), name: 'subdrop', volume: 0.22} : {at: fr(p.until), name: 'whoosh-soft', volume: 0.13});
  }
  return hits;
};

export const SheetFilm: React.FC<{sheet: Sheet; caps: Cap[]; media: SheetMedia; slug: string}> = ({sheet, caps, media, slug}) => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  const {plan, findings} = React.useMemo(() => checkSheet(sheet, caps, {dur: media.aroll.dur, closeUp: !!media.face && media.face.h / media.aroll.h >= 0.24}), [sheet, caps, media]);
  if (!plan) {
    // 片表有错：把错误直接画出来（koubo sheet 会在渲染前拦住，这里是兜底）
    return (
      <AbsoluteFill style={{background: '#300', color: '#fff', fontFamily: F.body, fontSize: 34, padding: 60, lineHeight: 1.5}}>
        <div style={{fontSize: 56, marginBottom: 30}}>片表有错，先跑 koubo sheet</div>
        {findings.filter((x) => x.level === 'error').slice(0, 10).map((x, i) => (
          <div key={i}>
            [{x.id}] {x.where}：{x.msg}
          </div>
        ))}
      </AbsoluteFill>
    );
  }
  const DIR = `projects/${plan.assets ?? slug}`;
  const tl = makeTimeline(caps, plan.bpm);
  // 没有脸（对着屏幕 / 物件拍的“画面片”）：全屏不放大不裁，推近只近一点
  const noFace = !media.face;
  const lay = faceLayOf(media);
  const keys = keysOf(plan, lay).map((k): StageKey => (noFace && (k.shape === 'full' || k.shape === 'push') ? {...k, zoom: (k.shape === 'push' ? 1.12 : 1) / (k.shape === 'push' ? 1.7 : 1.38)} : k));
  const groups = plan.fx.map((f) => fxGroupOf(f, plan, keys, caps, media, tl));
  const hidden = new Set(groups.flatMap((g) => g.hide));
  const proofs = plan.blocks.filter((b) => b.type === 'proof');
  const wins: Win[] = proofs.filter((b) => !isFaceProof(b, lay)).map((b) => ({at: b.t0, until: b.t1, ...bandOf(b)}));
  const cardWins: Win[] = lay ? proofs.filter((b) => isFaceProof(b, lay)).map((b) => ({at: b.t0, until: b.t1, y: lay.y, h: lay.h})) : [];
  const capZones = lay ? proofs.filter((b) => isFaceProof(b, lay)).map((b) => ({at: b.t0, until: b.t1, bottom: lay.capBottom})) : [];
  const segs: Seg[] = proofs.flatMap((b) => b.p.items.map((it: any, i: number): Seg => ({at: i === 0 ? b.t0 : it.at, src: `${DIR}/${it.clip}`, from: it.skip, pos: it.pos})));
  const tags: BandTag[] = proofs.flatMap((b) => [...b.p.items.map((it: any, i: number) => ({at: i === 0 ? b.t0 : it.at, text: it.tag})), {at: b.t1, text: ''}]).sort((a, b) => a.at - b.at);
  const firstContent = plan.blocks.find(isContent)?.t0 ?? 0;
  const musicVolume = (f: number) => {
    const t = f / fps;
    const b = [...plan.blocks].reverse().find((x) => x.t0 <= t);
    const base = plan.lift.some(([a, z]) => t >= a && t < z) ? 0.32 : b?.type === 'scene' ? 0.25 : t < firstContent ? 0.32 : 0.27;
    return base * HEADROOM * interpolate(t, [plan.dur - 1.6, plan.dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  };
  const last = plan.blocks.length - 1;
  const light = plan.theme === 'light';
  const ink = light ? inkWinsOf(plan, keys, media) : [];
  return (
    <KitThemeProvider theme={plan.theme}>
    <AbsoluteFill style={{background: light ? C.cream : C.stage}}>
      <StageShift
        keys={keys}
        preserveSource={plan.preserveSource}
        src={`${DIR}/aroll.mp4`}
        muted
        native={{w: media.aroll.w, h: media.aroll.h}}
        sourceFace={media.face ?? undefined}
        sourceFocus={noFace ? {x: media.aroll.w / 2, y: media.aroll.h / 2} : undefined}
        sourceFocusTrack={media.faceTrack}
        punches={noFace || plan.preserveSource ? undefined : plan.punches}
        under={
          <>
            <StageBackdrop />
            {plan.blocks.map((b, k) => {
              if (b.type === 'scene') return <Showdown key={k} spec={duelOf(b, plan.blocks[k - 1], tl.beat)} layer="under" />;
              if (b.type === 'list') return <TagLayout key={k} items={b.p.items.map((it: any) => ({text: it.text, ...(it.icon ? {obj: it.icon} : {})}))} arrange="column" at={b.t0} ats={b.p.items.map((it: any) => it.at)} until={b.t1} />;
              if (b.type === 'slots') return <SlotCard key={k} layer="full" title={b.p.title} items={b.p.items.map((it: any) => ({text: it.text}))} steps={slotStepsOf(b)} />;
              if (b.type === 'crowd') return <CrowdGather key={k} {...crowdOf(b, k === last)} />;
              // 2026-12-01 新的整屏内容镜头
              if (b.type === 'rundown') {
                const r = rundownOf(plan, b, DIR);
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1}>
                    <RundownGrid items={r.items} steps={r.steps} title={r.title} />
                  </Gate>
                );
              }
              if (b.type === 'rank')
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1} fade={false}>
                    <RankPlate items={rankOf(plan, k, DIR)} />
                  </Gate>
                );
              if (b.type === 'comment')
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1} fade={false}>
                    <CommentBox cues={commentOf(b)} top={COMMENT_TOP} />
                  </Gate>
                );
              if (b.type === 'stats')
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1} fade={false}>
                    <StatStack cards={statsOf(b)} until={b.t1} />
                  </Gate>
                );
              if (b.type === 'timeline')
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1}>
                    <EventChevrons spec={chevronOf(b)} />
                  </Gate>
                );
              if (b.type === 'heads')
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1}>
                    <HeadlineStack spec={headsOf(b, DIR)} />
                  </Gate>
                );
              if (b.type === 'versus')
                return (
                  <Gate key={k} t0={b.t0} t1={b.t1}>
                    <VersusNumber spec={versusOf(b)} />
                  </Gate>
                );
              return null;
            })}
            {wins.length ? <ProofBand wins={wins} segs={segs} /> : null}
          </>
        }
      />
      {plan.blocks.map((b, k) => (b.type === 'scene' ? <Showdown key={k} spec={duelOf(b, plan.blocks[k - 1], tl.beat)} layer="over" /> : null))}
      {cardWins.length ? <ProofBand wins={cardWins} segs={segs} card /> : null}
      {tags.length ? <BandTagView tags={tags} /> : null}
      {plan.stamps?.length ? <StampLayer marks={plan.stamps.map((s) => stampMarkOf(s, plan, lay, !!media.face && media.face.h / media.aroll.h >= 0.24))} /> : null}
      {groups.map((g, i) => (
        light && inkAmount(ink, g.at) >= 0.5 ? (
          // 舞台上的花字换亮色；自带深色底条的小字（keyCaption 的解释条）字仍用奶油
          <CaptionFX key={i} box={g.box} pieces={g.pieces.map((pc) => (typeof pc.block === 'string' && pc.block.startsWith('rgba(20,18,16') && !pc.color ? {...pc, color: C.cream} : pc))} theme={LIGHT_FX} />
        ) : (
          <CaptionFX key={i} box={g.box} pieces={g.pieces} />
        )
      ))}
      <PortraitCaptions lines={caps.filter((_, i) => !hidden.has(i))} options={{keep: [...plan.keep, ...plan.marks.map((m) => m.key)]}} highlights={plan.highlight} zones={capZones} ink={ink} marks={plan.marks.filter((m) => !hidden.has(m.line)).map((m) => ({from: caps[m.line].from, to: caps[m.line].to, key: m.key, at: m.at}))} />
      <Audio src={staticFile(`${DIR}/voice.wav`)} volume={HEADROOM} />
      {plan.music ? <Audio src={staticFile(`${DIR}/${plan.music}`)} volume={musicVolume} /> : null}
      <SfxTrack hits={sfxOf(plan, keys, fps, tl.beat, groups)} gain={SFX_GAIN} />
    </AbsoluteFill>
    </KitThemeProvider>
  );
};

export const sheetFrames = (media: SheetMedia) => Math.ceil(media.aroll.dur * 30);
