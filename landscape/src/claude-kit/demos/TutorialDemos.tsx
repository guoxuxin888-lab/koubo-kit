// 2026-11-08 从两条 AI 教程参考片吸收的模板演示（CK71–77）。拆解和方案见 gallery/analysis/ref-20261108-two-refs。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {SfxTrack} from '../core/sfx';
import type {Cue} from '../core/cues';
import {StepBlur, StepCards, StepCardSpec, StepNav, stepCardSfx, stepNavSfx} from '../system/StepNav';
import {DecodeCue, DecodeField, FieldDecode, fieldDecodeSfx} from '../evidence/FieldDecode';
import {ChoiceCards, ChoicePlan, choiceSfx} from '../talk/ChoiceCards';
import {CapacityBar, CapChunk, CapHighlight, CapNote, capacitySfx} from '../evidence/CapacityBar';
import {ThresholdAxis, thresholdSfx} from '../evidence/ThresholdAxis';
import {ErrorTruth, ErrorTruthPlan, errorTruthSfx} from '../evidence/ErrorTruth';
import {Checklist, PromptChecklist, SourceLine, checklistSfx} from '../system/Checklist';
import {DemoLabel} from './DemoLabel';

const sec = (s: number) => Math.round(s * 30);

// ── CK71 顶部步骤导航 + STEP 过场卡 · 原片 30.5–58.5（“拆成三层…人来判断”） ──
const NAV = [
  {id: 'who', zh: '我是谁'},
  {id: 'how', zh: '怎么说话'},
  {id: 'never', zh: '坚决不说'},
  {id: 'judge', zh: '人来把关'},
];
const NAV_CUES: Cue[] = [
  {at: 2.5, focus: 'who'},
  {at: 4.1, focus: 'how', mark: 'who'},
  {at: 6.4, focus: 'never', mark: 'how'},
  {at: 9.8, focus: null, mark: 'never'},
  {at: 24.9, focus: 'judge'},
  {at: 27.4, focus: null, mark: 'judge'},
];
const CARDS: StepCardSpec[] = [
  {at: 2.5, step: 1, total: 4, title: '我是谁', until: 4.0},
  {at: 4.1, step: 2, total: 4, title: '怎么说话', variant: 'side', until: 6.2},
  {at: 6.4, step: 3, total: 4, title: '坚决不说', rollFrom: 1, until: 8.3},
  {at: 24.9, step: 4, total: 4, title: '人来把关', variant: 'side'},
];

export const CK71Demo: React.FC = () => {
  useBrandFonts();
  const off = 30.5;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StepBlur cards={CARDS}>
        <Presenter from={off} shots={[{at: 0, mode: 'full'}]} />
      </StepBlur>
      <StepCards cards={CARDS} />
      <StepNav steps={NAV} cues={NAV_CUES} appearAt={0.6} />
      <Captions lines={AROLL_LINES} offset={off} />
      <SfxTrack hits={[...CARDS.flatMap((c) => stepCardSfx(c, 30)), ...stepNavSfx(NAV_CUES, 30, CARDS.map((c) => c.at))]} />
      <DemoLabel id="CK71" name="顶部步骤导航 + STEP 过场卡" />
    </AbsoluteFill>
  );
};
export const CK71_FRAMES = sec(28);

// ── CK76 字段拆读 · 轮胎侧面的规格 ──
const TIRE_ROWS = ['225/55 R17 98V', 'DOT 4B 7H ABCD 2423'];
const TIRE_FIELDS: DecodeField[] = [
  {id: 'w', match: '225', rows: [0], label: '胎宽 225 毫米'},
  {id: 'ar', match: '55', rows: [0], label: '胎壁高是宽的 55%'},
  {id: 'r', match: 'R17', rows: [0], label: '子午线 · 17 寸轮毂'},
  {id: 'lv', match: '98V', rows: [0], label: '载重 750kg · 限速 240km/h'},
  {id: 'dot', match: '2423', rows: [1], label: '2023 年第 24 周生产'},
];
const TIRE_CUES: DecodeCue[] = [
  {at: 1.6, field: 'w'},
  {at: 2.9, field: 'ar'},
  {at: 4.2, field: 'r'},
  {at: 5.5, field: 'lv'},
  {at: 7.3, field: 'dot'},
];

export const CK76Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <FieldDecode title="轮胎侧面" rows={TIRE_ROWS} fields={TIRE_FIELDS} cues={TIRE_CUES} appearAt={0.3} x={200} y={250} width={1520} rowSize={96} chipsTop={680} />
      <SfxTrack hits={fieldDecodeSfx(TIRE_CUES, 30)} />
      <DemoLabel id="CK76" name="字段拆读" note="轮胎规格" />
    </AbsoluteFill>
  );
};
export const CK76_FRAMES = sec(10);

// ── CK72 二选一选项卡 · 参考片原例（本地跑还是云端跑） ──
const CHOICE_PLAN: ChoicePlan = {
  hovers: [
    {at: 1.4, id: 'cloud'},
    {at: 2.4, id: 'local'},
  ],
  pick: {at: 3.6, id: 'local'},
  stamp: {at: 4.8, id: 'cloud', text: '按积分收费'},
  value: {at: 6.3, id: 'local', from: 72, to: 0, prefix: '¥'},
};
export const CK72Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <ChoiceCards
        title="你想怎么跑？"
        options={[
          {id: 'cloud', icon: 'layers', title: '云端运行', desc: '不用自己的显卡，在云端跑', tag: '要登录账号'},
          {id: 'local', icon: 'bolt', title: '装在这台电脑', desc: '用自己的显卡，在本地跑', tag: '开源 · 免费'},
        ]}
        plan={CHOICE_PLAN}
        appearAt={0.3}
      />
      <SfxTrack hits={choiceSfx(CHOICE_PLAN, 30)} />
      <DemoLabel id="CK72" name="二选一选项卡" note="参考片原例" />
    </AbsoluteFill>
  );
};
export const CK72_FRAMES = sec(9);

// ── CK73 容量条 · 参考片原例（模型装 C 盘还是 D 盘） ──
const CAP_CHUNKS: CapChunk[] = [
  {id: 'h3', row: 'c', size: 44, label: 'H3 模型 44G', at: 2.6, removeAt: 7.2},
  {id: 'm2', row: 'c', size: 20, label: '+20G', at: 3.8, removeAt: 7.2},
  {id: 'm3', row: 'c', size: 16, label: '+16G', at: 4.6, removeAt: 7.2},
  {id: 'd1', row: 'd', size: 80, label: '80G', at: 7.8},
];
const CAP_HL: CapHighlight[] = [{at: 1.2, row: 'd', badge: '空间最大的盘', until: 2.4}];
const CAP_NOTES: CapNote[] = [{at: 8.6, row: 'd', text: '装 D 盘 ✓', tone: 'good'}];
export const CK73Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <CapacityBar
        title="模型放哪块盘"
        rows={[
          {id: 'c', label: 'C:', sub: '系统盘', capacity: 200, used: 124},
          {id: 'd', label: 'D:', sub: '数据盘', capacity: 1000, used: 150},
        ]}
        chunks={CAP_CHUNKS}
        highlights={CAP_HL}
        notes={CAP_NOTES}
        appearAt={0.3}
        width={1400}
        x={200}
      />
      <SfxTrack hits={capacitySfx({chunks: CAP_CHUNKS, highlights: CAP_HL, notes: CAP_NOTES, overAt: 4.9}, 30)} />
      <DemoLabel id="CK73" name="容量条" note="参考片原例" />
    </AbsoluteFill>
  );
};
export const CK73_FRAMES = sec(10.5);

// ── CK74 刻度阈值轴 · 参考片原例（显卡驱动版本） ──
const AXIS = {
  threshold: {value: 580, label: '至少 580', at: 1.6},
  marker: [
    {at: 0.8, value: 616.92},
    {at: 4.6, value: 576.88},
    {at: 8.0, value: 617.67},
  ],
  cards: [
    {at: 3.4, until: 7.7, title: 'Windows 更新偷偷装回旧驱动', sub: 'NVIDIA Display 576.88', tone: 'info' as const, side: 'right' as const},
    {at: 5.4, until: 7.7, title: 'ComfyUI 打不开', sub: 'RuntimeError: cudaErrorNotSupported', tone: 'bad' as const, side: 'left' as const},
    {at: 8.4, title: '去官网重装最新驱动', tone: 'good' as const, side: 'center' as const},
  ],
};
export const CK74Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <ThresholdAxis title="显卡驱动" tag="新版 · CUDA 13" min={560} max={630} step={10} decimals={2} {...AXIS} appearAt={0.2} />
      <SfxTrack hits={thresholdSfx(AXIS, 30)} />
      <DemoLabel id="CK74" name="刻度阈值轴" note="参考片原例" />
    </AbsoluteFill>
  );
};
export const CK74_FRAMES = sec(10.5);

// ── CK75 报错卡 · 真相拆解 · 参考片原例（模型文件尾巴多了 85 字节） ──
const ERR_PLAN: ErrorTruthPlan = {
  error: {at: 0.3, title: '加载模型出错', lines: ['SafetensorError: Error while deserializing header:', 'incomplete metadata, file not fully covered'], highlight: 'file not fully covered', highlightAt: 1.2},
  myth: {at: 2.4, text: '文件不完整？'},
  stamp: {at: 3.4, text: '先别重下'},
  truth: {at: 5.0, caption: 'minimax_h3_int4.safetensors · 13.9 GB', label: '模型数据 · 完整 ✓', tail: {at: 6.6, text: '+85 字节'}, cutAt: 8.4, cutNote: '截掉尾巴多出来的 85 字节'},
};
export const CK75Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <ErrorTruth plan={ERR_PLAN} />
      <SfxTrack hits={errorTruthSfx(ERR_PLAN, 30)} />
      <DemoLabel id="CK75" name="报错卡 · 真相拆解" note="参考片原例" />
    </AbsoluteFill>
  );
};
export const CK75_FRAMES = sec(11);

// ── CK77 清单逐项点亮 · 原片 30.5–40.5（“拆成三层”） ──
const CHECK_CUES: Cue[] = [
  {at: 2.5, mark: 'who'},
  {at: 4.1, mark: 'how'},
  {at: 6.4, mark: 'never'},
];
export const CK77Demo: React.FC = () => {
  useBrandFonts();
  const off = 30.5;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter from={off} shots={[{at: 0, mode: 'full'}]} />
      <Checklist
        title="拆成三层"
        items={[
          {id: 'who', zh: '我是谁'},
          {id: 'how', zh: '我平时怎么说话'},
          {id: 'never', zh: '哪些话坚决不说'},
        ]}
        cues={CHECK_CUES}
        appearAt={0.8}
        plate
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <SfxTrack hits={checklistSfx(CHECK_CUES, 3, 30)} />
      <DemoLabel id="CK77" name="清单逐项点亮" />
    </AbsoluteFill>
  );
};
export const CK77_FRAMES = sec(10);

// ── CK77b 编辑框逐段写入 + 清单 · 参考片原例（视频提示词的六段结构） ──
const PROMPT_LINES: SourceLine[] = [
  {id: 'who', label: '画面里是谁', text: '二十出头的女孩，深棕色中分大波浪长发，浅粉色长袖针织衫'},
  {id: 'where', label: '在哪', text: '傍晚的书房，身后是原木书架，两边亮着蘑菇台灯'},
  {id: 'act', label: '做什么动作', text: '她坐在桌前看着镜头说话，说到重点时竖起食指'},
  {id: 'cam', label: '镜头怎么动', text: '正面固定机位，半身像，一镜到底'},
  {id: 'sound', label: '有什么声音', text: '窗外很轻的风声，纱帘沙沙响'},
  {id: 'line', label: '人物说什么台词', text: '今天从零开始，带你跑出第一条视频。'},
];
const PROMPT_CUES: Cue[] = PROMPT_LINES.map((l, i) => ({at: 1.2 + i * 1.5, mark: l.id, focus: l.id}));
export const CK77bDemo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <PromptChecklist title="视频提示词" listTitle="写清这六件事" lines={PROMPT_LINES} cues={[...PROMPT_CUES, {at: 10.6, focus: null}]} appearAt={0.3} />
      <SfxTrack hits={checklistSfx(PROMPT_CUES, PROMPT_LINES.length, 30, true)} />
      <DemoLabel id="CK77" name="编辑框逐段写入 + 清单" note="参考片原例" />
    </AbsoluteFill>
  );
};
export const CK77b_FRAMES = sec(12);
