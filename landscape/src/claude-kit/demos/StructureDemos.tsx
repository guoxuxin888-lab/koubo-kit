// 结构层演示。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {LayerStack} from '../structure/LayerStack';
import {FlowChain} from '../structure/FlowChain';
import {Flywheel} from '../structure/Flywheel';
import {CardMatrix} from '../structure/CardMatrix';
import {UnitGrid} from '../structure/UnitGrid';
import {DemoLabel} from './DemoLabel';

// 三层提示词（片中原话：第一层是我是谁 / 第二层是我平时是怎么说话的 / 第三层是哪些话我坚决不会说）
export const PROMPT_TIERS = [
  {
    id: 'who',
    zh: '我是谁',
    en: 'who I am',
    color: C.teal,
    items: [
      {id: 'id', zh: '身份', icon: 'user' as const},
      {id: 'exp', zh: '经历', icon: 'star' as const},
      {id: 'case', zh: '案例', icon: 'doc' as const},
    ],
  },
  {
    id: 'how',
    zh: '我怎么说话',
    en: 'how I talk',
    color: C.yellow,
    items: [
      {id: 'tone', zh: '语气', icon: 'mic' as const},
      {id: 'daily', zh: '平时的说法', icon: 'chat' as const},
    ],
  },
  {
    id: 'never',
    zh: '坚决不说',
    en: 'never say',
    color: C.red,
    items: [
      {id: 'n1', zh: '在当今…时代', sub: '示例', strike: true},
      {id: 'n2', zh: '值得注意的是', sub: '示例', strike: true},
      {id: 'n3', zh: '总而言之', sub: '示例', strike: true},
    ],
  },
];

// ── CK15 分层架构（原片 30.5–47.2）──
export const CK15Demo: React.FC = () => {
  useBrandFonts();
  const off = 30.5;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 1.3, mode: 'circle', anchor: 'tr'},
        ]}
        under={
          <LayerStack
            tiers={PROMPT_TIERS}
            cues={[
              {at: 1.3, show: ['t:who', 't:how', 't:never'], stagger: 0.18},
              {at: 2.5, focus: 't:who', show: ['i:id', 'i:exp', 'i:case'], stagger: 0.12},
              {at: 4.1, focus: 't:how', show: ['i:tone', 'i:daily'], stagger: 0.12},
              {at: 6.4, focus: 't:never', show: ['i:n1', 'i:n2', 'i:n3'], stagger: 0.12},
              {at: 9.9, focus: null},
            ]}
            title={{zh: '判断标准，直接告诉 AI', en: "don't let it guess", at: 13.2}}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK15" name="分层架构" note="第三层的三句是示例" />
    </AbsoluteFill>
  );
};
export const CK15_FRAMES = Math.round(16.7 * 30);

// ── CK16 链路图（原片 47.2–60.4，之后是“出问题绕旁路”的示例）──
export const CK16Demo: React.FC = () => {
  useBrandFonts();
  const off = 47.2;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={13.3 * 30}>
        <Presenter
          from={off}
          shots={[
            {at: 0, mode: 'full'},
            {at: 0.4, mode: 'circle', anchor: 'tr'},
          ]}
          under={
            <FlowChain
              title={{zh: '我现在的写法', en: 'my workflow', at: 0.5}}
              nodes={[
                {id: 'n1', zh: '三层提示词', sub: '把判断标准给它', icon: 'layers'},
                {id: 'n2', zh: 'AI 出第一稿', sub: 'AI 负责打底', icon: 'spark'},
                {id: 'n3', zh: '我过一遍', sub: '那一下得人来判断', icon: 'eye'},
                {id: 'n4', zh: '成稿', icon: 'check'},
              ]}
              cues={[
                {at: 0.3, show: 'n1', mark: 'n1'},
                {at: 1.0, focus: 'n2'},
                {at: 2.6, focus: 'n3'},
                {at: 6.2, focus: 'n2', mark: 'n2'},
                {at: 8.3, focus: 'n3'},
                {at: 10.7, show: 'n4', mark: ['n3', 'n4'], focus: null},
              ]}
            />
          }
        />
        <Captions lines={AROLL_LINES} offset={off} />
      </Sequence>
      <Sequence from={13.3 * 30} durationInFrames={6.5 * 30}>
        <FlowChain
          title={{zh: '出问题时绕旁路（示例）', en: 'fail & bypass', at: 0.2}}
          nodes={[
            {id: 'a', zh: '写提示词', icon: 'pen'},
            {id: 'b', zh: '直接发布', icon: 'bolt'},
            {id: 'c', zh: '观众看到', icon: 'eye'},
          ]}
          cues={[
            {at: 0.2, show: ['a', 'b', 'c'], stagger: 0.2},
            {at: 1.4, focus: 'b'},
            {at: 3.2, focus: null},
          ]}
          fails={[{at: 1.8, id: 'b'}]}
          bypass={{at: 3.0, from: 'a', to: 'c', node: {id: 'h', zh: '人先过一遍', icon: 'eye'}}}
        />
      </Sequence>
      <DemoLabel id="CK16" name="链路图" note="后半段为示例" />
    </AbsoluteFill>
  );
};
export const CK16_FRAMES = Math.round(19.8 * 30);

// ── CK17 飞轮（示例内容）──
export const CK17Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Flywheel
        ringAt={0.3}
        nodes={[
          {id: 'w', zh: '写', en: 'write', icon: 'pen'},
          {id: 'p', zh: '发', en: 'publish', icon: 'bolt'},
          {id: 'd', zh: '看数据', en: 'read data', icon: 'eye'},
          {id: 'r', zh: '改提示词', en: 'revise', icon: 'loop'},
        ]}
        cues={[
          {at: 0.9, show: ['w', 'p', 'd', 'r'], stagger: 0.18},
          {at: 2.4, focus: 'w'},
          {at: 3.5, focus: 'p'},
          {at: 4.6, focus: 'd'},
          {at: 5.7, focus: 'r'},
          {at: 7.0, focus: null},
        ]}
        hub={[
          {at: 0, zh: '内容飞轮', en: 'content loop'},
          {at: 7.0, zh: '越转越快', en: 'compounding'},
        ]}
        spin={[
          {at: 0, v: 0.04},
          {at: 6.6, v: 0.3},
        ]}
      />
      <DemoLabel id="CK17" name="飞轮" note="示例内容" />
    </AbsoluteFill>
  );
};
export const CK17_FRAMES = Math.round(9.5 * 30);

// ── CK18 卡片矩阵（原片 18.4–33.9）──
export const CK18Demo: React.FC = () => {
  useBrandFonts();
  const off = 18.4;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 0.5, mode: 'circle', anchor: 'bl'},
        ]}
        under={
          <CardMatrix
            enterAt={0.4}
            box={{zh: '同一个提示词', en: 'one prompt'}}
            groups={[
              {id: 'fact', zh: '事实', en: 'facts', color: C.teal},
              {id: 'voice', zh: '口吻', en: 'my voice', color: C.yellow},
              {id: 'never', zh: '不会说的', en: 'never say', color: C.red},
            ]}
            cards={[
              {id: 'c1', text: '身份', group: 'fact'},
              {id: 'c2', text: '经历', group: 'fact'},
              {id: 'c3', text: '案例', group: 'fact'},
              {id: 'c4', text: '语气', group: 'voice'},
              {id: 'c5', text: '平时的说法', group: 'voice'},
              {id: 'c6', text: '常用的口头语', group: 'voice'},
              {id: 'c7', text: '在当今…时代', group: 'never'},
              {id: 'c8', text: '值得注意的是', group: 'never'},
              {id: 'c9', text: '总而言之', group: 'never'},
            ]}
            phases={[
              {at: 0.1, layout: 'jumble', light: null},
              {at: 4.6, layout: 'jumble', light: 'fact'},
              {at: 6.2, layout: 'jumble', light: 'voice'},
              {at: 8.0, layout: 'jumble', light: 'never'},
              {at: 10.4, layout: 'mess', light: null},
              {at: 12.1, layout: 'sorted', light: 'all'},
            ]}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK18" name="卡片矩阵" note="卡片文字含示例" />
    </AbsoluteFill>
  );
};
export const CK18_FRAMES = Math.round(15.5 * 30);

// ── CK19 方格单位图（主播实测：「马克喜欢人工智能吗」三代分词）──
const hex = (s: string) => s.split(' ').map((t) => (t.startsWith('[') ? {t: t.slice(1, -1), whole: true} : {t}));
export const CK19Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <UnitGrid
        title={{zh: '「马克喜欢人工智能吗」被切成几块', en: 'same 9 characters, three tokenizers', at: 0.1}}
        source="主播实测 · token 那期"
        rows={[
          {id: 'g3', label: 'GPT-3 那代', sub: '按字节切，一个汉字拆成两三块', color: C.red, units: hex('e9 a9 ac e585 8b e5 96 9c e6 ac a2 [人] e5b7 a5 e6 99 ba e883 bd e590 97')},
          {id: 'g4', label: 'GPT-4 那代', sub: '认出了「人 / 工 / 能」', color: '#F08A3C', units: hex('e9a9 ac e585 8b e596 9c e6ac a2 [人] [工] e699 ba [能] e590 97')},
          {id: 'new', label: '现在的新模型', sub: '整块认出词', color: C.green, units: hex('[马克] [喜欢] [人工] [智能] [吗]')},
        ]}
        cues={[
          {at: 0.6, show: 'g3'},
          {at: 2.6, show: 'g4'},
          {at: 4.4, show: 'new'},
          {at: 5.4, focus: 'new'},
        ]}
      />
      <DemoLabel id="CK19" name="方格单位图" note="主播实测数据" />
    </AbsoluteFill>
  );
};
export const CK19_FRAMES = Math.round(8 * 30);
