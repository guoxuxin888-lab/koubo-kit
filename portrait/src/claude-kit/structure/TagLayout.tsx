// CK54 词签 / 物件排法（2026-10-20 从参考片第二批 08 / 04 / 09 吸收：列举 2–4 项时，词签和物件跟人物怎么摆、怎么一个个进来；颜色字体不学）。
// 一份 items，选 8 种排法之一；每项跟着口播逐个出（ats 对准说到它的那一下），讲到哪个哪个亮，前面的保持。
//   column  左侧词签列：人物缩到右上圆框（Presenter circle tr），词签从左依次飞入竖排              音效 whoosh-soft
//   stairs  斜阶梯图卡：人物放右下（CK53 lowRight），“图 + 大字 + 英文小字”卡从左上沿对角线落下    音效 whoosh-fast
//   stack   上卡下人：人物在下半（CK53 top 的人物位），图卡从顶上一张张压下叠放                     音效 land
//   zigzag  身上交错：词签在人物身上左右交替出现，底下一条强调色条从左擦出                          音效 click2
//   row     物件横排：顶部圆头像（CK53 center 换成上方），物件从右滑进排成一行，名字从下面升起        音效 pop
//   tray    胸前托盘：人物胸前一块半透明虚线托盘，物件逐个放进去                                     音效 pop
//   icons   圆图标列：人物放右下，左上一列圆图标 + 名称 + 英文小字                                    音效 click
//   orbit   三角式：人物居中，三个圆图标绕着人物出现                                                 音效 pop
// 场合：口播在列举并列的 2–4 样东西（三个原因、三种服务、三样配件）。只放名字，不放解释句。
import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import {OBJ, ObjName} from '../core/materials';
import type {KitSfxName, SfxHit} from '../core/sfx';
import {useKitTheme} from '../core/kitTheme';

export type TagItem = {text: string; en?: string; obj?: ObjName; img?: string};
export type TagArrange = 'column' | 'stairs' | 'stack' | 'zigzag' | 'row' | 'tray' | 'icons' | 'orbit';

const SFX: Record<TagArrange, KitSfxName> = {column: 'whoosh-soft', stairs: 'whoosh-fast', stack: 'land', zigzag: 'click2', row: 'pop', tray: 'pop', icons: 'click', orbit: 'pop'};
const ats = (n: number, at: number, gap: number, given?: number[]) => Array.from({length: n}, (_, i) => given?.[i] ?? at + i * gap);
/** 每项出现一个声（stack 的“落下”声对准落地） */
export const tagSfx = (o: {items: TagItem[]; arrange: TagArrange; at: number; gap?: number; ats?: number[]}, fps: number): SfxHit[] =>
  ats(o.items.length, o.at, o.gap ?? 0.6, o.ats).map((s) => ({at: Math.round((s + (o.arrange === 'stack' ? 0.32 : 0)) * fps), name: SFX[o.arrange]}));

const shadow = '0 18px 40px rgba(0,0,0,0.45)';
const txtSh = '0 4px 14px rgba(0,0,0,0.7)';
const Thumb: React.FC<{it: TagItem; h: number}> = ({it, h}) =>
  it.obj ? (
    <Img src={staticFile(OBJ[it.obj])} style={{height: h, width: 'auto', filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.5))'}} />
  ) : it.img ? (
    <Img src={staticFile(it.img)} style={{height: h, width: h, objectFit: 'cover', borderRadius: h * 0.12}} />
  ) : null;

export const TagLayout: React.FC<{items: TagItem[]; arrange: TagArrange; at: number; gap?: number; ats?: number[]; until?: number; accent?: string}> = ({items, arrange, at, gap = 0.6, ats: given, until, accent = C.yellow}) => {
  const t = useSec();
  // 亮色（2026-11-23，先接片表用的 column）：白底卡 + 品牌红虚线框 + 墨黑字 + 软投影
  const lt = useKitTheme().light;
  const list = items.slice(0, 4);
  const A = ats(list.length, at, gap, given);
  const out = until !== undefined ? E.in(clamp01((t - until) / 0.35)) : 0;
  if (t < at - 0.4 || out >= 1) return null;
  const k = (i: number, d = 0.45) => clamp01((t - A[i]) / d);
  const nodes = list.map((it, i) => {
    const p = k(i);
    if (p <= 0) return null;
    const e = E.out(p);
    switch (arrange) {
      case 'column': {
        const blur = (1 - e) * 14;
        return (
          <div key={i} style={{position: 'absolute', left: 60, top: 420 + i * 200, transform: `translateX(${(1 - e) * -420}px)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: Math.min(1, p * 3)}}>
            <div style={{padding: '18px 34px', borderRadius: 18, border: lt ? `3px dashed ${rgba(C.red, 0.6)}` : `3px dashed ${rgba(C.cream, 0.75)}`, background: lt ? '#FFFFFF' : 'rgba(20,18,16,0.62)', boxShadow: lt ? '0 14px 32px rgba(20,20,20,0.14)' : shadow, display: 'flex', alignItems: 'center', gap: 18}}>
              {it.obj ? <Thumb it={it} h={96} /> : null}
              <span style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 84, color: lt ? C.ink : accent, textShadow: lt ? 'none' : txtSh, whiteSpace: 'nowrap'}}>{it.text}</span>
            </div>
          </div>
        );
      }
      case 'stairs':
      case 'stack': {
        const stairs = arrange === 'stairs';
        const w = stairs ? 560 : 900;
        const h = stairs ? 260 : 290;
        const x = stairs ? 50 + i * 150 : (W - w) / 2;
        const y = stairs ? 260 + i * 300 : 200 + i * 320;
        const drop = stairs ? `translate(${(1 - e) * -260}px, ${(1 - e) * -200}px)` : `translateY(${(1 - E.out(clamp01((t - A[i]) / 0.32))) * -600}px)`;
        const blur = stairs ? (1 - e) * 16 : 0;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 24, overflow: 'hidden', transform: `${drop} rotate(${stairs ? -3 : 0}deg)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: Math.min(1, p * 3), boxShadow: shadow, border: `2px solid ${rgba(C.cream, 0.5)}`, background: C.stage}}>
            {it.img ? <Img src={staticFile(it.img)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /> : null}
            {it.obj ? <div style={{position: 'absolute', right: 20, top: 0, bottom: 0, display: 'flex', alignItems: 'center'}}><Thumb it={it} h={h * 0.82} /></div> : null}
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(10,9,8,0.82) 0%, rgba(10,9,8,0.35) 70%, rgba(10,9,8,0.1) 100%)'}} />
            <div style={{position: 'absolute', left: 40, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
              <span style={{fontFamily: F.smiley, fontWeight: 400, fontSize: stairs ? 104 : 116, color: C.cream, textShadow: txtSh, lineHeight: 1.05, whiteSpace: 'nowrap'}}>{it.text}</span>
              {it.en ? <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 28, letterSpacing: 4, color: rgba(C.cream, 0.7), marginTop: 6}}>{it.en}</span> : null}
            </div>
          </div>
        );
      }
      case 'zigzag': {
        const left = i % 2 === 0;
        const bar = E.inOut(clamp01((t - A[i] - 0.12) / 0.4));
        return (
          <div key={i} style={{position: 'absolute', left: left ? 90 : undefined, right: left ? undefined : 90, top: 760 + i * 190, opacity: Math.min(1, p * 2.5), transform: `translateY(${(1 - e) * 30}px)`}}>
            <div style={{position: 'relative', padding: '10px 30px'}}>
              <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 14, background: 'rgba(20,18,16,0.62)'}} />
              <div style={{position: 'absolute', left: 0, bottom: 8, height: 16, width: '100%', background: accent, transformOrigin: left ? '0% 50%' : '100% 50%', transform: `scaleX(${bar})`, borderRadius: 4, opacity: 0.9}} />
              <span style={{position: 'relative', fontFamily: F.smiley, fontWeight: 400, fontSize: 84, color: C.cream, textShadow: txtSh, whiteSpace: 'nowrap'}}>{it.text}</span>
            </div>
          </div>
        );
      }
      case 'row':
      case 'tray': {
        const tray = arrange === 'tray';
        const n = list.length;
        const cw = tray ? 880 / n : 960 / n;
        const x = (tray ? 100 : 60) + i * cw;
        const y = tray ? 1190 : 1150;
        const lab = E.out(clamp01((t - A[i] - 0.18) / 0.35));
        const enter = tray ? `translateY(${(1 - E.out(p)) * -80}px) scale(${0.6 + 0.4 * Math.min(1, E.out(p) * 1.15)})` : `translateX(${(1 - e) * 320}px)`;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: cw, height: 330, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, p * 3)}}>
            <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 68, color: accent, textShadow: txtSh, whiteSpace: 'nowrap', opacity: lab, transform: `translateY(${(1 - lab) * 24}px)`}}>{it.text}</div>
            <div style={{marginTop: 12, height: 220, display: 'flex', alignItems: 'center', transform: enter}}>
              <Thumb it={it} h={200} />
            </div>
          </div>
        );
      }
      case 'icons': {
        return (
          <div key={i} style={{position: 'absolute', left: 50, top: 240 + i * 230, display: 'flex', alignItems: 'center', gap: 26, transform: `translateX(${(1 - e) * -260}px)`, opacity: Math.min(1, p * 3)}}>
            <div style={{width: 190, height: 190, borderRadius: 95, background: rgba(C.cream, 0.92), border: `5px solid ${accent}`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: shadow}}>
              <Thumb it={it} h={it.img ? 190 : 150} />
            </div>
            <div style={{display: 'flex', flexDirection: 'column'}}>
              <span style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 84, color: C.cream, textShadow: txtSh, whiteSpace: 'nowrap'}}>{it.text}</span>
              {it.en ? <span style={{fontFamily: F.body, fontWeight: 800, fontSize: 28, letterSpacing: 3, color: rgba(C.cream, 0.7)}}>{it.en}</span> : null}
            </div>
          </div>
        );
      }
      default: {
        // orbit：人物居中（脸约在 y 720），三个圆图标落在左上 / 右上 / 下方
        const P = [
          [80, 420],
          [740, 420],
          [410, 1220],
          [80, 1160],
        ];
        const s = 0.4 + 0.6 * (1 - Math.pow(1 - p, 3)) + Math.sin(p * Math.PI) * 0.08;
        return (
          <div key={i} style={{position: 'absolute', left: P[i][0], top: P[i][1], width: 260, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${s})`, opacity: Math.min(1, p * 3)}}>
            <div style={{width: 230, height: 230, borderRadius: 115, background: rgba(C.cream, 0.92), border: `5px solid ${accent}`, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: shadow}}>
              <Thumb it={it} h={it.img ? 230 : 180} />
            </div>
            <span style={{marginTop: 10, fontFamily: F.smiley, fontWeight: 400, fontSize: 72, color: C.cream, textShadow: txtSh, whiteSpace: 'nowrap'}}>{it.text}</span>
          </div>
        );
      }
    }
  });
  const trayK = arrange === 'tray' ? E.out(clamp01((t - at + 0.35) / 0.35)) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: 1 - out}}>
      {trayK > 0 ? <div style={{position: 'absolute', left: 70, top: 1150, width: 940, height: 400, borderRadius: 28, border: `3px dashed ${rgba(C.cream, 0.7)}`, background: 'rgba(20,18,16,0.5)', opacity: trayK, transform: `scale(${0.94 + 0.06 * trayK})`}} /> : null}
      {nodes}
    </AbsoluteFill>
  );
};
