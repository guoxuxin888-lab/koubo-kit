// 证据层演示。图表和榜单用的是主播在 token 那期的实测数据（public/projects/token/实测-*.png）。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {DocFocus} from '../evidence/DocFocus';
import {TiltTable} from '../evidence/TiltTable';
import {BarChart, LineChart} from '../evidence/ChartCard';
import {RankBoard} from '../evidence/RankBoard';
import {DemoLabel} from './DemoLabel';

const TOKEN_SRC = '主播实测 · token 那期';

// ── CK12 倾斜表格（原片 30.5–47.2）──
export const CK12Demo: React.FC = () => {
  useBrandFonts();
  const off = 30.5;
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        from={off}
        shots={[
          {at: 0, mode: 'full'},
          {at: 1.6, mode: 'circle', anchor: 'bl'},
        ]}
        under={
          <TiltTable
            enterAt={1.5}
            title="提示词拆成三层"
            columns={[
              {id: 'layer', label: '层', w: 230},
              {id: 'q', label: '管什么', w: 420, align: 'left'},
              {id: 'what', label: '写进去的东西', w: 460, align: 'left'},
            ]}
            lateCols={['what']}
            rows={[
              {id: 'l1', cells: ['第一层', '我是谁', '身份、经历、案例']},
              {id: 'l2', cells: ['第二层', '我怎么说话', '平时说话的口吻']},
              {id: 'l3', cells: ['第三层', '哪些话坚决不说', '坚决不会说的话']},
            ]}
            cues={[
              {at: 2.5, show: 'r:l1', focus: 'r:l1'},
              {at: 4.1, show: 'r:l2', focus: 'r:l2'},
              {at: 6.4, show: 'r:l3', focus: 'r:l3'},
              {at: 9.9, show: 'c:what', focus: null},
              {at: 13.2, focus: 'c:what'},
            ]}
            y={210}
          />
        }
      />
      <Captions lines={AROLL_LINES} offset={off} />
      <DemoLabel id="CK12" name="倾斜表格" />
    </AbsoluteFill>
  );
};
export const CK12_FRAMES = Math.round(16.7 * 30);

// ── CK13 图表卡（实测数据 + 折线示例）──
export const CK13Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={7.5 * 30}>
        <BarChart
          title="同一段 302 字中文，用掉多少 token"
          unit="个 token"
          source={TOKEN_SRC}
          enterAt={0.1}
          max={700}
          bars={[
            {id: 'g3', label: 'GPT-3 那代', v: 636, color: C.red},
            {id: 'g4', label: 'GPT-4 那代', v: 348, color: '#F08A3C'},
            {id: 'new', label: '现在的新模型', v: 241, color: C.teal},
          ]}
          cues={[
            {at: 0.8, show: 'g3'},
            {at: 1.4, show: 'g4'},
            {at: 2.0, show: 'new'},
            {at: 3.2, focus: 'new'},
          ]}
          ratio={{at: 4.0, from: 'g3', to: 'new', text: '差 2.6 倍'}}
        />
      </Sequence>
      <Sequence from={7.5 * 30} durationInFrames={6 * 30}>
        <LineChart
          title="折线用法（示例数据）"
          enterAt={0.1}
          points={[12, 18, 15, 26, 31, 29, 44, 52].map((v, i) => ({label: `第${i + 1}周`, v}))}
          drawAt={0.6}
          drawDur={2.2}
          band={{at: 3.0, from: 5, to: 7, label: '变化最快的一段'}}
          pins={[{at: 3.8, i: 7, label: '52', color: C.red}]}
        />
      </Sequence>
      <DemoLabel id="CK13" name="图表卡" note="柱状为实测数据，折线为示例" />
    </AbsoluteFill>
  );
};
export const CK13_FRAMES = Math.round(13.5 * 30);

// ── CK14 排行榜（实测数据）──
export const CK14Demo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <RankBoard
        title={{zh: '302 字中文，谁最省 token', en: 'fewer tokens, lower cost'}}
        source={TOKEN_SRC}
        unit="token"
        invert
        rows={[
          {id: 'new', name: '现在的新模型', sub: '整块认词', v: 241, tag: '新', color: C.teal},
          {id: 'g4', name: 'GPT-4 那代', v: 348, tag: '4', color: '#F08A3C'},
          {id: 'g3', name: 'GPT-3 那代', v: 636, tag: '3', color: C.red},
        ]}
        cues={[
          {at: 0.3, show: ['new', 'g4', 'g3'], stagger: 0.15},
          {at: 1.3, mark: 'g3'},
          {at: 2.7, mark: 'g4'},
          {at: 4.1, mark: 'new', focus: 'new'},
        ]}
        overviewAt={5.6}
      />
      <DemoLabel id="CK14" name="排行榜" note="主播实测数据" />
    </AbsoluteFill>
  );
};
export const CK14_FRAMES = Math.round(7.6 * 30);
