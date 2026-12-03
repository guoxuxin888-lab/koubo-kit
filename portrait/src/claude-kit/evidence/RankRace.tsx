// CK45 柱状赛跑（2026-10-18 拆《Agent + Remotion》参考片 0:19–0:22）
// 几个对象按某个数排成横条，时间一档一档往前走：右下角的期数跳，条子跟着长短变化，名次变了就平滑换位；焦点对象一直是黄色。
// 用在：门店月度单量变化、各渠道贡献此消彼长、谁从第几名爬到第一。数据全部由调用方给，source 必须写清出处。
// 时间单位：秒（相对所在 Sequence）。每一档的过渡时长 per 不乘 PACE（要看清在变）。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, W} from '../core/tokens';
import {clamp01, E, mix, prog, rgba, useSec} from '../core/time';
import {Bi} from '../core/materials';

export type RaceEntity = {id: string; name: string; color?: string; /** 小图标（public 路径） */ icon?: string};
export type RacePeriod = {label: string; values: Record<string, number>};

export type RankRaceProps = {
  entities: RaceEntity[];
  periods: RacePeriod[];
  at?: number;
  /** 每一档过渡多久（秒） */
  per?: number;
  /** 每一档停多久再往下走（秒） */
  hold?: number;
  /** 最多显示几名 */
  top?: number;
  unit?: string;
  decimals?: number;
  focus?: string;
  title?: string;
  sub?: string;
  source?: string;
};

export const RankRace: React.FC<RankRaceProps> = ({entities, periods, at = 0.4, per = 1.1, hold = 0.5, top, unit = '', decimals = 0, focus, title, sub, source}) => {
  const t = useSec();
  const N = Math.min(top ?? entities.length, entities.length);
  const step = per + hold;
  const u = Math.max(0, (t - at) / step);
  const k = Math.min(periods.length - 1, Math.floor(u));
  const k2 = Math.min(periods.length - 1, k + 1);
  const f = k === k2 ? 0 : E.inOut(clamp01(((t - at) - k * step - hold) / per));
  const val = (id: string, i: number) => periods[i].values[id] ?? 0;
  const rankAt = (i: number) => {
    const order = [...entities].sort((a, b) => val(b.id, i) - val(a.id, i) || entities.indexOf(a) - entities.indexOf(b)).map((e) => e.id);
    return (id: string) => order.indexOf(id);
  };
  const ra = rankAt(k);
  const rb = rankAt(k2);
  const cur = entities.map((e) => ({e, v: mix(val(e.id, k), val(e.id, k2), f), r: mix(ra(e.id), rb(e.id), f)}));
  const max = Math.max(...cur.map((c) => c.v), 1e-6) * 1.08;

  // 竖版：名称列 x 70–340，条从 360 开始，右边给数值留 190
  const top0 = 420;
  const areaH = 760;
  const rowH = Math.min(92, areaH / N);
  const barH = rowH * 0.66;
  const left = 360;
  const right = W - 190;
  const enter = prog(t, 0, 0.8);
  const fmt = (v: number) => v.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const labelP = k === k2 ? 0 : f;

  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 70% 30%, ${C.stage2} 0%, ${C.stage} 70%)`}}>
      {title ? (
        <div style={{position: 'absolute', left: 70, top: 190, opacity: enter}}>
          <Bi zh={title} en={sub} size={56} />
        </div>
      ) : null}
      {/* 网格竖线 */}
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <div key={g} style={{position: 'absolute', left: left + (right - left) * g, top: top0 - 20, height: areaH + 30, width: 1, background: C.line}} />
      ))}
      {cur.map(({e, v, r}, i) => {
        if (r > N - 0.01 + 0.6) return null;
        const y = top0 + r * rowH;
        const on = focus === e.id;
        const color = on ? C.yellow : e.color ?? C.cream;
        const len = ((right - left) * v) / max;
        const fadeTail = clamp01(N - r + 0.4);
        const ent = prog(t, 0.15 + i * 0.05, 0.6);
        return (
          <div key={e.id} style={{position: 'absolute', left: 0, top: y, height: rowH, width: W, opacity: fadeTail * ent}}>
            <div style={{position: 'absolute', left: 70, top: 0, height: rowH, display: 'flex', alignItems: 'center', gap: 14, width: left - 90}}>
              <div style={{fontFamily: F.mono, fontSize: 22, color: rgba(C.cream, 0.5), width: 32}}>{Math.round(r) + 1}</div>
              {e.icon ? <Img src={staticFile(e.icon)} style={{width: 44, height: 44, objectFit: 'contain'}} /> : null}
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 28, color: on ? C.yellow : C.cream, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{e.name}</div>
            </div>
            <div
              style={{
                position: 'absolute',
                left,
                top: (rowH - barH) / 2,
                width: len * ent,
                height: barH,
                borderRadius: 8,
                background: on ? `linear-gradient(90deg, ${rgba(C.yellow, 0.85)}, ${C.yellow})` : `linear-gradient(90deg, ${rgba(color, 0.18)}, ${rgba(color, 0.62)})`,
                boxShadow: on ? `0 0 30px ${rgba(C.yellow, 0.35)}` : undefined,
              }}
            />
            <div style={{position: 'absolute', left: left + len * ent + 16, top: 0, height: rowH, display: 'flex', alignItems: 'center', fontFamily: F.display, fontSize: 32, color: on ? C.yellow : C.cream}}>
              {fmt(v)}
              {unit ? <span style={{fontFamily: F.body, fontSize: 20, marginLeft: 6, opacity: 0.6}}>{unit}</span> : null}
            </div>
          </div>
        );
      })}
      {/* 期数 */}
      <div style={{position: 'absolute', right: 70, top: 1220, textAlign: 'right', fontFamily: F.display, fontSize: 96, color: rgba(C.cream, 0.9), opacity: enter}}>
        <div style={{position: 'relative', height: 110, minWidth: 600}}>
          <div style={{position: 'absolute', right: 0, bottom: 0, opacity: 1 - labelP, transform: `translateY(${-30 * labelP}px)`, whiteSpace: 'nowrap'}}>{periods[k].label}</div>
          {k !== k2 ? <div style={{position: 'absolute', right: 0, bottom: 0, opacity: labelP, transform: `translateY(${30 * (1 - labelP)}px)`, whiteSpace: 'nowrap'}}>{periods[k2].label}</div> : null}
        </div>
      </div>
      {source ? <div style={{position: 'absolute', left: 70, right: 70, top: 1370, fontFamily: F.body, fontSize: 22, color: rgba(C.cream, 0.45)}}>{source}</div> : null}
    </AbsoluteFill>
  );
};

/** 每一档开始变化的时刻（音效 tick 对位用） */
export const raceSteps = (periods: number, at = 0.4, per = 1.1, hold = 0.5) => Array.from({length: Math.max(0, periods - 1)}, (_, i) => at + i * (per + hold) + hold);
