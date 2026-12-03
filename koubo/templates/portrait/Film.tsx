// 《__TITLE__》竖版精剪。koubo new 生成的骨架：现在就能渲（人物 + 字幕 + 混音标准）。
// 只改三处：① KEYS 人物框（每出现一块新内容换一次）  ② 内容（放进 <StageShift under>）  ③ FX_GROUPS 字幕动效。
// 不要自己填的：原片尺寸、脸在哪、放大倍数——都从 media.json 自动来；字幕动效的位置——fxGroup 自动放进空位；混音比例——HEADROOM。
// 时间不写死秒：用 BT.T(第几行) / BT.W(第几行, '词')，会自动对到音乐的半拍上。
// 改完先跑：__KM__ check --project portrait --slug __SLUG__
import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import {useBrandFonts} from '../../claude-kit/core/captions';
import {C} from '../../claude-kit/core/tokens';
import {rgba} from '../../claude-kit/core/time';
import {SfxHit, SfxTrack} from '../../claude-kit/core/sfx';
import {PortraitCaptions} from '../../claude-kit/system/PortraitCaptions';
import {StageFace, StageKey, StageShift, stageSfx} from '../../claude-kit/system/StageShift';
import {CaptionFX, fx, fxSfx} from '../../claude-kit/system/CaptionFX';
import {FxGroup, fxGroup, replacedLines} from '../../claude-kit/system/slots';
import caps from './captions.json';
import media from '../../../public/projects/__SLUG__/media.json';
import {makeBeats} from './beats';

const DIR = 'projects/__SLUG__';
const SECONDS = media.aroll.dur;
const FACE = (media as {face?: StageFace}).face;
const TRACK = (media as {faceTrack?: {at: number; x: number; y: number}[]}).faceTrack;
/** 配乐做好以后：MUSIC 改成 `${DIR}/music.wav`，BPM 改成配乐的速度 */
const MUSIC: string | null = null;
const BPM = 104;
const BT = makeBeats(caps, BPM);

// ① 人物框（CK88）：讲话 / 看表情用 card（上半屏大卡片）或 full；画面给内容时缩成 circle-tl / circle-tr；重点一句 push。
//    只在出现新内容时换；人物自己换形状 feel: 'snap'，给内容让位 / 回来 feel: 'glide'。圆不放右下。不写 zoom。
const KEYS: StageKey[] = [
  {at: 0, shape: 'card'},
  {at: BT.T(Math.min(3, caps.length)), shape: 'full', feel: 'snap'},
];

// ③ 字幕动效（CK52）：至少 时长 ÷ 8 处，同一种版式只用一次。位置不用管，G() 会按这一刻的人物框放进空位。
//    例：G(BT.T(5), (b) => fx.echo(b, {at: BT.T(5), t2: BT.W(5, '关键词'), until: caps[4].to - 0.35, lead: '前半句', key: '关键词'})),
const G = (at: number, build: Parameters<typeof fxGroup>[2]) => fxGroup(KEYS, at, build, {face: FACE});
const FX_GROUPS: FxGroup[] = [];
const FX_ALL = FX_GROUPS.flatMap((g) => g.pieces);
/** 字幕动效占了字幕位的那几行，普通字幕让位 */
const HIDDEN = replacedLines(FX_GROUPS, caps);
const CAPS_SHOWN = caps.filter((_, i) => !HIDDEN.includes(i));

// 音效：换框和字幕动效自带；内容模板各有 xxxSfx()，加在这里。全片只留一个大的。
const sfx = (fps: number): SfxHit[] => [...stageSfx(KEYS, fps), ...fxSfx(FX_ALL, fps)];

// 混音标准（不要改比例）：人声已定到 −13.5 LUFS；音乐比人声低约 11 dB；三路都乘 HEADROOM，渲染后用 rough-cut 的 master 推到 −13 LUFS。
const HEADROOM = 0.7;
const SFX_GAIN = 1.6 * HEADROOM;
const musicVolume = (f: number) => 0.27 * HEADROOM * interpolate(f / 30, [SECONDS - 1.6, SECONDS], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** 人物框缩小后露出来的底 */
const StageBackdrop: React.FC = () => (
  <AbsoluteFill style={{background: C.stage}}>
    <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, ${rgba(C.yellow, 0.1)}, transparent 60%)`}} />
  </AbsoluteFill>
);

export const Film: React.FC = () => {
  useBrandFonts();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StageShift
        keys={KEYS}
        src={`${DIR}/aroll.mp4`}
        muted
        native={{w: media.aroll.w, h: media.aroll.h}}
        sourceFace={FACE}
        sourceFocusTrack={TRACK}
        under={
          <>
            <StageBackdrop />
            {/* ② 内容放这里：中带实拍、清单卡、场景……（人物缩成圆的那段时间才看得见） */}
          </>
        }
      />
      {FX_GROUPS.map((g, i) => (
        <CaptionFX key={i} box={g.box} pieces={g.pieces} />
      ))}
      <PortraitCaptions lines={CAPS_SHOWN} options={{keep: []}} highlights={[]} />
      <Audio src={staticFile(`${DIR}/voice.wav`)} volume={HEADROOM} />
      {MUSIC ? <Audio src={staticFile(MUSIC)} volume={musicVolume} /> : null}
      <SfxTrack hits={sfx(fps)} gain={SFX_GAIN} />
    </AbsoluteFill>
  );
};

export const FILM_FRAMES = Math.ceil(SECONDS * 30);
export const FILM_SIZE = {w: 1080, h: 1920};
