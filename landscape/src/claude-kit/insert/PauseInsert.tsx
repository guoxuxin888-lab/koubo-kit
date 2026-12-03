// CK22 暂停插评：原片在一句话说完的地方停住（画面冻结、压暗、出暂停键），
// 插一段点评（另一段口播视频，或一张文字卡），说完按播放键，原片从停住的那一帧接着放。
// 原片前后两段是同一个视频文件的连续区间，所以不丢帧、不丢声音。
import React from 'react';
import {AbsoluteFill, Freeze, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {C, F, FRAME, H, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {Bi, Glass, Icon} from '../core/materials';
import {Captions, Line} from '../core/captions';
import {Rise} from '../core/text';
import {AROLL} from '../core/presenter';

export type Comment =
  | {kind: 'clip'; src?: string; from: number; dur: number; label?: string}
  | {kind: 'text'; dur: number; kicker?: string; zh: string; en?: string; label?: string};

export type PauseInsertProps = {
  src?: string;
  /** 原片起点（秒） */
  from: number;
  /** 从起点算，第几秒停（放在一句话的结尾） */
  pauseAt: number;
  /** 恢复后再放多久 */
  after: number;
  comment: Comment;
  /** 字幕（原片时间轴）；点评片段的字幕也从这里取 */
  lines?: Line[];
};

const PAD_IN = 0.45;
const CLIP_S = 0.75;
/** 暂停键放在左下角（不挡脸，点评窗在右边） */
const BTN = {x: 200, y: 800};
const clampTo = (v: number, min: number) => Math.min(0, Math.max(min, v));
const PAD_OUT = 0.5;

export const pauseInsertSeconds = (p: PauseInsertProps) => p.pauseAt + PAD_IN + p.comment.dur + PAD_OUT + p.after;

const Video: React.FC<{src: string; at: number; muted?: boolean; freeze?: boolean}> = ({src, at, muted, freeze}) => {
  const {fps} = useVideoConfig();
  const v = <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(at * fps)} muted={muted} style={{width: '100%', height: '100%'}} />;
  return freeze ? <Freeze frame={0}>{v}</Freeze> : v;
};

const PauseLayer: React.FC<{p: PauseInsertProps; hold: number}> = ({p, hold}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const src = p.src ?? AROLL;
  const c = p.comment;
  const inP = prog(t, 0, 0.35, E.out);
  const outP = prog(t, hold - 0.4, 0.4, E.inOut);
  const dim = inP * (1 - outP);
  const icon = springAt(t, 0.05, fps, SPR.bouncy);
  const playIcon = prog(t, hold - 0.45, 0.2);
  const win = springAt(t, PAD_IN - 0.15, fps, SPR.snappy) * (1 - prog(t, hold - PAD_OUT, 0.35, E.in));
  const flash = Math.max(0, 1 - t / 0.08);
  const label = c.label ?? '插一句';
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {/* 冻结的原片 */}
      <AbsoluteFill style={{transform: `scale(${mix(1, 0.9, dim)})`, filter: `saturate(${1 - 0.75 * dim}) brightness(${1 - 0.45 * dim})`, borderRadius: 24 * dim, overflow: 'hidden'}}>
        <Video src={src} at={p.from + p.pauseAt} muted freeze />
        <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 5px)', opacity: dim}} />
      </AbsoluteFill>
      {/* 暂停 / 播放键 */}
      <div
        style={{
          position: 'absolute',
          left: BTN.x - 70,
          top: BTN.y - 70,
          width: 140,
          height: 140,
          borderRadius: 70,
          background: rgba(C.cream, 0.92),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${icon * (1 - outP) + (playIcon > 0 ? 0.15 * Math.sin(playIcon * Math.PI) : 0)})`,
          boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
        }}
      >
        <Icon name={playIcon > 0.5 ? 'play' : 'pause'} size={70} color={C.ink} stroke={3.4} fill={playIcon > 0.5} />
      </div>
      {/* 左上：暂停时间码 */}
      <div style={{position: 'absolute', left: 60, top: 54, opacity: dim, display: 'flex', alignItems: 'center', gap: 14}}>
        <div style={{width: 16, height: 16, borderRadius: 8, background: C.red, opacity: 0.5 + 0.5 * Math.sin(t * 6)}} />
        <div style={{fontFamily: F.mono, fontSize: 26, color: C.cream, letterSpacing: 2}}>PAUSED · {fmt(p.from + p.pauseAt)}</div>
      </div>
      {/* 点评 */}
      {c.kind === 'clip' ? (
        <div
          style={{
            position: 'absolute',
            left: 1040,
            top: 170,
            width: 780,
            height: 520,
            transform: `translateY(${(1 - win) * 80}px) scale(${mix(0.85, 1, win)}) rotate(${(1 - win) * 3}deg)`,
            opacity: Math.min(1, win * 1.5),
          }}
        >
          <div style={{position: 'absolute', left: 0, top: -66, padding: '8px 22px', borderRadius: 10, background: C.yellow, color: C.ink, fontFamily: F.display, fontSize: 34}}>{label}</div>
          <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 22, overflow: 'hidden', boxShadow: `0 0 0 6px ${C.cream}, 0 0 0 11px ${rgba(C.red, 0.85)}, 0 40px 90px rgba(0,0,0,0.6)`}}>
            <div style={{position: 'absolute', width: W * CLIP_S, height: H * CLIP_S, left: clampTo(390 - FRAME.focus.x * CLIP_S, 780 - W * CLIP_S), top: clampTo(260 - FRAME.focus.y * CLIP_S, 520 - H * CLIP_S)}}>
              <Sequence from={Math.round((PAD_IN - 0.15) * fps)} layout="none">
                <Video src={c.src ?? src} at={c.from} />
              </Sequence>
            </div>
          </div>
        </div>
      ) : (
        <div style={{position: 'absolute', left: 1020, top: 260, opacity: Math.min(1, win * 1.5), transform: `translateY(${(1 - win) * 60}px)`}}>
          <Glass w={800} pad="38px 44px" accent={C.yellow} glow={0.6} over>
            <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 24, letterSpacing: '0.14em', color: C.yellow, marginBottom: 16}}>{c.kicker ?? label}</div>
            <Bi zh={<Rise text={c.zh} t={t} at={PAD_IN} per={0.05} />} en={c.en} size={64} />
          </Glass>
        </div>
      )}
      <AbsoluteFill style={{background: C.cream, opacity: flash * 0.35}} />
    </AbsoluteFill>
  );
};

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${String(m).padStart(2, '0')}:${r.toFixed(2).padStart(5, '0')}`;
};

export const PauseInsert: React.FC<PauseInsertProps> = (p) => {
  const {fps} = useVideoConfig();
  const src = p.src ?? AROLL;
  const hold = PAD_IN + p.comment.dur + PAD_OUT;
  const a = Math.round(p.pauseAt * fps);
  const b = Math.round((p.pauseAt + hold) * fps);
  const end = Math.round(pauseInsertSeconds(p) * fps);
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <Sequence durationInFrames={a}>
        <Video src={src} at={p.from} />
        {p.lines ? <Captions lines={p.lines} offset={p.from} /> : null}
      </Sequence>
      <Sequence from={a} durationInFrames={b - a}>
        <PauseLayer p={p} hold={hold} />
        {p.lines && p.comment.kind === 'clip' ? (
          <Sequence from={Math.round((PAD_IN - 0.15) * fps)} layout="none">
            <Captions lines={p.lines} offset={p.comment.from} />
          </Sequence>
        ) : null}
      </Sequence>
      <Sequence from={b} durationInFrames={end - b}>
        <Video src={src} at={p.from + p.pauseAt} />
        <ResumeFlash />
        {p.lines ? <Captions lines={p.lines} offset={p.from + p.pauseAt} /> : null}
      </Sequence>
    </AbsoluteFill>
  );
};

const ResumeFlash: React.FC = () => {
  const t = useSec();
  const p = 1 - prog(t, 0, 0.5);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: BTN.x - 70,
        top: BTN.y - 70,
        width: 140,
        height: 140,
        borderRadius: 70,
        background: rgba(C.cream, 0.92 * p),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${1 + (1 - p) * 0.6})`,
      }}
    >
      <Icon name="play" size={70} color={rgba(C.ink, p)} fill stroke={3} />
    </div>
  );
};
