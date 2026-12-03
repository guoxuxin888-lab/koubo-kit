// CK83b 编号标题堆叠 + 配图（CK83 竖排清单卡的变体）——2026-12-01 从竖版不露脸参考片 v3《11 月 AI 大事》吸收
// （0:03–0:09“3 个变化”、0:30–0:37“三连发”、1:37–1:49“连出两招”，共 4 次；只学动作、版式和场合，颜色字体走品牌）。
// 拆解和场合表：library/gallery/analysis/ref-20261129-portrait-faceless/分析.md（R25）。
// 参考片实测（每秒 5 帧细拆 v3_heads 2.5–10.3）：先一句大字“11 月最明显的 3 个变化”，接着缩走；
//   “01 旗舰模型全面换代”落在上面、下面一张配图；讲第二条时“02 …”接在下面，第一条缩小、编号变成空心灰字，配图换成第二条的。
//   CK83 是一张卡上翻槽；这个多了“当前这条大、讲过的缩成灰编号”的层次和每条一张图。
// 场合：“三个变化”“三连发”“开店三个坑”“选机油看三点”——每一条都有一张图（实拍、截图）时。2–4 条。
// 用法：整屏放 Presenter 的 under；人物镜头 headShots(spec)（缩成右上或左上圆头像）；音效 headSfx(spec, fps)。
// 版式（作者 2026-11-29 竖版留白）：左右各留 90；真人片标题行从 y 380 起（头像下面），不露脸片从 290 起；配图在标题行下面隔 70、到 y 1250；
//   图按原比例完整放进去（contain），空处垫同一张图的虚化。
// 字：全部得意黑；开头大字 96（≤ 10 字，可用 \n 分两行），当前条 80（≤ 9 字），讲过的 64。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import {LightBackdrop, useKitTheme} from '../core/kitTheme';
import {rundownAvatarBox} from '../structure/RundownGrid';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type HeadlineItem = {
  at: number;
  /** 标题 ≤ 9 字 */
  title: string;
  /** 配图（public 下的路径），可不传 */
  img?: string;
};
export type HeadlineSpec = {
  /** 开头一句大字（“11 月最明显的\n3 个变化”），第一条出来时缩走 */
  intro?: {at: number; text: string};
  items: HeadlineItem[];
  until?: number;
};
export type HeadlinePerson = 'tr' | 'tl' | 'none';

const X = 90;
const W_ = 900;
const H_CUR = 104;
const H_PAST = 84;
const ROW_GAP = 22;
const IMG_GAP = 70;
const BOTTOM = 1250;
const SHRINK = 0.35;

const startOf = (spec: HeadlineSpec) => Math.min(spec.intro?.at ?? Infinity, ...spec.items.map((i) => i.at));

export const HeadlineStack: React.FC<{spec: HeadlineSpec; person?: HeadlinePerson}> = ({spec, person = 'tr'}) => {
  const t = useSec();
  const lt = useKitTheme().light;
  const fg = lt ? C.ink : C.cream;
  const accent = lt ? C.red : C.yellow;
  const items = [...spec.items].sort((a, b) => a.at - b.at).slice(0, 4);
  const start = startOf(spec);
  const until = spec.until ?? Infinity;
  if (t < start || t >= until + 0.4) return null;
  const outK = t >= until ? E.in(clamp01((t - until) / 0.4)) : 0;
  const rowsTop = person === 'none' ? 290 : 380;
  const shown = items.filter((it) => t >= it.at);
  // 每行现在的高度：最新一条是大行，前面的在下一条进来时 0.35 秒缩成小行
  const rows = shown.map((it, k) => {
    const nx = shown[k + 1];
    const s = nx ? E.out(clamp01((t - nx.at) / SHRINK)) : 0;
    // 新行的占位 0.3 秒长出来，下面的配图平滑往下让，不跳
    const grow = E.out(clamp01((t - it.at) / 0.3));
    return {it, s, h: mix(H_CUR, H_PAST, s), grow};
  });
  const ys: number[] = [];
  let y = rowsTop;
  rows.forEach((r, k) => {
    if (k > 0) y += ROW_GAP * r.grow;
    ys.push(y);
    y += r.h * r.grow;
  });
  const rowsBottom = y;
  const imgTop = rowsBottom + IMG_GAP;
  const cur = shown[shown.length - 1];
  const prev = shown.length > 1 ? shown[shown.length - 2] : undefined;
  const swapK = cur ? E.out(clamp01((t - cur.at) / 0.35)) : 0;
  // 开头大字
  const intro = spec.intro;
  const firstAt = items[0]?.at ?? Infinity;
  const introIn = intro ? E.out(clamp01((t - intro.at) / 0.35)) : 0;
  const introOut = intro ? E.in(clamp01((t - firstAt) / 0.35)) : 1;
  const imgBox = (src: string, k: number, op: number, dy: number) => (
    <div
      key={src + k}
      style={{
        position: 'absolute',
        left: X,
        top: imgTop,
        width: W_,
        height: Math.max(260, BOTTOM - imgTop),
        borderRadius: 26,
        overflow: 'hidden',
        opacity: op,
        transform: `translateY(${dy}px)`,
        background: lt ? C.paper : C.stage2,
        boxShadow: lt ? '0 18px 40px rgba(20,20,20,0.16)' : '0 26px 60px rgba(0,0,0,0.5)',
      }}
    >
      <Img src={staticFile(src)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(18px) brightness(0.55)', transform: 'scale(1.15)'}} />
      <Img src={staticFile(src)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'}} />
    </div>
  );
  return (
    <AbsoluteFill style={{overflow: 'hidden', opacity: 1 - outK}}>
      {lt ? (
        <LightBackdrop />
      ) : (
        <>
          <AbsoluteFill style={{background: C.stage}} />
          <AbsoluteFill style={{backgroundImage: `linear-gradient(${rgba(C.cream, 0.035)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(C.cream, 0.035)} 1px, transparent 1px)`, backgroundSize: '60px 60px'}} />
        </>
      )}
      {intro && introOut < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: X,
            right: X,
            top: 560,
            textAlign: 'center',
            fontFamily: F.smiley,
            fontSize: 96,
            lineHeight: 1.2,
            color: fg,
            whiteSpace: 'pre',
            opacity: introIn * (1 - introOut),
            transform: `translateY(${(1 - introIn) * 40 - introOut * 120}px) scale(${mix(1, 0.86, introOut)})`,
          }}
        >
          {intro.text}
        </div>
      ) : null}
      {/* 配图：换条时旧图淡出、新图从下面浮上来 */}
      {prev?.img && swapK < 1 ? imgBox(prev.img, 0, 1 - swapK, 0) : null}
      {cur?.img ? imgBox(cur.img, 1, swapK, (1 - swapK) * 40) : null}
      {rows.map(({it, s, h}, k) => {
        const inK = E.out(clamp01((t - it.at) / 0.3));
        const num = String(items.indexOf(it) + 1).padStart(2, '0');
        const size = mix(80, 64, s);
        return (
          <div key={k} style={{position: 'absolute', left: X, top: ys[k], width: W_, height: h, display: 'flex', alignItems: 'center', gap: 22, opacity: inK, transform: `translateX(${(1 - inK) * 60}px)`}}>
            <div
              style={{
                fontFamily: F.smiley,
                fontSize: size,
                lineHeight: 1,
                color: s > 0.5 ? 'transparent' : accent,
                WebkitTextStroke: s > 0.5 ? `2px ${rgba(fg, 0.5)}` : undefined,
                minWidth: size * 1.25,
              }}
            >
              {num}
            </div>
            <div style={{fontFamily: F.smiley, fontSize: size, lineHeight: 1, color: s > 0.5 ? rgba(fg, 0.5) : fg, whiteSpace: 'nowrap'}}>{it.title}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物机位：开头大字（或第一条）出来时 0.45 秒缩成右上（或左上）圆头像，收走时回满屏 */
export const headShots = (spec: HeadlineSpec, o: {person?: 'tr' | 'tl'; zoom?: number} = {}): Shot[] => {
  const at = startOf(spec);
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  if (!Number.isFinite(at)) return out;
  out.push({at, mode: 'circle', box: rundownAvatarBox(o.person ?? 'tr'), zoom: o.zoom ?? 2.2, dur: at > 0 ? 0.9 : 0.001});
  if (spec.until !== undefined && Number.isFinite(spec.until)) out.push({at: spec.until, mode: 'full', dur: 0.9});
  return out;
};

/** 音效：开头大字落下 land；每条进来一声气声 + 换图翻页；收走快气声 */
export const headSfx = (spec: HeadlineSpec, fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  if (spec.intro) hits.push({at: f(spec.intro.at), name: 'whoosh-soft', volume: 0.22}, {at: f(spec.intro.at + 0.2), name: 'land', volume: 0.26});
  [...spec.items].sort((a, b) => a.at - b.at).forEach((it, k) => {
    hits.push({at: f(it.at), name: 'whoosh-soft', volume: 0.22});
    if (it.img) hits.push({at: f(it.at + 0.15), name: k % 2 ? 'page2' : 'page', volume: 0.24});
  });
  if (spec.until !== undefined && Number.isFinite(spec.until)) hits.push({at: f(spec.until), name: 'whoosh-fast', volume: 0.24});
  return hits;
};
