// CK60–CK65 演示（2026-10-31 《什么道理都懂》定稿后入库）。文字和 63% / 10% 都取自该片原稿（Darley & Batson, 1973）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {SfxHit, SfxTrack} from '../core/sfx';
import {C} from '../core/tokens';
import {prog, useSec} from '../core/time';
import {BlurBlock, BlurBlockData, blurRow as R, SourceCorner} from '../system/BlurBlock';
import {SplitDivider, SplitHalf, SplitStat} from '../evidence/SplitStat';
import {BookDive, PAGE_INK, PAGE_PAPER} from '../talk/BookDive';
import {GhostStepOver} from '../talk/GhostStepOver';
import {FIG, figAt, figWalk, FIG_DARK, FIG_GROUND, GlowDoor, GlowHalo, GlowMan, GlowRoad, SoundRings} from '../talk/GlowFigure';
import {MiniPage, PageDrop} from '../talk/PageDrop';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const hit = (s: number, name: SfxHit['name'], volume?: number): SfxHit => ({at: sec(s), name, volume});
const AX = 850;
const RING = {x: AX + 28, y: FIG_GROUND - 112};

// ── CK60 发光小人舞台 ──
export const CK60_FRAMES = sec(10);
export const CK60Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const rings = [3.4, 4.5, 7, 7.6, 8.2];
  const hero = prog(t, 2, 0.6) * (1 - prog(t, 4.2, 0.6));
  return (
    <AbsoluteFill style={{background: FIG_DARK}}>
      <GlowRoad lit={prog(t, 0, 1)} />
      <GlowDoor draw={prog(t, 0.2, 0.9)} />
      <GlowHalo x={1090} a={hero} />
      <SoundRings t={t} at={rings} {...RING} />
      <GlowMan pose={figAt(t, [[0, FIG.crouch], [3.4, FIG.ask], [4.2, FIG.crouch], [7, FIG.ask]], 0.22)} x={AX} color={C.red} s={1.25} />
      <GlowMan pose={t < 1.6 ? figWalk(t * 7) : figAt(t, [[0, FIG.stand], [4.2, FIG.lean], [6.2, FIG.insist]], 0.35)} x={t < 1.6 ? 2000 - t * 569 : 1090} s={1.25} flip />
      <BlurBlock t={t} b={{top: 110, end: 9.4, rows: [R('他只好一遍遍请求：', 6.4, 7.4), R('请你离开。', 7.4, 8.4, {color: C.red, big: true})]}} />
      <SfxTrack hits={[...rings.map((s) => hit(s, 'swell', 0.18)), hit(2, 'sparkle', 0.2)]} />
      <DemoLabel id="CK60" name="发光小人舞台" note="姿势 + 声波圈 + 光晕" />
    </AbsoluteFill>
  );
};

// ── CK61 慢动作跨过去 ──
export const CK61_FRAMES = sec(6);
export const CK61Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: FIG_DARK}}>
      <GlowRoad />
      <GlowDoor />
      <GlowMan pose={FIG.crouch} x={AX} color={C.red} s={1.25} />
      <GhostStepOver t={t} t1={2.4} t2={3.6} x={AX} />
      <BlurBlock t={t} b={{top: 110, end: 5.2, rows: [R('有人赶着去讲怎样帮助陌生人，', 0.6, 2.4), R('从他身上跨了过去。', 2.4, 4), ]}} />
      <SfxTrack hits={[hit(2.4, 'whoosh-cine', 0.3), hit(3.6, 'land', 0.4)]} />
      <DemoLabel id="CK61" name="慢动作跨过去" note="t1–t2 慢动作 + 三层残影" />
    </AbsoluteFill>
  );
};

// ── CK62 安静字幕块 ──
const BLOCKS: BlurBlockData[] = [
  {top: 330, end: 3.6, rows: [R('这个古怪的场面，出现在一项', 0.4, 1.9), R('1973年发表的心理学研究里。', 1.9, 3.6)]},
  {top: 330, end: 8, rows: [R('演讲稿上的陌生人，', 4.4, 5.4), R('一直安静地躺在故事里。', 5.4, 6.8, {color: C.yellow, big: true})]},
];
export const CK62_FRAMES = sec(9);
export const CK62Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: FIG_DARK}}>
      <GlowRoad lit={0.35} />
      <div style={{position: 'absolute', inset: 0, transform: 'translateY(-40px)'}}><SourceCorner label="【什么道理都懂】" source="Darley & Batson, 1973" a={prog(t, 0.3, 0.6)} /></div>
      {BLOCKS.map((b, i) => <BlurBlock key={i} b={b} t={t} />)}
      <DemoLabel id="CK62" name="安静字幕块 + 角标" note="逐字模糊渐显，说完整块虚掉" />
    </AbsoluteFill>
  );
};

// ── CK63 翻书钻进去 ──
const InkWorld: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{background: PAPER_BG}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 860, height: 5, background: PAGE_INK}} />
    <GlowMan pose={FIG.lie} x={760} y={860} s={1.45} color={C.red} glow={0} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 610, height: 0, borderTop: `3px dashed ${PAGE_INK}`, opacity: 0.7}} />
    <GlowMan pose={figWalk(t * 7)} x={-60 + (t - 2) * 500} y={610} color={PAGE_INK} glow={0} />
    <BlurBlock t={t} b={{top: 90, ink: true, end: 5.4, rows: [R('祭司看见了，从另一边走了过去。', 2.6, 5.2)]}} />
  </AbsoluteFill>
);
const PAPER_BG = PAGE_PAPER;
export const CK63_FRAMES = sec(9);
export const CK63Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: FIG_DARK}}>
      <BookDive t={t} openAt={0.3} intoAt={1.6} backAt={5.8} shrinkAt={7.4} title="路加福音" sub="10:30–35" world={<InkWorld t={t} />} rightPage={<MiniPage x={0} y={0} w={560} h={680} />} />
      <SfxTrack hits={[hit(0.3, 'page', 0.5), hit(1.6, 'whoosh-soft', 0.3), hit(5.8, 'whoosh-soft', 0.25), hit(7.4, 'whoosh-soft', 0.25)]} />
      <DemoLabel id="CK63" name="翻书钻进去" note="翻开 → 推进 → 退回 → 缩到角落" />
    </AbsoluteFill>
  );
};

// ── CK64 从纸上落到现实 ──
export const CK64_FRAMES = sec(6);
export const CK64Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: FIG_DARK}}>
      <GlowRoad />
      <GlowDoor />
      <PageDrop t={t} pageAt={0.5} at={2.6} page={{x: 1240, y: 250, w: 460, h: 300}} toX={AX} />
      {t >= 3.4 && <GlowMan pose={FIG.crouch} x={AX} color={C.red} s={1.25} />}
      <BlurBlock t={t} b={{top: 110, end: 5.4, rows: [R('稿子里的人，出现在了路上。', 1.2, 3.4, {color: C.yellow, big: true})]}} />
      <SfxTrack hits={[hit(2.6, 'whoosh-cine', 0.3), hit(3.4, 'land', 0.4)]} />
      <DemoLabel id="CK64" name="从纸上落到现实" />
    </AbsoluteFill>
  );
};

// ── CK65 对半分屏 + 百分比 ──
export const CK65_FRAMES = sec(9);
export const CK65Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: FIG_DARK}}>
      <SplitHalf side={0} a={t < 2.6 || t > 5.4 ? 1 : 0.4}>
        <GlowRoad />
        {[0, 1, 2].map((i) => <GlowMan key={i} pose={figWalk(t * 4.5 + i)} x={420 + i * 170 + t * 34} />)}
      </SplitHalf>
      <SplitHalf side={1} a={t >= 2.6 ? 1 : 0.35}>
        <GlowRoad />
        {[0, 1, 2].map((i) => <GlowMan key={i} pose={figWalk(t * 15 + i, 1.3)} x={((i * 190 + Math.max(0, t - 2.6) * 500) % 1240) + 240} />)}
      </SplitHalf>
      <SplitStat side={0} t={t} at={1.6} pct={63} color="#F4EEE4" />
      <SplitStat side={1} t={t} at={4.6} pct={10} color={C.red} />
      <SplitDivider />
      <BlurBlock t={t} b={{width: 960, size: 46, top: 130, end: 8.4, rows: [R('不赶时间那组，', 0.5, 1.6), R('63%提供了帮助；', 1.6, 2.6)]}} />
      <BlurBlock t={t} b={{left: 960, width: 960, size: 46, top: 130, end: 8.4, rows: [R('非常赶时间那组，', 3.2, 4.6), R('只有10%。', 4.6, 5.6, {color: C.red})]}} />
      <div style={{position: 'absolute', inset: 0, transform: 'translateY(-40px)'}}><SourceCorner source="Darley & Batson, 1973" /></div>
      <SfxTrack hits={[hit(1.6, 'tick', 0.3), hit(2.6, 'whoosh-fast', 0.2), hit(4.6, 'tick', 0.3)]} />
      <DemoLabel id="CK65" name="对半分屏 + 百分比" />
    </AbsoluteFill>
  );
};
