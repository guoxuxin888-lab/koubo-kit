// 竖版演示：CK03 步骤轨 · CK05 手持卡 · CK06 聚光灯对照 · CK07 占位揭晓 · CK11 文档聚焦 · CK27 设备框 · CK35 媒体墙走廊
// 讲述类（CK05 / CK06）压在竖拍实拍《普洗精洗投放》对应的那几句上，画面文字只取原话；
// 证据 / 结构类（CK03 / CK07 / CK11 / CK27 / CK35）沿用横版演示的素材和出处，不放人物、不配这段口播。
// 写实物件来自 public/UI/realistic-ai-objects（即梦生成，缩到 640px 放在 public/claude-kit/objects）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {StepDeck} from '../system/StepDeck';
import {HoldCard} from '../talk/HoldCard';
import {SpotlightPair} from '../talk/FlankCompare';
import {MysterySlots} from '../talk/MysterySlots';
import {DocFocus} from '../evidence/DocFocus';
import {DeviceShow} from '../evidence/DeviceShow';
import {MediaWall} from '../structure/MediaWall';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {BottomSheet, liftShots} from '../system/SplitStage';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);
const CAP = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];

// ── CK03 步骤轨（金属卡：两列平铺 ↔ 顶部标签行），内容沿用横版演示 ──
export const CK03Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StepDeck
        enterAt={0.2}
        kicker="本期方法"
        title="先看全局，再看细节"
        steps={[
          {id: 'who', zh: '我是谁', en: 'who I am', object: 'files', content: {kind: 'chips', title: '第一层写进去的', items: ['身份', '经历', '案例'], tone: C.teal}},
          {id: 'how', zh: '怎么说话', en: 'how I talk', object: 'mic', content: {kind: 'video', src: 'claude-kit/rec-final.mp4', from: 0.5, native: {w: 1920, h: 1080}, crop: {x: 740, y: 40, w: 640, h: 560}, caption: '平时怎么说，稿子就怎么写'}},
          {id: 'never', zh: '坚决不说', en: 'never say', object: 'review', content: {kind: 'image', src: 'claude-kit/draft-shot.jpg', native: {w: 1920, h: 1080}, crop: {x: 590, y: 200, w: 1010, h: 440}, caption: 'AI 味的开头，统统列进“不说”'}},
          {id: 'judge', zh: '人来把关', en: 'human check', object: 'task', content: {kind: 'chips', title: '最后那一下', items: ['AI 打底', '人来判断'], tone: C.yellow}},
        ]}
        cues={[
          {at: 2.0, focus: 'who'},
          {at: 3.6, focus: 'how', mark: 'who'},
          {at: 5.9, focus: 'never', mark: 'how'},
          {at: 8.3, focus: null, mark: 'never'},
          {at: 10.0, focus: 'judge'},
          {at: 12.4, focus: null, mark: 'judge'},
        ]}
      />
      <DemoLabel id="CK03" name="步骤轨 · 金属卡" note="内容沿用横版演示" />
    </AbsoluteFill>
  );
};
export const CK03_FRAMES = sec(14);

// ── CK05 手持卡（写实物件）· 原片 0–10 ──
export const CK05Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {/* 短卡片：人物上移（B），卡片落在下半屏 */}
      <Presenter shots={liftShots([{at: 1.0, until: 9.8}])} />
      <HoldCard
        y={1000}
        items={[
          {at: 1.15, kicker: '服务跟不上', zh: '投放就是花Q', en: 'ads = burning money', object: 'bill', accent: C.red},
          {at: 3.28, kicker: '本来是想', zh: '让5公里的人记住', en: 'be remembered within 5 km', object: 'phone', accent: C.yellow},
          {at: 6.9, kicker: '最后记住的是', zh: '这家店', en: 'this shop', object: 'review', accent: C.red, stamp: {text: '不要再来了', at: 8.28}},
        ]}
        until={9.6}
      />
      <PortraitCaptions lines={PORTRAIT_LINES} options={CAP} highlights={HL} />
      <DemoLabel id="CK05" name="手持卡 · 写实物件" />
    </AbsoluteFill>
  );
};
export const CK05_FRAMES = sec(10);

// ── CK06 聚光灯对照 · 原片 15.4–22（投放 vs 自然流）──
export const CK06Demo: React.FC = () => {
  useBrandFonts();
  const off = 15.4;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 0.35, mode: 'circle', box: {x: 390, y: 190, w: 300, h: 300}, zoom: 1.9},
        ]}
        under={
          <SpotlightPair
            enterAt={0.3}
            left={{kicker: '昨天投放', zh: '12 单', en: 'paid · 普洗+精洗', object: 'bill', tone: 'neutral'}}
            right={{kicker: '平时自然流', zh: '7–9 单', en: 'organic · per day', object: 'phone', tone: 'neutral'}}
            cues={[
              {at: 17.84 - off, focus: 'L'},
              {at: 19.02 - off, focus: 'R'},
            ]}
          />
        }
      />
      <PortraitCaptions lines={PORTRAIT_LINES} offset={off} options={CAP} highlights={HL} />
      <DemoLabel id="CK06" name="聚光灯对照" />
    </AbsoluteFill>
  );
};
export const CK06_FRAMES = sec(6.6);

// ── CK07 占位揭晓（物件剪影 → 实物），内容沿用横版演示 ──
export const CK07Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {/* 要看的内容：人物上移 + 底部托盘（C） */}
      <Presenter shots={liftShots([{at: 0, until: Infinity}])} muted />
      <BottomSheet at={0} top={840}>{null}</BottomSheet>
      <MysterySlots
        y={1000}
        slotH={320}
        title={{zh: '一个提示词里混着三样', en: 'three things in one prompt', at: 0.1}}
        slots={[
          {id: 'fact', kicker: '哪些是', zh: '事实', object: 'files', desc: '身份、经历、案例'},
          {id: 'voice', kicker: '哪些是', zh: '我的口吻', object: 'mic', desc: '平时怎么说话'},
          {id: 'never', kicker: '哪些是', zh: '不会说的', object: 'review', desc: '绝对不会说的话'},
        ]}
        cues={[
          {at: 0.25, show: ['fact', 'voice', 'never'], stagger: 0.12},
          {at: 0.7, mark: 'fact', focus: 'fact'},
          {at: 2.3, mark: 'voice', focus: 'voice'},
          {at: 4.1, mark: 'never', focus: 'never'},
          {at: 6.5, unmark: ['fact', 'voice', 'never'], focus: null},
        ]}
      />
      <DemoLabel id="CK07" name="占位揭晓 · 物件剪影" note="内容沿用横版演示" />
    </AbsoluteFill>
  );
};
export const CK07_FRAMES = sec(8.2);

// ── CK11 文档聚焦（外文原文 + 中文解读卡），内容沿用横版演示 ──
export const CK11Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <DocFocus
        enterAt={0.2}
        badge="第一稿"
        meta="AI 出稿 · 英文示例文字"
        title="Why AI scripts sound like AI"
        paras={[
          {id: 'p1', text: "In today's fast-paced world, AI is profoundly transforming the way we create content."},
          {id: 'p2', text: 'It is worth noting that many creators face the challenge of content homogenization.'},
          {id: 'p3', text: 'In conclusion, by mastering the right methods, anyone can write an outstanding script.'},
        ]}
        focus={[
          {at: 1.8, para: 'p1'},
          {at: 3.6, para: 'p2'},
          {at: 5.2, para: 'p3'},
          {at: 7.2, para: null},
        ]}
        marks={[
          {at: 2.1, para: 'p1', phrase: "In today's fast-paced world"},
          {at: 3.9, para: 'p2', phrase: 'It is worth noting that'},
          {at: 5.5, para: 'p3', phrase: 'In conclusion'},
        ]}
        gloss={[
          {at: 2.3, title: '“在当今快节奏的时代”', text: '万能开头，换个话题照样能用——这就是 AI 味。'},
          {at: 4.1, title: '“值得注意的是”', text: '没有信息量的过渡词，我平时说话不用。'},
          {at: 5.7, title: '“总而言之”', text: '套路收尾。我的稿子直接说做法。', until: 7.2},
        ]}
        strip={{at: 8.0, text: 'AI 打底，人来判断'}}
      />
      <DemoLabel id="CK11" name="文档聚焦 · 原文 + 中文解读" note="英文稿为示例文字" />
    </AbsoluteFill>
  );
};
export const CK11_FRAMES = sec(10.4);

// ── CK27 设备框（写实笔记本，界面从屏幕里展开），主播实际录屏 ──
export const CK27Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <DeviceShow
        device="laptop"
        enterAt={0.2}
        bigWord="第一稿"
        kicker="AI 出的第一稿"
        expandAt={2.4}
        openTitle="第一稿 · 主播实际录屏"
        media={{kind: 'video', src: 'claude-kit/rec-ai-draft.mp4', from: 0.3, native: {w: 1920, h: 1080}}}
      />
      <DemoLabel id="CK27" name="设备框 · 写实电脑" note="内容沿用横版演示" />
    </AbsoluteFill>
  );
};
export const CK27_FRAMES = sec(7);

// ── CK35 媒体墙走廊（横版那期用到的素材）──
export const CK35Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <MediaWall
        title="这期用到的东西"
        items={[
          {id: 'aroll', src: 'claude-kit/wall/aroll.jpg', native: {w: 1280, h: 720}, label: '口播原片', side: 'L'},
          {id: 'draft', src: 'claude-kit/wall/draft.jpg', native: {w: 1280, h: 720}, label: 'AI 第一稿', side: 'R'},
          {id: 'token', src: 'claude-kit/wall/token-split.jpg', native: {w: 1280, h: 544}, label: '分词实测', side: 'L'},
          {id: 'matrix', src: 'claude-kit/wall/matrix.jpg', native: {w: 960, h: 540}, label: '全塞一个提示词', side: 'R'},
          {id: 'layers', src: 'claude-kit/wall/layers.jpg', native: {w: 960, h: 540}, label: '拆成三层', side: 'L'},
        ]}
        stops={[
          {at: 1.0, id: 'aroll'},
          {at: 2.4, id: 'draft'},
          {at: 3.8, id: 'token'},
          {at: 5.2, id: 'matrix'},
          {at: 6.6, id: 'layers'},
        ]}
        final={{at: 8.0, video: 'claude-kit/rec-final.mp4', from: 0.5, native: {w: 1920, h: 1080}, label: '最后：改过的稿'}}
      />
      <DemoLabel id="CK35" name="媒体墙走廊" note="内容沿用横版演示" />
    </AbsoluteFill>
  );
};
export const CK35_FRAMES = sec(11);
