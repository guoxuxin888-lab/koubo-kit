// CK78 音乐卡点作品秀（2026-11-09 从 MotionGit 开源模板 Kinetic Tech 原 Demo 的 B / C / F 组和“产品宣传模板合集”成片吸收，
// 拆解见 gallery/analysis/ref-20261109-beat-showcase）。口播停下、音乐接管的几秒里让作品自己说话。
// 三种样式：
//   cut    全屏卡点快切：每个切点换一件作品，转场在推近 / 色差 / 横推 / 圆形展开四种里轮换；左下“03 / 07 + 名字”，四角框跟拍跳。
//   window 窗口播放器：中间一扇窗放作品（视频可加速，左上“▶▶ ×8”），窗下写名字和标签，底部进度条；换作品时窗轻转一下落定。
//   grid   网格爆发：1 → 2×2 → 3×3 → 4×4 …… 越切越密，左下计数一路涨到总数，切点上一道金光扫过；可选最后一拍回到一件主作品。
// 节奏按“先看清 → 加快 → 停住”：第一件给 2 拍，中间 1 或半拍，最后一件停 2–3 拍。切点用 beatCuts() 从真实拍长生成，不手写秒数。
// 原 Demo 的切点是固定 0.3 秒一刀（实测离鼓点平均 0.15 秒），这里改成对准本曲真实拍点。时间都是相对所在 Sequence 的秒。
import React from 'react';
import {AbsoluteFill, Freeze, Img, OffthreadVideo, Sequence, staticFile, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, prog, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type ShowItem = {
  /** public/ 下的图片或视频 */
  src: string;
  title?: string;
  tags?: string[];
  /** 视频：从原片第几秒开始、几倍速播放（window 样式会显示倍速角标） */
  video?: boolean;
  from?: number;
  speed?: number;
  /** 局部放大：倍数 + 中心（0–1，画面比例） */
  zoom?: number;
  focus?: [number, number];
};

export type ShowcaseVariant = 'cut' | 'window' | 'grid';

/** 由节拍生成切点：pattern 是每件作品占几拍（可以写 0.5），从 start 起按拍长 beat 往后排 */
export const beatCuts = (start: number, beat: number, pattern: number[]) => {
  let t = start;
  const cuts: number[] = [];
  for (const n of pattern) {
    cuts.push(t);
    t += n * beat;
  }
  return {cuts, end: t};
};

const isVideo = (it: ShowItem) => it.video ?? /\.(mp4|webm|mov)$/i.test(it.src);

/** 一件作品的画面：图片或视频，可局部放大 */
const Media: React.FC<{it: ShowItem; fit?: 'cover' | 'contain'; extraScale?: number}> = ({it, fit = 'cover', extraScale = 1}) => {
  const {fps} = useVideoConfig();
  const [fx, fy] = it.focus ?? [0.5, 0.5];
  const style: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: fit,
    transform: `scale(${(it.zoom ?? 1) * extraScale})`,
    transformOrigin: `${fx * 100}% ${fy * 100}%`,
  };
  return isVideo(it) ? (
    <OffthreadVideo src={staticFile(it.src)} muted trimBefore={Math.round((it.from ?? 0) * fps)} playbackRate={it.speed ?? 1} style={style} />
  ) : (
    <Img src={staticFile(it.src)} style={style} />
  );
};

/** 拍点脉冲：每个拍点后 0.25 秒内从 1 衰减到 0 */
const pulseAt = (t: number, beats: number[]) => {
  const last = [...beats].filter((b) => b <= t).pop();
  return last == null ? 0 : Math.exp(-(t - last) * 12) * (t - last < 0.3 ? 1 : 0);
};

const Corners: React.FC<{q: number; inset?: number}> = ({q, inset = 56}) => (
  <>
    {[
      {left: inset, top: inset, borderLeft: 3, borderTop: 3, dx: -1, dy: -1},
      {right: inset, top: inset, borderRight: 3, borderTop: 3, dx: 1, dy: -1},
      {left: inset, bottom: inset, borderLeft: 3, borderBottom: 3, dx: -1, dy: 1},
      {right: inset, bottom: inset, borderRight: 3, borderBottom: 3, dx: 1, dy: 1},
    ].map(({dx, dy, borderLeft, borderTop, borderRight, borderBottom, ...pos}, i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          ...pos,
          width: 46,
          height: 46,
          borderColor: rgba(C.cream, 0.85),
          borderStyle: 'solid',
          borderWidth: `${borderTop ?? 0}px ${borderRight ?? 0}px ${borderBottom ?? 0}px ${borderLeft ?? 0}px`,
          transform: `translate(${dx * q * 10}px, ${dy * q * 10}px)`,
        }}
      />
    ))}
  </>
);

/** 金色光带从左往右扫过（切点上的点缀） */
const GoldSweep: React.FC<{t: number; at: number}> = ({t, at}) => {
  const p = clamp01((t - at) / 0.35);
  if (p <= 0 || p >= 1) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: `${-25 + 125 * E.inOut(p)}%`,
        width: '22%',
        background: `linear-gradient(90deg, transparent, ${rgba(C.yellow, 0.35)}, ${rgba('#FFE7A3', 0.55)}, ${rgba(C.yellow, 0.35)}, transparent)`,
        mixBlendMode: 'screen',
      }}
    />
  );
};

export const BeatShowcase: React.FC<{
  items: ShowItem[];
  /** 每件作品开始的秒；第 i 个切点放 items[i % 件数]（grid 样式：第 i 个切点是第 i 级网格） */
  cuts: number[];
  end: number;
  variant?: ShowcaseVariant;
  /** 四角框、计数等跟着跳的拍点；默认就是切点 */
  beats?: number[];
  /** 右上角的小字，比如“WORKBUDDY · PPT” */
  label?: string;
  /** grid：计数涨到多少、单位 */
  counter?: {total: number; unit: string; plus?: boolean};
  /** grid：最后一个切点回到哪件主作品（不传就一直是网格） */
  heroIndex?: number;
  /** 额外的金光扫过时间（grid 默认每个切点都扫） */
  sweeps?: number[];
  /** window：最底下一直滚动的资讯条 */
  ticker?: {tag: string; text: string};
}> = ({items, cuts, end, variant = 'cut', beats, label, counter, heroIndex, sweeps, ticker}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  if (t < cuts[0] - 0.01 || t >= end) return null;
  const n = cuts.length;
  let k = 0;
  while (k < n - 1 && t >= cuts[k + 1]) k++;
  const cut = cuts[k];
  const slotEnd = k < n - 1 ? cuts[k + 1] : end;
  const beatList = beats ?? cuts;
  const q = pulseAt(t, beatList);
  const f = (s: number) => Math.round(s * fps);
  const intro = prog(t, cuts[0], 0.5, E.out);
  const outro = prog(t, end - 0.12, 0.24, E.in);

  if (variant === 'grid') {
    const sizes = [1, 2, 3, 4, 6, 8];
    const hero = heroIndex != null && k === n - 1;
    const g = sizes[Math.min(k, sizes.length - 1)];
    const total = counter?.total ?? items.length;
    const p = clamp01((t - cuts[0]) / Math.max(0.01, (hero ? cuts[n - 1] : end) - cuts[0]));
    const count = Math.max(1, Math.round(total * Math.pow(p, 2.2)));
    const pop = prog(t, cut, 0.4, E.out);
    return (
      <AbsoluteFill style={{background: '#0B0A09', opacity: 1 - outro}}>
        {hero ? (
          <AbsoluteFill style={{transform: `scale(${1.08 - 0.08 * pop})`}}>
            <Media it={items[heroIndex!]} />
          </AbsoluteFill>
        ) : (
          <AbsoluteFill style={{display: 'grid', gridTemplateColumns: `repeat(${g}, 1fr)`, gridTemplateRows: `repeat(${g}, 1fr)`, gap: g > 1 ? 6 : 0, padding: g > 1 ? 6 : 0}}>
            {Array.from({length: g * g}).map((_, i) => {
              const it = items[(i + k * 3) % items.length];
              const d = prog(t, cut + Math.min(0.25, i * 0.012), 0.35, E.out);
              return (
                <div key={i} style={{position: 'relative', overflow: 'hidden', borderRadius: g > 1 ? 6 : 0, opacity: d, transform: `scale(${0.85 + 0.15 * d})`}}>
                  {/* 网格里尽量放图片：放视频会同时解码很多路，渲染很慢 */}
                  <Media it={it} />
                </div>
              );
            })}
          </AbsoluteFill>
        )}
        {[...(sweeps ?? cuts.slice(1))].map((s) => (
          <GoldSweep key={s} t={t} at={s} />
        ))}
        <div style={{position: 'absolute', left: 60, bottom: 52, display: 'flex', alignItems: 'baseline', gap: 16, padding: '6px 22px 10px', background: 'rgba(11,10,9,0.78)', borderLeft: `5px solid ${C.yellow}`}}>
          <span style={{fontFamily: F.puhui, fontWeight: 900, fontSize: 96, lineHeight: 1, color: C.yellow}}>
            {String(count).padStart(3, '0')}
            {counter?.plus && count >= total ? '+' : ''}
          </span>
          <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 26, color: rgba(C.cream, 0.8)}}>{counter?.unit ?? '件作品'}</span>
        </div>
        {label ? <div style={{position: 'absolute', right: 64, top: 52, fontFamily: F.mono, fontWeight: 700, fontSize: 20, letterSpacing: '0.24em', color: rgba(C.cream, 0.75)}}>{label}</div> : null}
      </AbsoluteFill>
    );
  }

  // cut / window：当前件 + 转场期间的上一件
  const slots = [k - 1, k].filter((i) => i >= 0);
  const it = (i: number) => items[i % items.length];
  const mode = k % 4;
  const tp = prog(t, cut, 0.32, E.out); // 转场进度（PACE 后约 0.16 秒）
  const index = `${String((k % items.length) + 1).padStart(2, '0')} / ${String(Math.min(items.length, n)).padStart(2, '0')}`;

  if (variant === 'window') {
    // 按“产品宣传模板合集”0:05–0:10 逐帧：每件作品在窗里从 ×1 越放越快（角标跟着涨），换下一件时一条竖线从右往左擦过去，
    // 窗下名字模糊交叉换、标签跟着换，名字上方一排短横标出第几件，最底下一条资讯一直往左滚。
    const slotDur = (i: number) => (i < n - 1 ? cuts[i + 1] : end) - cuts[i];
    const ramp = (i: number) => {
      const item = it(i);
      const S = item.speed ?? 1;
      const D = Math.max(0.01, slotDur(i));
      const loc = Math.max(0, t - cuts[i]);
      const p = clamp01(loc / D);
      // 倍速从 1 按平方曲线涨到 S；原片位置是倍速的积分
      return {rate: 1 + (S - 1) * p * p, src: (item.from ?? 0) + loc + ((S - 1) * Math.pow(Math.min(loc, D), 3)) / (3 * D * D)};
    };
    const wipe = k > 0 ? E.inOut(clamp01((t - cut) / 0.28)) : 1;
    const life = clamp01((t - cut) / Math.max(0.01, slotDur(k)));
    const screen = (i: number) => {
      const item = it(i);
      const r = ramp(i);
      return isVideo(item) ? (
        <Freeze frame={Math.max(0, Math.round(r.src * fps))}>
          <OffthreadVideo src={staticFile(item.src)} muted style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
        </Freeze>
      ) : (
        <Media it={item} extraScale={1 + (t - cuts[i]) * 0.03} />
      );
    };
    const cur = it(k);
    const r = ramp(k);
    const titleIn = clamp01((t - cut) / 0.3);
    const prevTitle = k > 0 && titleIn < 1 ? it(k - 1).title : undefined;
    return (
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 40%, #221E1A, #0B0A09 70%)`, opacity: Math.min(intro * 1.5, 1) * (1 - outro)}}>
        <div
          style={{
            position: 'absolute',
            left: 240,
            top: 60,
            width: 1440,
            height: 810,
            borderRadius: 18,
            overflow: 'hidden',
            background: '#000',
            boxShadow: '0 40px 120px rgba(0,0,0,0.7)',
            outline: `1.5px solid ${rgba(C.cream, 0.18)}`,
            transform: `scale(${(0.95 + 0.05 * intro) * (1 + 0.012 * (1 - wipe))})`,
          }}
        >
          {k > 0 && wipe < 1 ? screen(k - 1) : null}
          <AbsoluteFill style={{clipPath: `inset(0 0 0 ${((1 - wipe) * 100).toFixed(2)}%)`}}>
            {screen(k)}
          </AbsoluteFill>
          {/* 擦入的竖线 */}
          {wipe < 1 ? <div style={{position: 'absolute', top: 0, bottom: 0, left: `${(1 - wipe) * 100}%`, width: 3, background: '#fff', boxShadow: `0 0 18px ${rgba(C.yellow, 0.9)}`}} /> : null}
          {(cur.speed ?? 1) > 1 ? (
            <div style={{position: 'absolute', left: 22, top: 20, padding: '4px 12px', borderRadius: 8, background: 'rgba(0,0,0,0.6)', fontFamily: F.mono, fontWeight: 700, fontSize: 22, color: C.cream}}>▶▶ ×{Math.max(1, Math.round(r.rate))}</div>
          ) : null}
          {/* 进度条 */}
          <div style={{position: 'absolute', left: 22, right: 22, bottom: 18, height: 5, borderRadius: 3, background: rgba(C.cream, 0.2)}}>
            <div style={{width: `${life * 100}%`, height: '100%', borderRadius: 3, background: C.yellow}} />
          </div>
        </div>
        {/* 窗下：第几件的短横 + 编号 + 名字（模糊交叉换）+ 标签 */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 888, textAlign: 'center'}}>
          <div style={{display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 8}}>
            {Array.from({length: Math.min(items.length, n)}).map((_, j) => (
              <div key={j} style={{width: j === k % items.length ? 28 : 14, height: 3, borderRadius: 2, background: j === k % items.length ? C.yellow : rgba(C.cream, 0.25)}} />
            ))}
          </div>
          <div style={{fontFamily: F.mono, fontWeight: 700, fontSize: 16, letterSpacing: '0.24em', color: C.yellow}}>{index}</div>
          <div style={{position: 'relative', height: 64}}>
            {prevTitle ? <div style={{position: 'absolute', left: 0, right: 0, top: 4, fontFamily: F.display, fontSize: 52, color: C.cream, opacity: 1 - titleIn, filter: `blur(${titleIn * 8}px)`}}>{prevTitle}</div> : null}
            {cur.title ? <div style={{position: 'absolute', left: 0, right: 0, top: 4, fontFamily: F.display, fontSize: 52, color: C.cream, opacity: titleIn, filter: `blur(${(1 - titleIn) * 8}px)`}}>{cur.title}</div> : null}
          </div>
          {cur.tags?.length ? (
            <div style={{marginTop: 6, display: 'flex', justifyContent: 'center', gap: 10, opacity: titleIn}}>
              {cur.tags.map((g) => (
                <span key={g} style={{padding: '4px 14px', borderRadius: 999, background: rgba(C.cream, 0.12), fontFamily: F.body, fontWeight: 700, fontSize: 18, color: rgba(C.cream, 0.8)}}>{g}</span>
              ))}
            </div>
          ) : null}
        </div>
        {ticker ? (
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 40, background: 'rgba(11,10,9,0.92)', borderTop: `1px solid ${rgba(C.cream, 0.12)}`, overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
            <div style={{flex: 'none', zIndex: 2, padding: '0 16px', height: '100%', display: 'flex', alignItems: 'center', background: C.yellow, fontFamily: F.body, fontWeight: 800, fontSize: 18, color: C.ink}}>{ticker.tag}</div>
            <div style={{whiteSpace: 'nowrap', fontFamily: F.body, fontSize: 18, color: rgba(C.cream, 0.75), transform: `translateX(${-((t - cuts[0]) * 90) % 1200}px)`}}>
              {Array.from({length: 4}).map(() => ticker.text).join('　　·　　')}
            </div>
          </div>
        ) : null}
        {label ? <div style={{position: 'absolute', right: 64, top: 20, fontFamily: F.mono, fontWeight: 700, fontSize: 18, letterSpacing: '0.24em', color: rgba(C.cream, 0.6)}}>{label}</div> : null}
      </AbsoluteFill>
    );
  }

  // cut：全屏
  const last = k === n - 1;
  return (
    <AbsoluteFill style={{background: '#000', opacity: 1 - outro}}>
      {slots.map((i) => {
        const isCur = i === k;
        if (!isCur && tp >= 1) return null;
        const loc = t - cuts[i];
        let style: React.CSSProperties = {};
        if (isCur && k > 0 && tp < 1) {
          if (mode === 2) style = {transform: `translateX(${(1 - tp) * 100}%)`};
          if (mode === 3) style = {clipPath: `circle(${tp * 75}% at 50% 50%)`};
          if (mode === 1) style = {filter: `drop-shadow(${(1 - tp) * 26}px 0 0 rgba(255,40,60,0.85)) drop-shadow(${(1 - tp) * -26}px 0 0 rgba(40,220,255,0.85))`};
        }
        if (!isCur && mode === 2) style = {transform: `translateX(${-tp * 100}%)`};
        // 镜头：第一件和推近模式从 1.06 收回；最后一件慢推；其余轻微漂移
        const s = isCur && (k === 0 || mode === 0) ? 1 + 0.06 * (1 - prog(t, cuts[i], 0.5, E.out)) : 1 + loc * (last && isCur ? 0.035 : 0.02);
        return (
          <Sequence key={i} from={f(cuts[i])} durationInFrames={Math.max(1, f((i < n - 1 ? cuts[i + 1] : end) - cuts[i]) + 8)} layout="none">
            <AbsoluteFill style={{...style, zIndex: isCur ? 2 : 1, overflow: 'hidden'}}>
              <Media it={it(i)} extraScale={s} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      {/* 入场白闪 */}
      <AbsoluteFill style={{background: '#FFF8EC', opacity: 0.55 * (1 - prog(t, cuts[0], 0.4, E.out)), zIndex: 3}} />
      <AbsoluteFill style={{zIndex: 4, background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45))'}} />
      <div style={{position: 'absolute', inset: 0, zIndex: 5}}>
        <Corners q={q} />
        {/* 左下：编号 + 名字 */}
        <div
          style={{
            position: 'absolute',
            left: 96,
            bottom: 110,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '12px 22px',
            background: 'rgba(11,10,9,0.8)',
            borderLeft: `4px solid ${C.yellow}`,
            transform: `translateX(${(1 - prog(t, cut, 0.4, E.out)) * -40}px)`,
          }}
        >
          <span style={{fontFamily: F.mono, fontWeight: 700, fontSize: 20, letterSpacing: '0.16em', color: C.yellow}}>{index}</span>
          {it(k).title ? <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 28, color: C.cream}}>{it(k).title}</span> : null}
        </div>
        {label ? <div style={{position: 'absolute', right: 120, top: 70, padding: '6px 14px', borderRadius: 6, background: 'rgba(11,10,9,0.72)', fontFamily: F.mono, fontWeight: 700, fontSize: 18, letterSpacing: '0.24em', color: rgba(C.cream, 0.8)}}>{label}</div> : null}
      </div>
      {(sweeps ?? []).map((s) => (
        <div key={s} style={{position: 'absolute', inset: 0, zIndex: 6}}>
          <GoldSweep t={t} at={s} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** 作品秀音效：节奏交给音乐，只在入场、主作品落定、计数开始和离场给少量声音 */
export const showcaseSfx = (
  {cuts, end, variant = 'cut', heroIndex}: {cuts: number[]; end: number; variant?: ShowcaseVariant; heroIndex?: number},
  fps: number,
): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits: SfxHit[] = [
    {at: f(cuts[0]), name: 'whoosh-cine', volume: 0.28},
    {at: f(cuts[0]), name: 'impact-deep', volume: 0.3},
  ];
  if (variant === 'grid') hits.push({at: f(cuts[1] ?? cuts[0]), name: 'tick', volume: 0.18});
  const last = cuts[cuts.length - 1];
  if (variant !== 'grid' || heroIndex != null) hits.push({at: f(last), name: 'impact-deep', volume: 0.22}, {at: f(last + 0.1), name: 'sparkle', volume: 0.12});
  hits.push({at: f(end - 0.1), name: 'whoosh-soft', volume: 0.22});
  return hits;
};
