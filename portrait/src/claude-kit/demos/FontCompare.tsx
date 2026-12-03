// 工具：CK52 花字字体对比（2026-10-20 作者：优设标题黑不适合字幕，试阿里巴巴普惠体 → 最后定了全部得意黑）。同一组版式上中下三种字体并排，取落定后的帧比。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F} from '../core/tokens';
import {useSec} from '../core/time';
import {CaptionFX, FxPiece, FxTheme, fx} from '../system/CaptionFX';

const B = {w: 960, h: 420};
const S = 3;
const SCENES: {name: string; make: (at: number) => FxPiece[]}[] = [
  {name: 'leadKey', make: (at) => fx.leadKey(B, {at, t2: at + 0.6, lead: '本来AI出来它是', key: '增效'})},
  {name: 'typeGrow', make: (at) => fx.typeGrow(B, {at, t2: at + 0.6, lead: '你的工资', key: '没有涨'})},
  {name: 'punct', make: (at) => fx.punct(B, {at, t2: at + 0.6, lead: '这个AI到底是', key: '什么东西', mark: '？'})},
  {name: 'settle', make: (at) => fx.settle(B, {at, t2: at + 0.7, key: '做老板', lead: '拿AI去', next: '唯一的路', nextAt: at + 1.3})},
  {name: 'nameplate bar', make: (at) => fx.nameplate(B, {at, t2: at + 0.6, style: 'bar', name: '老周', info: ['十二年钣喷技师', '手艺稳 交车快'], key: '漆面修复一次到位'})},
  {name: 'nameplate type', make: (at) => fx.nameplate(B, {at, t2: at + 0.9, style: 'type', name: '主播洗车', bullets: ['老店', '十年'], info: '精洗 · 打蜡 · 内饰'})},
  {name: 'stagger2', make: (at) => fx.stagger2(B, {at, t2: at + 0.9, top: '其他内容', bottom: '写在这里', key: '重点内容在这'})},
  {name: 'keyUnder', make: (at) => fx.keyUnder(B, {at, t2: at + 0.5, key: '字幕', sub: '不仅可以这么排'})},
];
const FONTS: {label: string; theme: Partial<FxTheme>}[] = [
  {label: '优设标题黑（10-20 前的默认）', theme: {font: 'display', weight: 400}},
  {label: '得意黑（现在默认）', theme: {font: 'smiley', weight: 400}},
  {label: '阿里巴巴普惠体 Heavy', theme: {font: 'puhui', weight: 900}},
];
export const FONTCMP_FRAMES = SCENES.length * S * 30;

export const FontCompare: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  const idx = Math.min(SCENES.length - 1, Math.floor(t / S));
  const pieces = SCENES[idx].make(idx * S + 0.1);
  return (
    <AbsoluteFill style={{background: C.stage}}>
      {FONTS.map((f, i) => {
        const y = 40 + i * 630;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: 60, top: y, width: 960, height: 560, borderRadius: 24, border: '1.5px solid rgba(255,248,239,0.12)', background: 'rgba(255,248,239,0.03)'}} />
            <div style={{position: 'absolute', left: 80, top: y + 14, fontFamily: F.body, fontWeight: 700, fontSize: 28, color: 'rgba(255,248,239,0.6)'}}>{`${f.label} · ${SCENES[idx].name}`}</div>
            <CaptionFX box={{x: 60, y: y + 90, w: B.w, h: B.h}} pieces={pieces} theme={f.theme} />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
