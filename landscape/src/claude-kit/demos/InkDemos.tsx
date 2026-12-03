// CK66–CK70 演示（2026-11-01 《齐白石三幅画》定稿后入库）。素材都是该片用的原作图，放在 public/claude-kit/qibaishi。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {SfxHit, SfxTrack} from '../core/sfx';
import {clamp01, E, useSec} from '../core/time';
import {ScreenFold} from '../evidence/ScreenFold';
import {InkRibbon, InkSwimmer, RibbonBez} from '../structure/InkRibbon';
import {PullReveal} from '../structure/PullReveal';
import {SealSignature} from '../system/SealSignature';
import {FloodShore, floodProgress, InkGrow, InkTouch} from '../talk/FloodShore';
import {DemoLabel} from './DemoLabel';

const q = (n: string) => staticFile(`claude-kit/qibaishi/${n}`);
const sec = (s: number) => Math.round(s * 30);
const hit = (s: number, name: SfxHit['name'], volume?: number): SfxHit => ({at: sec(s), name, volume});
const PAPER = '#F1EBDC', WALL = '#A9281C';
const CURVE: RibbonBez[] = [[[260, 180], [320, 620], [760, 700], [1180, 640]], [[1180, 640], [1420, 610], [1660, 620], [2000, 640]]];

// ── CK66 水带 + 墨线游动物 ──
export const CK66_FRAMES = sec(6);
export const CK66Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: PAPER}}>
      <InkRibbon id="d66" path={CURVE} t={t} reveal={E.inOut(clamp01(t / 2))} width={150} widthEnd={110} texture={q('water-h-ink.png')} texW={2200} texH={460} multiply texScale={0.42} />
      <InkSwimmer t={t} src={q('tad1r.png')} headX={92} s0={0.6} s1={1} phase={0} segs={[[1.2, 3.4, CURVE[0]], [3.4, 4.2, [[1180, 640], [1250, 600], [1320, 480], [1380, 360]]]]} />
      <DemoLabel id="CK66" name="水带 + 墨线游动物" note="纹理沿曲线流，最后一段快速拐走" />
    </AbsoluteFill>
  );
};

// ── CK67 连续后退揭示 ──
const RECT = {x: 760, y: 560, w: 400};
export const CK67_FRAMES = sec(6);
export const CK67Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const p = E.inOut(clamp01((t - 1.4) / 1.6));
  return (
    <AbsoluteFill style={{background: WALL}}>
      <PullReveal p={p} rect={RECT}>
        <AbsoluteFill style={{background: 'radial-gradient(1200px 800px at 50% 42%, rgba(255,130,90,0.16), rgba(40,4,0,0.38) 100%)'}} />
        <div style={{position: 'absolute', left: 740, top: 60, width: 440, height: 860, background: '#D8D3C2', boxShadow: '18px 26px 46px rgba(40,6,2,0.55)'}} />
        <Img src={q('xia.jpg')} style={{position: 'absolute', left: 760, top: 76, width: 400, height: 786}} />
      </PullReveal>
      <SfxTrack hits={[hit(1.4, 'whoosh-soft', 0.3)]} />
      <DemoLabel id="CK67" name="连续后退揭示" note="特写退成墙上的整幅作品" />
    </AbsoluteFill>
  );
};

// ── CK68 条屏依次打开 ──
const SCREENS = Array.from({length: 12}, (_, i) => q(`p${String(i + 1).padStart(2, '0')}.jpg`));
export const CK68_FRAMES = sec(6);
export const CK68Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: WALL}}>
      <ScreenFold t={t} items={SCREENS} at={0.4} step={0.266} awayAt={4.6} y={190} />
      <SfxTrack hits={SCREENS.map((_, i) => hit(0.4 + i * 0.266, 'page', 0.14))} />
      <DemoLabel id="CK68" name="条屏依次打开" note="每半拍一条，可整体甩走" />
    </AbsoluteFill>
  );
};

// ── CK69 水漫转场 + 落笔生长 ──
const SHORE = 'M-50 150 C 200 120 480 170 620 300 C 780 410 1100 392 1970 396 L1970 1100 L-50 1100 Z';
export const CK69_FRAMES = sec(6);
export const CK69Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const p = floodProgress(t, 0.8);
  return (
    <AbsoluteFill style={{background: WALL}}>
      <FloodShore t={t} at={0.8} shore={SHORE} color={PAPER} id="d69" />
      <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - p) * 960}px)`, mixBlendMode: 'multiply', opacity: p > 0 ? 1 : 0}}>
        <InkGrow t={t} at={2} x={520} y={1000}>
          <Img src={q('xia-ink.jpg')} style={{position: 'absolute', left: 500, top: 330, width: 1100}} />
        </InkGrow>
      </div>
      <InkTouch t={t} at={2} x={520} y={1000} />
      <SfxTrack hits={[hit(0.8, 'impact-deep', 0.3), hit(2, 'knock', 0.3)]} />
      <DemoLabel id="CK69" name="水漫转场 + 落笔生长" note="人物站在漫上来的纸上，内容从笔尖长出" />
    </AbsoluteFill>
  );
};

// ── CK70 落款落印 ──
export const CK70_FRAMES = sec(4);
export const CK70Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  return (
    <AbsoluteFill style={{background: WALL}}>
      <SealSignature t={t} at={0.4} stampAt={1.6} name="齐白石" sub="1864—1957" seal={q('seal.png')} x={560} y={420} sealX={1170} sealY={446} />
      <SfxTrack hits={[hit(1.6, 'land', 0.5)]} />
      <DemoLabel id="CK70" name="落款落印" note="逐字显影，卡重拍盖印" />
    </AbsoluteFill>
  );
};
