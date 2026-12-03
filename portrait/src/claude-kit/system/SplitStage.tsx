// CK51 上人下图（竖版专属，2026-10-18）
// 讲依据、讲做法的那几秒：人物从全屏缩到上半屏的圆角窗（人还在说话、声音不断），下半屏升起一块证据面板；
// 讲完面板落下、人物回到全屏。同一个 Presenter 贯穿，用 segments 描述哪几段要分屏、每段下半屏放什么。
// 下半屏面板区 y 905–1285（上面留一行小标题），下面留给字幕。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {clamp01, E, mix, prog, rgba, useSec} from '../core/time';
import {Presenter, Shot, SourceFocus} from '../core/presenter';
import {tight} from '../core/materials';

export type SplitSegment = {
  at: number;
  until: number;
  /** 下半屏的内容（宽 960、高 390 的区域） */
  panel: React.ReactNode;
  /** 面板上方的小标题 */
  label?: string;
};

export const PANEL = {x: 60, y: 905, w: 960, h: 380} as const;
/** 分屏时人物窗（上半屏） */
export const SPLIT_WIN = {x: 60, y: 110, w: 960, h: 700};
const WIN = SPLIT_WIN;

/**
 * 竖版规矩（2026-10-19 作者：图片 / 卡片别挡人物）：卡片、截图、图表、引语这类“图”出现时，人物切到上半屏窗，图放下半屏；
 * 只有字幕、花字（CK49）、细状态条（CK25）可以直接压在全屏人物上。
 * splitShots 把“哪几段有图”换成 Presenter 的镜头：全屏 → 上半屏窗 → 全屏。
 */
export const splitShots = (segments: {at: number; until: number}[], zoom = 1.25): Shot[] => {
  const out: Shot[] = [{at: 0, mode: 'full'}];
  segments.forEach((s) => {
    out.push({at: s.at, mode: 'side', box: SPLIT_WIN, zoom, dur: 0.9});
    if (Number.isFinite(s.until)) out.push({at: s.until, mode: 'full', dur: 0.9});
  });
  return out;
};

export const SplitStage: React.FC<{
  segments: SplitSegment[];
  /** Presenter 参数 */
  from?: number;
  src?: string;
  native?: {w: number; h: number};
  audio?: string;
  sourceFocus?: SourceFocus;
  muted?: boolean;
  /** 分屏时人物窗的放大倍数（竖拍全身时放大一点只留半身） */
  zoom?: number;
  /** 人物层外面再包一层（例如 PunchZoom） */
  wrap?: (presenter: React.ReactNode) => React.ReactNode;
  under?: React.ReactNode;
}> = ({segments, from = 0, src, native, audio, sourceFocus, muted, zoom = 1.25, wrap, under}) => {
  const t = useSec();
  const shots: Shot[] = [{at: 0, mode: 'full'}];
  segments.forEach((s) => {
    shots.push({at: s.at, mode: 'side', box: WIN, zoom, dur: 0.9});
    shots.push({at: s.until, mode: 'full', dur: 0.9});
  });
  const presenter = <Presenter shots={shots} from={from} src={src} native={native} audio={audio} sourceFocus={sourceFocus} muted={muted} under={under ?? <SplitGround />} />;
  return (
    <AbsoluteFill>
      {wrap ? wrap(presenter) : presenter}
      {segments.map((s, i) => {
        const up = prog(t, s.at + 0.15, 0.9, E.out);
        const down = prog(t, s.until - 0.25, 0.6, E.in);
        const v = up * (1 - down);
        if (v <= 0.001) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: PANEL.x,
              top: PANEL.y,
              width: PANEL.w,
              height: PANEL.h,
              transform: `translateY(${mix(220, 0, up) + 160 * down}px)`,
              opacity: clamp01(v * 1.6),
            }}
          >
            {s.label ? <div style={{position: 'absolute', left: 6, top: -50, fontFamily: F.display, fontSize: 32, color: C.cream, letterSpacing: 2}}>{tight(s.label)}</div> : null}
            {s.panel}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 分屏时的底：暖黑 + 一道淡淡的光，接住缩小后露出来的区域 */
export const SplitGround: React.FC = () => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 50% at 50% 70%, ${C.stage2} 0%, ${C.stage} 70%)`}}>
    <div style={{position: 'absolute', left: 0, top: 860, width: W, height: 2, background: 'linear-gradient(90deg, transparent, rgba(255,197,51,0.35), transparent)'}} />
  </AbsoluteFill>
);

// ── 2026-10-19 两种更轻的“图不挡人”做法（作者同意做样片对比）──

/**
 * 人物上移：仍然全屏、不加边框，画面整体上推，脸到 y≈480，下半屏（原来是腿和凳子）放卡片。适合 2–4 秒的短卡片。
 * 例外（作者 2026-11-09 定，学小Lin说）：胸前一块小签，宽 ≤ 500、高 ≤ 200（一个词的签、logo 对），人物不上移，直接贴胸前偏下；
 *   超过这个尺寸、几块签叠成一列（CK83 side）、横贯胸前的条（CK82 dock）照旧上移。
 */
export const liftShots = (segments: {at: number; until: number}[]): Shot[] => {
  const out: Shot[] = [{at: 0, mode: 'full'}];
  segments.forEach((s) => {
    out.push({at: s.at, mode: 'lift', dur: 0.8});
    if (Number.isFinite(s.until)) out.push({at: s.until, mode: 'full', dur: 0.8});
  });
  return out;
};

/**
 * 底部托盘：像手机 App 的底部弹窗，一块圆角面板从下往上滑出，上沿用渐变融进画面；配合 liftShots 把人物推到上半部。
 * children 放在托盘里（坐标相对托盘左上角，托盘宽 1080），适合要读 4 秒以上的证据、图表、截图。
 */
export const BottomSheet: React.FC<{at: number; until?: number; top?: number; label?: string; children: React.ReactNode}> = ({at, until = Infinity, top = 960, label, children}) => {
  const t = useSec();
  const up = prog(t, at, 0.9, E.out);
  const down = Number.isFinite(until) ? prog(t, until - 0.2, 0.6, E.in) : 0;
  const v = up * (1 - down);
  if (v <= 0.001) return null;
  const slide = (1 - up) * (H - top) + down * (H - top);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* 托盘上方的渐暗，让人物和托盘之间过渡自然 */}
      <div style={{position: 'absolute', left: 0, right: 0, top: top - 220 + slide, height: 240, background: 'linear-gradient(180deg, transparent, rgba(12,10,8,0.55))', opacity: v}} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: W,
          top: top + slide,
          bottom: -40,
          borderRadius: '44px 44px 0 0',
          background: 'linear-gradient(180deg, rgba(34,30,26,0.97) 0%, rgba(18,16,14,0.99) 40%, #12100E 100%)',
          boxShadow: '0 -24px 60px rgba(0,0,0,0.45), inset 0 1.5px 0 rgba(255,248,239,0.18)',
        }}
      >
        {/* 把手 */}
        <div style={{position: 'absolute', left: W / 2 - 40, top: 16, width: 80, height: 8, borderRadius: 4, background: rgba(C.cream, 0.25)}} />
        {label ? <div style={{position: 'absolute', left: 60, top: 40, fontFamily: F.display, fontSize: 34, color: C.cream, letterSpacing: 2}}>{tight(label)}</div> : null}
        <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H - top, opacity: clamp01(up * 1.4)}}>{children}</div>
      </div>
    </AbsoluteFill>
  );
};
