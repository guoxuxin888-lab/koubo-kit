// CK38b 评论区输入框（CK38 输入框 / 语音条的竖版变体）——2026-11-29 从竖版不露脸参考片 4 条吸收（4 条片尾都有；只学动作和场合，颜色字体走品牌）。
// 参考片实测（v1_cta 205–210、v2 3:30、v4 3:46）：评论框滑上来，占位字“说点什么…”；逐字打出关键词，发送键亮；
//   评论带头像出现在框里；下面砸一行大字“评论区扣 Fred”。参考片这里几乎没有音效，靠配乐。
// 场合：片尾真实互动——“评论区告诉我”“评论区扣 / 打 X”。作者 2026-10-02 用过“评论区：打skill”。
//   写作卡：产品和 CTA 还没定前，不加“领资料”“私信”之类的承诺，只做真实互动。
// 用法：真人片人物用 commentShots(cues)（框比胸前小签大，人物上移 lift）；不露脸片直接放。音效 commentSfx(cues, fps)。
// 版式：一块 900 宽的面板（左右各留 90），从 top（默认 800）到约 1240，字离面板边 56；面板头先写“评论区”，评论发出去后换成大字“评论区扣 X”（关键词用重点色）。
// 字：全部得意黑；占位字、头部小字 64，打出的词 72，换上的大字 88。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import {Icon} from '../core/materials';
import {useKitTheme} from '../core/kitTheme';
import {liftShots} from '../system/SplitStage';
import type {Shot} from '../core/presenter';
import type {SfxHit} from '../core/sfx';

export type CommentCue = {
  at: number;
  /** 收起（默认一直挂着） */
  until?: number;
  /** 要扣的词，≤ 8 字 */
  keyword: string;
  /** 发出去后面板头换成的大字，默认 `评论区扣 ${keyword}`；{k} 会换成关键词并用重点色 */
  big?: string;
  /** 占位字，默认“说点什么…” */
  placeholder?: string;
  /** 相对 at 开始打字（秒），默认 0.5 */
  typeAt?: number;
};

const PANEL = {x: 90, w: 900};
const CPS = 6; // 打字速度（字 / 秒）：短词要让人看清是一个个打出来的
const timesOf = (c: CommentCue) => {
  const typeAt = c.at + (c.typeAt ?? 0.5);
  const typed = typeAt + Array.from(c.keyword).length / CPS;
  const send = typed + 0.25;
  return {typeAt, typed, send, post: send + 0.2, big: send + 0.45};
};

export const CommentBox: React.FC<{cues: CommentCue[]; top?: number}> = ({cues, top = 800}) => {
  const t = useSec();
  const lt = useKitTheme().light;
  const fg = lt ? C.ink : C.cream;
  const accent = lt ? C.red : C.yellow;
  const sorted = [...cues].sort((a, b) => a.at - b.at);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {sorted.map((c, k) => {
        const next = sorted[k + 1];
        const until = Math.min(c.until ?? Infinity, next ? next.at : Infinity);
        if (t < c.at || t >= until + 0.3) return null;
        const tm = timesOf(c);
        const inK = E.out(clamp01((t - c.at) / 0.3));
        const outK = t >= until ? E.in(clamp01((t - until) / 0.3)) : 0;
        const chars = Array.from(c.keyword);
        const nTyped = Math.max(0, Math.min(chars.length, Math.floor((t - tm.typeAt) * CPS + 1e-6)));
        const typing = t >= tm.typeAt && t < tm.send;
        const posted = t >= tm.post;
        const field = posted ? '' : chars.slice(0, nTyped).join('');
        const sendLit = clamp01((t - tm.typed) / 0.15) * (1 - clamp01((t - tm.send - 0.25) / 0.3));
        const press = t >= tm.send && t < tm.send + 0.15 ? 0.92 : 1;
        const postK = E.back(clamp01((t - tm.post) / 0.3));
        const bigK = E.out(clamp01((t - tm.big) / 0.3));
        const blink = Math.floor(t * 2.2) % 2 === 0;
        const bigText = c.big ?? '评论区扣 {k}';
        const [pre, post] = bigText.includes('{k}') ? bigText.split('{k}') : [bigText, ''];
        const panelBg = lt ? '#FFFFFF' : 'linear-gradient(160deg, rgba(46,41,36,0.97), rgba(20,18,16,0.98))';
        const fieldBg = lt ? rgba(C.ink, 0.05) : rgba('#000000', 0.32);
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: PANEL.x,
              top,
              width: PANEL.w,
              borderRadius: 30,
              padding: '36px 56px 40px',
              boxSizing: 'border-box',
              background: panelBg,
              border: lt ? `1.5px solid ${rgba(C.ink, 0.1)}` : `1.5px solid ${C.line}`,
              boxShadow: lt ? '0 22px 50px rgba(20,20,20,0.16)' : '0 30px 70px rgba(0,0,0,0.5)',
              opacity: inK * (1 - outK),
              transform: `translateY(${(1 - inK) * 120 + outK * 60}px)`,
            }}
          >
            {/* 面板头：先是“评论区”，发出去后换成大字 */}
            <div style={{position: 'relative', height: 100}}>
              <div style={{position: 'absolute', left: 0, top: 18, fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: rgba(fg, 0.6), opacity: 1 - bigK}}>评论区</div>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 4,
                  fontFamily: F.smiley,
                  fontSize: 88,
                  lineHeight: 1,
                  color: fg,
                  whiteSpace: 'nowrap',
                  opacity: bigK,
                  transform: `translateY(${(1 - bigK) * -24}px) scale(${mix(1.12, 1, bigK)})`,
                  transformOrigin: '0% 50%',
                }}
              >
                {pre}
                {bigText.includes('{k}') ? <span style={{color: accent}}>{c.keyword}</span> : null}
                {post}
              </div>
            </div>
            {/* 发出去的评论 */}
            <div style={{height: posted ? 130 * clamp01(postK) : 0, overflow: 'hidden'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 22, height: 120, opacity: clamp01(postK), transform: `translateY(${(1 - clamp01(postK)) * 30}px)`}}>
                <div style={{width: 92, height: 92, borderRadius: 46, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                  <Icon name="user" size={54} color={lt ? C.cream : C.ink} />
                </div>
                <div style={{fontFamily: F.smiley, fontSize: 72, lineHeight: 1, color: fg, whiteSpace: 'nowrap'}}>{c.keyword}</div>
              </div>
            </div>
            {/* 输入行 */}
            <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 10}}>
              <div style={{flex: 1, height: 120, borderRadius: 22, background: fieldBg, display: 'flex', alignItems: 'center', padding: '0 28px', boxSizing: 'border-box', overflow: 'hidden'}}>
                {field ? (
                  <span style={{fontFamily: F.smiley, fontSize: 72, lineHeight: 1, color: fg, whiteSpace: 'nowrap'}}>
                    {field}
                    {typing || blink ? <span style={{color: accent, marginLeft: 4}}>▍</span> : null}
                  </span>
                ) : (
                  <span style={{fontFamily: F.smiley, fontSize: 64, lineHeight: 1, color: rgba(fg, 0.38), whiteSpace: 'nowrap'}}>{c.placeholder ?? '说点什么…'}</span>
                )}
              </div>
              <div
                style={{
                  height: 120,
                  padding: '0 30px',
                  borderRadius: 22,
                  display: 'flex',
                  alignItems: 'center',
                  fontFamily: F.smiley,
                  fontSize: 64,
                  color: sendLit > 0.5 ? (lt ? C.cream : C.ink) : rgba(fg, 0.45),
                  background: sendLit > 0.01 ? rgba(accent, 0.2 + 0.8 * sendLit) : fieldBg,
                  transform: `scale(${press})`,
                  boxShadow: sendLit > 0.01 ? `0 0 ${30 * sendLit}px ${rgba(accent, 0.45 * sendLit)}` : undefined,
                }}
              >
                发送
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 人物机位：面板期间人物上移（lift），收起时回满屏 */
export const commentShots = (cues: CommentCue[]): Shot[] =>
  liftShots([...cues].sort((a, b) => a.at - b.at).map((c, k, all) => {
    const next = all[k + 1];
    const until = Math.min(c.until ?? Infinity, next ? next.at : Infinity);
    return {at: c.at - 0.1, until: Number.isFinite(until) ? until - 0.1 : Infinity};
  }));

/** 音效：面板滑上来一声气声 → 打字 → 点发送 → 大字落下 */
export const commentSfx = (cues: CommentCue[], fps: number): SfxHit[] => {
  const f = (x: number) => Math.round(x * fps);
  const hits: SfxHit[] = [];
  for (const c of cues) {
    const tm = timesOf(c);
    hits.push(
      {at: f(c.at), name: 'whoosh-soft', volume: 0.22},
      {at: f(tm.typeAt), name: 'typing', volume: 0.16},
      {at: f(tm.send), name: 'click', volume: 0.3},
      {at: f(tm.big), name: 'land', volume: 0.3},
    );
  }
  return hits;
};
