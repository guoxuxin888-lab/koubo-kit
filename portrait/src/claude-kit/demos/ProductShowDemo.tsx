// CK57 卡片轮换 / CK58 产品侧轨 / CK59 放大镜标注 演示（场景图为即梦生成，物件为 3D 图标库，演示用）。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C} from '../core/tokens';
import {SfxTrack} from '../core/sfx';
import {Presenter} from '../core/presenter';
import {CardDeck, DeckCard, LensCallout, LensPoint, ProductRail, RailItem, deckSfx, lensSfx, railSfx} from '../evidence/ProductShow';
import {DemoLabel} from './DemoLabel';

const SC = (n: string) => `claude-kit/objects-auto/scenes/${n}.jpg`;

const CARDS: DeckCard[] = [
  {title: '小保养', desc: '机油 + 机滤', img: SC('D06-workshop-lift')},
  {title: '精洗', desc: '内外一起洗', img: SC('D02-detail-hands')},
  {title: '贴膜', desc: '隔热 防晒', img: SC('D09-tint-install')},
  {title: '洗车', desc: '到店就洗', img: SC('D01-wash-bay')},
];
export const CK57_FRAMES = Math.round(6.6 * 30);
export const CK57_THUMB = Math.round(3.4 * 30);
export const CK57Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'circle', box: {x: 760, y: 150, w: 270, h: 270}, zoom: 2.4}]} />
      <CardDeck title="到店做什么？" sub="主播门店" titleImg={SC('D03-shop-front')} cards={CARDS} at={0.2} gap={1.25} />
      <SfxTrack hits={deckSfx({cards: CARDS, at: 0.2, gap: 1.25}, fps)} />
      <DemoLabel id="CK57" name="卡片轮换" note="标题卡固定 · 图卡一张张顶上来" />
    </AbsoluteFill>
  );
};

const RAIL: RailItem[] = [
  {name: '机油', en: 'ENGINE OIL', obj: 'icEngineOil'},
  {name: '机滤', en: 'OIL FILTER', obj: 'icOilFilter'},
  {name: '刹车片', en: 'BRAKE PADS', obj: 'icBrakePads'},
  {name: '轮胎', en: 'TIRES', obj: 'icTires'},
];
export const CK58_FRAMES = Math.round(7.4 * 30);
export const CK58_THUMB = Math.round(3.0 * 30);
export const CK58Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at 40% 45%, #2a2622 0%, ${C.stage} 70%)`}}>
      <Presenter shots={[{at: 0, mode: 'circle', box: {x: 50, y: 1450, w: 300, h: 300}, zoom: 2.3}]} />
      <ProductRail items={RAIL} at={0.3} gap={1.7} />
      <SfxTrack hits={railSfx({items: RAIL, at: 0.3, gap: 1.7}, fps)} />
      <DemoLabel id="CK58" name="产品侧轨" note="产品飞入 · 背后大名字 · 右侧缩略轨" />
    </AbsoluteFill>
  );
};

const POINTS: LensPoint[] = [
  {text: '底盘', desc: '护板有没有磕碰', x: 0.58, y: 0.3, r: 160},
  {text: '轮胎', desc: '纹路深度够不够', x: 0.3, y: 0.62, r: 160},
  {text: '刹车', desc: '片子还剩多厚', x: 0.62, y: 0.6, r: 150},
];
export const CK59_FRAMES = Math.round(6 * 30);
export const CK59_THUMB = Math.round(2.0 * 30);
export const CK59Demo: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'circle', box: {x: 760, y: 150, w: 270, h: 270}, zoom: 2.4}]} />
      <LensCallout img={SC('D06-workshop-lift')} box={{x: 40, y: 470, w: 1000, h: 1000}} points={POINTS} at={0.2} gap={1.6} />
      <SfxTrack hits={lensSfx({points: POINTS, at: 0.2, gap: 1.6}, fps)} />
      <DemoLabel id="CK59" name="放大镜标注" note="圆圈放大部位 · 名字 + 一句说明" />
    </AbsoluteFill>
  );
};
