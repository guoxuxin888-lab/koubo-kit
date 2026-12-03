// CK38–CK46 演示（2026-10-18 拆《Agent + Remotion》参考片入库）。
// 演示素材全部来自本库已有文件：主播抠像（ai-selfmedia-now K01 人物前景）、主播吉祥物品牌形象、写实物件 OBJ、本库缩略图与口播原片；
// 线稿是从这两张图用 ffmpeg 提出来的（不是另画的）；agent-workstation 插画是即梦生成 → 挂 AIBadge；地图是示意底图 → 挂 AIBadge。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {OBJ} from '../core/materials';
import {SfxHit, SfxTrack, combo} from '../core/sfx';
import {AIBadge} from '../system/AIBadge';
import {PromptBar} from '../talk/PromptBar';
import {StoryLine} from '../structure/StoryLine';
import {SketchReveal} from '../talk/SketchReveal';
import {CutoutCollage} from '../talk/CutoutCollage';
import {CollectInto, collectTimes, CollectItem} from '../structure/CollectInto';
import {PileUp, PileUpProps, pileHits} from '../practice/PileUp';
import {TitleForge} from '../system/TitleForge';
import {RankRace, raceSteps} from '../evidence/RankRace';
import {GeoRoute, schematicCross} from '../evidence/GeoRoute';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const hit = (s: number, name: SfxHit['name'], volume?: number): SfxHit => ({at: sec(s), name, volume});

// ── CK38 输入框 / 语音条 ──
export const CK38Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={sec(5.4)}>
        <PromptBar
          kicker="YOUR IDEA · REMOTION"
          text="帮我把这段口播做成动画"
          typeAt={0.5}
          cps={8}
          sendAt={2.2}
          collapseAt={2.7}
          burstAt={3.2}
          next={<TitleForge mode="spacing" text="一句话，动起来" at={3.3} size={96} />}
        />
        <SfxTrack hits={[hit(0.32, 'whoosh-soft'), {at: sec(0.5), name: 'typing'}, hit(2.2, 'click'), hit(2.85, 'whoosh-fast'), ...combo('push', sec(3.75))]} />
      </Sequence>
      <Sequence from={sec(5.4)} durationInFrames={sec(3.4)}>
        <PromptBar mode="voice" theme="dark" text="" kicker="VOICE" sendAt={2.4} />
        <AIBadge kind="sim" text="模拟波形" at={0.3} />
        <SfxTrack hits={[hit(0.32, 'whoosh-soft'), hit(2.4, 'click2')]} />
      </Sequence>
      <Sequence from={sec(8.8)}>
        <PromptBar text="#draw" typeAt={0.45} cps={7} chipAt={1.6} w={560} />
        <SfxTrack hits={[hit(0.32, 'whoosh-soft'), {at: sec(0.45), name: 'typing', volume: 0.12}, hit(1.65, 'pop')]} />
      </Sequence>
      <DemoLabel id="CK38" name="输入框 / 语音条" />
    </AbsoluteFill>
  );
};
export const CK38_FRAMES = sec(12);

// ── CK39 故事线穿行 ──
const STORY_STOPS = [
  {at: 0, id: 'a'},
  {at: 1.4, id: 'b'},
  {at: 2.8, id: 'b', mode: 'enter' as const},
  {at: 5.0, id: 'c'},
  {at: 6.4, id: 'c', mode: 'enter' as const},
  {at: 8.8, id: 'd'},
  {at: 10.4, id: 'a', mode: 'overview' as const},
];
export const CK39Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <StoryLine
        title="本库模板 · 一站一站看"
        stops={STORY_STOPS}
        cards={[
          {id: 'a', label: '01 两侧对照', src: 'claude-kit/recap/CK06-FlankCompare.jpg', tilt: -2},
          {
            id: 'b',
            label: '02 字标',
            tilt: 2,
            node: (
              <Sequence from={sec(1.6)} layout="none">
                <TitleForge mode="blocks" text="作者" theme="light" size={150} />
              </Sequence>
            ),
          },
          {id: 'c', label: '03 作者口播', video: 'projects/vibe-oss/aroll.mp4', videoFrom: 3, tilt: -1.5},
          {id: 'd', label: '04 分层架构', src: 'claude-kit/recap/CK15-LayerStack.jpg', tilt: 2},
        ]}
      />
      <SfxTrack
        hits={[
          hit(1.75, 'whoosh-soft'),
          hit(3.15, 'whoosh-cine'),
          hit(5.35, 'whoosh-soft'),
          hit(6.75, 'whoosh-cine'),
          hit(9.15, 'whoosh-soft'),
          hit(10.8, 'whoosh-fast'),
        ]}
      />
      <DemoLabel id="CK39" name="故事线穿行" />
    </AbsoluteFill>
  );
};
export const CK39_FRAMES = sec(12.5);

// ── CK40 线稿描画上色 ──
const circle = (cx: number, cy: number, r: number): [number, number][] => Array.from({length: 33}, (_, i) => [cx + r * Math.cos((i / 32) * Math.PI * 2 - Math.PI / 2), cy + r * Math.sin((i / 32) * Math.PI * 2 - Math.PI / 2)]);
const CAR_DOODLE = [
  {pts: [[40, 220], [40, 172], [92, 160], [165, 100], [380, 100], [462, 160], [560, 176], [566, 220], [500, 220]] as [number, number][]},
  {pts: [[420, 220], [180, 220]] as [number, number][]},
  {pts: [[100, 220], [40, 220]] as [number, number][]},
  {pts: [[182, 156], [218, 116], [300, 116], [300, 156], [182, 156]] as [number, number][]},
  {pts: [[322, 156], [322, 116], [372, 116], [420, 156], [322, 156]] as [number, number][]},
  {pts: circle(140, 222, 38)},
  {pts: circle(460, 222, 38)},
  {pts: [[10, 270], [590, 270]] as [number, number][], color: '#8A847B', width: 3},
];
export const CK40Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={sec(5.6)}>
        <SketchReveal line="claude-kit/sketch/mascot-line.png" color="claude-kit/sketch/mascot-color.png" w={900} h={619} drawAt={0.5} drawDur={2.4} colorAt={3.4} colorFrom={[0.45, 0.4]} />
        <SfxTrack hits={[hit(0.5, 'page2'), hit(0.9, 'pen'), hit(1.8, 'pen', 0.3), hit(2.6, 'pen', 0.3), hit(3.5, 'snap')]} />
      </Sequence>
      <Sequence from={sec(5.6)} durationInFrames={sec(6.4)}>
        <SketchReveal line="claude-kit/sketch/kit-line.png" color="claude-kit/collage/kit-cutout.png" w={710} h={900} y={560} rows={11} drawAt={0.4} drawDur={3.2} colorAt={4.1} colorDur={1.1} colorFrom={[0.45, 0.18]} />
        <SfxTrack hits={[hit(0.4, 'page'), hit(0.8, 'pen'), hit(1.8, 'pen', 0.3), hit(2.8, 'pen', 0.3), ...combo('reveal', sec(4.3), 0.7)]} />
      </Sequence>
      <Sequence from={sec(12)}>
        <SketchReveal doodles={CAR_DOODLE} doodleBox={[600, 300]} w={1080} h={540} drawAt={0.4} drawDur={3} />
        <SfxTrack hits={[hit(0.4, 'pen'), hit(1.4, 'pen', 0.3), hit(2.4, 'pen', 0.3), hit(3.45, 'ding')]} />
      </Sequence>
      <DemoLabel id="CK40" name="线稿描画上色" note="线稿由原图提取" />
    </AbsoluteFill>
  );
};
export const CK40_FRAMES = sec(16);

// ── CK41 剪报拼贴 ──
export const CK41Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <CutoutCollage
        base={{src: 'claude-kit/collage/agent-workstation.png', x: 1000, y: 900, h: 600, at: 0.3, mono: true}}
        cutouts={[
          {id: 'xg', src: 'claude-kit/collage/kit-cutout.png', x: 560, y: 940, h: 700, at: 1.0, name: '作者', from: 'left'},
          {id: 'fk', src: 'claude-kit/sketch/mascot-color.png', x: 1460, y: 900, h: 230, at: 1.6, name: '主播吉祥物', from: 'right'},
        ]}
        title={{at: 2.3, kicker: '作者', big: '2026', sub: '9 月 · 离开公司，自己下场', x: 1430, y: 130}}
        timeline={{nodeAt: 0.4, nodeX: 1000, y: 960}}
        exitAt={6.4}
      />
      <AIBadge kind="ai" text="插画为 AI 生成" at={0.6} until={6.4} />
      <SfxTrack hits={[hit(0.4, 'whoosh-soft'), hit(1.1, 'pop'), hit(1.7, 'pop', 0.2), hit(2.55, 'marker'), hit(3.1, 'touch'), hit(6.6, 'page')]} />
      <DemoLabel id="CK41" name="剪报拼贴" />
    </AbsoluteFill>
  );
};
export const CK41_FRAMES = sec(8);

// ── CK42 物件飞进容器 ──
const COLLECT: CollectItem[] = [
  {id: 'task', src: OBJ.task, at: 0.5, label: '任务单'},
  {id: 'manual', src: OBJ.manual, at: 0.75, label: '技能手册'},
  {id: 'review', src: OBJ.review, at: 1.0, label: '审稿'},
  {id: 'bill', src: OBJ.bill, at: 1.25, label: '账单'},
  {id: 'camera', src: OBJ.camera, at: 1.5, label: '相机', size: 130},
  {id: 'phone', src: OBJ.phone, at: 1.75, label: '手机'},
  {id: 'mic', src: OBJ.mic, at: 2.0, label: '麦克风'},
];
const COLLECT_AT = 3.4;
export const CK42Demo: React.FC = () => {
  useBrandFonts();
  const tm = collectTimes(COLLECT, COLLECT_AT);
  return (
    <AbsoluteFill>
      <CollectInto container={{src: OBJ.toolbox, x: 960, y: 770, h: 380}} items={COLLECT} collectAt={COLLECT_AT} title="全放进一个工具箱" sub="ONE BOX FOR EVERYTHING" />
      <SfxTrack
        hits={[
          hit(0.2, 'whoosh-soft'),
          ...COLLECT.filter((_, i) => i % 2 === 0).map((c) => hit(c.at + 0.05, 'pop', 0.2)),
          hit(COLLECT_AT + 0.2, 'whoosh-cine'),
          ...tm.filter((_, i) => i % 3 === 0).map((x) => hit(x.land, 'land', 0.3)),
          hit(tm[tm.length - 1].land + 0.2, 'success'),
        ]}
      />
      <DemoLabel id="CK42" name="物件飞进容器" />
    </AbsoluteFill>
  );
};
export const CK42_FRAMES = sec(6.5);

// ── CK43 物件雨堆积 ──
const PILE: PileUpProps = {
  items: [
    {src: OBJ.task, size: 190},
    {src: OBJ.review, size: 170},
    {src: OBJ.bill, size: 160},
    {src: OBJ.stopwatch, size: 150},
    {src: OBJ.phone, size: 180},
    {src: OBJ.mic, size: 170},
    {src: OBJ.manual, size: 180},
    {src: OBJ.ssd, size: 130},
  ],
  count: 28,
  at: 0.6,
  interval: 0.17,
  duration: 9,
  floorY: 930,
  xMin: 620,
  xMax: 1300,
  walls: [340, 1580],
  title: '每天的事，越堆越多',
  sub: 'IT KEEPS PILING UP',
};
const PILE_HITS = (() => {
  const out: number[] = [];
  pileHits(PILE, 1).forEach((x) => {
    if (!out.length || x - out[out.length - 1] >= 0.5) out.push(x);
  });
  return out;
})();
export const CK43Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <PileUp {...PILE} />
      <SfxTrack hits={[hit(0.1, 'whoosh-soft'), ...PILE_HITS.map((x, i) => hit(x, 'land', i % 2 ? 0.22 : 0.32))]} />
      <DemoLabel id="CK43" name="物件雨堆积" />
    </AbsoluteFill>
  );
};
export const CK43_FRAMES = sec(9);

// ── CK44 字标三式 ──
export const CK44Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={sec(4.2)}>
        <TitleForge mode="blocks" text="作者" theme="light" size={150} at={0.2} />
        <SfxTrack hits={[{at: sec(0.2), name: 'tick'}, hit(1.15, 'impact-deep', 0.3)]} />
      </Sequence>
      <Sequence from={sec(4.2)} durationInFrames={sec(4.2)}>
        <TitleForge mode="ruler" text="5 公里" big="怎么做" sub="作者 · 栏目" at={0.2} />
        <SfxTrack hits={[hit(0.55, 'whoosh-cine'), hit(0.95, 'impact-deep', 0.35)]} />
      </Sequence>
      <Sequence from={sec(8.4)}>
        <TitleForge mode="spacing" text="把老板的生意拍成连续剧" size={92} at={0.2} until={3.0} />
        <SfxTrack hits={[hit(1.2, 'swell', 0.22), hit(3.1, 'whoosh-soft')]} />
      </Sequence>
      <DemoLabel id="CK44" name="字标三式" note="方块拼字 · 刻度尺 · 字距" />
    </AbsoluteFill>
  );
};
export const CK44_FRAMES = sec(12.2);

// ── CK45 柱状赛跑 ──
// 数据：本库各层模板数，按 README 入库记录逐批数（含本次 CK38–46）。
const RACE_PERIODS = [
  {label: '10-09 首批', values: {system: 4, talk: 6, evidence: 4, structure: 5, practice: 2, insert: 1}},
  {label: '10-09 补拆', values: {system: 7, talk: 9, evidence: 7, structure: 8, practice: 2, insert: 1}},
  {label: '10-09 并入', values: {system: 7, talk: 9, evidence: 7, structure: 9, practice: 2, insert: 1}},
  {label: '10-10', values: {system: 7, talk: 9, evidence: 8, structure: 9, practice: 2, insert: 1}},
  {label: '10-11', values: {system: 7, talk: 10, evidence: 8, structure: 9, practice: 2, insert: 1}},
  {label: '10-18', values: {system: 8, talk: 13, evidence: 10, structure: 11, practice: 3, insert: 1}},
];
const RACE = {at: 0.6, per: 1.0, hold: 0.6};
export const CK45Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <RankRace
        title="动效库各层模板数"
        sub="CLAUDE-KIT · BY LAYER"
        unit="个"
        focus="talk"
        {...RACE}
        entities={[
          {id: 'talk', name: '讲述层'},
          {id: 'structure', name: '结构层'},
          {id: 'evidence', name: '证据层'},
          {id: 'system', name: '系统层'},
          {id: 'practice', name: '实操层'},
          {id: 'insert', name: '插入层'},
        ]}
        periods={RACE_PERIODS}
        source="来源：src/claude-kit/README.md 入库记录 · registry.ts（截至 2026-10-18）"
      />
      <SfxTrack hits={[hit(0.2, 'whoosh-soft'), ...raceSteps(RACE_PERIODS.length, RACE.at, RACE.per, RACE.hold).map((s, i) => hit(s, i % 2 ? 'click2' : 'click')), hit(RACE.at + 5 * 1.6 + 0.3, 'ding')]} />
      <DemoLabel id="CK45" name="柱状赛跑" />
    </AbsoluteFill>
  );
};
export const CK45_FRAMES = sec(11);

// ── CK46 门店路线 ──
const MAP_W = 3600;
const MAP_H = 2200;
const X = (vi: number, hi: number) => schematicCross(MAP_W, MAP_H, vi, hi);
const ROUTE = [X(0, 0), X(0, 1), X(1, 1), X(1, 2)];
export const CK46Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill>
      <GeoRoute
        mapSize={[MAP_W, MAP_H]}
        route={ROUTE}
        from={{label: '出发'}}
        to={{label: '门店', note: '示意路线'}}
        enterAt={0}
        driveAt={1.8}
        driveDur={3.6}
        radius={{at: 6.2, r: 560, label: '方圆 5 公里'}}
        info={{title: '主播跑门店', left: {big: '出发'}, right: {big: '门店'}, note: '示意'}}
      />
      <AIBadge kind="sim" text="示意底图 · 非真实比例" at={0.4} />
      <SfxTrack hits={[hit(0.4, 'whoosh-cine'), hit(0.9, 'pop', 0.2), hit(1.9, 'whoosh-soft'), hit(5.4, 'ding'), ...combo('reveal', sec(6.5), 0.6)]} />
      <DemoLabel id="CK46" name="门店路线" />
    </AbsoluteFill>
  );
};
export const CK46_FRAMES = sec(9.5);
