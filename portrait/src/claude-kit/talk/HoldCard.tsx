// CK05 手持卡：一张玻璃卡像被拿在胸前，抛出一个关键词。
// 同一张卡可以连续翻面换词（items 依次生效），可以盖一个印章（stamp）。
// 竖版：默认胸前居中（宽 820），不压脸、不压字幕。
import React from 'react';
import {C, F, FRAME, W} from '../core/tokens';
import {E, mix, prog, rgba, springAt, SPR, useSec} from '../core/time';
import {Bi, Glass, Icon, IconName, Sheen, fitSize, ObjImg, ObjName} from '../core/materials';
import {useVideoConfig} from 'remotion';

export type HoldItem = {
  at: number;
  zh: string;
  en?: string;
  kicker?: string;
  icon?: IconName;
  /** 写实物件（优先于 icon）：物件探出卡片左上角 */
  object?: ObjName;
  accent?: string;
  /** 印章：盖在卡片右上角，比如“AI 味”“不对” */
  stamp?: {text: string; at: number; color?: string};
};

export const HoldCard: React.FC<{
  items: HoldItem[];
  until?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /** 压在视频上时用玻璃模糊 */
  over?: boolean;
}> = ({items, until = Infinity, x = (W - 820) / 2, y = FRAME.chest.y, w = 820, h = 260, over = true}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  if (!items.length || t < items[0].at) return null;
  const first = items[0].at;
  // 胸前主卡是全片最慢的进场（实测 0.45s 3D 转入），不按 PACE 提速
  const lift = springAt(t, first, fps, SPR.snappy, 1);
  const drop = prog(t, until, 0.45, E.in);
  if (drop >= 1) return null;
  // 当前是第几张：翻面在两张之间的 0.5 秒内完成
  let idx = 0;
  items.forEach((it, i) => {
    if (t >= it.at) idx = i;
  });
  const flipP = idx > 0 ? prog(t, items[idx].at, 0.55, E.inOut) : 1;
  const showIdx = flipP < 0.5 && idx > 0 ? idx - 1 : idx;
  const flipAngle = idx > 0 ? (flipP < 0.5 ? flipP * 180 : (flipP - 1) * 180) : 0;
  const it = items[showIdx];
  const accent = it.accent ?? C.yellow;
  const float = Math.sin((t - first) * 1.6) * 5;
  const rx = mix(38, 8, lift) + drop * 30;
  const ty = mix(160, 0, lift) + drop * 220 + float;
  const op = Math.min(1, lift * 1.4) * (1 - drop);
  const st = it.stamp;
  const stampP = st ? springAt(t, st.at, fps, SPR.bouncy) : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, perspective: 1400, opacity: op}}>
      <div
        style={{
          width: '100%',
          height: '100%',
          transformOrigin: '50% 100%',
          transform: `translateY(${ty}px) rotateX(${rx}deg) rotateY(${flipAngle - 6}deg) rotateZ(-2deg)`,
        }}
      >
        <Glass w={w} h={h} over={over} accent={accent} glow={0.55} pad={'30px 38px'}>
          <div style={{display: 'flex', alignItems: 'center', gap: 26, height: '100%'}}>
            {/* 物件和文字在卡里上下居中（2026-10-11 作者：探出上沿看着像没对齐） */}
            {it.object ? (
              <div style={{width: 150, height: 150, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <ObjImg name={it.object} h={146} maxW={140} />
              </div>
            ) : it.icon ? (
              <div
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 26,
                  flex: 'none',
                  background: `radial-gradient(circle at 30% 25%, ${rgba(accent, 0.55)}, ${rgba(accent, 0.12)} 70%)`,
                  border: `1.5px solid ${rgba(accent, 0.6)}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={it.icon} size={58} color={C.cream} stroke={2.4} />
              </div>
            ) : null}
            <div style={{minWidth: 0}}>
              {it.kicker ? (
                // 2026-10-19 作者：红色小字在深色卡上看不清 → 字号 22→30，红色强调换成提亮的珊瑚红
                <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30, color: accent === C.red ? '#FF9A88' : accent, letterSpacing: '0.1em', marginBottom: 10, textShadow: '0 1px 2px rgba(0,0,0,0.5)'}}>{it.kicker}</div>
              ) : null}
              <Bi zh={it.zh} en={it.en} size={fitSize(it.zh, w - 80 - (it.object ? 175 : it.icon ? 130 : 0), 72, 40)} />
            </div>
          </div>
          <Sheen p={prog(t, items[showIdx].at + 0.25, 0.9, E.inOut)} />
        </Glass>
        {st && stampP > 0.001 ? (
          <div
            style={{
              position: 'absolute',
              right: -26,
              top: -34,
              transform: `rotate(-14deg) scale(${mix(2.2, 1, stampP)})`,
              opacity: Math.min(1, stampP * 2),
              padding: '10px 22px',
              border: `5px solid ${st.color ?? C.red}`,
              borderRadius: 14,
              color: st.color ?? C.red,
              fontFamily: F.display,
              fontSize: 48,
              background: rgba(C.cream, 0.92),
              boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
              whiteSpace: 'nowrap',
            }}
          >
            {st.text}
          </div>
        ) : null}
      </div>
    </div>
  );
};
