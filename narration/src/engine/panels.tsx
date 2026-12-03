// 槽位场景（CK93）收起后下面的内容面板：资料汇齐 / 对话输入 / 逐张看图 / 缩到手机列表。时间 = 本幕秒。
import React from 'react';
import {Img, interpolate, staticFile} from 'remotion';
import {C, E, F, Flash, Icon, MediaFill, SPR, clamp01, fitSize, mix, prog, rgba, springAt, tight, useEx, useSec} from '../kit';
import {TALL, useBox} from './layout';
import type {Check, Panel} from './types';

type Of<K extends Panel['kind']> = Extract<Panel, {kind: K}>;
const pic = (src: string, style?: React.CSSProperties) => <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', ...style}} />;

const CheckPill: React.FC<{c: Check; style: React.CSSProperties; size?: number}> = ({c, style, size = 40}) => {
  const t = useSec();
  const x = useEx();
  const {fps} = useBox();
  const lit = t >= c.at;
  const p = lit ? springAt(t, c.at, fps, SPR.bouncy) : 0;
  return (
    <div style={{position: 'absolute', display: 'flex', alignItems: 'center', gap: 18, padding: '16px 28px 16px 18px', borderRadius: 20, background: lit ? x.cardLit : x.cardOff, border: `2px solid ${lit ? rgba(x.accent, 0.7) : x.line}`, opacity: lit ? 1 : 0.45, boxShadow: x.shadow, boxSizing: 'border-box', ...style}}>
      <div style={{width: size + 16, height: size + 16, borderRadius: (size + 16) / 2, flex: 'none', background: lit ? x.accent : x.line, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${lit ? 0.6 + 0.4 * p : 0.8})`}}>
        <Icon name="check" size={size * 0.7} color={x.onAccent} stroke={3.6} />
      </div>
      <div style={{fontFamily: F.body, fontWeight: 900, fontSize: size, color: x.ink, whiteSpace: 'nowrap'}}>{c.zh}</div>
      <Flash at={c.at} radius={20} />
    </div>
  );
};

const Gather: React.FC<{p: Of<'gather'>}> = ({p}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const n = p.items.length;
  return (
    <>
      {p.items.map((it, i) => {
        const lit = t >= it.at - 0.1;
        const q = lit ? springAt(t, it.at - 0.1, fps, SPR.bouncy) : 0;
        const w = portrait ? 1080 - TALL.side * 2 : (1600 - (n - 1) * 40) / n;
        const h = portrait ? (TALL.bottom - 370 - (n - 1) * 50) / n : 540;
        const left = portrait ? TALL.side : 160 + i * (w + 40);
        const top = portrait ? 370 + i * (h + 50) : 320;
        const imgBox: React.CSSProperties = portrait ? {left: 28, top: 28, width: 340, height: h - 56} : {left: 18, top: 18, width: w - 36, height: h - 150};
        return (
          <React.Fragment key={it.zh}>
            <div style={{position: 'absolute', left, top, width: w, height: h, borderRadius: 24, border: `2px dashed ${x.line}`, opacity: lit ? 0 : 0.8}} />
            {lit ? (
              <div style={{position: 'absolute', left, top, width: w, height: h, borderRadius: 24, background: x.card, border: `2px solid ${rgba(x.accent, 0.5)}`, boxShadow: x.shadow, opacity: clamp01(q * 1.6), transform: `translateY(${(1 - q) * -140}px) rotate(${(1 - q) * (i % 2 ? 5 : -5)}deg)`}}>
                <div style={{position: 'absolute', ...imgBox, borderRadius: 16, overflow: 'hidden', background: x.cardOff, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {it.img ? pic(it.img, {objectFit: 'contain'}) : <Icon name="doc" size={portrait ? 110 : 170} color={x.accent} stroke={1.8} />}
                </div>
                <div style={{position: 'absolute', ...(portrait ? {left: 396, right: 36, top: 0, bottom: 0} : {left: 18, right: 18, bottom: 0, height: 128}), display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: F.display, fontSize: fitSize(it.zh, portrait ? 410 : w - 50, portrait ? 48 : 52, 28), color: x.ink, whiteSpace: 'nowrap'}}>{tight(it.zh)}</div>
                <Flash at={it.at} radius={24} />
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

const Prompt: React.FC<{p: Of<'prompt'>}> = ({p}) => {
  const t = useSec();
  const x = useEx();
  const {portrait, fps} = useBox();
  const box = portrait ? {x: TALL.side, y: 390, w: 1080 - TALL.side * 2, h: TALL.bottom - 390} : {x: 360, y: 300, w: 1200, h: 580};
  const pad = portrait ? 48 : 40;
  const enter = prog(t, p.from, 0.7);
  const typed = Array.from(p.text).slice(0, Math.max(0, Math.floor((t - p.typeAt) * 8))).join('');
  const sent = t >= p.sendAt;
  const tw = portrait ? 380 : 280;
  const th = tw * 0.72;
  return (
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 28, background: x.card, border: `2px solid ${x.line}`, boxShadow: x.shadow, overflow: 'hidden', opacity: enter, transform: `translateY(${(1 - enter) * 60}px)`}}>
      <div style={{height: 76, display: 'flex', alignItems: 'center', gap: 12, padding: '0 28px', borderBottom: `2px solid ${x.line}`}}>
        {[C.red, C.yellow, C.teal].map((c) => <span key={c} style={{width: 16, height: 16, borderRadius: 8, background: c}} />)}
        <span style={{marginLeft: 16, fontFamily: F.body, fontWeight: 900, fontSize: 30, color: x.ink}}>{p.kicker}</span>
      </div>
      {p.attach.map((a, i) => {
        if (t < a.at) return null;
        const q = springAt(t, a.at, fps, SPR.bouncy);
        return (
          <div key={a.zh} style={{position: 'absolute', left: pad + i * (tw + (portrait ? 44 : 30)), top: portrait ? 130 : 118, width: tw, opacity: clamp01(q * 1.6), transform: `translateY(${(1 - q) * -220}px) rotate(${(1 - q) * -8}deg)`}}>
            <div style={{width: tw, height: th, borderRadius: 16, overflow: 'hidden', border: `2px solid ${x.line}`, background: x.cardOff}}>{pic(a.img, {objectFit: 'contain'})}</div>
            <div style={{marginTop: 10, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 28, color: x.sub}}>{a.zh}</div>
          </div>
        );
      })}
      {p.paste && t >= p.paste.at ? (
        <div style={{position: 'absolute', left: portrait ? pad : 40 + 2 * (tw + 30), top: portrait ? 150 + th + 80 : 170, display: 'flex', alignItems: 'center', gap: 16, padding: '22px 30px', borderRadius: 18, background: x.cardLit, border: `2px solid ${rgba(x.accent, 0.6)}`, opacity: clamp01(springAt(t, p.paste.at, fps, SPR.snappy) * 1.6), transform: `scale(${0.7 + 0.3 * springAt(t, p.paste.at, fps, SPR.bouncy)})`}}>
          <Icon name="doc" size={44} color={x.accent} />
          <span style={{fontFamily: F.body, fontWeight: 900, fontSize: 36, color: x.ink, whiteSpace: 'nowrap'}}>{p.paste.zh}</span>
        </div>
      ) : null}
      <div style={{position: 'absolute', left: portrait ? pad : 30, right: portrait ? pad : 30, bottom: portrait ? pad : 30, height: portrait ? 150 : 140, borderRadius: 22, background: x.cardOff, border: `2px solid ${t >= p.typeAt ? rgba(x.accent, 0.7) : x.line}`, display: 'flex', alignItems: 'center', padding: '0 24px 0 32px', gap: 20}}>
        <div style={{flex: 1, fontFamily: F.body, fontWeight: 900, fontSize: portrait ? 38 : 44, lineHeight: 1.45, color: t >= p.typeAt ? x.ink : x.faint}}>
          {t >= p.typeAt ? typed : '把要求打在这里'}
          {!sent && t >= p.typeAt && t % 0.9 < 0.5 ? <span style={{color: x.accent}}>|</span> : null}
        </div>
        <div style={{width: 92, height: 92, borderRadius: 46, background: sent ? x.accent : x.line, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.display, fontSize: 52, color: sent ? x.onAccent : x.sub, transform: `scale(${sent ? 1 + 0.16 * Math.max(0, 1 - (t - p.sendAt) / 0.22) : 1})`}}>↑</div>
      </div>
    </div>
  );
};

const Review: React.FC<{p: Of<'review'>}> = ({p}) => {
  const t = useSec();
  const x = useEx();
  const {portrait} = useBox();
  const box = portrait ? {x: 170, y: 370, w: 740, h: 555} : {x: 250, y: 300, w: 773, h: 580};
  const idx = Math.max(0, p.images.filter((i) => t >= i.at).length - 1);
  return (
    <>
      {p.images.map((im, k) => {
        if (k > idx || k < idx - 1) return null;
        const q = prog(t, k === 0 ? p.from : im.at, 0.8, E.out);
        const gone = k < idx ? prog(t, p.images[idx].at, 0.8, E.out) : 0;
        return (
          <div key={im.src} style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 24, overflow: 'hidden', border: `3px solid ${x.line}`, boxShadow: x.shadow, opacity: q * (1 - gone), transform: `translateX(${(1 - q) * 220 - gone * 220}px) scale(${1 - 0.06 * gone})`}}>
            {pic(im.src)}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: portrait ? box.x + 16 : 1110, top: portrait ? box.y + box.h - 62 : 330, padding: '8px 18px', borderRadius: 12, background: 'rgba(14,12,10,0.8)', fontFamily: F.body, fontWeight: 900, fontSize: 28, color: '#FFF8EF', opacity: prog(t, p.from + 0.2, 0.4)}}>第 {idx + 1} 张</div>
      {p.checks.map((c, i) => (
        <CheckPill key={c.zh} c={c} size={portrait ? 30 : 44} style={portrait ? {left: 170, width: 740, top: 985 + i * 96, padding: '10px 24px 10px 16px'} : {left: 1110, width: 620, top: 400 + i * 140}} />
      ))}
    </>
  );
};

const Phone: React.FC<{p: Of<'phone'>}> = ({p}) => {
  const t = useSec();
  const x = useEx();
  const {portrait} = useBox();
  const phone = portrait ? {x: 275, y: 520, w: 530, h: 720} : {x: 1180, y: 292, w: 520, h: 606};
  const hero = portrait ? {x: 150, y: 480, w: 780, h: 585} : {x: 200, y: 320, w: 720, h: 540};
  const rowH = (phone.h - 90) / Math.max(3, p.list.length);
  const th = rowH - 26;
  // 缩略图落在第一行：大图一路缩成列表里那张 1:1 小图
  const slot = {x: phone.x + 24, y: phone.y + 72 + 10, w: th, h: th};
  const k = prog(t, p.shrinkAt, 1.5, E.inOut);
  const g = {x: mix(hero.x, slot.x, k), y: mix(hero.y, slot.y, k), w: mix(hero.w, slot.w, k), h: mix(hero.h, slot.h, k)};
  const enter = prog(t, p.from, 0.7);
  const pe = prog(t, p.shrinkAt - 0.35, 0.9);
  return (
    <>
      <div style={{position: 'absolute', left: phone.x, top: phone.y, width: phone.w, height: phone.h, borderRadius: 52, background: '#F7F4EF', border: `8px solid ${x.light ? C.ink : '#2D2925'}`, boxShadow: x.shadow, boxSizing: 'border-box', opacity: pe, transform: `translateY(${(1 - pe) * 80}px)`, overflow: 'hidden'}}>
        <div style={{height: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.body, fontWeight: 900, fontSize: 26, color: '#4A443D', borderBottom: '2px solid #E6E0D8'}}>手机列表里的样子</div>
        {Array.from({length: Math.max(3, p.list.length)}, (_, i) => (
          <div key={i} style={{position: 'absolute', left: 16, right: 16, top: 64 + i * rowH, height: rowH - 8, borderRadius: 18, background: '#FFFFFF', border: i === 0 && k > 0.95 ? `3px solid ${C.red}` : '2px solid #EEE8E0', boxSizing: 'border-box'}}>
            <div style={{position: 'absolute', left: 8, top: (rowH - 8 - th) / 2 - 2, width: th, height: th, borderRadius: 12, overflow: 'hidden', background: '#E9E3DA'}}>{i > 0 && p.list[i] ? pic(p.list[i]) : null}</div>
            {[0.78, 0.56, 0.34].map((w, j) => <div key={j} style={{position: 'absolute', left: th + 28, top: 22 + j * ((rowH - 60) / 3), height: j ? 14 : 20, width: (phone.w - th - 90) * w, borderRadius: 8, background: j === 2 ? '#F2B8B6' : '#E4DED5'}} />)}
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: g.x, top: g.y, width: g.w, height: g.h, borderRadius: mix(24, 12, k), overflow: 'hidden', border: k < 0.95 ? `3px solid ${x.line}` : 'none', boxShadow: k < 0.95 ? x.shadow : undefined, opacity: enter}}>
        {pic(p.hero, {opacity: 1})}
        {p.list[0] ? <Img src={staticFile(p.list[0])} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: interpolate(k, [0.75, 1], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} /> : null}
      </div>
      {p.checks.map((c, i) => (
        <CheckPill key={c.zh} c={c} size={portrait ? 27 : 44} style={{...(portrait ? {left: TALL.side + i * 305, width: 290, top: 380, gap: 10, padding: '10px 10px'} : {left: 260, width: 700, top: 400 + i * 150}), ...(t >= p.shrinkAt + 0.55 ? {} : {opacity: 0})}} />
      ))}
    </>
  );
};

/** 通用一步（自动片表用）：横版左图右要点，竖版上图下要点；没图时要点居中 */
const Points: React.FC<{p: Of<'points'>}> = ({p}) => {
  const t = useSec();
  const x = useEx();
  const {portrait} = useBox();
  const n = p.items.length;
  const img = p.img;
  const enter = prog(t, p.from, 0.7);
  const imgBox = portrait ? {x: 170, y: 380, w: 740, h: 470} : {x: 200, y: 300, w: 760, h: 570};
  const pw = portrait ? 900 : img ? 720 : 1100;
  const px = portrait ? TALL.side : img ? 1020 : (1920 - pw) / 2;
  const top0 = portrait ? (img ? 900 : 420) : img ? 300 : 340;
  const rowH = portrait ? Math.min(110, (TALL.bottom - top0) / Math.max(1, n)) : Math.min(140, 570 / Math.max(1, n));
  return (
    <>
      {img ? (
        <div style={{position: 'absolute', left: imgBox.x, top: imgBox.y, width: imgBox.w, height: imgBox.h, borderRadius: 24, overflow: 'hidden', border: `3px solid ${x.line}`, boxShadow: x.shadow, background: x.cardOff, opacity: enter, transform: `translateY(${(1 - enter) * 40}px)`}}>
          {/\.(mp4|mov|webm)$/i.test(img) ? <MediaFill src={img} fit="contain" /> : pic(img, {objectFit: 'contain'})}
        </div>
      ) : null}
      {p.items.map((c, i) => (
        <CheckPill key={c.zh + i} c={c} size={portrait ? 34 : 40} style={{left: px, width: pw, top: top0 + i * rowH, ...(portrait ? {padding: '14px 26px 14px 16px'} : {})}} />
      ))}
    </>
  );
};

export const Panels: React.FC<{panels: Panel[]}> = ({panels}) => {
  const t = useSec();
  const cur = [...panels].filter((p) => t >= p.from).pop();
  if (!cur) return null;
  const next = panels.find((p) => p.from > cur.from);
  const out = next ? prog(t, next.from - 0.18, 0.36, E.in) : 0;
  const o = prog(t, cur.from, 0.5) * (1 - out);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o, filter: o < 0.98 ? `blur(${(1 - o) * 10}px)` : undefined}}>
      {cur.kind === 'gather' ? <Gather p={cur} /> : cur.kind === 'prompt' ? <Prompt p={cur} /> : cur.kind === 'review' ? <Review p={cur} /> : cur.kind === 'points' ? <Points p={cur} /> : <Phone p={cur} />}
    </div>
  );
};
