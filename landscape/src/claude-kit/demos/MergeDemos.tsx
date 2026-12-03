// 2026-10-09 并入 Codex 版长处后的演示（替换 CK03 / CK05 / CK06 / CK07 / CK11 / CK27 的旧演示，新增 CK35）。
// 写实物件来自 public/UI/realistic-ai-objects（即梦生成，缩到 640px 放在 public/claude-kit/objects）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {StepDeck} from '../system/StepDeck';
import {HoldCard} from '../talk/HoldCard';
import {SpotlightPair} from '../talk/FlankCompare';
import {MysterySlots} from '../talk/MysterySlots';
import {DocFocus} from '../evidence/DocFocus';
import {DeviceShow} from '../evidence/DeviceShow';
import {MediaWall} from '../structure/MediaWall';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);

// ── CK03 步骤轨（金属卡：平铺 ↔ 侧栏）· 原片 30.5–58.5 ──
export const CK03Demo: React.FC = () => {
  useBrandFonts();
  const off = 30.5;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 1.0, mode: 'circle', anchor: 'tr'},
        ]}
        under={
          <StepDeck
            enterAt={1.0}
            kicker="本期方法"
            title="先看全局，再看细节"
            steps={[
              {id: 'who', zh: '我是谁', en: 'who I am', object: 'files', content: {kind: 'chips', title: '第一层写进去的', items: ['身份', '经历', '案例'], tone: C.teal}},
              {id: 'how', zh: '怎么说话', en: 'how I talk', object: 'mic', content: {kind: 'video', src: 'claude-kit/rec-final.mp4', from: 0.5, native: {w: 1920, h: 1080}, crop: {x: 740, y: 40, w: 640, h: 560}, caption: '平时怎么说，稿子就怎么写'}},
              {id: 'never', zh: '坚决不说', en: 'never say', object: 'review', content: {kind: 'image', src: 'claude-kit/draft-shot.jpg', native: {w: 1920, h: 1080}, crop: {x: 590, y: 200, w: 1010, h: 440}, caption: 'AI 味的开头，统统列进“不说”'}},
              {id: 'judge', zh: '人来把关', en: 'human check', object: 'task', content: {kind: 'chips', title: '最后那一下', items: ['AI 打底', '人来判断'], tone: C.yellow}},
            ]}
            cues={[
              {at: 2.5, focus: 'who'},
              {at: 4.1, focus: 'how', mark: 'who'},
              {at: 6.4, focus: 'never', mark: 'how'},
              {at: 9.8, focus: null, mark: 'never'},
              {at: 19.0, focus: 'judge'},
              {at: 27.4, focus: null, mark: 'judge'},
            ]}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK03" name="步骤轨 · 金属卡" />
    </AbsoluteFill>
  );
};
export const CK03_FRAMES = sec(28);

// ── CK05 手持卡（写实物件）· 原片 14.6–31.2 ──
export const CK05Demo: React.FC = () => {
  useBrandFonts();
  const off = 14.6;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} from={off} />
      <HoldCard
        items={[
          {at: 1.7, kicker: '后来才发现', zh: '不是 AI 记不住', en: "memory isn't the problem", object: 'brain', accent: C.red},
          {at: 5.4, kicker: '真正的问题', zh: '全塞进一个提示词', en: 'everything in one prompt', object: 'task'},
          {at: 8.4, kicker: '哪些是', zh: '事实', en: 'facts', object: 'files', accent: C.teal},
          {at: 10.0, kicker: '哪些是', zh: '我的口吻', en: 'my voice', object: 'mic', accent: C.yellow},
          {at: 11.8, kicker: '哪些是', zh: '绝对不说的', en: 'never say', object: 'review', accent: C.red, stamp: {text: '分不清', at: 14.3}},
        ]}
        until={16.2}
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK05" name="手持卡 · 写实物件" />
    </AbsoluteFill>
  );
};
export const CK05_FRAMES = sec(16.6);

// ── CK06 两侧对照（聚光灯舞台）· 原片 40.2–47.4 ──
export const CK06Demo: React.FC = () => {
  useBrandFonts();
  const off = 40.2;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 0.35, mode: 'circle', box: {x: 810, y: 360, w: 300, h: 300}, zoom: 1.9},
        ]}
        under={
          <SpotlightPair
            enterAt={0.3}
            title="不让猜，给标准"
            left={{kicker: '以前', zh: '让 AI 猜', en: 'let it guess', object: 'brain', tone: 'bad'}}
            right={{kicker: '现在', zh: '直接给标准', en: 'give it the rules', object: 'task', tone: 'good'}}
            cues={[
              {at: 0.6, focus: 'L'},
              {at: 3.5, focus: 'R'},
              {at: 3.9, mark: 'L'},
              {at: 6.0, mark: 'R'},
            ]}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK06" name="两侧对照 · 聚光灯舞台" />
    </AbsoluteFill>
  );
};
export const CK06_FRAMES = sec(7.2);

// ── CK07 占位揭晓（物件剪影 → 实物）· 原片 22.4–30.6 ──
export const CK07Demo: React.FC = () => {
  useBrandFonts();
  const off = 22.4;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} from={off} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, transparent 45%, rgba(10,9,8,0.52) 62%, rgba(10,9,8,0.7) 100%)'}} />
      <MysterySlots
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
        x={1060}
        y={330}
        slotW={250}
        slotH={360}
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK07" name="占位揭晓 · 物件剪影" note="最后翻回问号 = 他分不清" />
    </AbsoluteFill>
  );
};
export const CK07_FRAMES = sec(8.2);

// ── CK11 文档聚焦（外文原文 + 中文解读卡）· 原片 47.2–58.0 ──
export const CK11Demo: React.FC = () => {
  useBrandFonts();
  const off = 47.2;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 0.5, mode: 'circle', anchor: 'tr'},
        ]}
        under={
          <DocFocus
            enterAt={0.4}
            badge="第一稿"
            meta="AI 出稿 · 英文示例文字"
            title="Why AI scripts sound like AI"
            paras={[
              {id: 'p1', text: "In today's fast-paced world, AI is profoundly transforming the way we create content."},
              {id: 'p2', text: 'It is worth noting that many creators face the challenge of content homogenization.'},
              {id: 'p3', text: 'In conclusion, by mastering the right methods, anyone can write an outstanding script.'},
            ]}
            focus={[
              {at: 2.4, para: 'p1'},
              {at: 4.0, para: 'p2'},
              {at: 5.4, para: 'p3'},
              {at: 7.4, para: null},
            ]}
            marks={[
              {at: 2.7, para: 'p1', phrase: "In today's fast-paced world"},
              {at: 4.3, para: 'p2', phrase: 'It is worth noting that'},
              {at: 5.7, para: 'p3', phrase: 'In conclusion'},
            ]}
            gloss={[
              {at: 2.9, title: '“在当今快节奏的时代”', text: '万能开头，换个话题照样能用——这就是 AI 味。'},
              {at: 4.5, title: '“值得注意的是”', text: '没有信息量的过渡词，我平时说话不用。'},
              {at: 5.9, title: '“总而言之”', text: '套路收尾。我的稿子直接说做法。', until: 7.4},
            ]}
            strip={{at: 8.4, text: 'AI 打底，人来判断'}}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK11" name="文档聚焦 · 原文 + 中文解读" note="英文稿为示例文字" />
    </AbsoluteFill>
  );
};
export const CK11_FRAMES = sec(10.8);

// ── CK27 设备框（写实笔记本，界面从屏幕里展开）· 原片 47.2–58.0 ──
export const CK27Demo: React.FC = () => {
  useBrandFonts();
  const off = 47.2;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 0.4, mode: 'circle', anchor: 'br'},
        ]}
        under={
          <DeviceShow
            device="laptop"
            enterAt={0.4}
            bigWord="第一稿"
            kicker="AI 出的第一稿"
            expandAt={2.6}
            openTitle="第一稿 · 主播实际录屏"
            media={{kind: 'video', src: 'claude-kit/rec-ai-draft.mp4', from: 0.3, native: {w: 1920, h: 1080}}}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK27" name="设备框 · 写实电脑" />
    </AbsoluteFill>
  );
};
export const CK27_FRAMES = sec(10.8);

// ── CK35 媒体墙走廊（本期用到的素材）──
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
      <DemoLabel id="CK35" name="媒体墙走廊" />
    </AbsoluteFill>
  );
};
export const CK35_FRAMES = sec(11);
