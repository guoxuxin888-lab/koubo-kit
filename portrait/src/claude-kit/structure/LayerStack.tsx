// CK15 分层架构：几层厚板斜放在暗场里，每层左边是层名，右边插着这一层的卡片。
// 讲到哪层，那层抬起、发光，其余压暗；层之间可以拉连线。适合“拆成三层”“技术栈”“产业链”。
// cue id 约定：层 't:层id'，卡片 'i:卡片id'，连线 'l:序号'。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {E, mix, prog, rgba, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Backdrop, BackdropKind} from '../core/backdrop';
import {CamKey, Place, Stage3D, useCam} from '../core/camera';
import {Icon, IconName, noiseLayer, tight, fitSize} from '../core/materials';

export type Tier = {
  id: string;
  zh: string;
  en?: string;
  color?: string;
  items: {id: string; zh: string; sub?: string; icon?: IconName; strike?: boolean}[];
};

// 竖版：层带整宽 960，层名区 280，每层最多 3 个条目；整组居中在 y 800
const T = {x: 60, w: 960, h: 190, gap: 40, label: 280, itemW: 196, itemGap: 14, thick: 26};
const MID = 800;

export const LayerStack: React.FC<{
  tiers: Tier[];
  cues: Cue[];
  /** 第一层放在最下面（地基），还是最上面 */
  order?: 'bottomUp' | 'topDown';
  links?: {from: string; to: string}[];
  cam?: CamKey[];
  /** 自动跟随聚焦层的镜头（cam 未提供时） */
  follow?: boolean;
  backdrop?: BackdropKind;
  title?: {zh: string; en?: string; at: number};
}> = ({tiers, cues, order = 'bottomUp', links = [], cam, follow = true, backdrop = 'grid', title}) => {
  const t = useSec();
  const ids = [
    ...tiers.map((x) => `t:${x.id}`),
    ...tiers.flatMap((x) => x.items.map((i) => `i:${i.id}`)),
    ...links.map((_, k) => `l:${k}`),
  ];
  const snap = useCues(cues, ids);
  const n = tiers.length;
  const totalH = n * T.h + (n - 1) * T.gap;
  const top0 = MID - totalH / 2;
  const tierY = (i: number) => top0 + (order === 'bottomUp' ? n - 1 - i : i) * (T.h + T.gap);
  // 自动镜头：看向当前聚焦的层
  const focusKeys: CamKey[] = [{at: 0, x: W / 2, y: MID, z: 10, rx: 18, ry: -10}];
  if (follow) {
    cues.forEach((c) => {
      if (c.focus === undefined) return;
      const f = Array.isArray(c.focus) ? c.focus[0] : c.focus;
      const ti = f ? tiers.findIndex((x) => `t:${x.id}` === f) : -1;
      if (ti >= 0) focusKeys.push({at: c.at, x: W / 2, y: mix(MID, tierY(ti) + T.h / 2, 0.6), z: 90, rx: 14, ry: -8});
      else if (c.focus === null) focusKeys.push({at: c.at, x: W / 2, y: MID, z: 10, rx: 18, ry: -10});
    });
  }
  const camera = useCam(cam ?? focusKeys, 1.0);
  const itemPos: Record<string, {x: number; y: number}> = {};
  tiers.forEach((tier, i) => {
    tier.items.forEach((it, k) => {
      itemPos[it.id] = {x: T.x + T.label + 30 + k * (T.itemW + T.itemGap) + T.itemW / 2, y: tierY(i) + T.h / 2};
    });
  });
  const titleP = title ? prog(t, title.at, 0.6) : 0;
  return (
    <AbsoluteFill>
      <Backdrop kind={backdrop} />
      <Stage3D cam={camera} drift={0.7}>
        {tiers.map((tier, i) => {
          const s = snap(`t:${tier.id}`);
          if (s.vis < 0.001) return null;
          const color = tier.color ?? C.yellow;
          const lift = 70 * s.foc;
          const y = tierY(i);
          return (
            <Place key={tier.id} x={T.x} y={y} w={T.w} h={T.h} z={lift + mix(-260, 0, s.vis)} opacity={s.vis}>
              {/* 厚度：下沿 */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: T.h - 2,
                  height: T.thick,
                  transformOrigin: '50% 0%',
                  transform: 'rotateX(-90deg)',
                  background: `linear-gradient(180deg, ${rgba(color, 0.55)}, ${rgba(color, 0.2)})`,
                  borderRadius: '0 0 14px 14px',
                }}
              />
              {/* 板面 */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 18,
                  background: `linear-gradient(100deg, ${rgba(color, 0.42)} 0%, ${rgba(color, 0.16)} 28%, rgba(28,25,22,0.92) 60%, rgba(20,18,16,0.95) 100%)`,
                  border: `1.5px solid ${rgba(color, 0.4 + 0.5 * s.foc)}`,
                  boxShadow: `0 30px 60px rgba(0,0,0,0.45)${s.foc > 0.01 ? `, 0 0 ${60 * s.foc}px ${rgba(color, 0.35 * s.foc)}` : ''}`,
                  overflow: 'hidden',
                }}
              >
                <div style={noiseLayer(0.1)} />
              </div>
              {/* 层名 */}
              <div style={{position: 'absolute', left: 30, top: 0, height: T.h, width: T.label - 40, display: 'flex', alignItems: 'center', gap: 18}}>
                <div style={{fontFamily: F.display, fontSize: 70, lineHeight: 1, color, textShadow: `0 0 30px ${rgba(color, 0.4)}`}}>{i + 1}</div>
                <div>
                  <div style={{fontFamily: F.display, fontSize: fitSize(tier.zh, T.label - 110, 44, 26), color: C.cream, whiteSpace: 'nowrap'}}>{tight(tier.zh)}</div>
                  {tier.en ? (
                    <div style={{marginTop: 6, fontFamily: F.body, fontWeight: 700, fontSize: 13, letterSpacing: '0.2em', color: rgba(C.cream, 0.55), whiteSpace: 'nowrap'}}>{tier.en.toUpperCase()}</div>
                  ) : null}
                </div>
              </div>
              <div style={{position: 'absolute', left: T.label, top: 26, bottom: 26, width: 2, background: rgba(C.cream, 0.15)}} />
              {/* 卡片 */}
              {tier.items.map((it, k) => {
                const is = snap(`i:${it.id}`);
                if (is.vis < 0.001) return null;
                const pop = is.vis;
                return (
                  <div
                    key={it.id}
                    style={{
                      position: 'absolute',
                      left: T.label + 30 + k * (T.itemW + T.itemGap),
                      top: 28,
                      width: T.itemW,
                      height: T.h - 56,
                      borderRadius: 14,
                      background: `linear-gradient(180deg, ${C.cream} 0%, ${C.paper} 100%)`,
                      boxShadow: `0 ${10 + 14 * pop}px 26px rgba(0,0,0,0.38)`,
                      transform: `translateY(${(1 - pop) * -60}px) scale(${mix(0.85, 1, pop)})`,
                      opacity: pop,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '0 18px',
                      boxSizing: 'border-box',
                    }}
                  >
                    {it.icon ? <Icon name={it.icon} size={34} color={color === C.yellow ? C.ink : color} stroke={2.4} /> : null}
                    <div style={{minWidth: 0, position: 'relative'}}>
                      <div style={{fontFamily: F.display, fontSize: fitSize(it.zh, T.itemW - (it.icon ? 90 : 40), 36, 22), color: C.ink, whiteSpace: 'nowrap', opacity: it.strike ? 0.6 : 1}}>{tight(it.zh)}</div>
                      {it.sub ? <div style={{fontFamily: F.body, fontSize: 16, color: rgba(C.ink, 0.55), marginTop: 4, whiteSpace: 'nowrap'}}>{it.sub}</div> : null}
                      {it.strike ? <div style={{position: 'absolute', left: -4, right: -4, top: '42%', height: 4, background: C.red, borderRadius: 2, transform: 'rotate(-3deg)'}} /> : null}
                    </div>
                  </div>
                );
              })}
              {/* 压暗用遮罩而不是 opacity：opacity 会把厚度面压平 */}
              {s.dim > 0.01 ? <div style={{position: 'absolute', inset: -2, borderRadius: 18, background: `rgba(10,9,8,${0.62 * s.dim})`}} /> : null}
            </Place>
          );
        })}
        {links.length ? (
          <Place x={0} y={0} w={W} h={H} z={90}>
            <svg width={W} height={H} style={{overflow: 'visible'}}>
              {links.map((l, k) => {
                const s = snap(`l:${k}`);
                const a = itemPos[l.from];
                const b = itemPos[l.to];
                if (!a || !b || s.vis < 0.001) return null;
                const d = `M ${a.x} ${a.y} C ${a.x + 120} ${(a.y + b.y) / 2}, ${b.x - 120} ${(a.y + b.y) / 2}, ${b.x} ${b.y}`;
                const len = Math.hypot(b.x - a.x, b.y - a.y) * 1.3;
                return <path key={k} d={d} fill="none" stroke={C.yellow} strokeWidth={5} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - prog(t, s.shownAt, 0.7, E.inOut))} opacity={0.9} />;
              })}
            </svg>
          </Place>
        ) : null}
      </Stage3D>
      {title && titleP > 0 ? (
        <div style={{position: 'absolute', left: 64, top: 190, opacity: titleP, transform: `translateY(${(1 - titleP) * 16}px)`}}>
          <div style={{fontFamily: F.display, fontSize: 54, color: C.cream}}>{tight(title.zh)}</div>
          {title.en ? <div style={{marginTop: 8, fontFamily: F.body, fontWeight: 700, fontSize: 15, letterSpacing: '0.24em', color: rgba(C.cream, 0.55)}}>{title.en.toUpperCase()}</div> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
