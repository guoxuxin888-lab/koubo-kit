// CK36 作品数据墙：一排真实封面立起来，播放数从 0 数上去；回访时卡片错开、轻转角，每张下面亮出“这条讲的事”。
// 来自《用 AI 做自媒体，现在是最好的时候》（2026-10-10 作者认可后入库）。
// 口播信号：“跑出了六条过万”“这几条数据”（wins）；“每条都不一样”“不是一个模板套出来的”（differ）。
import React from 'react';
import {AbsoluteFill, Img, staticFile, useVideoConfig} from 'remotion';
import {Backdrop, BackdropKind, C, E, F, mix, prog, rgba, springAt, SPR, tight, useSec, W} from '../core';

export type Work = {
  id: string;
  /** 封面（相对 public/，竖版 3:4 最好） */
  cover: string;
  /** 播放数：unit 为“万”时写 5.4，否则写原数 9703 */
  plays: number;
  unit?: '万' | '';
  /** 封面下左侧小签，比如账号名 */
  tag?: {text: string; color?: string};
  /** 回访时亮出的“这条讲的事” */
  topic?: string;
};

const GAP = 26;
const MAX_W = 262;

const playsText = (p: number, unit: string | undefined, t: number, at: number, wan = '万') => {
  const k = Math.min(1, Math.max(0, (t - at) / 0.9));
  const e = 1 - Math.pow(1 - k, 3);
  if (unit === '万') return `${(p * e).toFixed(1)}${wan}`;
  return `${Math.round(p * e)}`;
};

/**
 * mode 'wins'：开场，强调播放数；mode 'differ'：回访，数字淡出、卡片错开，亮出每条的 topic。
 * 3–8 条自动排一行；数据来源（note）必须写清楚。
 */
export const WorksWall: React.FC<{
  items: Work[];
  /** 标题大数字，默认 = 条数 */
  count?: string | number;
  /** wins 时数字后面的字 */
  unit?: string;
  /** differ 时数字后面的字 */
  differTitle?: string;
  /** 标题右侧小字：数据来源 */
  note?: string;
  enterAt?: number;
  countAt: number;
  mode?: 'wins' | 'differ';
  differAt?: number;
  until?: number;
  backdrop?: BackdropKind;
  /** 封面依次立起的间隔（秒）；快切钩子里用 0.25 左右，一张一张砸 */
  stagger?: number;
  /** 标题出现时刻，默认 enterAt + 0.15；钩子里对准“六条”那个字 */
  titleAt?: number;
  /** “万”在画面上怎么写（抖音敏感词口径写 W） */
  wanLabel?: string;
}> = ({items, count, unit = '条', differTitle = '条，每条都不一样', note, enterAt = 0, countAt, mode = 'wins', differAt = Infinity, until = Infinity, backdrop = 'stage', stagger = 0.07, titleAt, wanLabel = '万'}) => {
  const t = useSec();
  const {fps} = useVideoConfig();
  const n = items.length;
  // 竖版：一排最多 3 张，多了换行（3 × 2）
  const cols = Math.min(3, n);
  const cardW = Math.min(270, Math.floor((W - 120 - (cols - 1) * GAP) / cols));
  const pitch = (cardW * 4) / 3 + 120;
  const cardH = (cardW * 4) / 3;
  const out = prog(t, until, 0.35, E.in);
  const titleP = prog(t, titleAt ?? enterAt + 0.15, titleAt === undefined ? 0.5 : 0.25);
  const differ = prog(t, differAt, 0.6, E.inOut);
  const x0 = (W - (cols * cardW + (cols - 1) * GAP)) / 2;
  const numSize = Math.round(46 * (cardW / MAX_W));
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <Backdrop kind={backdrop} />
      <div style={{position: 'absolute', left: x0, top: 190, opacity: titleP, transform: `translateY(${(1 - titleP) * 20}px)`, display: 'flex', alignItems: 'baseline', gap: 22}}>
        <span style={{fontFamily: F.display, fontSize: 120, lineHeight: 1, color: C.yellow}}>{count ?? n}</span>
        <span style={{fontFamily: F.display, fontSize: 56, color: C.cream}}>{mode === 'wins' ? unit : tight(differTitle)}</span>
        {note ? <span style={{marginLeft: 18, fontFamily: F.body, fontSize: 20, color: rgba(C.cream, 0.55)}}>{note}</span> : null}
      </div>
      {items.map((v, i) => {
        const p = springAt(t, enterAt + 0.1 + i * stagger, fps, SPR.snappy);
        const lift = Math.sin((t + i) * 1.2) * 4;
        // 回访时卡片错开、轻微转角，显出“每条不一样”
        const rz = differ * (i % 2 ? 3.5 : -3);
        const dy = differ * (i % 2 ? 26 : -18);
        const x = x0 + (i % cols) * (cardW + GAP);
        const y = 340 + Math.floor(i / cols) * pitch + dy + lift;
        return (
          <div
            key={v.id}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: cardW,
              opacity: Math.min(1, p * 1.4),
              transform: `perspective(1400px) translateZ(${mix(-500, 0, p)}px) rotateY(${mix(28, 0, p)}deg) rotateZ(${rz}deg)`,
              filter: p < 0.9 ? `blur(${(1 - p) * 8}px)` : undefined,
            }}
          >
            <div style={{width: cardW, height: cardH, borderRadius: 16, overflow: 'hidden', boxShadow: `0 28px 60px rgba(0,0,0,0.6), 0 0 0 3px ${rgba(C.cream, 0.9)}`}}>
              <Img src={staticFile(v.cover)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
            <div style={{marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
              {v.tag ? (
                <span style={{padding: '4px 12px', borderRadius: 8, background: v.tag.color ?? C.red, color: C.cream, fontFamily: F.body, fontWeight: 800, fontSize: 18}}>{v.tag.text}</span>
              ) : (
                <span />
              )}
              <span style={{fontFamily: F.display, fontSize: numSize, color: C.cream, opacity: (1 - differ) * prog(t, countAt + i * 0.06 - 0.12, 0.12)}}>{playsText(v.plays, v.unit, t, countAt + i * 0.06, wanLabel)}</span>
            </div>
            {v.topic ? (
              <div style={{position: 'absolute', left: 0, right: 0, top: cardH + 62, textAlign: 'center', opacity: differ, transform: `translateY(${(1 - differ) * 12}px)`}}>
                <span style={{padding: '6px 16px', borderRadius: 999, border: `1.5px solid ${rgba(C.yellow, 0.7)}`, color: C.yellow, fontFamily: F.display, fontSize: 28}}>{v.topic}</span>
              </div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
