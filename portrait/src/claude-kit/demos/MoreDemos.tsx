// 第二批模板（CK23–CK34）竖版演示。
// 讲述类（引语、大字、状态条、说话人字幕条、环形读数）用竖拍实拍 sample/portrait-sample.mp4（作者《普洗精洗投放》前 22 秒），
// 画面文字和时间只取这段口播；证据 / 结构类沿用横版演示的数据与出处（主播录屏、本期示例结构），不放人物、不配这段口播。
import React from 'react';
import {AbsoluteFill, Img, Sequence, staticFile} from 'remotion';
import {PORTRAIT_LINES, PORTRAIT_PAIR_STARTS, PORTRAIT_KEEP} from '../data/portrait-lines';
import {useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {QuoteCard} from '../talk/QuoteCard';
import {SideWords} from '../talk/SideWords';
import {ToggleBar} from '../talk/ToggleBar';
import {SourceCard} from '../evidence/SourceCard';
import {RingGauge} from '../evidence/RingGauge';
import {ColumnMatrix} from '../structure/ColumnMatrix';
import {FlowList} from '../structure/FlowList';
import {Quadrant} from '../structure/Quadrant';
import {SpeakerBar} from '../system/SpeakerBar';
import {AIBadge} from '../system/AIBadge';
import {Recap} from '../system/Recap';
import {PortraitCaptions} from '../system/PortraitCaptions';
import {liftShots} from '../system/SplitStage';
import {DemoLabel} from './DemoLabel';

const PORTRAIT = 'claude-kit/portrait.jpg';
const sec = (s: number) => Math.round(s * 30);
const CAP = {pairStarts: PORTRAIT_PAIR_STARTS, keep: PORTRAIT_KEEP};
const HL = ['5公里', '12单', '7到9单'];
const Caps: React.FC<{off: number}> = ({off}) => <PortraitCaptions lines={PORTRAIT_LINES} offset={off} options={CAP} highlights={HL} />;

// ── CK23 引语卡（原片 12.4–17，引的是作者这句原话）──
export const CK23Demo: React.FC = () => {
  useBrandFonts();
  const off = 12.4;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={liftShots([{at: 0.3, until: Infinity}])} from={off} />
      <QuoteCard
        y={880}
        at={0.5}
        lines={[
          {at: 0.65, text: '花Q买来的，'},
          {at: 1.7, text: '全是不好的口碑。', mark: '不好的口碑'},
        ]}
        name="作者"
        role="原话 · 《普洗精洗投放》口播 00:13"
        portrait={PORTRAIT}
      />
      <Caps off={off} />
      <DemoLabel id="CK23" name="引语卡" />
    </AbsoluteFill>
  );
};
export const CK23_FRAMES = sec(4.6);

// ── CK24 头顶 / 胸前大字 + 胸前横带（原片 0–4）──
export const CK24Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} />
      <SideWords
        words={[
          {at: 1.15, until: 2.15, text: '投放', side: 'L', color: C.cream},
          {at: 1.6, until: 2.15, text: '花Q', side: 'R', color: C.yellow},
        ]}
        band={{at: 2.2, until: 3.3, zh: '让自己快点倒闭', en: 'out of business, faster'}}
      />
      <Caps off={0} />
      <DemoLabel id="CK24" name="头顶 / 胸前大字 + 胸前横带" />
    </AbsoluteFill>
  );
};
export const CK24_FRAMES = sec(4);

// ── CK25 双选项状态条（原片 15.4–22）──
export const CK25Demo: React.FC = () => {
  useBrandFonts();
  const off = 15.4;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} from={off} />
      <ToggleBar
        at={0.2}
        left={{zh: '投放', en: 'paid', color: C.red, icon: 'bolt'}}
        right={{zh: '自然流', en: 'organic', color: C.teal, icon: 'loop'}}
        keys={[
          {at: 0, v: 0.5},
          {at: 17.84 - off, v: 0},
          {at: 19.02 - off, v: 1},
        ]}
      />
      <Caps off={off} />
      <DemoLabel id="CK25" name="双选项状态条" />
    </AbsoluteFill>
  );
};
export const CK25_FRAMES = sec(6.6);

// ── CK26 截图证据卡（主播录屏 03-AI错误初稿 的一帧，沿用横版演示）──
export const CK26Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <SourceCard
        src="claude-kit/draft-shot.jpg"
        native={{w: 1920, h: 1080}}
        source="主播录屏 · 03-AI错误初稿（让 AI 故意写一份 AI 味的稿）"
        focus={[
          {at: 0},
          {at: 1.2, region: {x: 600, y: 268, w: 520, h: 44}},
          {at: 4.6, region: {x: 600, y: 344, w: 990, h: 64}},
          {at: 8.0},
        ]}
        highlights={[
          {at: 1.8, x: 600, y: 268, w: 520, h: 44},
          {at: 5.2, x: 600, y: 344, w: 990, h: 64, color: C.yellow},
        ]}
        callouts={[{at: 2.4, anchor: {x: 868, y: 290}, title: 'AI 编的数字', value: '90% 没有出处', side: 'R'}]}
        strip={{at: 5.6, label: '主播批注', text: '开场“家人们大家好”——一听就是模板钩子'}}
      />
      <DemoLabel id="CK26" name="截图证据卡" note="内容沿用横版演示" />
    </AbsoluteFill>
  );
};
export const CK26_FRAMES = sec(10);

// ── CK28 环形读数（竖版样片字幕时间轴的真实秒数）──
export const CK28Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <RingGauge
        title="这段口播 · 秒"
        total={22}
        unit="秒"
        source="《普洗精洗投放》前 22 秒字幕时间轴（data/portrait-lines.ts）"
        segments={[
          {at: 1.0, v: 6.9, label: '服务跟不上，投放加速倒闭', sub: '00:00–00:06.9', color: C.red},
          {at: 2.6, v: 8.6, label: '花Q买来的是坏口碑', sub: '00:06.9–00:15.5', color: '#F08A3C'},
          {at: 4.2, v: 6.5, label: '投放 12 单 · 自然流 7–9 单', sub: '00:15.5–00:22', color: C.teal},
        ]}
      />
      <DemoLabel id="CK28" name="环形读数" />
    </AbsoluteFill>
  );
};
export const CK28_FRAMES = sec(7.5);

// ── CK29 列 × 层矩阵（示例结构：主播的几类素材分别喂进哪一层，沿用横版演示）──
export const CK29Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <ColumnMatrix
        title={{zh: '素材 → 三层提示词', en: 'where each source goes'}}
        legend={{pipe: '整理进提示词', link: '反向挑出'}}
        rows={[
          {id: 'who', zh: '我是谁', en: 'who I am', color: C.teal},
          {id: 'how', zh: '怎么说话', en: 'how I talk', color: C.yellow},
          {id: 'never', zh: '不说的', en: 'never say', color: C.red},
        ]}
        cols={[
          {id: 'kb', name: '知识库', color: '#BFE3D6', cells: [{row: 'who', text: '身份 · 经历'}]},
          {id: 'card', name: '写作卡', color: '#F6E3A6', cells: [{row: 'how', text: '口吻 · 句式'}, {row: 'never', text: '禁用说法'}]},
          {id: 'past', name: '往期口播', color: '#F2D3B5', cells: [{row: 'how', text: '平时的说法'}]},
          {id: 'draft', name: 'AI 初稿', color: '#E8C0BC', cells: [{row: 'never', text: '模板钩子'}]},
          {id: 'prompt', name: '三层提示词', color: C.cream, cells: [{row: 'who', text: '三层提示词', span: 3}]},
        ]}
        pipes={[
          {from: 'kb', to: 'prompt', label: '事实'},
          {from: 'card', to: 'prompt', label: '口吻'},
          {from: 'past', to: 'prompt', label: '口头语'},
        ]}
        links={[{from: ['draft', 'never'], to: ['card', 'never']}]}
        cues={[
          {at: 0.3, show: ['c:kb', 'c:card', 'c:past', 'c:draft', 'c:prompt']},
          {at: 1.4, focus: ['c:kb', 'c:prompt'], show: 'p:0'},
          {at: 3.0, focus: ['c:card', 'c:prompt'], show: 'p:1'},
          {at: 4.4, focus: ['c:past', 'c:prompt'], show: 'p:2'},
          {at: 6.0, focus: ['c:draft', 'c:card'], show: 'l:0'},
          {at: 8.0, focus: null},
        ]}
        tilt={[{at: 8.0, v: 1}]}
      />
      <AIBadge kind="sample" text="示例结构" />
      <DemoLabel id="CK29" name="列 × 层矩阵" note="竖版转置：层在顶、主体成行" />
    </AbsoluteFill>
  );
};
export const CK29_FRAMES = sec(10);

// ── CK30 流向列表（沿用横版演示内容）──
export const CK30Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <FlowList
        title={{zh: '每样东西放进哪一层', en: 'what goes where'}}
        rows={[
          {id: 'r1', from: {zh: '身份 · 经历 · 案例', icon: 'doc'}, to: {zh: '第一层 我是谁', icon: 'user', color: C.teal}},
          {id: 'r2', from: {zh: '平时的说法', icon: 'mic'}, to: {zh: '第二层 怎么说话', icon: 'chat', color: C.yellow}},
          {id: 'r3', from: {zh: '绝对不会说的话', icon: 'ban'}, to: {zh: '第三层 不说的', icon: 'ban', color: C.red}},
        ]}
        cues={[
          {at: 0.6, show: ['r1', 'r2', 'r3'], stagger: 0.1},
          {at: 2.5, mark: 'r1', focus: 'r1'},
          {at: 4.1, mark: 'r2', focus: 'r2'},
          {at: 6.4, mark: 'r3', focus: 'r3'},
          {at: 9.2, focus: null},
        ]}
      />
      <DemoLabel id="CK30" name="流向列表" note="内容沿用横版演示" />
    </AbsoluteFill>
  );
};
export const CK30_FRAMES = sec(9.8);

// ── CK31 象限图（观点示意，沿用横版演示）──
export const CK31Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Quadrant
        title="几种写法各在哪"
        xAxis={['不像我', '像我']}
        yAxis={['费事', '省事']}
        corners={['又像又省事', '省事但不像', '费事还不像', '像但费事']}
        points={[
          {id: 'p1', x: -0.7, y: 0.75, label: 'AI 直接写', color: C.red},
          {id: 'p2', x: -0.4, y: 0.15, label: '一页长提示词', color: '#F08A3C'},
          {id: 'p3', x: -0.25, y: -0.55, label: '十几页提示词', color: '#F08A3C'},
          {id: 'p4', x: 0.8, y: -0.75, label: '全部自己写', color: C.khaki},
          {id: 'p5', x: 0.6, y: 0.5, label: '三层提示词 + 人过一遍', color: C.teal},
        ]}
        cues={[
          {at: 0.5, show: 'p1'},
          {at: 1.4, show: 'p2'},
          {at: 2.2, show: 'p3'},
          {at: 3.0, show: 'p4'},
          {at: 4.0, show: 'p5', focus: 'p5'},
          {at: 7.0, focus: null},
        ]}
        note="点的位置是主播的观点示意，不是测量结果"
      />
      <AIBadge kind="sample" text="观点示意" />
      <DemoLabel id="CK31" name="象限图" />
    </AbsoluteFill>
  );
};
export const CK31_FRAMES = sec(8.5);

// ── CK32 说话人字幕条（原片 0–9.2；英文是 Claude 翻的辅助字幕）──
const EN: Record<number, string> = {
  0: "If your service can't keep up",
  1: 'running ads is paying money',
  2: 'to go out of business faster',
  3: 'We meant to spend money',
  4: 'so people within 5 km',
  5: 'would remember our shop',
  6: 'what they remember in the end is',
  7: 'never come back again',
};
export const CK32Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter shots={[{at: 0, mode: 'full'}]} />
      <SpeakerBar speakers={[{id: 'x', name: '作者', avatar: PORTRAIT, color: C.red}]} lines={PORTRAIT_LINES.slice(0, 8).map((l, i) => ({...l, speaker: 'x', en: EN[i]}))} />
      <DemoLabel id="CK32" name="说话人字幕条" note="对谈 / 采访时替代普通字幕" />
    </AbsoluteFill>
  );
};
export const CK32_FRAMES = sec(9.2);

// ── CK33 合规角标 ──
export const CK33Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={sec(3)}>
        <Img src={staticFile('claude-kit/stage-ai.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <AIBadge kind="ai" at={0.3} />
      </Sequence>
      <Sequence from={sec(3)} durationInFrames={sec(3)}>
        <Presenter shots={[{at: 0, mode: 'full'}]} muted />
        <AIBadge kind="real" text="真实拍摄" at={0.3} />
      </Sequence>
      <DemoLabel id="CK33" name="合规角标" note="前 3 秒是即梦生成的章节底图" />
    </AbsoluteFill>
  );
};
export const CK33_FRAMES = sec(6);

// ── CK34 片尾回顾（回放几张关键画面，沿用横版演示缩略图）──
export const CK34Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Recap
        per={1.3}
        shots={[
          {src: 'claude-kit/recap/CK18-CardMatrix.jpg', label: '全塞进一个提示词'},
          {src: 'claude-kit/recap/CK15-LayerStack.jpg', label: '拆成三层'},
          {src: 'claude-kit/recap/CK06-FlankCompare.jpg', label: '不让猜，给标准'},
          {src: 'claude-kit/recap/CK11-DocFocus.jpg', label: 'AI 打底，人来判断'},
        ]}
      />
      <DemoLabel id="CK34" name="片尾回顾" />
    </AbsoluteFill>
  );
};
export const CK34_FRAMES = sec(9);

