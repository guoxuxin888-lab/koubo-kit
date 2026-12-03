// 《Vibe大赏知识工作台和skill免费开源》横版成片（作者的 AI 账号，2026-11-09）。手写，不会被 film build 覆盖。
// 口播整条一段（剪辑表 projects/vibe-oss/edit/cut.json），字幕 projects/vibe-oss/source/字幕.srt（只改识别错字）。
// 人物框用 CK88：每出现一块新内容换一次，讲话以圆为主，“直接开源”“钻木取火”“打火机”变大卡片，“新时代”推近（Scenes.tsx 的 BEATS）。
// 配乐是 vibe-studio 引擎原创合成（projects/vibe-oss/edit/music/score.mjs，100 BPM）：开头满编制，“新时代”抽空，打火机点着那一下全部进来。
import React from 'react';
import {Audio, interpolate, staticFile, useVideoConfig} from 'remotion';
import {CutFilm} from '../../claude-kit/system/CutFilm';
import {SfxHit, SfxTrack, combo} from '../../claude-kit/core/sfx';
import {PLAN} from './cut.generated';
import FACE_TRACK from './face-track.json';
import {B, DROP_DRAW, DROP_HIT, END_HOLD, ENTER_AT, FLOW_TIMES, IGNITE_AT, KEYS, Over, PAIR_CUES, PAIR_SWAP_AT, SPEECH_END, STYLE_SWITCHES, Under} from './Scenes';

/** 原片里脸的中心：平均位置（全尺寸抽帧量的）；说话时晃得多，逐 0.2 秒按头巾跟（projects/vibe-oss/edit/face-track.mjs） */
const FACE = {x: 930, y: 480};
const END = SPEECH_END + END_HOLD;

/** 配乐音量：人声 voiceGain 0.5，说话段音乐低约 10 dB；开头和片尾更响一点，“新时代”那段乐谱自己抽空 */
const MUSIC_VOL: [number[], number[]] = [
  [0, 0.4, 11.8, 12.4, 102.9, 103.4, SPEECH_END, SPEECH_END + 1.2, END - 1.6, END],
  [0, 0.2, 0.2, 0.15, 0.15, 0.19, 0.19, 0.36, 0.36, 0],
];
const Music: React.FC = () => {
  const {fps} = useVideoConfig();
  return <Audio src={staticFile('projects/vibe-oss/music.wav')} volume={(fr) => interpolate(fr / fps, MUSIC_VOL[0], MUSIC_VOL[1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />;
};

const s = (sec: number) => Math.round(sec * 30);
/** 音效和画面用同一个对拍后的秒（SfxTrack 会把每个声音的峰值对到这一帧） */
const hit = (sec: number, name: SfxHit['name'], volume?: number): SfxHit => ({at: s(B(sec)), name, volume});
/** 内容动作的声音（换框的 whoosh 由 CutFilm 按 KEYS 自动加）。全片唯一的大音效在打火机点着那一下。 */
export const SFX: SfxHit[] = [
  hit(2.3, 'stamp'), hit(3.13, 'stamp'), hit(4.9, 'stamp'), hit(6.6, 'ding'),
  // 门槛折线：开画一声电流；下落那 1.4 秒铺上升音，砸到底一记重击 + 低频下沉（这一段的高潮）
  hit(DROP_DRAW + 0.05, 'zap', 0.18), ...combo('trailer', s(DROP_HIT), 1.15), hit(DROP_HIT, 'subdrop', 0.32),
  hit(14.1, 'ding'),
  hit(18.45, 'pop'), hit(20.9, 'pop'), hit(24.4, 'pop'), hit(26.4, 'tick'),
  hit(29.6, 'gear', 0.22), hit(34.4, 'pop'),
  hit(36.0, 'tick'), hit(36.9, 'tick'), hit(39.45, 'success'),
  hit(40.5, 'coins', 0.22), hit(44.6, 'ding'),
  // CK06 以前 / 现在：亮哪边一声轻 whoosh，“以前”盖 ✕ 用 stamp，“现在”盖 ✓ 用 ding，换第二轮翻一页
  ...[PAIR_CUES.a, PAIR_CUES.b].flatMap((c) => [hit(c.focusL, 'whoosh-soft', 0.2), hit(c.focusR, 'whoosh-soft', 0.2), hit(c.markL, 'stamp'), hit(c.markR, 'ding')]),
  hit(PAIR_SWAP_AT, 'page'),
  hit(56.9, 'sparkle'),
  ...STYLE_SWITCHES.slice(1).map((t) => hit(t, 'click', 0.2)),
  hit(65.75, 'pop'), hit(66.35, 'pop'), hit(67.0, 'pop'), hit(68.03, 'page'), hit(71.6, 'pop'),
  hit(75.2, 'pop'), hit(76.4, 'success'),
  hit(79.4, 'toy-pop'), hit(80.6, 'toy-pop'),
  hit(82.9, 'typing', 0.2), hit(ENTER_AT, 'click2'), hit(87.45, 'success'), hit(88.2, 'pop'), hit(88.9, 'pop'),
  ...FLOW_TIMES.map((t) => hit(t, 'pop')),
  hit(IGNITE_AT - 0.05, 'click2', 0.4), hit(IGNITE_AT, 'swell', 0.42),
  hit(106.3, 'ding3'),
];

export const Film: React.FC = () => (
  <CutFilm plan={PLAN} sourceFocus={FACE} sourceFocusTrack={FACE_TRACK} stage={KEYS} under={<Under />}>
    <Over />
    <Music />
    <SfxTrack hits={SFX} />
  </CutFilm>
);

export const FILM_FRAMES = s(END);
export const FILM_SIZE = {w: 1920, h: 1080};
