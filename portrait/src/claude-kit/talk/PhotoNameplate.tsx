// CK52 变体“人名条带照片”（2026-11-09 从“小Lin说”M04 亚朵 1:02、M09 韩国股市 5:28 吸收；颜色字体走品牌）。
// 讲到一个人（自己 / 老板 / 师傅 / 客户）时，胸前挂一块深色名牌：大名字 + 一行身份，右边一张这个人的小照片，照片头顶冒出名牌上沿。
// 实测（逐帧 b2/N1 N2 fN）：M04 切回人物镜头时名牌已经在胸前（61.90），挂约 3 秒；名牌约 500 宽，人物不上移；
//   M09 是全屏照片 + 底部讲台式名牌（金容范），名牌也是直接在。
// 作者 2026-11-09 定不硬切：名牌 0.2 秒从下往上浮进来（虚到实），照片晚 0.08 秒冒出来；出场 0.15 秒淡掉。
// 尺寸按 11-09 胸前小签规则：宽 ≤ 500、高 ≤ 200，人物不上移；名字 ≤ 4 个字（72 号），身份 ≤ 6 个字（64 号）。
// 场合：介绍说话的人自己、门店老板 / 技师 / 合作方、引用某个人的话之前。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

export type Nameplate = {
  at: number;
  until: number;
  name: string;
  title?: string;
  /** 照片（ICON / 抠像 / 头像图路径） */
  photo?: string;
  /** 中心 y，默认 1120 */
  y?: number;
};

export const PhotoNameplate: React.FC<{plates: Nameplate[]}> = ({plates}) => {
  const t = useSec();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {plates.map((p, i) => {
        if (t < p.at || t >= p.until + 0.15) return null;
        const k = E.out(clamp01((t - p.at) / 0.2));
        const pk = E.back(clamp01((t - p.at - 0.08) / 0.22));
        const out = t >= p.until ? E.out(clamp01((t - p.until) / 0.15)) : 0;
        const y = p.y ?? 1120;
        const H = 176;
        return (
          <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y - H / 2, display: 'flex', justifyContent: 'center', opacity: k * (1 - out), transform: `translateY(${(1 - k) * 40}px)`, filter: k < 1 ? `blur(${(1 - k) * 10}px)` : undefined}}>
            <div style={{position: 'relative', width: 500, height: H, boxSizing: 'border-box', padding: '22px 0 0 36px', borderRadius: 20, background: `linear-gradient(135deg, ${rgba('#2A2621', 0.9)}, ${rgba('#0E0D0B', 0.88)})`, border: `1.5px solid ${rgba('#FFFFFF', 0.24)}`, boxShadow: `inset 0 1.5px 0 ${rgba('#FFFFFF', 0.3)}, 0 16px 36px rgba(0,0,0,0.5)`}}>
              <div style={{width: 6, height: 70, background: C.yellow, position: 'absolute', left: 0, top: 30, borderRadius: 3}} />
              <div style={{fontFamily: F.smiley, fontSize: 72, lineHeight: 1, color: C.cream, letterSpacing: '0.06em', whiteSpace: 'nowrap'}}>{p.name}</div>
              {p.title ? <div style={{marginTop: 12, fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: rgba(C.cream, 0.7), whiteSpace: 'nowrap'}}>{p.title}</div> : null}
              {p.photo ? (
                <div style={{position: 'absolute', right: 18, bottom: 0, width: 150, height: 210, overflow: 'hidden', borderRadius: '0 0 18px 0', transform: `translateY(${(1 - pk) * 60}px)`, opacity: clamp01(pk * 2)}}>
                  <Img src={staticFile(p.photo)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 20%', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.4))', transform: `scale(${mix(1.1, 1, pk)})`}} />
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 名牌浮进来一层轻气声 + 照片冒出来一声 touch */
export const nameplateSfx = (plates: Nameplate[], fps: number): SfxHit[] =>
  plates.flatMap((p): SfxHit[] => [
    {at: Math.round(p.at * fps), name: 'whoosh-soft', volume: 0.12},
    ...(p.photo ? [{at: Math.round((p.at + 0.08) * fps), name: 'touch' as const, volume: 0.24}] : []),
  ]);
