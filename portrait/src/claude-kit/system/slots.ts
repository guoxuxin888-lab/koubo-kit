// 空位（2026-11-12，第 0 期）：字幕动效该放哪，由“这一刻人物框是什么形状”决定，不由写片子的人凭感觉填坐标。
// 起因：ai-3630 把 5 处花字都塞进同一个盒子，每处却按另一个盒子的尺寸算坐标，位置全错；小签贴在额头上。
// 用法：
//   const G = (at, build) => fxGroup(KEYS, at, build, {face: media.face});
//   const FX_GROUPS = [G(BT.ask, (b) => fx.punct(b, {...})), G(BT.merge, (b) => fx.stackCollapse(b, {...}))];
//   {FX_GROUPS.map((g, i) => <CaptionFX key={i} box={g.box} pieces={g.pieces} />)}
//   字幕：caps.filter((_, i) => !replacedLines(FX_GROUPS, caps).includes(i))
// 盒子和坐标是同一个来源，对不上的情况不会再有。
import {H} from '../core/tokens';
import type {FxPiece} from './CaptionFX';
import type {StageFace, StageKey, StageShape} from './StageShift';
import {stageFree} from './StageShift';

export type SlotBox = {x: number; y: number; w: number; h: number};
export type FxSlot = {box: SlotBox; /** 这个空位在字幕位：用它的那句普通字幕要让位 */ replacesCaption: boolean; shape: StageShape; why: string};

/** 字幕位（近景全屏时唯一不压脸的地方） */
export const CAPTION_SLOT: SlotBox = {x: 60, y: 1210, w: 960, h: 280};
/** 中带 / 头顶圆下面到字幕上沿 */
const LOWER_SLOT: SlotBox = {x: 70, y: 1010, w: 940, h: 270};
/** 半身、全身机位全屏时的胸前 */
const CHEST_SLOT: SlotBox = {x: 60, y: 880, w: 960, h: 420};
/** 排版句顶替了这一行字幕时，空位往下一直用到这里（字幕那块地方让给它；再往下是平台的文案和按钮） */
export const MERGE_BOTTOM = 1480;

/** at 这一刻（到位之后）人物框的关键帧 */
export const stageKeyAt = (keys: StageKey[], at: number): StageKey => {
  let cur = keys[0];
  for (const k of keys) if (k.at <= at + 0.05) cur = k;
  return cur;
};

/**
 * 字幕动效的空位。opts.face = media.json 的 face（判断是不是近景）；opts.contentBottom = 这段时间画面内容（中带、清单卡）占到的 y，
 * 空位从它下面开始。
 */
export const fxSlot = (keys: StageKey[], at: number, opts: {face?: StageFace; native?: {w: number; h: number}; contentBottom?: number; /** 这一处顶替了字幕：连字幕位一起用 */ merge?: boolean} = {}): FxSlot => {
  const k = stageKeyAt(keys, at);
  const closeUp = opts.face ? opts.face.h / (opts.native?.h ?? H) >= 0.24 : false;
  const below = (top: number, shape: StageShape, why: string): FxSlot => {
    const y = Math.max(top, opts.contentBottom ? opts.contentBottom + 20 : 0);
    const bottom = opts.merge ? MERGE_BOTTOM : 1290;
    if (opts.merge && bottom - y >= 180) return {box: {x: 70, y, w: 940, h: bottom - y}, replacesCaption: true, shape, why: why + '（连字幕位一起用）'};
    return 1290 - y >= 180 ? {box: {x: 70, y, w: 940, h: 1290 - y}, replacesCaption: false, shape, why} : {box: CAPTION_SLOT, replacesCaption: true, shape, why: why + '；上面放不下，用字幕位'};
  };
  switch (k.shape) {
    case 'card': {
      const bottom = k.box ? k.box.y + k.box.h : 1050;
      return below(bottom + 24, k.shape, '大卡片下面');
    }
    case 'card-s-tl':
    case 'card-s-tr':
    case 'circle-tl':
    case 'circle-tr':
      return below(opts.contentBottom ? 0 : LOWER_SLOT.y, k.shape, '头顶小框下面');
    case 'circle-c':
      return below(opts.contentBottom ? 0 : LOWER_SLOT.y, k.shape, '正中圆下面');
    case 'circle-l':
    case 'circle-r': {
      const f = stageFree(k.shape)!;
      return {box: f, replacesCaption: false, shape: k.shape, why: '圆的另一侧'};
    }
    default:
      // 全屏 / 推近：半身机位放胸前；近景（脸占画面高 24% 以上）脸一直占到胸前的位置，只能放字幕位
      // 顶替了字幕的排版句：字幕位往下多用 30 px（再往下是平台的文案区）
      if ((closeUp || k.shape === 'push') && opts.merge) return {box: {...CAPTION_SLOT, h: CAPTION_SLOT.h + 30}, replacesCaption: true, shape: k.shape, why: '近景全屏 / 推近：字幕位（排版句）'};
      return closeUp || k.shape === 'push' ? {box: CAPTION_SLOT, replacesCaption: true, shape: k.shape, why: '近景全屏 / 推近：字幕位'} : opts.merge ? {box: {...CHEST_SLOT, h: MERGE_BOTTOM - CHEST_SLOT.y}, replacesCaption: true, shape: k.shape, why: '全屏半身：胸前连字幕位'} : {box: CHEST_SLOT, replacesCaption: false, shape: k.shape, why: '全屏胸前'};
  }
};

export type FxGroup = {box: SlotBox; pieces: FxPiece[]; at: number; slot: FxSlot};
/** 一处字幕动效：空位和坐标一起定。build 拿到的 b 就是空位的宽高 */
export const fxGroup = (keys: StageKey[], at: number, build: (b: {w: number; h: number}) => FxPiece[], opts: Parameters<typeof fxSlot>[2] = {}): FxGroup => {
  const slot = fxSlot(keys, at, opts);
  return {box: slot.box, pieces: build({w: slot.box.w, h: slot.box.h}), at, slot};
};

/** 哪些字幕行要给字幕动效让位（下标从 0 起）：动效在字幕位、且时间和这一行重叠过半 */
export const replacedLines = (groups: FxGroup[], caps: {from: number; to: number}[]): number[] => {
  const out: number[] = [];
  for (const g of groups) {
    if (!g.slot.replacesCaption || !g.pieces.length) continue;
    const a = Math.min(...g.pieces.map((p) => p.at));
    const b = Math.max(...g.pieces.map((p) => p.until ?? p.at + 2));
    caps.forEach((l, i) => {
      const ov = Math.min(b, l.to) - Math.max(a, l.from);
      if (ov > (l.to - l.from) * 0.5 && !out.includes(i)) out.push(i);
    });
  }
  return out.sort((x, y) => x - y);
};

/** 小签 / 名牌（ChestTag）的中心 y：跟着空位走，不贴在脸上 */
export const tagY = (keys: StageKey[], at: number, opts: Parameters<typeof fxSlot>[2] = {}): number => {
  const s = fxSlot(keys, at, opts);
  return Math.round(s.box.y + Math.min(s.box.h, 220) / 2);
};
