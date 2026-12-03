// CK59 变体“照片人物挂标签”（2026-11-09 从“小Lin说”M08 迪士尼 4:58–5:32、M05 英特尔 5:18 吸收；颜色字体走品牌）。
// 一张有人的照片铺满屏，给照片里的人 / 东西一个个挂上小签：名字、身份、立场、数字；同一张照片隔一会儿再挂一个。
// 实测（逐帧 b2/P1 P2 fP）：签 4 帧（约 0.13 秒）从虚到实淡进来，签角上的小标（盟友一）晚 2 帧弹出（298.77–298.90）；
//   签贴在人胸前或肩旁，暗红玻璃底；群像里每个人旁边挂一个短词（出票 / 出内部视角 / 出打法），一个一个出；
//   照片本身很慢地推近，人物圆头像在角上。
// 作者 2026-11-09 定不硬切：人物 0.45 秒缩成角上头像（photoTagShots），照片在后面淡入；离开时反过来。
// 字：签上的词 64、角标 64，得意黑；每个签 ≤ 6 个字。
// 场合：门店团队照里点名谁负责什么、客户照片上标“老客 / 新客”、一张现场照里标出问题点所属的人。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F} from '../core/tokens';
import {E, PACE, clamp01, mix, rgba, useSec} from '../core/time';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type PhotoPin = {
  at: number;
  /** 指的那一点（画面坐标） */
  x: number;
  y: number;
  text: string;
  /** 签角上的小标（盟友一、跟不上） */
  badge?: string;
  /** 签放在点的左边还是右边（默认右） */
  side?: 'l' | 'r';
  tone?: 'red' | 'dark' | 'teal';
};
export const PHOTO_TRANS = 0.45;
export const photoAvatarBox = () => ({x: 50, y: 160, w: 220, h: 220});
const TONE = {red: C.red, dark: '#2A2621', teal: C.teal} as const;

export const PhotoTags: React.FC<{
  src: string;
  pins: PhotoPin[];
  windows: {at: number; until: number}[];
}> = ({src, pins, windows}) => {
  const t = useSec();
  const w = windows.find((x) => t >= x.at && t < x.until + PHOTO_TRANS);
  if (!w) return null;
  const inK = E.out(clamp01((t - w.at) / 0.3));
  const outK = t >= w.until ? E.in(clamp01((t - w.until) / PHOTO_TRANS)) : 0;
  const push = 1.04 + 0.05 * clamp01((t - w.at) / Math.max(1, w.until - w.at));
  return (
    <AbsoluteFill style={{background: C.stage, opacity: inK * (1 - outK), overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${push})`, filter: 'brightness(0.78) saturate(0.9)'}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 50%, transparent 45%, ${rgba('#000000', 0.55)} 100%)`}} />
      {pins.filter((p) => t >= p.at && p.at >= w.at && p.at < w.until).map((p, i) => {
        const k = E.out(clamp01((t - p.at) / 0.13));
        const bk = E.back(clamp01((t - p.at - 0.07) / 0.15));
        const right = (p.side ?? 'r') === 'r';
        const tone = TONE[p.tone ?? 'red'];
        return (
          <React.Fragment key={i}>
            {/* 点 + 一圈慢慢扩散的环 */}
            <div style={{position: 'absolute', left: p.x - 10, top: p.y - 10, width: 20, height: 20, borderRadius: '50%', background: C.cream, boxShadow: `0 0 0 4px ${rgba(tone, 0.8)}`, opacity: k}} />
            <div style={{position: 'absolute', left: p.x - 30, top: p.y - 30, width: 60, height: 60, borderRadius: '50%', border: `3px solid ${rgba(C.cream, 0.6 * (1 - ((t - p.at) % 1.2) / 1.2))}`, transform: `scale(${0.4 + 0.8 * (((t - p.at) % 1.2) / 1.2)})`, opacity: k}} />
            {/* 一小段引线 */}
            <div style={{position: 'absolute', left: right ? p.x + 10 : p.x - 50, top: p.y - 1, width: 40, height: 3, background: rgba(C.cream, 0.8), opacity: k}} />
            <div style={{position: 'absolute', top: p.y - 64, ...(right ? {left: p.x + 50} : {right: 1080 - p.x + 50}), opacity: k, filter: k < 1 ? `blur(${(1 - k) * 10}px)` : undefined, transform: `scale(${mix(1.06, 1, k)})`, transformOrigin: right ? '0% 50%' : '100% 50%'}}>
              <div style={{position: 'relative', padding: '16px 34px', borderRadius: 16, background: `linear-gradient(135deg, ${rgba(tone, 0.88)}, ${rgba('#0E0D0B', 0.82)})`, border: `1.5px solid ${rgba('#FFFFFF', 0.28)}`, boxShadow: `inset 0 1.5px 0 ${rgba('#FFFFFF', 0.3)}, 0 12px 30px rgba(0,0,0,0.5)`, fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: C.cream, whiteSpace: 'nowrap'}}>
                {p.text}
                {p.badge ? (
                  <div style={{position: 'absolute', right: -18, top: -52, padding: '6px 16px', borderRadius: 10, background: C.yellow, color: C.ink, fontSize: 64, lineHeight: 1, transform: `scale(${bk})`, transformOrigin: '50% 100%', boxShadow: '0 6px 14px rgba(0,0,0,0.4)'}}>{p.badge}</div>
                ) : null}
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物镜头：进照片时 0.45 秒缩成左上头像，离开时放大回满屏 */
export const photoTagShots = (windows: {at: number; until: number}[], zoom = 2.2): Shot[] => {
  const md = PHOTO_TRANS / PACE;
  const out: Shot[] = [{at: 0, mode: 'full', dur: 0.001}];
  for (const w of windows) {
    out.push({at: w.at, mode: 'circle', box: photoAvatarBox(), zoom, dur: w.at > 0 ? md : 0.001});
    if (Number.isFinite(w.until)) out.push({at: w.until, mode: 'full', dur: md});
  }
  return out;
};

/** 出场一层气声；每个签一下轻 pop，角标晚 2 帧一声 touch */
export const photoTagSfx = (pins: PhotoPin[], windows: {at: number; until: number}[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  for (const w of windows) {
    // 进场不加气声：每个签自己有 pop，进场时人声常在最响处，再叠会顶到 0 dB（11-09 实测）
    if (Number.isFinite(w.until)) hits.push({at: f(w.until), name: 'whoosh-soft', volume: 0.18});
  }
  pins.forEach((p, i) => {
    hits.push({at: f(p.at), name: i % 2 ? 'toy-pop' : 'pop', volume: 0.24});
    if (p.badge) hits.push({at: f(p.at) + 2, name: 'touch', volume: 0.22});
  });
  return hits;
};
