// 工具：横版老模板里“写实物件图” vs “VI 3D 图标”对比（2026-10-29 作者：横版怎么用上 VI 图标，先看两种效果）。
// 同一套模板、同一段口播、同样的卡片，只换物件图；vi = true 时把写实物件换成意思最接近的 vi-xxx 图标。
import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Presenter} from '../core/presenter';
import {C, F} from '../core/tokens';
import {OBJ, ObjName} from '../core/materials';
import {useSec} from '../core/time';
import {StepDeck} from '../system/StepDeck';
import {HoldCard} from '../talk/HoldCard';
import {SpotlightPair} from '../talk/FlankCompare';
import {MysterySlots} from '../talk/MysterySlots';
import {CollectInto, CollectItem} from '../structure/CollectInto';

/** 写实物件 → 最接近的 VI 图标 */
export const REAL_TO_VI: Partial<Record<ObjName, ObjName>> = {
  brain: 'vi-ai-model-brain',
  task: 'vi-task-checklist-clipboard',
  files: 'vi-material-folder',
  mic: 'vi-audio-microphone',
  review: 'vi-review-marker',
  manual: 'vi-skill-manual',
  bill: 'vi-cost-calculator',
  camera: 'vi-camera-body',
  phone: 'vi-smartphone',
  toolbox: 'vi-ai-toolbox',
  laptop: 'vi-laptop-computer',
  robot: 'vi-service-robot',
  gpu: 'vi-gpu-card',
  server: 'vi-cloud-server-rack',
  stopwatch: 'vi-latency-stopwatch',
  headphones: 'vi-monitoring-headphones',
  router: 'vi-network-router',
  ssd: 'vi-portable-ssd',
  clapper: 'vi-video-clapperboard',
  monitor: 'vi-desktop-display',
  tokens: 'vi-token-chips',
};

const S = 4;
export const VIVSREAL_FRAMES = S * 5 * 30;
/** 每幕取的对比帧（秒） */
export const VIVSREAL_SHOTS = [2.9, 4 + 3.2, 8 + 3.4, 12 + 3.0, 16 + 2.6];

export const ViVsReal: React.FC<{vi?: boolean}> = ({vi = false}) => {
  useBrandFonts();
  const t = useSec();
  const {fps} = useVideoConfig();
  const o = (n: ObjName): ObjName => (vi ? REAL_TO_VI[n] ?? n : n);
  const collect: CollectItem[] = [
    {id: 'task', src: OBJ[o('task')], at: 0.3, label: '任务单'},
    {id: 'manual', src: OBJ[o('manual')], at: 0.5, label: '技能手册'},
    {id: 'review', src: OBJ[o('review')], at: 0.7, label: '审稿'},
    {id: 'bill', src: OBJ[o('bill')], at: 0.9, label: '账单'},
    {id: 'camera', src: OBJ[o('camera')], at: 1.1, label: '相机', size: 130},
    {id: 'phone', src: OBJ[o('phone')], at: 1.3, label: '手机'},
    {id: 'mic', src: OBJ[o('mic')], at: 1.5, label: '麦克风'},
  ];
  const idx = Math.min(4, Math.floor(t / S));
  const seg = (i: number, node: React.ReactNode) => (
    <Sequence from={Math.round(i * S * fps)} durationInFrames={Math.round(S * fps)} layout="none">
      {node}
    </Sequence>
  );
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {seg(
        0,
        <>
          <Presenter shots={[{at: 0, mode: 'full'}]} from={14.6} muted />
          <HoldCard items={[{at: 1.2, kicker: '后来才发现', zh: '不是 AI 记不住', en: "memory isn't the problem", object: o('brain'), accent: C.red}]} />
          <Captions lines={AROLL_LINES} offset={14.6} />
        </>,
      )}
      {seg(
        1,
        <Presenter
          from={40.2}
          muted
          shots={[
            {at: 0, mode: 'full'},
            {at: 0.35, mode: 'circle', box: {x: 810, y: 360, w: 300, h: 300}, zoom: 1.9},
          ]}
          under={
            <SpotlightPair
              enterAt={0.3}
              title="不让猜，给标准"
              left={{kicker: '以前', zh: '让 AI 猜', en: 'let it guess', object: o('brain'), tone: 'bad'}}
              right={{kicker: '现在', zh: '直接给标准', en: 'give it the rules', object: o('task'), tone: 'good'}}
              cues={[
                {at: 0.6, focus: 'L'},
                {at: 2.4, focus: 'R'},
                {at: 2.8, mark: 'L'},
              ]}
            />
          }
        />,
      )}
      {seg(
        2,
        <>
          <Presenter shots={[{at: 0, mode: 'full'}]} from={22.4} muted />
          <AbsoluteFill style={{background: 'linear-gradient(90deg, transparent 45%, rgba(10,9,8,0.52) 62%, rgba(10,9,8,0.7) 100%)'}} />
          <MysterySlots
            title={{zh: '一个提示词里混着三样', en: 'three things in one prompt', at: 0.1}}
            slots={[
              {id: 'fact', kicker: '哪些是', zh: '事实', object: o('files'), desc: '身份、经历、案例'},
              {id: 'voice', kicker: '哪些是', zh: '我的口吻', object: o('mic'), desc: '平时怎么说话'},
              {id: 'never', kicker: '哪些是', zh: '不会说的', object: o('review'), desc: '绝对不会说的话'},
            ]}
            cues={[
              {at: 0.25, show: ['fact', 'voice', 'never'], stagger: 0.12},
              {at: 0.7, mark: 'fact', focus: 'fact'},
              {at: 1.6, mark: 'voice', focus: 'voice'},
              {at: 2.5, mark: 'never', focus: null},
            ]}
            x={1060}
            y={330}
            slotW={250}
            slotH={360}
          />
        </>,
      )}
      {seg(
        3,
        <Presenter
          from={0}
          muted
          shots={[
            {at: 0, mode: 'full'},
            {at: 0.3, mode: 'circle', anchor: 'tr'},
          ]}
          under={
            <StepDeck
              enterAt={0.3}
              kicker="本期方法"
              title="先看全局，再看细节"
              steps={[
                {id: 'who', zh: '我是谁', en: 'who I am', object: o('files')},
                {id: 'how', zh: '怎么说话', en: 'how I talk', object: o('mic')},
                {id: 'never', zh: '坚决不说', en: 'never say', object: o('review')},
                {id: 'judge', zh: '人来把关', en: 'human check', object: o('task')},
              ]}
              cues={[{at: 1.2, focus: null}]}
            />
          }
        />,
      )}
      {seg(4, <CollectInto container={{src: OBJ[o('toolbox')], x: 960, y: 770, h: 380}} items={collect} collectAt={3.6} title="全放进一个工具箱" sub="ONE BOX FOR EVERYTHING" />)}
      <div style={{position: 'absolute', left: 24, top: 18, padding: '6px 14px', borderRadius: 10, background: 'rgba(0,0,0,0.55)', fontFamily: F.body, fontWeight: 800, fontSize: 26, color: vi ? C.yellow : C.cream}}>
        {vi ? 'VI 3D 图标' : '写实物件图（现在）'} · {['CK05 手持卡', 'CK06 两侧对照', 'CK07 占位揭晓', 'CK03 步骤轨', 'CK42 飞进容器'][idx]}
      </div>
    </AbsoluteFill>
  );
};
