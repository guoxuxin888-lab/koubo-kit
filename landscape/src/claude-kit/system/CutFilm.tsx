// 剪辑表出片（2026-11-09）：按 `npm run film -- build <slug>` 从 projects/<slug>/edit/cut.json 生成的 PLAN 拼片。
// PLAN 里的时间都已经换成输出秒：口播段（原片哪到哪）、作品秀段（CK78 / CK79）、字幕（已按段顺延）、每段作品秀的音乐。
// 这里不做任何时间计算，只按 PLAN 摆组件；要改顺序、加段、换素材，改剪辑表重跑 build，不改这个文件。
// 剪辑表管不到的花字、卡片，写在影片 Film.tsx 的 children 里，时间用 srcToOut(PLAN, 原片秒) 换算。
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import {C} from '../core/tokens';
import {Captions, InkSpan, Line, useBrandFonts} from '../core/captions';
import {KIT_THEMES, KitThemeName, KitThemeProvider} from '../core/kitTheme';
import {Presenter, Shot, SourceFocus} from '../core/presenter';
import {SfxHit, SfxTrack} from '../core/sfx';
import {BeatShowcase, ShowItem, beatCuts, showcaseSfx} from '../structure/BeatShowcase';
import {WorksWall3D, worksWallSfx} from '../structure/WorksWall3D';
import {StageKey, StageShift, stageSfx} from './StageShift';

export type CutTalk = {type: 'talk'; out: number; dur: number; from: number; shots?: Shot[]};
export type CutShow = {
  type: 'showcase';
  out: number;
  dur: number;
  preset: 'wall' | 'cut' | 'window' | 'grid';
  items: ShowItem[];
  /** 拍长（秒）；wall 用半拍 */
  beat: number;
  pattern?: number[];
  counter?: {total: number; caption: string; sub?: string; unit?: string; plus?: boolean};
  heroIndex?: number;
  label?: string;
  tagLabel?: string;
  ticker?: {tag: string; text: string};
  music: {src: string; from: number; gain: number};
};
export type CutPlan = {
  slug: string;
  frames: number;
  aroll: string;
  voice: string;
  voiceGain: number;
  segments: (CutTalk | CutShow)[];
  lines: Line[];
};

/** 原片秒 → 输出秒（落在哪个口播段里就按那段换算；不在任何口播段里返回 null） */
export const srcToOut = (plan: CutPlan, src: number) => {
  for (const s of plan.segments) if (s.type === 'talk' && src >= s.from - 1e-6 && src < s.from + s.dur) return s.out + (src - s.from);
  return null;
};

const f = (s: number) => Math.round(s * 30);

const ShowMusic: React.FC<{s: CutShow}> = ({s}) => {
  const {fps} = useVideoConfig();
  return (
    <Audio
      src={staticFile(s.music.src)}
      trimBefore={Math.round(s.music.from * fps)}
      volume={(fr) => interpolate(fr / fps, [0, s.dur - 0.05, s.dur + 0.4, s.dur + 1.6], [s.music.gain, s.music.gain, s.music.gain * 0.13, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
    />
  );
};

const Show: React.FC<{s: CutShow}> = ({s}) => {
  if (s.preset === 'wall') {
    return <WorksWall3D items={s.items} at={s.out} unit={s.beat / 2} heroIndex={s.heroIndex} counter={s.counter ?? {total: s.items.length, caption: '件作品'}} tagLabel={s.tagLabel} />;
  }
  const {cuts, end} = beatCuts(s.out, s.beat, s.pattern ?? [2, 1, 1, 0.5, 0.5, 1, 4]);
  return (
    <BeatShowcase
      variant={s.preset}
      items={s.items}
      cuts={cuts}
      end={end}
      label={s.label}
      heroIndex={s.heroIndex}
      counter={s.counter ? {total: s.counter.total, unit: s.counter.unit ?? s.counter.caption, plus: s.counter.plus} : undefined}
      ticker={s.ticker}
    />
  );
};

const showSfx = (s: CutShow): SfxHit[] => {
  if (s.preset === 'wall') return worksWallSfx(s.out, s.beat / 2, 30);
  const {cuts, end} = beatCuts(s.out, s.beat, s.pattern ?? [2, 1, 1, 0.5, 0.5, 1, 4]);
  return showcaseSfx({cuts, end, variant: s.preset, heroIndex: s.heroIndex}, 30);
};

/** 整片的 CK88 换框关键帧（输出秒）→ 某个口播段里的相对关键帧：段开头沿用当时的形状 */
const segKeys = (keys: StageKey[], out: number, dur: number): StageKey[] => {
  const before = keys.filter((k) => k.at <= out + 1e-6);
  const first = before[before.length - 1] ?? keys[0];
  return [{...first, at: 0}, ...keys.filter((k) => k.at > out + 1e-6 && k.at < out + dur).map((k) => ({...k, at: k.at - out}))];
};

/**
 * sourceFocus：原片里人脸中心（1920×1080 坐标），人物缩成圆窗 / 小窗时按它居中；不传用老机位 FRAME.focus。
 * stage：CK88 人物框变形的关键帧（输出秒，autoStage 生成或手写）；给了就用它换框，不再用口播段的 shots，换框音效自动加。
 * sourceFocusTrack：动态脸中心（原片秒、原片坐标），人晃得多时用（只给 CK88 stage 用）。
 * under：垫在人物下面的画面（输出秒的整片时间轴），人物缩成圆 / 卡片后露出来。
 */
export const CutFilm: React.FC<{plan: CutPlan; sourceFocus?: SourceFocus; sourceFocusTrack?: {at: number; x: number; y: number}[]; stage?: StageKey[]; under?: React.ReactNode; children?: React.ReactNode; theme?: KitThemeName}> = ({plan, sourceFocus, sourceFocusTrack, stage, under, children, theme = 'dark'}) => {
  useBrandFonts();
  // 亮色主题：字幕落在舞台上（人物不是全屏 / 推近）的时段换墨黑，其余照旧
  const ink: InkSpan[] = [];
  if (theme === 'light' && stage?.length) {
    const ks = [...stage].sort((a, b) => a.at - b.at);
    ks.forEach((k, i) => {
      if (k.shape === 'full' || k.shape === 'push') return;
      const to = ks[i + 1]?.at ?? plan.frames / 30;
      const last = ink[ink.length - 1];
      if (last && Math.abs(last.to - k.at) < 1e-6) last.to = to;
      else ink.push({from: k.at, to});
    });
  }
  return (
    <KitThemeProvider theme={theme}>
    <AbsoluteFill style={{background: KIT_THEMES[theme].stage}}>
      {under}
      {plan.segments.map((s, i) =>
        s.type === 'talk' ? (
          <Sequence key={i} from={f(s.out)} durationInFrames={Math.max(1, f(s.dur))}>
            {stage?.length ? (
              <StageShift keys={segKeys(stage, s.out, s.dur)} src={plan.aroll} from={s.from} muted sourceFocus={sourceFocus} sourceFocusTrack={sourceFocusTrack} />
            ) : (
              <Presenter src={plan.aroll} from={s.from} muted shots={s.shots ?? [{at: 0, mode: 'full'}]} sourceFocus={sourceFocus} />
            )}
            <Audio src={staticFile(plan.voice)} trimBefore={f(s.from)} trimAfter={f(s.from + s.dur)} volume={plan.voiceGain} />
          </Sequence>
        ) : (
          <React.Fragment key={i}>
            <Show s={s} />
            <Sequence from={f(s.out)} durationInFrames={f(s.dur + 1.6)}>
              <ShowMusic s={s} />
            </Sequence>
          </React.Fragment>
        ),
      )}
      {children}
      <Captions lines={plan.lines} ink={ink} />
      <SfxTrack hits={[...plan.segments.flatMap((s) => (s.type === 'showcase' ? showSfx(s) : [])), ...(stage?.length ? stageSfx(stage) : [])]} />
    </AbsoluteFill>
    </KitThemeProvider>
  );
};
