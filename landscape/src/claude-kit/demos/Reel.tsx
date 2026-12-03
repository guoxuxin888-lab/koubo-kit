// 样片：《AI 写脚本一股 AI 味》整段 60 秒口播，按真实成片的方式套用模板。
// 一个口播视频实例贯穿全片（声音连续），模板按 SRT 时间点进出。
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {AROLL_LINES} from '../data/aroll-lines';
import {Captions, useBrandFonts} from '../core/captions';
import {Backdrop} from '../core/backdrop';
import {Presenter} from '../core/presenter';
import {C} from '../core/tokens';
import {prog, useSec} from '../core/time';
import {Chapter} from '../system/Chapter';
import {StepRail} from '../system/StepRail';
import {HoldCard} from '../talk/HoldCard';
import {FlankCompare} from '../talk/FlankCompare';
import {RollCall} from '../talk/RollCall';
import {GlitchBeat} from '../talk/GlitchBeat';
import {DocFocus} from '../evidence/DocFocus';
import {LayerStack} from '../structure/LayerStack';
import {CardMatrix} from '../structure/CardMatrix';
import {PaperStack} from '../practice/PaperStack';
import {PROMPT_TIERS} from './StructureDemos';
import {PROMPT_SHEETS} from './PracticeDemos';

const GLYPHS = ['提示词', '¶', 'AI', '{ }', '口吻'];
const S = (a: number, b: number) => ({from: Math.round(a * 30), durationInFrames: Math.round((b - a) * 30)});

const Under: React.FC = () => (
  <AbsoluteFill>
    <Backdrop kind="motif" glyphs={GLYPHS} />
    {/* 4.9–11.2 稿纸越堆越高（人物在左侧窗） */}
    <Sequence {...S(4.9, 11.3)}>
      <PaperStack sheets={PROMPT_SHEETS(0)} plusAfter={10} wobbleAt={5.6} cx={1300} baseY={880} />
    </Sequence>
    {/* 18.4–30.5 一个提示词里混着三样 → 分不清 → 归队 */}
    <Sequence {...S(18.4, 30.6)}>
      <CardMatrix
        enterAt={0.4}
        backdrop={null}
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
        ]}
      />
    </Sequence>
    {/* 30.5–40.3 拆成三层 */}
    <Sequence {...S(30.5, 40.4)}>
      <LayerStack
        backdrop="motif"
        tiers={PROMPT_TIERS}
        cues={[
          {at: 1.3, show: ['t:who', 't:how', 't:never'], stagger: 0.18},
          {at: 2.5, focus: 't:who', show: ['i:id', 'i:exp', 'i:case'], stagger: 0.12},
          {at: 4.1, focus: 't:how', show: ['i:tone', 'i:daily'], stagger: 0.12},
          {at: 6.4, focus: 't:never', show: ['i:n1', 'i:n2', 'i:n3'], stagger: 0.12},
          {at: 9.2, focus: null},
        ]}
      />
    </Sequence>
    {/* 47.2–57.9 第一稿我还是会自己过一遍 */}
    <Sequence {...S(47.2, 58.0)}>
      <DocFocus
        backdrop="motif"
        enterAt={0.4}
        badge="第一稿"
        meta="AI 出稿 · 示例文字"
        title="AI 写脚本为什么一股 AI 味"
        paras={[
          {id: 'p1', text: '在当今这个快速发展的时代，AI 正在深刻地改变着我们的创作方式。'},
          {id: 'p2', text: '值得注意的是，很多人在用 AI 写作时，都会遇到内容同质化的问题。'},
          {id: 'p3', text: '总而言之，只要掌握正确的方法，每个人都能写出优秀的脚本。'},
        ]}
        focus={[
          {at: 2.4, para: 'p1'},
          {at: 4.0, para: 'p2'},
          {at: 5.4, para: 'p3'},
          {at: 7.4, para: null},
        ]}
        edits={[
          {at: 2.9, para: 'p1', phrase: '在当今这个快速发展的时代，', to: '说实话'},
          {at: 4.5, para: 'p2', phrase: '值得注意的是，'},
          {at: 5.9, para: 'p3', phrase: '总而言之，', to: '我的做法是'},
        ]}
        marks={[{at: 6.4, para: 'p3', phrase: '掌握正确的方法'}]}
        notes={[{at: 6.9, para: 'p1', text: '这种开头\n我不会说'}]}
        strip={{at: 8.4, text: 'AI 打底，人来判断'}}
      />
    </Sequence>
  </AbsoluteFill>
);

const Over: React.FC = () => (
  <AbsoluteFill>
    {/* 0–2.3 点名：这么多 AI，都写不出像我？ */}
    <Sequence {...S(0.12, 2.45)}>
      <RollCall at={0} per={0.4} names={['ChatGPT', 'Claude', 'DeepSeek', 'Kimi']} final={{zh: '写不出像我？', en: "can't write like me?", hold: 0.73}} />
    </Sequence>
    <HoldCard items={[{at: 2.55, kicker: '我以前以为', zh: '提示词不够长？', en: 'not long enough?', icon: 'doc'}]} until={4.85} />
    {/* 11.2–14.6 还是 AI 味 / 为什么呢 */}
    <GlitchBeat at={12.55} text="AI 味" textHold={1.0} />
    <GlitchBeat at={13.75} bars={3 / 30} text="为什么？" textHold={0.8} textColor={C.cream} cx={1380} cy={360} />
    {/* 16.2–18.4 */}
    <HoldCard items={[{at: 16.3, kicker: '后来才发现', zh: '不是 AI 记不住', en: "memory isn't the problem", icon: 'ban', accent: C.red}]} until={18.45} />
    {/* 40.2–47.2 以前 / 现在 */}
    <Sequence {...S(40.2, 47.25)}>
      <FlankCompare
        left={{kicker: '以前', zh: '让 AI 猜我是谁', en: 'let AI guess', tone: 'bad'}}
        right={{kicker: '现在', zh: '直接给判断标准', en: 'give it the rules', tone: 'good'}}
        cues={[
          {at: 0.4, focus: 'L'},
          {at: 3.5, focus: 'R'},
          {at: 3.9, mark: 'L'},
          {at: 6.0, mark: 'R', focus: null},
        ]}
        until={6.75}
      />
    </Sequence>
    {/* 57.9–60.5 收尾：我现在的方法 */}
    <Sequence {...S(57.9, 60.5)}>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(10,9,8,0.65) 0%, rgba(10,9,8,0.25) 30%, transparent 42%)'}} />
      <StepRail
        title={{zh: '我现在的方法', en: 'my method'}}
        appearAt={0}
        y={170}
        steps={[
          {id: 'a', zh: '三层提示词', en: 'three layers'},
          {id: 'b', zh: 'AI 出第一稿', en: 'AI drafts'},
          {id: 'c', zh: '我过一遍', en: 'I judge'},
        ]}
        cues={[{at: 0.15, show: ['a', 'b', 'c'], mark: ['a', 'b', 'c'], stagger: 0.25}]}
      />
    </Sequence>
    {/* 章节签 */}
    <Chapter index={1} zh="问题出在哪" en="what went wrong" at={14.6} hold={1.45} until={30.5} />
    <Chapter index={2} zh="拆成三层" en="three layers" at={30.5} hold={1.55} until={47.2} />
    <Chapter index={3} zh="人来把关" en="human in the loop" at={47.2} tagOnly until={57.9} />
  </AbsoluteFill>
);

const FadeOut: React.FC<{at: number}> = ({at}) => {
  const t = useSec();
  const p = prog(t, at, 0.35);
  return p > 0 ? <AbsoluteFill style={{background: '#000', opacity: p}} /> : null;
};

export const ClaudeKitReel: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Presenter
        under={<Under />}
        shots={[
          {at: 0, mode: 'full'},
          {at: 4.9, mode: 'side'},
          {at: 11.2, mode: 'full'},
          {at: 13.75, mode: 'push', zoom: 1.3, dur: 0.25},
          {at: 14.6, mode: 'full', dur: 0.4},
          {at: 18.4, mode: 'circle', anchor: 'bl'},
          {at: 31.9, mode: 'circle', anchor: 'tr', dur: 0.6},
          {at: 40.2, mode: 'full'},
          {at: 47.6, mode: 'circle', anchor: 'bl'},
          {at: 57.9, mode: 'full'},
        ]}
      />
      <Over />
      <Captions lines={AROLL_LINES} />
      <FadeOut at={60.15} />
    </AbsoluteFill>
  );
};

export const REEL_FRAMES = Math.round(60.48 * 30);
