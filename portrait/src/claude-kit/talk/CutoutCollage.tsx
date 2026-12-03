// CK41 剪报拼贴（2026-10-18 拆《Agent + Remotion》参考片 0:37–0:46）
// 米色纸面上，主图（建筑 / 门店 / 物件）从底线立起来 → 抠像人物带一圈错位的橙色纸边逐个弹进来，脚下一枚黑底名牌 →
// 标题落下、年份被黄色色块刷出来 → 底部时间轴上的节点亮起。exitAt 后整组沿时间轴往左滑走，接下一组。
// 抠像必须是透明底 PNG（人物用作者 / 授权人物的真实照片抠出来）。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useVideoConfig} from 'remotion';
import {C, F, W} from '../core/tokens';
import {clamp01, E, mix, prog, springAt, SPR, useSec} from '../core/time';
import {noiseLayer, tight} from '../core/materials';

export type CollageCutout = {
  id: string;
  src: string;
  /** 落脚点（画面坐标，图片底边中心） */
  x: number;
  y: number;
  h: number;
  at: number;
  /** 脚下名牌 */
  name?: string;
  /** 纸边颜色，默认品牌橙红 */
  edge?: string;
  /** 从哪边弹进来 */
  from?: 'left' | 'right' | 'below';
};

export type CutoutCollageProps = {
  /** 主图：底边中心落在 (x, y) */
  base?: {src: string; x: number; y: number; h: number; at: number; mono?: boolean};
  cutouts: CollageCutout[];
  title?: {at: number; kicker?: string; big: string; sub?: string; x: number; y: number; align?: 'left' | 'center'};
  /** 底部时间轴：nodeAt 节点亮起 */
  timeline?: {y?: number; nodeX?: number; nodeAt: number};
  exitAt?: number;
  paper?: boolean;
};

const edgeFilter = (c: string, k = 1) =>
  `drop-shadow(${-9 * k}px ${5 * k}px 0 ${c}) drop-shadow(0 18px 18px rgba(40,30,20,0.25))`;

export const CutoutCollage: React.FC<CutoutCollageProps> = ({base, cutouts, title, timeline, exitAt, paper = true}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const out = exitAt != null ? prog(t, exitAt, 1.2, E.inOut) : 0;
  const slide = -W * 0.75 * out;
  const tlY = timeline?.y ?? 960;
  const nodeX = timeline?.nodeX ?? W / 2;

  return (
    <AbsoluteFill style={{background: paper ? 'linear-gradient(180deg, #F3EFE6 0%, #ECE6DA 100%)' : undefined, overflow: 'hidden'}}>
      {paper ? <div style={noiseLayer(0.14)} /> : null}
      {timeline ? (
        <>
          <div style={{position: 'absolute', left: 0, right: 0, top: tlY, height: 2, background: 'rgba(60,48,36,0.35)'}} />
          {(() => {
            const on = prog(t, timeline.nodeAt, 0.5, E.back);
            return (
              <div style={{position: 'absolute', left: nodeX + slide - 17, top: tlY - 17, width: 34, height: 34, borderRadius: 17, background: '#F3EFE6', border: '3px solid #E98A2C', transform: `scale(${mix(0.4, 1, on)})`, opacity: clamp01(on * 2)}}>
                <div style={{position: 'absolute', inset: 6, borderRadius: 10, background: '#E98A2C'}} />
              </div>
            );
          })()}
        </>
      ) : null}
      <div style={{position: 'absolute', inset: 0, transform: `translateX(${slide}px)`}}>
        {base
          ? (() => {
              const up = prog(t, base.at, 0.9, E.out);
              return (
                <Img
                  src={staticFile(base.src)}
                  style={{
                    position: 'absolute',
                    left: base.x,
                    top: base.y - base.h,
                    height: base.h,
                    transform: `translateX(-50%) perspective(1400px) rotateX(${mix(70, 0, up)}deg) translateY(${mix(40, 0, up)}px)`,
                    transformOrigin: '50% 100%',
                    opacity: clamp01(up * 2),
                    filter: `${base.mono ? 'grayscale(1) contrast(1.15) ' : ''}drop-shadow(0 22px 20px rgba(40,30,20,0.22))`,
                  }}
                />
              );
            })()
          : null}
        {cutouts.map((c) => {
          const s = springAt(t, c.at, fps, SPR.bouncy);
          if (s <= 0.001) return null;
          const from = c.from ?? 'below';
          const dx = from === 'left' ? mix(-260, 0, s) : from === 'right' ? mix(260, 0, s) : 0;
          const dy = from === 'below' ? mix(140, 0, s) : 0;
          const tag = prog(t, c.at + 0.35, 0.4, E.back);
          return (
            <div key={c.id} style={{position: 'absolute', left: c.x, top: c.y, transform: `translate(${dx}px, ${dy}px)`}}>
              <Img
                src={staticFile(c.src)}
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 0,
                  height: c.h,
                  transform: `translateX(-50%) scale(${mix(0.6, 1, s)})`,
                  transformOrigin: '50% 100%',
                  filter: edgeFilter(c.edge ?? '#E8662C', clamp01(s)),
                }}
              />
              {c.name ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: -10,
                    transform: `translateX(-50%) scale(${tag})`,
                    padding: '6px 16px',
                    background: '#1E1C1A',
                    color: '#F6F1E8',
                    fontFamily: F.body,
                    fontWeight: 800,
                    fontSize: 22,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 6px 14px rgba(0,0,0,0.25)',
                  }}
                >
                  {c.name}
                </div>
              ) : null}
            </div>
          );
        })}
        {title
          ? (() => {
              const k = prog(t, title.at, 0.6, E.out);
              const y = prog(t, title.at + 0.35, 0.7, E.out);
              const sub = prog(t, title.at + 0.7, 0.6, E.out);
              const align = title.align ?? 'center';
              return (
                <div style={{position: 'absolute', left: title.x, top: title.y, transform: align === 'center' ? 'translateX(-50%)' : undefined, textAlign: align, color: '#1E1C1A'}}>
                  {title.kicker ? (
                    <div style={{fontFamily: F.display, fontSize: 64, letterSpacing: 3, opacity: k, transform: `translateY(${mix(-24, 0, k)}px)`}}>{tight(title.kicker)}</div>
                  ) : null}
                  <div style={{position: 'relative', display: 'inline-block', marginTop: 6, fontFamily: F.display, fontSize: 112, lineHeight: 1, letterSpacing: 2, padding: '4px 18px'}}>
                    <div style={{position: 'absolute', left: 0, top: 8, bottom: 2, width: `${y * 100}%`, background: C.yellow}} />
                    <span style={{position: 'relative', opacity: clamp01(k * 1.5)}}>{tight(title.big)}</span>
                  </div>
                  {title.sub ? <div style={{marginTop: 10, fontFamily: F.body, fontWeight: 600, fontSize: 26, opacity: sub, color: 'rgba(30,28,26,0.7)'}}>{title.sub}</div> : null}
                </div>
              );
            })()
          : null}
      </div>
    </AbsoluteFill>
  );
};
