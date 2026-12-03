// 配音解说模板 CK90–CK96 的演示合成。内容都是示例（右上角挂“示例数据”），不是真实记录。
// 看亮色版：npx remotion still src/claude-kit/entry.ts CK90-LevelMap out.png --props='{"light":true}'
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {C, F} from '../core/tokens';
import {rgba, useSec} from '../core/time';
import {Captions, Line, useBrandFonts} from '../core/captions';
import {SfxHit, SfxTrack} from '../core/sfx';
import {KitThemeProvider} from '../core/kitTheme';
import {AIBadge} from '../system/AIBadge';
import {ExTitle, Flash, useEx} from '../explainer/ex';
import {LevelMap, LevelMapProps, levelMapSfx} from '../explainer/LevelMap';
import {BlurSwap, SwapScene, blurSwapSfx} from '../explainer/BlurSwap';
import {MediaSpec, MediaSpecProps, mediaSpecSfx} from '../explainer/MediaSpec';
import {SlotDock, SlotDockProps, slotDockSfx} from '../explainer/SlotDock';
import {ClockTimeline, ClockTimelineProps, clockTimelineSfx} from '../explainer/ClockTimeline';
import {BlindTest, BlindTestProps, blindTestSfx} from '../explainer/BlindTest';
import {Balance, BalanceProps, balanceSfx} from '../explainer/Balance';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
type DemoProps = {light?: boolean};

/** ink：亮色版里字幕落在白底上的时段（墨字）；画面铺满素材的时段不算，仍用奶油字深底板 */
const Frame: React.FC<{light?: boolean; id: string; name: string; lines: Line[]; sfx: SfxHit[]; ink?: {from: number; to: number}[]; children: React.ReactNode}> = ({light, id, name, lines, sfx, ink = [{from: -1, to: 9999}], children}) => {
  useBrandFonts();
  return (
    <KitThemeProvider theme={light ? 'light' : 'dark'}>
      <AbsoluteFill style={{background: C.stage}}>
        {children}
        <AIBadge kind="sample" />
        <Captions lines={lines} ink={ink} />
        <SfxTrack hits={sfx} />
        <DemoLabel id={id} name={name} />
      </AbsoluteFill>
    </KitThemeProvider>
  );
};
const say = (rows: [number, number, string][]): Line[] => rows.map(([from, to, text]) => ({from, to, text}));

// ── CK90 母图楼层 ──
const MAP: LevelMapProps = {
  steps: [
    {id: 'hand', zh: '手剪', sub: '一帧一帧'},
    {id: 'tmpl', zh: '套模板', sub: '挑样式'},
    {id: 'sheet', zh: '填片表', sub: '只写内容'},
    {id: 'auto', zh: '自动出片', sub: '看片提意见'},
    {id: 'batch', zh: '批量', sub: '排队生产'},
  ],
  floors: [
    {id: 'pub', tag: '3F', zh: '发布', sub: '让人看见', rooms: [{id: 'cover', zh: '封面', icons: ['图']}, {id: 'page', zh: '发布页', icons: ['文']}, {id: 'data', zh: '数据回看', icons: ['数']}]},
    {id: 'edit', tag: '2F', zh: '剪辑', sub: '把话做成画面', rooms: [{id: 'cut', zh: '粗剪', icons: ['剪']}, {id: 'caption', zh: '字幕', icons: ['字']}, {id: 'motion', zh: '动效', icons: ['动']}, {id: 'music', zh: '配乐', icons: ['乐', '效']}]},
    {id: 'content', tag: '1F', zh: '内容', sub: '先想清楚说什么', rooms: [{id: 'topic', zh: '选题', icons: ['题']}, {id: 'script', zh: '写稿', icons: ['稿']}, {id: 'shoot', zh: '口播', icons: ['录']}, {id: 'asset', zh: '素材', icons: ['屏', '图']}]},
  ],
  base: {zh: '地基 · 账号定位', sub: '给谁看 · 解决什么'},
  cues: [
    {at: 0.2, show: ['s:hand', 's:tmpl', 's:sheet', 's:auto', 's:batch', 'f:pub', 'f:edit', 'f:content', 'base']},
    {at: 3.0, focus: 'f:content'},
    {at: 3.9, mark: 'r:topic'},
    {at: 4.7, mark: 'r:script'},
    {at: 5.5, mark: 'r:shoot'},
    {at: 6.3, mark: 'r:asset'},
    {at: 8.0, focus: 'f:edit'},
    {at: 9.0, mark: 'r:cut'},
    {at: 9.7, mark: 'r:caption'},
    {at: 10.4, mark: 'r:motion'},
    {at: 11.1, mark: 'r:music'},
    {at: 12.6, focus: null, mark: ['r:cover', 'r:page', 'r:data']},
    {at: 13.6, mark: 's:hand'},
    {at: 14.0, mark: 's:tmpl'},
    {at: 14.4, mark: 's:sheet'},
    {at: 21.0, focus: 'f:content'},
    {at: 23.0, focus: null},
  ],
  cam: [
    {at: 3.0, floor: 'content'},
    {at: 8.0, floor: 'edit'},
    {at: 12.5, floor: null},
  ],
  flag: {at: 15.0, step: 'sheet', zh: '我们在这'},
  axis: {at: 16.0, up: '越往上越靠流程', down: '越往下越靠内容'},
  tags: [{at: 21.2, floor: 'content', zh: '新手从这开始'}],
  asks: [
    {at: 17.4, zh: '它在哪一层？'},
    {at: 18.4, zh: '用什么做的？'},
    {at: 19.4, zh: '省掉哪一步？'},
  ],
};
export const CK90Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK90"
    name="母图楼层"
    sfx={levelMapSfx(MAP, 30)}
    lines={say([
      [0.2, 2.9, '一条短视频，其实就是一栋楼'],
      [3.0, 7.9, '一楼是内容：选题、写稿、口播、素材'],
      [8.0, 12.4, '二楼是剪辑：粗剪、字幕、动效、配乐'],
      [12.6, 14.9, '三楼是发布，楼顶是做法一级级往上走'],
      [15.0, 15.9, '我们现在在这一级'],
      [16.0, 17.3, '越往上越靠流程，越往下越靠内容'],
      [17.4, 20.8, '碰到新工具，就问这三个问题'],
      [21.0, 22.9, '刚开始，从一楼练起'],
      [23.0, 24.6, '名字会换，这张图一直管用'],
    ])}
  >
    <LevelMap {...MAP} />
  </Frame>
);
export const CK90_FRAMES = sec(25);

// ── CK91 虚化叠化换场 ──
const Cards: React.FC<{items: [number, string][]}> = ({items}) => {
  const t = useSec();
  const x = useEx();
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 380, display: 'flex', justifyContent: 'center', gap: 36}}>
      {items.map(([at, zh]) => (
        <div key={zh} style={{position: 'relative', width: 420, height: 220, borderRadius: 22, background: t >= at ? x.cardLit : x.cardOff, border: `2px solid ${t >= at ? rgba(x.accent, 0.6) : x.line}`, boxShadow: x.shadow, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: 56, color: t >= at ? x.ink : x.faint}}>
          {zh}
          <Flash at={at} radius={22} />
        </div>
      ))}
    </div>
  );
};
const BigLine: React.FC<{a: string; b: string}> = ({a, b}) => {
  const x = useEx();
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 360, textAlign: 'center', fontFamily: F.display, lineHeight: 1.4}}>
      <div style={{fontSize: 90, color: x.ink}}>{a}</div>
      <div style={{fontSize: 120, color: x.accent}}>{b}</div>
    </div>
  );
};
const SWAP: SwapScene[] = [
  {at: 0, bed: {src: 'claude-kit/rec-final.mp4'}, node: <><ExTitle zh="先垫一层实拍" en="keep the picture alive" at={0.2} /><BigLine a="图表后面" b="一直有东西在动" /></>},
  {at: 4.2, bed: {src: 'claude-kit/rec-ai-draft.mp4', startFrom: 2}, node: <><ExTitle zh="换幕不弹不滑" en="blur out · blur in" at={0.25} /><Cards items={[[0.7, '旧画面虚掉'], [1.5, '新画面浮上来'], [2.3, '大约 0.3 秒']]} /></>},
  {at: 8.6, bed: {src: 'claude-kit/showcase/ppt-p08.png', dim: 0.74}, node: <><ExTitle zh="同一套骨架" en="one rhythm for the whole film" at={0.25} /><BigLine a="从头到尾" b="只用这一种换场" /></>},
];
export const CK91Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK91"
    name="虚化叠化换场 + 实拍垫底"
    sfx={blurSwapSfx(SWAP, 30)}
    lines={say([
      [0.2, 4.1, '图表和卡片后面，一直垫着一层虚掉的实拍'],
      [4.2, 8.5, '换幕的时候，旧画面虚掉，新画面浮上来'],
      [8.6, 12.4, '整条片子只用这一种换场，节奏才稳'],
    ])}
  >
    <BlurSwap scenes={SWAP} end={12.6} />
  </Frame>
);
export const CK91_FRAMES = sec(12.6);

// ── CK92 素材大字 + 读数侧栏 ──
const SPEC_A: MediaSpecProps = {
  media: {src: 'claude-kit/rec-final.mp4'},
  title: '素材铺满 大字落中间',
  accent: '大字',
  kicker: '第一种版式',
  titleAt: 0.4,
  titleUntil: 3.8,
  pills: [{at: 2.2, big: '1080p', small: '画面'}, {at: 3.0, big: '30帧', small: '帧率'}, {at: 4.2, big: '横屏', small: '画幅'}],
  source: '本工程示例录屏',
};
const SPEC_B: MediaSpecProps = {
  media: {src: 'claude-kit/rec-ai-draft.mp4'},
  layout: 'split',
  title: '左边放素材 右边给读数',
  accent: '读数',
  titleAt: 0.2,
  side: {kind: 'ring', at: 0.8, title: '环形百分比', value: 76, label: '示例完成度', note: '数字只写查得到的'},
  source: '本工程示例录屏',
};
const SPEC_C: MediaSpecProps = {
  media: {src: 'claude-kit/showcase/ppt-p18.png'},
  layout: 'split',
  title: '也可以放对比条',
  accent: '对比条',
  titleAt: 0.2,
  side: {kind: 'bars', at: 0.7, title: '单条耗时（示例）', suffix: ' 分钟', rows: [{zh: '手工剪', v: 180}, {zh: '套模板', v: 60}, {zh: '填片表', v: 25, hi: true}]},
  source: '本工程示例画面',
};
const SPEC_AT = [0, 6, 11.4];
export const CK92Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK92"
    name="素材大字 + 读数侧栏"
    ink={[{from: SPEC_AT[1], to: 9999}]}
    sfx={[SPEC_A, SPEC_B, SPEC_C].flatMap((p, i) => mediaSpecSfx(p, 30).map((h) => ({...h, at: h.at + sec(SPEC_AT[i])})))}
    lines={say([
      [0.2, 5.9, '一条消息一屏素材，参数讲到哪个亮哪个'],
      [6.0, 11.3, '要强调一个数，素材靠左，右边给环形读数'],
      [11.4, 16.4, '要比大小，右边换成对比条，赢的那条上色'],
    ])}
  >
    {[SPEC_A, SPEC_B, SPEC_C].map((p, i) => (
      <Sequence key={i} from={sec(SPEC_AT[i])} durationInFrames={sec((SPEC_AT[i + 1] ?? 16.6) - SPEC_AT[i])}>
        <MediaSpec {...p} />
      </Sequence>
    ))}
  </Frame>
);
export const CK92_FRAMES = sec(16.6);

// ── CK93 槽位装配 → 页签 ──
const SLOT_ACTIVE = [{at: 7.2, id: 'topic'}, {at: 9.0, id: 'script'}, {at: 10.8, id: 'voice'}, {at: 12.6, id: 'edit'}, {at: 14.4, id: 'post'}];
const SLOTS: SlotDockProps = {
  title: '一条出片流水线',
  slots: [{id: 'topic', zh: '选题', sub: '拿真实素材'}, {id: 'script', zh: '写稿', sub: '按作者口气'}, {id: 'voice', zh: '配音', sub: '分段生成'}, {id: 'edit', zh: '剪辑', sub: '填表出片'}, {id: 'post', zh: '发布', sub: '作者点发布'}],
  drops: [1.5, 2.2, 2.9, 3.6, 4.3],
  note: {at: 4.9, zh: '五样东西，装进一条线'},
  dockAt: 6.2,
  active: SLOT_ACTIVE,
};
const SlotPanel: React.FC = () => {
  const t = useSec();
  const x = useEx();
  const cur = [...SLOT_ACTIVE].filter((a) => t >= a.at).pop();
  const s = SLOTS.slots.find((v) => v.id === cur?.id);
  if (!s || !cur) return null;
  return (
    <div style={{position: 'absolute', left: 360, top: 290, width: 1200, height: 560, borderRadius: 26, background: x.card, border: `2px solid ${x.line}`, boxShadow: x.shadow, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26}}>
      <div style={{fontFamily: F.display, fontSize: 130, color: x.accent}}>{s.zh}</div>
      <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 40, color: x.sub}}>这里放这一步的真实画面 · {s.sub}</div>
      <Flash at={cur.at} radius={26} peak={0.22} />
    </div>
  );
};
export const CK93Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK93"
    name="槽位装配 → 页签导航"
    sfx={slotDockSfx(SLOTS, 30)}
    lines={say([
      [0.2, 1.3, '这套东西由五部分组成'],
      [1.4, 4.8, '选题、写稿、配音、剪辑、发布'],
      [4.9, 6.1, '装进一条流水线里'],
      [6.2, 7.1, '一个一个说'],
      [7.2, 8.9, '先是选题'],
      [9.0, 10.7, '然后写稿'],
      [10.8, 12.5, '第三步配音'],
      [12.6, 14.3, '第四步剪辑'],
      [14.4, 16.4, '最后一步发布，作者来点'],
    ])}
  >
    <SlotDock {...SLOTS}>
      <SlotPanel />
    </SlotDock>
  </Frame>
);
export const CK93_FRAMES = sec(16.6);

// ── CK94 流水时间轴 ──
const CLOCK: ClockTimelineProps = {
  note: {at: 0.5, zh: '发一段话，剩下的排队做（示例时间）'},
  nodes: [
    {at: 1.0, clock: '21:00', zh: '开工', icon: 'spark'},
    {at: 2.6, clock: '21:20', zh: '找素材', thumb: 'claude-kit/showcase/ppt-p02.png'},
    {at: 4.2, clock: '21:55', zh: '写稿', icon: 'doc'},
    {at: 5.8, clock: '22:35', zh: '配音', thumb: 'claude-kit/showcase/ppt-p25.png'},
    {at: 7.4, clock: '23:40', zh: '剪完', thumb: 'claude-kit/rec-final.mp4'},
    {at: 9.4, clock: '00:15', zh: '排发布', icon: 'check'},
  ],
  bracket: {at: 10.8, from: 0, to: 4, zh: '2 小时 40 分剪完', sub: '示例'},
};
export const CK94Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK94"
    name="流水时间轴"
    sfx={clockTimelineSfx(CLOCK, 30)}
    lines={say([
      [0.3, 2.5, '晚上九点开工，我只发一段话'],
      [2.6, 5.7, '它先找素材，再把稿子写出来'],
      [5.8, 9.3, '接着配音、剪片'],
      [9.4, 10.7, '过了十二点排进发布'],
      [10.8, 13.4, '从开工到剪完，两个小时四十分钟'],
    ])}
  >
    <ClockTimeline {...CLOCK} />
  </Frame>
);
export const CK94_FRAMES = sec(13.6);

// ── CK95 同台盲测 ──
const BLIND: BlindTestProps = {
  columns: [
    {id: 'a', media: {src: 'claude-kit/rec-final.mp4'}, blind: '选手 A', name: '版本一', score: 86},
    {id: 'b', media: {src: 'claude-kit/rec-ai-draft.mp4', startFrom: 3}, blind: '选手 B', name: '版本二', score: 72},
    {id: 'c', media: {src: 'claude-kit/showcase/ppt-p18.png'}, blind: '选手 C', name: '版本三', score: 55},
  ],
  prompt: {at: 0.7, until: 3.4, title: '同一道题', lines: ['同一份稿子、同一批素材', '中间一下都不碰']},
  revealAt: 7.0,
  stagger: 0.9,
  scoreAt: 10.0,
  scoreLabel: '示例',
  pass: {at: 13.4, zh: '帧数 · 响度 · 黑场 全部通过'},
};
export const CK95Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK95"
    name="同台盲测"
    sfx={blindTestSfx(BLIND, 30)}
    lines={say([
      [0.3, 3.4, '同一道题，交给三个选手'],
      [3.5, 6.9, '先不告诉你谁是谁，你边看边猜'],
      [7.0, 9.9, '好，公布名字'],
      [10.0, 13.3, '再看打分'],
      [13.4, 15.8, '三条都过了出片检查'],
    ])}
  >
    <BlindTest {...BLIND} />
  </Frame>
);
export const CK95_FRAMES = sec(16);

// ── CK96 天平取舍 ──
const BAL: BalanceProps = {
  title: '这笔账怎么算',
  left: {at: 1.0, zh: '少一点花样', sub: '要放下的', weight: 1.4},
  rights: [
    {at: 3.4, zh: '出片更稳', weight: 0.8},
    {at: 5.2, zh: '改起来快', weight: 0.9},
    {at: 7.0, zh: '别人也能接手', weight: 1.1},
  ],
  verdict: {at: 8.8, zh: '这笔账划算'},
};
export const CK96Demo: React.FC<DemoProps> = ({light}) => (
  <Frame
    light={light}
    id="CK96"
    name="天平取舍"
    sfx={balanceSfx(BAL, 30)}
    lines={say([
      [0.3, 3.3, '固定模板也有代价：花样会少一点'],
      [3.4, 5.1, '但出片更稳'],
      [5.2, 6.9, '改起来快'],
      [7.0, 8.7, '换个人也接得住'],
      [8.8, 10.8, '这笔账是划算的'],
    ])}
  >
    <Balance {...BAL} />
  </Frame>
);
export const CK96_FRAMES = sec(11);
