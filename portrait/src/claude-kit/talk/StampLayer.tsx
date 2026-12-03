// CK05b 通用盖章（CK05 手持卡 stamp 的通用版）——2026-11-29 从竖版不露脸参考片 4 条吸收（出现 7 次：引语上盖“AI 腔”、
// 九宫格连盖“AI 味 ×”、折线上盖“破发”、产品清单盖“手动剪辑 ×0”；只学动作和场合，颜色字体走品牌）。
// CK05 的章只能盖在手持卡上；这一层能叠在任何画面上（卡片、截图、图表、母图格子、人物胸前）。
// 参考片实测（v1_stamp 151.0–151.6、v2_stamps 111.7–112.3、v3_chart 236–237）：先在要批的那句下面划一道红线，
//   章从大约 2 倍大砸下来、歪着落定；连盖时一格接一格，间隔约 0.1 秒。参考片频谱上看不出重击声，这里按本库规矩配 stampHit。
// 场合：下判断、贴标签、吐槽——“一看就是 AI 做的”“这种话就是 AI 腔”“不到一周就破发”“手动剪辑 ×0”“全是不好的口碑”。一条片子 1–2 次。
// 用法：<StampLayer marks={...} /> 叠在要盖的东西上面（坐标是整屏 1080×1920）；连盖用 stampCascade(框列表, 字, 起始秒)；音效 stampSfx(marks, fps)。
// 字：得意黑，默认 80（最小 64），≤ 5 字。
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, springAt, useSec} from '../core/time';
import {useKitTheme} from '../core/kitTheme';
import {combo} from '../core/sfx';
import type {SfxHit} from '../core/sfx';

export type StampTone = 'red' | 'accent' | 'ink';
export type StampMark = {
  at: number;
  text: string;
  /** 章中心（整屏坐标） */
  x: number;
  y: number;
  /** 收起（默认一直留着） */
  until?: number;
  /** 歪的角度，默认 -12° */
  rotate?: number;
  /** 字号，默认 80，最小 64 */
  size?: number;
  tone?: StampTone;
  /** 盖之前先在这句下面划一道红线（参考片引语卡的做法）；at 默认盖章前 0.35 秒，也可以对准口播说到这句的时候 */
  underline?: {x: number; y: number; w: number; at?: number};
};

const STAMP_SPRING = {damping: 11, stiffness: 210, mass: 0.7};
const LINE = 0.3; // 划线时长；线在 at - 0.35 开始

const toneOf = (tone: StampTone | undefined, lt: boolean) => (tone === 'accent' ? (lt ? C.red : C.yellow) : tone === 'ink' ? (lt ? C.ink : C.cream) : C.red);

export const StampLayer: React.FC<{marks: StampMark[]}> = ({marks}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const lt = useKitTheme().light;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {marks.map((m, k) => {
        const until = m.until ?? Infinity;
        if (t >= until + 0.25) return null;
        const out = t >= until ? 1 - E.in(clamp01((t - until) / 0.25)) : 1;
        const color = toneOf(m.tone, lt);
        const ul = m.underline;
        const ulStart = ul?.at ?? m.at - 0.35;
        const ulK = ul ? E.out(clamp01((t - ulStart) / LINE)) : 0;
        const p = springAt(t, m.at, fps, STAMP_SPRING, 1);
        const landed = t - m.at;
        // 落定后的冲击圈和一点点抖
        const ring = landed > 0.06 ? clamp01((landed - 0.06) / 0.28) : 0;
        const shake = landed > 0.06 && landed < 0.3 ? Math.sin(landed * 70) * 2.2 * (1 - (landed - 0.06) / 0.24) : 0;
        const size = Math.max(64, m.size ?? 80);
        const rot = (m.rotate ?? -12) + shake;
        return (
          <React.Fragment key={k}>
            {ul && t >= ulStart ? (
              <div style={{position: 'absolute', left: ul.x, top: ul.y - 4, width: ul.w * ulK, height: 8, borderRadius: 4, background: C.red, opacity: out, boxShadow: lt ? undefined : '0 2px 6px rgba(0,0,0,0.4)'}} />
            ) : null}
            {t >= m.at ? (
              <div style={{position: 'absolute', left: m.x, top: m.y, width: 0, height: 0, opacity: out}}>
                {ring > 0 && ring < 1 ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: size * 3.2,
                      height: size * 1.9,
                      borderRadius: 24,
                      border: `4px solid ${rgba(color, 0.7 * (1 - ring))}`,
                      transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${mix(0.85, 1.35, ring)})`,
                    }}
                  />
                ) : null}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${mix(2.3, 1, p)})`,
                    opacity: clamp01(p * 2.5),
                    padding: `${size * 0.14}px ${size * 0.32}px`,
                    border: `${Math.round(size * 0.08)}px solid ${color}`,
                    borderRadius: size * 0.2,
                    background: lt ? rgba('#FFFFFF', 0.88) : rgba(C.cream, 0.92),
                    boxShadow: `inset 0 0 0 ${Math.round(size * 0.05)}px ${rgba(lt ? '#FFFFFF' : C.cream, 0.92)}, inset 0 0 0 ${Math.round(size * 0.075)}px ${rgba(color, 0.85)}, 0 12px 30px rgba(0,0,0,${lt ? 0.18 : 0.4})`,
                    color,
                    fontFamily: F.smiley,
                    fontSize: size,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    letterSpacing: size * 0.04,
                  }}
                >
                  {m.text}
                </div>
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/** 连盖：在每个框的中心盖同一个字，一个接一个（默认间隔 0.12 秒，角度在 -14° 到 -6° 之间轮换） */
export const stampCascade = (
  boxes: {x: number; y: number; w: number; h: number}[],
  text: string,
  at: number,
  o: {gap?: number; size?: number; tone?: StampTone; until?: number} = {},
): StampMark[] =>
  boxes.map((b, i) => ({at: at + i * (o.gap ?? 0.12), text, x: b.x + b.w / 2, y: b.y + b.h / 2, size: o.size ?? 64, tone: o.tone, until: o.until, rotate: [-12, -7, -14, -9][i % 4]}));

/** 音效：单枚 = 划线 pen + 盖章 stampHit；连盖（间隔 < 0.4 秒的一串）只有第一下和最后一下出 stampHit，中间是轻 knock */
export const stampSfx = (marks: StampMark[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const list = [...marks].sort((a, b) => a.at - b.at);
  const hits: SfxHit[] = [];
  list.forEach((m, i) => {
    if (m.underline) hits.push({at: f(m.underline.at ?? m.at - 0.35), name: 'pen', volume: 0.26});
    const prev = list[i - 1];
    const next = list[i + 1];
    const inRun = (prev && m.at - prev.at < 0.4) || (next && next.at - m.at < 0.4);
    const edge = !prev || m.at - prev.at >= 0.4 || !next || next.at - m.at >= 0.4;
    if (!inRun || edge) hits.push(...combo('stampHit', f(m.at)));
    else hits.push({at: f(m.at), name: 'knock', volume: 0.22});
  });
  return hits;
};
