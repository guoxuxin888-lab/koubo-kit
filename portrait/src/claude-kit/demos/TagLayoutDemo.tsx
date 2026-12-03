// CK54 演示：8 种词签 / 物件排法，各配一个人物位置（底图是即梦生成的汽后场景，演示用）。
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F} from '../core/tokens';
import {SfxTrack} from '../core/sfx';
import {useSec} from '../core/time';
import {Presenter, Shot} from '../core/presenter';
import {TagArrange, TagItem, TagLayout, tagSfx} from '../structure/TagLayout';
import {DemoLabel} from './DemoLabel';

const S = 3.6;
const SC = (n: string) => `claude-kit/objects-auto/scenes/${n}.jpg`;
type Demo = {arrange: TagArrange; name: string; shot: Omit<Shot, 'at'>; bg?: string; items: TagItem[]};
const DEMOS: Demo[] = [
  {arrange: 'column', name: '左侧词签列 · 人物右上圆框', shot: {mode: 'circle', box: {x: 740, y: 170, w: 300, h: 300}, zoom: 2.3}, bg: SC('D01-wash-bay'), items: [{text: '普洗', obj: 'icBasicWash'}, {text: '精洗', obj: 'icDetailWash'}, {text: '镀晶', obj: 'icCoating'}]},
  {arrange: 'stairs', name: '斜阶梯图卡 · 人物右下', shot: {mode: 'rect', box: {x: 610, y: 1180, w: 410, h: 520}, zoom: 1.35}, bg: SC('D03-shop-front'), items: [{text: '选址', en: 'LOCATION', img: SC('D08-neighborhood')}, {text: '定价', en: 'PRICING', img: SC('D04-intake-area')}, {text: '引流', en: 'TRAFFIC', img: SC('D03-shop-front')}]},
  {arrange: 'stack', name: '上卡下人', shot: {mode: 'rect', box: {x: 0, y: 1180, w: 1080, h: 740}, zoom: 1.25, radius: 0, ring: 0}, items: [{text: '保养', img: SC('D06-workshop-lift')}, {text: '贴膜', img: SC('D09-tint-install')}, {text: '精洗', img: SC('D02-detail-hands')}]},
  {arrange: 'zigzag', name: '身上交错词签', shot: {mode: 'full'}, items: [{text: '不推销'}, {text: '不加价'}, {text: '不糊弄'}]},
  {arrange: 'row', name: '物件横排 · 顶部圆头像', shot: {mode: 'circle', box: {x: 380, y: 220, w: 320, h: 320}, zoom: 2.3}, bg: SC('D05-lounge'), items: [{text: '机油', obj: 'icEngineOil'}, {text: '机滤', obj: 'icOilFilter'}, {text: '空滤', obj: 'icAirFilter'}]},
  {arrange: 'tray', name: '胸前托盘', shot: {mode: 'full'}, items: [{text: '镀晶', obj: 'icCoating'}, {text: '打蜡', obj: 'icWax'}, {text: '抛光', obj: 'icPolish'}]},
  {arrange: 'icons', name: '圆图标列 · 人物右下', shot: {mode: 'rect', box: {x: 610, y: 1180, w: 410, h: 520}, zoom: 1.35}, bg: SC('D06-workshop-lift'), items: [{text: '刹车片', obj: 'icBrakePads'}, {text: '轮胎', obj: 'icTires'}, {text: '电瓶', obj: 'icBattery'}]},
  {arrange: 'orbit', name: '三角式 · 人物居中', shot: {mode: 'full'}, items: [{text: '预约', obj: 'icBooking'}, {text: '到店', obj: 'icShop'}, {text: '交车', obj: 'icHandover'}]},
];
export const CK54_FRAMES = Math.round(DEMOS.length * S * 30);
export const CK54_THUMB = Math.round((1 * S + 2.6) * 30);

export const CK54Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const {fps} = useVideoConfig();
  const idx = Math.min(DEMOS.length - 1, Math.floor(t / S));
  const d = DEMOS[idx];
  const shots: Shot[] = DEMOS.map((x, i) => ({at: i * S, dur: 0.45, ...x.shot}));
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={shots} under={d.bg ? <Img src={staticFile(d.bg)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(14px) brightness(0.55)', transform: 'scale(1.08)'}} /> : null} />
      {DEMOS.map((x, i) => (
        <Sequence key={i} from={Math.round(i * S * fps)} durationInFrames={Math.round(S * fps)} layout="none">
          <TagLayout items={x.items} arrange={x.arrange} at={0.5} gap={0.6} until={S - 0.35} />
          <SfxTrack hits={tagSfx({items: x.items, arrange: x.arrange, at: 0.5, gap: 0.6}, fps)} />
        </Sequence>
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1760, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 34, color: C.cream, textShadow: '0 2px 10px rgba(0,0,0,0.9)'}}>
        {`arrange '${d.arrange}' · ${d.name}`}
      </div>
      <DemoLabel id="CK54" name="词签 / 物件排法" note="8 种 · 列举 2–4 项逐个出" />
    </AbsoluteFill>
  );
};
