// CK07 占位揭晓：先摆出几张“?”空槽，讲到哪个翻开哪个（顺序可乱），翻开的保留。
// cue 约定：show = 空槽出现；mark = 翻开；focus = 发光聚焦。
import React from 'react';
import {C, F, W} from '../core/tokens';
import {E, mix, prog, rgba, useSec} from '../core/time';
import {Cue, useCues} from '../core/cues';
import {Bi, Icon, IconName, noiseLayer, fitSize, MetalCard, ObjImg, ObjName} from '../core/materials';

export type Slot = {id: string; kicker?: string; zh: string; en?: string; icon?: IconName; desc?: string; accent?: string; /** 写实物件：背面显示它的剪影，正面显示实物（金属卡样式） */ object?: ObjName};

const Face: React.FC<{children: React.ReactNode; back?: boolean; border: string; bg: string; glow: string}> = ({children, back, border, bg, glow}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      borderRadius: 22,
      background: bg,
      border,
      boxShadow: `0 26px 60px rgba(0,0,0,0.45)${glow}`,
      backfaceVisibility: 'hidden',
      transform: back ? 'rotateY(180deg)' : undefined,
      overflow: 'hidden',
    }}
  >
    <div style={noiseLayer(0.08)} />
    {children}
  </div>
);

export const MysterySlots: React.FC<{
  slots: Slot[];
  cues: Cue[];
  title?: {zh: string; en?: string; at: number};
  layout?: 'row' | 'column';
  x?: number;
  y?: number;
  slotW?: number;
  slotH?: number;
  gap?: number;
  until?: number;
}> = ({slots, cues, title, layout = 'row', x: xIn, y = 980, slotW = 290, slotH = 340, gap = 26, until = Infinity}) => {
  // 竖版：不给 x 时整排水平居中
  const x = xIn ?? (layout === 'row' ? (W - (slots.length * slotW + (slots.length - 1) * gap)) / 2 : (W - slotW) / 2);
  const t = useSec();
  const snap = useCues(
    cues,
    slots.map((s) => s.id),
  );
  const out = prog(t, until, 0.4, E.in);
  if (out >= 1) return null;
  const titleP = title ? prog(t, title.at, 0.5) : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: 1 - out}}>
      {title && titleP > 0 ? (
        <div style={{position: 'absolute', left: 0, top: -120, width: 'max-content', whiteSpace: 'nowrap', opacity: titleP, transform: `translateY(${(1 - titleP) * 20}px)`}}>
          <Bi zh={title.zh} en={title.en} size={58} />
        </div>
      ) : null}
      {slots.map((s, i) => {
        const sn = snap(s.id);
        if (sn.vis < 0.001) return null;
        const accent = s.accent ?? C.yellow;
        const flip = prog(t, sn.markedAt, 0.7, E.inOut);
        const px = layout === 'row' ? i * (slotW + gap) : 0;
        const py = layout === 'row' ? 0 : i * (slotH + gap);
        const lift = sn.foc * 14;
        const glow = sn.foc > 0.01 ? `, 0 0 ${50 * sn.foc}px ${rgba(accent, 0.5 * sn.foc)}` : '';
        return (
          <div
            key={s.id}
            style={{
              position: 'absolute',
              left: px,
              top: py - lift,
              width: slotW,
              height: slotH,
              perspective: 1300,
              opacity: sn.vis * (1 - 0.55 * sn.dim),
              transform: `translateY(${(1 - sn.vis) * 40}px) scale(${mix(0.9, 1, sn.vis) + 0.04 * sn.foc})`,
            }}
          >
            {s.object ? (
              // 金属卡版：背面 = 物件剪影 + 问号，正面 = 实物；聚焦时整张卡变金
              <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${flip * 180}deg)`}}>
                <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden'}}>
                  <MetalCard w={slotW} h={slotH}>
                    <div style={{position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 18, letterSpacing: '0.18em', color: rgba(C.cream, 0.55)}}>{s.kicker ?? `选项 ${i + 1}`}</div>
                    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                      <ObjImg name={s.object} h={slotH * 0.42} maxW={slotW * 0.68} silhouette={1} />
                      <div style={{position: 'absolute', fontFamily: F.display, fontSize: slotH * 0.3, color: rgba(C.cream, 0.92), textShadow: '0 6px 20px rgba(0,0,0,0.7)'}}>?</div>
                    </div>
                  </MetalCard>
                </div>
                <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)'}}>
                  <MetalCard w={slotW} h={slotH} active={sn.foc}>
                    <div style={{position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 18, letterSpacing: '0.18em', color: sn.foc > 0.5 ? rgba(C.ink, 0.6) : rgba(C.cream, 0.55)}}>{s.kicker ?? `选项 ${i + 1}`}</div>
                    <div style={{position: 'absolute', left: 0, right: 0, top: 60, display: 'flex', justifyContent: 'center'}}>
                      <ObjImg name={s.object} h={slotH * 0.4} maxW={slotW * 0.68} />
                    </div>
                    <div style={{position: 'absolute', left: 16, right: 16, bottom: 22, textAlign: 'center'}}>
                      <div style={{fontFamily: F.display, fontSize: fitSize(s.zh, slotW - 40, 46, 26), color: sn.foc > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{s.zh}</div>
                      {s.desc ? <div style={{marginTop: 6, fontFamily: F.body, fontSize: 19, color: sn.foc > 0.5 ? rgba(C.ink, 0.65) : rgba(C.cream, 0.6)}}>{s.desc}</div> : null}
                    </div>
                  </MetalCard>
                </div>
              </div>
            ) : (
            <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${flip * 180}deg)`}}>
              {/* 背面：问号空槽 */}
              <Face border={`2.5px dashed ${rgba(C.cream, 0.3)}`} bg="linear-gradient(160deg, rgba(36,32,28,0.92), rgba(16,14,12,0.95))" glow={glow}>
                <div style={{position: 'absolute', left: 22, top: 18, fontFamily: F.body, fontWeight: 800, fontSize: 20, letterSpacing: '0.14em', color: rgba(C.cream, 0.5)}}>
                  {s.kicker ?? `0${i + 1}`}
                </div>
                <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <div style={{position: 'absolute', opacity: 0.1}}>
                    <Icon name="user" size={slotW * 0.8} stroke={1.2} />
                  </div>
                  <div style={{fontFamily: F.display, fontSize: slotH * 0.38, color: rgba(C.cream, 0.82), textShadow: `0 0 40px ${rgba(C.yellow, 0.25)}`}}>?</div>
                </div>
              </Face>
              {/* 正面：揭晓内容 */}
              <Face back border={`1.5px solid ${rgba(accent, 0.55)}`} bg={`linear-gradient(165deg, ${rgba(accent, 0.28)} 0%, rgba(30,27,23,0.97) 42%, rgba(16,14,12,0.98) 100%)`} glow={glow}>
                <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: 6, background: accent}} />
                <div style={{position: 'absolute', inset: 0, padding: '26px 24px', display: 'flex', flexDirection: 'column'}}>
                  <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 20, letterSpacing: '0.14em', color: accent}}>{s.kicker ?? `0${i + 1}`}</div>
                  {s.icon ? (
                    <div style={{marginTop: 22, width: 76, height: 76, borderRadius: 20, background: rgba(accent, 0.18), border: `1.5px solid ${rgba(accent, 0.5)}`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                      <Icon name={s.icon} size={44} color={C.cream} />
                    </div>
                  ) : null}
                  <div style={{marginTop: 'auto'}}>
                    <Bi zh={s.zh} en={s.en} size={fitSize(s.zh, slotW - 52, 56, 30)} />
                    {s.desc ? <div style={{marginTop: 14, fontFamily: F.body, fontSize: 22, lineHeight: 1.45, color: rgba(C.cream, 0.72)}}>{s.desc}</div> : null}
                  </div>
                </div>
              </Face>
            </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
