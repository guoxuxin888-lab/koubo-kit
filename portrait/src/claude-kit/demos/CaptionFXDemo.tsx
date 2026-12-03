// CK52 字幕动效演示：30 种版式 + 3 种强调，逐个播放（情绪词 15 种另有 CK52c）；下面写来自参考片哪几段、动效、音效、什么场合用。
// 颜色字体用本工程品牌（FX_THEME），不照抄参考片。横版、竖版两个工程逐字节相同（舞台大小按画布方向自动算）。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F, W, H} from '../core/tokens';
import {SfxTrack} from '../core/sfx';
import {useSec} from '../core/time';
import {CaptionFX, FX_WHEN, FxActKind, FxLayoutName, FxPiece, fx, fxBox, fxSfx} from '../system/CaptionFX';
import {FX_REFS} from '../system/CaptionFX.refs';
import {DemoLabel} from './DemoLabel';

const PORTRAIT = H > W;
const STAGE = fxBox('stage');
const B = {w: STAGE.w, h: STAGE.h};
const SCENE = 2.8;

type Scene = {layout: FxLayoutName | 'emph'; name: string; refs: string[]; when?: string; dur?: number; pieces: (at: number, until: number) => FxPiece[]};
const SCENES: Scene[] = [
  {layout: 'zipperInsert', name: '大字被小字劈开', refs: ['v1-1', 'v4-1'], pieces: (at, until) => fx.zipperInsert(B, {at, until, key: '字幕可以', mid: '这样玩'})},
  {layout: 'typeGrow', name: '打字机 + 关键词长出来', refs: ['v1-2'], pieces: (at, until) => fx.typeGrow(B, {at, until, lead: '重点词如何', key: '放大'})},
  {layout: 'keyUnder', name: '大字 + 下沿小字', refs: ['v1-3'], pieces: (at, until) => fx.keyUnder(B, {at, until, key: '字幕', sub: '不仅可以这么排'})},
  {layout: 'laserOver', name: '原句 + 中间压重点 + 激光', refs: ['v1-4'], pieces: (at, until) => fx.laserOver(B, {at, until, line: '并且可以', key: '这么排'})},
  {layout: 'splitFly', name: '首尾飞入', refs: ['v1-5'], pieces: (at, until) => fx.splitFly(B, {at, until, first: '甚', mid: '可以这么排', last: '至'})},
  {layout: 'punct', name: '超大标点', refs: ['v1-6'], pieces: (at, until) => fx.punct(B, {at, until, lead: '视频怎样', key: '才有吸引力', mark: '？'})},
  {layout: 'punct', name: '超大标点 · 擦开版', refs: ['v1-7'], pieces: (at, until) => fx.punct(B, {at, until, lead: '记得点赞收藏', key: '下次直接用', mark: '！', style: 'wipe'})},
  {layout: 'emph', name: '强调 · 逐字变色（切分字幕）', refs: ['v2-1'], when: '一句话里后半截才是重点：先整句出来，再把重点几个字扫成强调色', pieces: (at, until) => [{text: '字幕可以这样玩', at, x: B.w / 2, y: B.h / 2, align: 'center', size: B.w / 11, enter: 'rollIn', emph: 'recolor', emphFrom: 4, emphAt: at + 1.0, emphDur: 0.6, until}]},
  {layout: 'emph', name: '强调 · 竖向灌色', refs: ['v2-2'], when: '整句都是结论、要“定格”一下：颜色从上往下灌满', pieces: (at, until) => [{text: '还能这样玩', at, x: B.w / 2, y: B.h / 2, align: 'center', size: B.w / 8.5, enter: 'fade', emph: 'gradientFill', emphAt: at + 0.6, emphDur: 1.1, until}]},
  {layout: 'flipSwap', name: '逐字翻成另一个词', refs: ['v2-3'], pieces: (at, until) => fx.flipSwap(B, {at, until, from: '字幕', to: '还能', sub: '这么玩'})},
  {layout: 'leadKey', name: '小引 + 大字 + 下划线', refs: ['v2-4'], pieces: (at, until) => fx.leadKey(B, {at, until, lead: '怎么突出重点', key: '字幕'})},
  {layout: 'romanize', name: '两行夹拼音', refs: ['v2-5'], pieces: (at, until) => fx.romanize(B, {at, until, top: '字幕', topKey: '还可以', roman: 'zhe yang pai ban', bottom: '这样排版'})},
  {layout: 'stagger2', name: '错位两行 + 中间压结论', refs: ['v2-6', 'v4-2'], pieces: (at, until) => fx.stagger2(B, {at, until, top: '其他内容', bottom: '写在这里', key: '重点内容在这'})},
  {layout: 'cta', name: '收尾阶梯', refs: ['v2-7'], pieces: (at, until) => fx.cta(B, {at, until, words: ['点赞', '收藏', '下次用']})},
  {layout: 'tilt3d', name: '透视倾斜 + 倒影', refs: ['v3-1'], pieces: (at, until) => fx.tilt3d(B, {at, until, key: '字幕', sub: '还能这样玩'})},
  {layout: 'list', name: '大字 + 右侧清单', refs: ['v3-2', 'v3-3'], pieces: (at, until) => fx.list(B, {at, until, key: '重点字幕', items: ['拆解一', '拆解二', '拆解三'], gap: 0.4})},
  {layout: 'cascadeSum', name: '阶梯分点 → 收成总结', refs: ['v3-4'], pieces: (at, until) => fx.cascadeSum(B, {at, until, items: ['拆解一', '拆解二', '拆解三'], sum: '字幕总结', gap: 0.35})},
  {layout: 'keyCaption', name: '大字 + 深色底条打字', refs: ['v3-5'], pieces: (at, until) => fx.keyCaption(B, {at, until, key: '重点词', sub: '的概括描述'})},
  {layout: 'fadeBase', name: '大字下半羽化 + 小字升起', refs: ['v3-6'], pieces: (at, until) => fx.fadeBase(B, {at, until, key: '字幕', sub: '排版技巧'})},
  {layout: 'vertical', name: '竖排旁注', refs: ['v3-7'], pieces: (at, until) => fx.vertical(B, {at, until, key: '字幕', note: '怎么排版'})},
  {layout: 'maskOver', name: '大字发光闪入 + 小字压中线', refs: ['v3-8'], pieces: (at, until) => fx.maskOver(B, {at, until, key: '字幕', sub: '排版技巧'})},
  {layout: 'converge', name: '两词汇合 → 关键词', refs: ['v3-9'], pieces: (at, until) => fx.converge(B, {at, until, left: '字幕', right: '怎么', key: '排版', keyAt: at + 1.2})},
  {layout: 'spinRecolor', name: '逐字旋入 + 扫一遍变色', refs: ['v3-10'], pieces: (at, until) => fx.spinRecolor(B, {at, until, line: '点赞收藏下次用', from: 0, to: 4})},
  {layout: 'stackCollapse', name: '铺垫变淡 + 主张收拢', refs: ['v4-3'], pieces: (at, until) => fx.stackCollapse(B, {at, until, lead: '重点字幕', key: '也可以这样放'})},
  {layout: 'keyThenLine', name: '先亮关键词，再给整句', refs: ['v4-4'], pieces: (at, until) => fx.keyThenLine(B, {at, until, key: '字幕', line: '还可以这么排版'})},
  {layout: 'underlay', name: '大字底纹', refs: ['v4-5'], pieces: (at, until) => fx.underlay(B, {at, until, big: '重点词', top: '视觉叠放'})},
  {layout: 'block', name: '高亮色块（还能换词）', refs: ['v4-6'], pieces: (at, until) => fx.block(B, {at, until, text: '重点字幕', key: '甚至可以', swap: '这么排版', swapAt: at + 1.6})},
  {layout: 'insert', name: '句中插入', refs: ['v4-7'], pieces: (at, until) => fx.insert(B, {at, until, left: '重点', mid: '还能这样', right: '字幕'})},
  {layout: 'underlayPair', name: '大字 + 左右两个小词', refs: ['v4-8'], pieces: (at, until) => fx.underlayPair(B, {at, until, big: '好用的话', left: '欢迎', right: '点赞'})},
  // ── 2026-10-20 第二批 ──
  {layout: 'nameplate', name: '人名条 · 斜杠式', refs: ['w2-1'], dur: 3.2, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'slash', name: '主播', roman: 'Xin Ge', info: '汽后门店短视频代运营', tiny: 'qi hou men dian dai yun ying'})},
  {layout: 'nameplate', name: '人名条 · 竖线 + 色块', refs: ['w2-2'], dur: 3.2, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'bar', name: '老周', info: ['十二年钣喷技师', '手艺稳 交车快'], key: '漆面修复一次到位'})},
  {layout: 'nameplate', name: '人名条 · 下划线式', refs: ['w2-3'], dur: 3.2, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'line', name: '小保养', info: ['换机油', '换机滤'], key: '五千公里做一次', tiny: 'xiao bao yang'})},
  {layout: 'nameplate', name: '人名条 · 打字 + 色块反白', refs: ['w2-4'], dur: 3.2, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'type', name: '主播洗车', bullets: ['老店', '十年'], info: '精洗 · 打蜡 · 内饰'})},
  {layout: 'nameplate', name: '人名条 · 落下变色', refs: ['w2-5'], dur: 3.2, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'drop', name: '刹车片', bullets: ['三万公里查一次', '磨到 3mm 就换']})},
  {layout: 'nameplate', name: '人名条 · 圆柱滚动', refs: ['w2-6'], dur: 3.0, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'roll', name: '镀晶', key: '一次施工 管一年', tiny: 'du jing'})},
  {layout: 'nameplate', name: '人名条 · 收尾号召', refs: ['w2-7'], dur: 3.0, pieces: (at, until) => fx.nameplate(B, {at, until, style: 'cta', name: '记得', key: '点赞收藏 下次用', tiny: 'dian zan shou cang'})},
  {layout: 'echo', name: '残影 · 斜落', refs: ['w5-04'], pieces: (at, until) => fx.echo(B, {at, until, style: 'stack', lead: '很多人愿意花', key: '几W块', keySfx: 'coins'})},
  {layout: 'echo', name: '残影 · 上滑拖尾', refs: ['w3-04', 'w3-10'], pieces: (at, until) => fx.echo(B, {at, until, style: 'trail', lead: '这才是', key: '重点词'})},
  {layout: 'gather', name: '几个词聚成一个', refs: ['w3-06'], dur: 3.6, pieces: (at, until) => fx.gather(B, {at, until, words: ['选址', '定价', '引流'], key: '开店'})},
  {layout: 'settle', name: '大字先行再归位', refs: ['w5-18', 'w5-19'], dur: 3.6, pieces: (at, until) => fx.settle(B, {at, until, key: '外在包装', lead: '不过是', next: '锦上添花'})},
];
const STARTS: number[] = SCENES.reduce<number[]>((a, _sc, i) => a.concat(i === 0 ? 0 : a[i - 1] + (SCENES[i - 1].dur ?? SCENE)), []);
const TOTAL = STARTS[STARTS.length - 1] + (SCENES[SCENES.length - 1].dur ?? SCENE);
export const CK52_FRAMES = Math.round(TOTAL * 30) + 15;
const ALL: FxPiece[] = SCENES.flatMap((s, i) => s.pieces(STARTS[i] + 0.15, STARTS[i] + (s.dur ?? SCENE) - 0.35));
/** 缩略图取“两行夹拼音”那一幕的定格 */
export const CK52_THUMB = Math.round((STARTS[11] + 2.2) * 30);

export const CK52Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const {fps} = useVideoConfig();
  const idx = Math.max(0, STARTS.findIndex((st, i) => t >= st && (i === STARTS.length - 1 || t < STARTS[i + 1])));
  const s = SCENES[idx];
  const refs = s.refs.map((id) => FX_REFS.find((r) => r.id === id)).filter(Boolean);
  const when = s.when ?? (s.layout !== 'emph' ? FX_WHEN[s.layout] : '');
  const fs = PORTRAIT ? 1 : 0.82;
  const infoTop = STAGE.y + STAGE.h + 36;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(circle at 50% 40%, rgba(255,197,51,0.06), transparent 60%)'}} />
      <div style={{position: 'absolute', left: STAGE.x, top: STAGE.y, width: STAGE.w, height: STAGE.h, borderRadius: 28, border: '1.5px solid rgba(255,248,239,0.1)', background: 'rgba(255,248,239,0.03)'}} />
      <CaptionFX box={STAGE} pieces={ALL} />
      <div style={{position: 'absolute', left: STAGE.x, top: infoTop, width: STAGE.w}}>
        <div style={{fontFamily: F.display, fontSize: 50 * fs, color: C.cream}}>
          <span style={{color: C.yellow}}>{s.layout === 'emph' ? 'emph' : `fx.${s.layout}`}</span>　{s.name}
        </div>
        <div style={{marginTop: 14 * fs, fontFamily: F.body, fontWeight: 700, fontSize: 27 * fs, color: 'rgba(255,248,239,0.86)', lineHeight: 1.5}}>场合：{when}</div>
        {refs.map((r) => (
          <div key={r!.id} style={{marginTop: 8 * fs, fontFamily: F.body, fontWeight: 600, fontSize: 23 * fs, color: 'rgba(255,248,239,0.55)', lineHeight: 1.5}}>
            参考 {r!.id}：动效 {r!.anim} ｜ 音效 {r!.sfx}
          </div>
        ))}
        <div style={{marginTop: 8 * fs, fontFamily: F.body, fontWeight: 600, fontSize: 22 * fs, color: 'rgba(255,248,239,0.4)'}}>
          {idx + 1} / {SCENES.length}
        </div>
      </div>
      <SfxTrack hits={fxSfx(ALL, fps)} />
      <DemoLabel id="CK52" name="字幕动效 · 关键句花字" note="30 版式 + 3 强调 · 两批参考片 98 段全收" />
    </AbsoluteFill>
  );
};

// ── CK52c 情绪词表演 15 种（2026-10-20 第二批第 06 条：动画 ↔ 音效 ↔ 词义）──
const ACT_SCENE = 2.3;
const ACTS: {kind: FxActKind; text: string; name: string; ref: string}[] = [
  {kind: 'flash', text: '闪亮登场', name: '闪现 · 闪亮提示', ref: 'w6-01'},
  {kind: 'shock', text: '震惊', name: '放大震动 · 重拍', ref: 'w6-02'},
  {kind: 'bounce', text: '波浪弹跳', name: '逐字弹出 + 波浪 · pop', ref: 'w6-03'},
  {kind: 'squash', text: '碰碰车', name: '两边撞上压扁 · 挤压', ref: 'w6-08'},
  {kind: 'zipper', text: '文字拉链', name: '上下咬合 · 拉链', ref: 'w6-07'},
  {kind: 'tear', text: '数字撕裂', name: '细线撕开错位 · 撕纸', ref: 'w6-10'},
  {kind: 'shake', text: '崩溃了', name: '一直抖 · 高音一刺', ref: 'w6-11'},
  {kind: 'queue', text: '快跑快跑', name: '跑进来 + 小跳 · 嗖', ref: 'w6-12'},
  {kind: 'repeat3', text: '重要强调', name: '说三遍 · 叮叮叮', ref: 'w6-13'},
  {kind: 'beat', text: '敲锣打鼓', name: '逐字交替放大 · 清脆敲击', ref: 'w6-14'},
  {kind: 'droop', text: '哎，失望', name: '往下耷拉 · 错误音', ref: 'w6-16'},
  {kind: 'lieDown', text: '电量耗尽', name: '逐字倒下 · 错误音', ref: 'w6-17'},
  {kind: 'idea', text: '有想法了', name: '雪光模糊 · 灵光一现', ref: 'w6-18'},
  {kind: 'wave', text: '如此丝滑', name: '波浪起伏 · 轻嗖', ref: 'w6-06'},
  {kind: 'sway', text: '摇一摇', name: '左右摇摆 · 沙锤', ref: 'w6-20'},
];
export const CK52_ACT_FRAMES = Math.round(ACTS.length * ACT_SCENE * 30) + 15;
/** 缩略图：重要强调（叠三层）定格 */
export const CK52_ACT_THUMB = Math.round((8 * ACT_SCENE + 1.6) * 30);
const ACT_ALL: FxPiece[] = ACTS.flatMap((a, i) =>
  fx.act(B, {at: i * ACT_SCENE + 0.15, until: a.kind === 'lieDown' ? i * ACT_SCENE + 1.1 : (i + 1) * ACT_SCENE - 0.3, text: a.text, kind: a.kind}),
);
export const CK52ActDemo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const {fps} = useVideoConfig();
  const idx = Math.min(ACTS.length - 1, Math.floor(t / ACT_SCENE));
  const a = ACTS[idx];
  const r = FX_REFS.find((x) => x.id === a.ref);
  const fs = PORTRAIT ? 1 : 0.82;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <div style={{position: 'absolute', left: STAGE.x, top: STAGE.y, width: STAGE.w, height: STAGE.h, borderRadius: 28, border: '1.5px solid rgba(255,248,239,0.1)', background: 'rgba(255,248,239,0.03)'}} />
      <CaptionFX box={STAGE} pieces={ACT_ALL} />
      <div style={{position: 'absolute', left: STAGE.x, top: STAGE.y + STAGE.h + 36, width: STAGE.w}}>
        <div style={{fontFamily: F.display, fontSize: 50 * fs, color: C.cream}}>
          <span style={{color: C.yellow}}>{`fx.act · ${a.kind}`}</span>　{a.name}
        </div>
        <div style={{marginTop: 14 * fs, fontFamily: F.body, fontWeight: 700, fontSize: 27 * fs, color: 'rgba(255,248,239,0.86)', lineHeight: 1.5}}>场合：{FX_WHEN.act}</div>
        {r ? (
          <div style={{marginTop: 8 * fs, fontFamily: F.body, fontWeight: 600, fontSize: 23 * fs, color: 'rgba(255,248,239,0.55)', lineHeight: 1.5}}>
            参考 {r.id}：动效 {r.anim} ｜ 音效 {r.sfx}
          </div>
        ) : null}
        <div style={{marginTop: 8 * fs, fontFamily: F.body, fontWeight: 600, fontSize: 22 * fs, color: 'rgba(255,248,239,0.4)'}}>
          {idx + 1} / {ACTS.length}
        </div>
      </div>
      <SfxTrack hits={fxSfx(ACT_ALL, fps)} />
      <DemoLabel id="CK52c" name="字幕动效 · 情绪词表演" note="15 种 · 字演词义，声音拟动作" />
    </AbsoluteFill>
  );
};
