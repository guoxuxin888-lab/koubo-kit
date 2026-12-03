// CK14b 名次名牌（CK14 排行榜的竖版变体）——2026-11-29 从竖版不露脸参考片 4 条吸收（v1 / v2 / v4 每个项目出场都用，共 29 次；
// 只学动作和场合，颜色字体走品牌）。CK14 是整张榜单一名名揭晓；这个是“讲到第几名时，这一名单独出场”的名牌。
// 参考片实测（v1_gridzoom 8.6–9.9、v1_readme 11.5）：主图在上；“No.1 第一名”小签先弹出，名字逐字打出带下划线，
//   “本周 ★+4,472”一路滚到 +7,015（约 1 秒），最后刷出一条高亮短签（“Google Chrome 团队出品”）。
// 场合：“第 X 名是…一周涨了…”“第 X 个工具 / 门店 / 案例”——盘点、榜单里每一项第一次出场。
// 用法：
//   不露脸片：配 CK97 盘点母图（主图由母图放大得到，这里不传 img），或自己传 img 出主图（RUNDOWN_HERO 位置）；
//   真人片：不传 img，人物用 rankShots(items)（人物上移 lift，名牌在胸前到字幕上沿之间）或 'circle'（缩成右上圆头像）。
//   音效 rankSfx(items, fps)。
// 字：全部得意黑；名次和短签 64，名字最大 120、长了自动缩到 72（≤ 8 字），数字 96。名牌从 top（默认 830）往下约 410 高，到 1240，左右各留 90。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useVideoConfig} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, springAt, SPR, useSec} from '../core/time';
import {countText} from '../core/text';
import {fitSize} from '../core/materials';
import {useKitTheme} from '../core/kitTheme';
import {RUNDOWN_BELOW, RUNDOWN_HERO, rundownAvatarBox} from '../structure/RundownGrid';
import {liftShots} from '../system/SplitStage';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type RankPlateItem = {
  at: number;
  /** 收起（默认一直挂着，下一张出来时旧的同时淡掉） */
  until?: number;
  /** 名次：1 → “No.1 第一名” */
  rank: number;
  /** 名字，≤ 8 字 */
  name: string;
  /** 一行数字：label + 滚动的数 + 单位（数字要真实、有出处） */
  stat?: {label?: string; value: number; from?: number; unit?: string; decimals?: number; plus?: boolean};
  /** 一条高亮短签，≤ 10 字 */
  tag?: string;
  /** 主图（不配 CK97 时自己出）：放在 RUNDOWN_HERO，按原比例完整放进去，空处垫虚化 */
  img?: string;
  /** 主图一出来就在（不淡入、不缩放）：接在 CK97 盘点母图放大进入后面、是同一张图时用（2026-12-01 片表） */
  imgCut?: boolean;
};

const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const rankCn = (n: number) => (n <= 10 ? CN[n] : n < 20 ? '十' + CN[n - 10] : String(n));

/** 时间点（相对 at，秒）：名次弹出 → 名字打出 → 数字滚 → 短签刷出 */
const TM = {name: 0.12, stat: 0.4, statDur: 0.9, tag: 1.5, out: 0.3};

export const RankPlate: React.FC<{items: RankPlateItem[]; top?: number}> = ({items, top = RUNDOWN_BELOW}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const lt = useKitTheme().light;
  const fg = lt ? C.ink : C.cream;
  const accent = lt ? C.red : C.yellow;
  const sorted = [...items].sort((a, b) => a.at - b.at);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {sorted.map((it, k) => {
        const next = sorted[k + 1];
        const until = Math.min(it.until ?? Infinity, next ? next.at : Infinity);
        if (t < it.at || t >= until + TM.out) return null;
        const r = t - it.at;
        const outK = t >= until ? E.in(clamp01((t - until) / TM.out)) : 0;
        const pill = springAt(t, it.at, fps, SPR.bouncy);
        const nameW = clamp01((r - TM.name) / 0.35);
        const tagW = E.out(clamp01((r - TM.tag) / 0.32));
        const nameSize = fitSize(it.name, 900, 120, 72);
        const imgIn = it.imgCut ? 1 : E.out(clamp01(r / 0.3));
        return (
          <AbsoluteFill key={k} style={{opacity: 1 - outK, transform: `translateY(${outK * 40}px)`}}>
            {it.img ? (
              <div
                style={{
                  position: 'absolute',
                  left: RUNDOWN_HERO.x,
                  top: RUNDOWN_HERO.y,
                  width: RUNDOWN_HERO.w,
                  height: RUNDOWN_HERO.h,
                  borderRadius: 26,
                  overflow: 'hidden',
                  opacity: imgIn,
                  transform: `scale(${mix(0.94, 1, imgIn)})`,
                  background: lt ? C.paper : C.stage2,
                  boxShadow: lt ? '0 18px 40px rgba(20,20,20,0.16)' : '0 26px 60px rgba(0,0,0,0.5)',
                }}
              >
                <Img src={staticFile(it.img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(18px) brightness(0.55)', transform: 'scale(1.15)'}} />
                <Img src={staticFile(it.img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'}} />
              </div>
            ) : null}
            <div style={{position: 'absolute', left: 90, right: 90, top}}>
              {/* 名次 */}
              <div style={{display: 'flex', alignItems: 'center', gap: 22, height: 80}}>
                <div
                  style={{
                    padding: '0 22px',
                    height: 80,
                    lineHeight: '80px',
                    borderRadius: 14,
                    background: accent,
                    color: lt ? C.cream : C.ink,
                    fontFamily: F.smiley,
                    fontSize: 64,
                    transform: `scale(${mix(0.55, 1, pill)})`,
                    transformOrigin: '0% 50%',
                    opacity: clamp01(pill * 2.5),
                  }}
                >
                  No.{it.rank}
                </div>
                <div style={{fontFamily: F.smiley, fontSize: 64, color: rgba(fg, 0.85), opacity: E.out(clamp01((r - 0.08) / 0.25))}}>第{rankCn(it.rank)}名</div>
              </div>
              {/* 名字：从左往右写出来，下面一道下划线跟着长 */}
              <div style={{marginTop: 12, height: 128, display: 'flex', alignItems: 'center'}}>
                <div style={{position: 'relative', paddingBottom: 12}}>
                  <div
                    style={{
                      fontFamily: F.smiley,
                      fontSize: nameSize,
                      lineHeight: 1,
                      color: fg,
                      whiteSpace: 'nowrap',
                      clipPath: `inset(-20% ${(1 - E.out(nameW)) * 100}% -20% 0)`,
                      textShadow: lt ? 'none' : '0 4px 12px rgba(0,0,0,0.55)',
                    }}
                  >
                    {it.name}
                  </div>
                  <div style={{position: 'absolute', left: 0, bottom: 0, height: 6, borderRadius: 3, width: `${E.out(nameW) * 104}%`, background: rgba(accent, 0.9)}} />
                </div>
              </div>
              {/* 数字 */}
              {it.stat ? (
                <div style={{display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 14, height: 96, opacity: E.out(clamp01((r - TM.stat + 0.1) / 0.2))}}>
                  {it.stat.label ? <span style={{fontFamily: F.smiley, fontSize: 64, color: rgba(fg, 0.78)}}>{it.stat.label}</span> : null}
                  <span style={{fontFamily: F.smiley, fontSize: 96, lineHeight: 1, color: accent}}>
                    {it.stat.plus ? '+' : ''}
                    {countText(t, {to: it.stat.value, from: it.stat.from ?? 0, at: it.at + TM.stat, dur: TM.statDur, decimals: it.stat.decimals ?? 0})}
                  </span>
                  {it.stat.unit ? <span style={{fontFamily: F.smiley, fontSize: 64, color: accent}}>{it.stat.unit}</span> : null}
                </div>
              ) : null}
              {/* 短签：色块从左往右刷出 */}
              {it.tag ? (
                <div style={{marginTop: 18, height: 84, display: 'flex'}}>
                  <div
                    style={{
                      padding: '0 24px',
                      height: 84,
                      lineHeight: '84px',
                      borderRadius: 12,
                      background: lt ? C.ink : rgba(C.cream, 0.94),
                      color: lt ? C.cream : C.ink,
                      fontFamily: F.smiley,
                      fontSize: 64,
                      whiteSpace: 'nowrap',
                      borderLeft: `10px solid ${accent}`,
                      clipPath: `inset(0 ${(1 - tagW) * 100}% 0 0)`,
                    }}
                  >
                    {it.tag}
                  </div>
                </div>
              ) : null}
            </div>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物机位：lift = 名牌期间人物上移（真人片默认，名牌不压脸）；circle = 缩成右上圆头像（名牌带主图、或连着几张时） */
export const rankShots = (items: RankPlateItem[], mode: 'lift' | 'circle' = 'lift', o: {person?: 'tr' | 'tl'; zoom?: number} = {}): Shot[] => {
  const sorted = [...items].sort((a, b) => a.at - b.at);
  // 连续的名牌合成一段，中间不来回动
  const segs: {at: number; until: number}[] = [];
  sorted.forEach((it, k) => {
    const next = sorted[k + 1];
    const until = Math.min(it.until ?? Infinity, next ? next.at : Infinity);
    const last = segs[segs.length - 1];
    if (last && it.at - last.until < 0.6) last.until = until;
    else segs.push({at: it.at - 0.1, until});
  });
  if (mode === 'lift') return liftShots(segs.map((s) => ({at: s.at, until: Number.isFinite(s.until) ? s.until - 0.1 : Infinity})));
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const s of segs) {
    out.push({at: s.at, mode: 'circle', box: rundownAvatarBox(o.person ?? 'tr'), zoom: o.zoom ?? 2.2, dur: 0.9});
    if (Number.isFinite(s.until)) out.push({at: s.until, mode: 'full', dur: 0.9});
  }
  return out;
};

/** 音效：名次 pop → 数字滚时一串轻嘀嗒 → 落定叮 → 短签马克笔。1 秒内最多两声 */
export const rankSfx = (items: RankPlateItem[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  for (const it of items) {
    hits.push({at: f(it.at), name: 'pop', volume: 0.26});
    if (it.stat) hits.push({at: f(it.at + TM.stat), name: 'tick', volume: 0.14}, {at: f(it.at + TM.stat + TM.statDur), name: 'ding', volume: 0.24});
    if (it.tag) hits.push({at: f(it.at + TM.tag), name: 'marker', volume: 0.2});
  }
  return hits;
};
