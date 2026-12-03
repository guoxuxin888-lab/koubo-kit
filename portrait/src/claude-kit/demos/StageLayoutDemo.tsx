// CK53 演示：同一段口播依次走 9 个人物 × 画面版式（画面用即梦生成的汽后场景图，演示用；成片要换真实素材）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useBrandFonts} from '../core/captions';
import {C, F} from '../core/tokens';
import {E, clamp01, useSec} from '../core/time';
import {STAGE_CAPTION_Y, StageLayout, StagePreset, StageStep} from '../system/StageLayout';
import {DemoLabel} from './DemoLabel';

const S = 2.6;
const SC = (n: string) => ({src: `claude-kit/objects-auto/scenes/${n}.jpg`});
const STEPS: (StageStep & {name: string; when: string})[] = [
  {at: 0, layout: 'full', name: '人物满屏', when: '只是在说话、没东西要看'},
  {at: S, layout: 'top', media: SC('D01-wash-bay'), name: '上画面 · 下人物', when: '人和画面一样重要；字幕放接缝'},
  {at: S * 2, layout: 'bottom', media: SC('D03-shop-front'), name: '上人物 · 下画面', when: '讲依据、看图说话'},
  {at: S * 3, layout: 'mediaMain', media: SC('D06-workshop-lift'), name: '画面为主 · 人物小卡', when: '画面信息量大，人只是讲解'},
  {at: S * 4, layout: 'personMain', media: SC('D02-detail-hands'), name: '人物为主 · 画面小卡', when: '观点为主，画面只是佐证'},
  {at: S * 5, layout: 'center', media: SC('D07-shop-night'), arcTop: '口播质感', arc: '立马提升', name: '人物居中 · 背景虚化', when: '金句、开场钩子'},
  {at: S * 6, layout: 'corner', media: SC('D09-tint-install'), title: '贴膜三步', name: '人物边角 · 标题大字', when: '讲解一个画面 / 流程，标题要一直在'},
  {at: S * 7, layout: 'lowRight', media: {src: 'claude-kit/works/xiu-topics.jpg'}, name: '画面满屏 · 人物右下', when: '讲截图、文档、后台数据'},
  {at: S * 8, layout: 'pieces', media: SC('D05-lounge'), name: '蒙版切块 · 局部特写', when: '突出手上动作 / 产品细节'},
  {at: S * 9, layout: 'full', name: '回到满屏', when: '讲完回来'},
];
export const CK53_FRAMES = Math.round(S * 10 * 30);
/** 缩略图：人物居中 + 弧形字 */
export const CK53_THUMB = Math.round((S * 5 + 1.8) * 30);

export const CK53Demo: React.FC = () => {
  useBrandFonts();
  const t = useSec();
  let i = 0;
  STEPS.forEach((s, k) => {
    if (t >= s.at) i = k;
  });
  const st = STEPS[i];
  const k = E.out(clamp01((t - st.at - 0.4) / 0.35));
  const y = STAGE_CAPTION_Y[st.layout as StagePreset];
  return (
    <AbsoluteFill style={{background: C.stage}}>
      <StageLayout steps={STEPS}>
        <div style={{position: 'absolute', left: 0, right: 0, top: y - 50, textAlign: 'center', opacity: k}}>
          <div style={{display: 'inline-block', fontFamily: F.smiley, fontSize: 64, color: C.cream, textShadow: '0 4px 16px rgba(0,0,0,0.9)'}}>{st.name}</div>
          <div style={{fontFamily: F.body, fontWeight: 700, fontSize: 30, color: 'rgba(255,248,239,0.85)', textShadow: '0 2px 10px rgba(0,0,0,0.9)', marginTop: 6}}>
            {`layout '${st.layout}' · ${st.when}`}
          </div>
        </div>
      </StageLayout>
      <DemoLabel id="CK53" name="人物 × 画面 主次版式" note="9 个位置 · 缓动变形 · 画面为 AI 生成演示图" />
    </AbsoluteFill>
  );
};
