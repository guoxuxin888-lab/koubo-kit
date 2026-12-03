// CK82 累积对比表（2026-11-09 从“小Lin说·免税”M13 0:24–6:16 吸收；颜色字体走品牌）。
// 一张“几种做法 × 几个维度”的表讲一整条片：讲一种加一行；平时缩成一条压在人物胸前、只露当前这一行（dock）；
// 讲完或要对比时整张表斜着展开（full）。格子先是“？”，说到哪格翻出哪格；最关键那格亮黄 + 一声叮。
// 实测（逐帧 d2/T1 T2 T3、频谱）：
//   full 在参考片是硬切进来的，表一出现就微微斜着（3D），之后 0.6 秒里慢慢回正一点；进场有一下低沉的落地声 + 几声清脆的界面点击
//   作者 2026-11-09 定：人物 ↔ 表不要硬切 → 换模式 0.45 秒过渡（TRANS）：人物缩成头像 / 放大回来时，表在后面淡入淡出，胸前条跟着人滑进滑出；
//     Presenter 镜头配 dur 0.9（乘 PACE 0.5 = 0.45 秒）
//   dock 条在人物身上一直挂着，换行就换条里的内容；单格点亮 2 帧变色 + 一条细线指过去，配一声叮（频谱 2–11kHz 的谐波）
// 场合：几种渠道 / 门店 / 方案比价格、比服务、比质保（4S 店 / 快修店 / 自己买），而且要隔一段回来补一行。
// dock 条放在胸前（默认 y 1040），人物要配 CK51 liftShots 上移；条高 ≤ 250，不压字幕带。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, clamp01, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';

/** 单元格：'yes' 绿勾 · 'no' 红叉 · '?' 占位 · 其他字直接写（价格、单量） */
export type GrowCell = string;
export type GrowRow = {label: string; cells: GrowCell[]; color?: string};
export type GrowStep = {
  at: number;
  /** full 整表 · dock 胸前一条 · hide 不显示 */
  mode?: 'full' | 'dock' | 'hide';
  /** 显示前几行（加一行就 +1） */
  rows?: number;
  /** 翻出哪些格：[行, 列]；或整行 'row:2' */
  reveal?: Array<[number, number] | `row:${number}`>;
  /** dock 时露哪一行 / full 时高亮哪一行（其余压暗；-1 取消压暗） */
  focus?: number;
  /** 点亮一格（黄底 + 叮） */
  lit?: [number, number] | null;
};

const ROW_TONES = ['#2E6B66', '#5B3E77', '#2F3F68', '#7A2F57', '#6B5A2E'];

/** 换模式的过渡时长（秒），和 Presenter 镜头 dur 0.9 × PACE 对齐 */
export const GROW_TRANS = 0.45;

type St = {mode: 'full' | 'dock' | 'hide'; prevMode: 'full' | 'dock' | 'hide'; modeAt: number; rows: number; rowAt: number[]; cellAt: Map<string, number>; focus: number; focusSet: boolean; dockRow: number; lit: [number, number] | null; litAt: number};

const stateAt = (steps: GrowStep[], t: number): St => {
  const s: St = {mode: 'hide', prevMode: 'hide', modeAt: -99, rows: 0, rowAt: [], cellAt: new Map(), focus: 0, focusSet: false, dockRow: 0, lit: null, litAt: -99};
  for (const st of steps) {
    if (t < st.at) break;
    if (st.mode && st.mode !== s.mode) {
      s.prevMode = s.mode;
      s.mode = st.mode;
      s.modeAt = st.at;
    }
    if (st.rows !== undefined) {
      for (let i = s.rows; i < st.rows; i++) s.rowAt[i] = st.at;
      s.rows = st.rows;
    }
    st.reveal?.forEach((r, i) => {
      if (typeof r === 'string') {
        const row = Number(r.slice(4));
        for (let c = 0; c < 8; c++) if (!s.cellAt.has(`${row},${c}`)) s.cellAt.set(`${row},${c}`, st.at + c * 0.12);
      } else if (!s.cellAt.has(`${r[0]},${r[1]}`)) s.cellAt.set(`${r[0]},${r[1]}`, st.at + i * 0.12);
    });
    if (st.focus !== undefined) {
      s.focus = st.focus;
      s.focusSet = st.focus >= 0;
      // 胸前条露的那一行：focus 取消（-1）时保留上一次的，淡出时不会去找不存在的行
      if (st.focus >= 0) s.dockRow = st.focus;
    }
    if (st.lit !== undefined) {
      s.lit = st.lit;
      s.litAt = st.at;
    }
  }
  return s;
};

/** 进整表 land + 每行 click；翻格 pop；点亮 ding；进胸前条 whoosh-soft */
export const growSfx = (steps: GrowStep[], fps: number): SfxHit[] => {
  const hits: SfxHit[] = [];
  let mode = 'hide';
  let rows = 0;
  for (const st of steps) {
    const f = Math.round(st.at * fps);
    if (st.mode && st.mode !== mode) {
      if (st.mode === 'full') hits.push({at: f, name: 'land'}, {at: f + 3, name: 'click', volume: 0.2}, {at: f + 6, name: 'click2', volume: 0.2});
      if (st.mode === 'dock') hits.push({at: f, name: 'whoosh-soft'});
      mode = st.mode;
    }
    if (st.rows !== undefined && st.rows > rows) {
      hits.push({at: f + 2, name: 'click'});
      rows = st.rows;
    }
    if (st.reveal?.length) hits.push({at: f + 4, name: 'pop'});
    if (st.lit) hits.push({at: f, name: 'ding'});
  }
  return hits;
};

const CellView: React.FC<{v: GrowCell; k: number; lit: number; size: number}> = ({v, k, lit, size}) => {
  // k：0 = 还是“？”，1 = 已翻出
  const face = (content: React.ReactNode, rot: number, op: number) => (
    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotateY(${rot}deg)`, opacity: op, backfaceVisibility: 'hidden'}}>{content}</div>
  );
  const q = (
    <div style={{width: size * 0.9, height: size * 0.9, borderRadius: '50%', background: rgba('#FFFFFF', 0.1), border: `2px solid ${rgba(C.cream, 0.28)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.smiley, fontSize: 64 * 0.82, color: rgba(C.cream, 0.6)}}>?</div>
  );
  const val =
    v === 'yes' ? (
      <div style={{width: size, height: size, borderRadius: '50%', background: C.green, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 18px ${rgba(C.green, 0.6)}`}}>
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24"><polyline points="4,12.5 10,18 20,6" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    ) : v === 'no' ? (
      <div style={{width: size, height: size, borderRadius: '50%', background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 18px ${rgba(C.red, 0.6)}`}}>
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24"><path d="M5 5 L19 19 M19 5 L5 19" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" /></svg>
      </div>
    ) : v === '?' ? (
      q
    ) : (
      <div style={{fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: lit > 0.5 ? C.ink : C.cream, whiteSpace: 'nowrap'}}>{v}</div>
    );
  return (
    <div style={{position: 'relative', width: '100%', height: '100%', perspective: 600}}>
      <div style={{position: 'absolute', inset: 6, borderRadius: 12, background: rgba(C.yellow, 0.95 * lit), boxShadow: lit > 0 ? `0 0 ${30 * lit}px ${rgba(C.yellow, 0.6 * lit)}` : undefined}} />
      {face(q, k * 180, k < 0.5 ? 1 : 0)}
      {face(val, (k - 1) * 180, k >= 0.5 ? 1 : 0)}
    </div>
  );
};

export const GrowTable: React.FC<{
  cols: string[];
  rows: GrowRow[];
  steps: GrowStep[];
  /** 左边行名那一列宽 */
  labelW?: number;
  /** dock 条上沿（胸前） */
  dockY?: number;
  /** full 整表上沿（不写 = 按总行数算，让最终整表的中心落在 y 860，加行时表不挪） */
  fullY?: number;
  /** 分层：full 只画整表（放 Presenter under，头像压在表上）· over 只画胸前条（放 Presenter 上面）· all 都画 */
  layer?: 'all' | 'full' | 'over';
}> = ({cols, rows, steps, labelW = 300, dockY = 1040, fullY, layer = 'all'}) => {
  const t = useSec();
  const s = stateAt(steps, t);
  const since = t - s.modeAt;
  const tk = clamp01(since / GROW_TRANS);
  const leaving = tk < 1 ? s.prevMode : null;
  // 整表：在 full，或刚离开 full（人物放大盖过来时表在后面淡掉）
  const fullA = s.mode === 'full' ? (s.prevMode === 'hide' ? 1 : E.out(clamp01(since / 0.3))) : leaving === 'full' ? 1 - E.in(tk) : 0;
  // 胸前条：在 dock 时跟着人物滑进来；刚离开 dock 时 0.25 秒淡掉
  // 胸前条等人物放大盖住整表（过渡后 60%）再出来，不同时出现两张表
  const dockA = s.mode === 'dock' ? (s.prevMode === 'full' ? E.inOut(clamp01((tk - 0.4) / 0.6)) : E.inOut(tk)) : leaving === 'dock' ? 1 - E.out(clamp01(since / 0.25)) : 0;
  const drawFull = layer !== 'over' && fullA > 0;
  const drawDock = layer !== 'full' && dockA > 0;
  if (!drawFull && !drawDock) return null;
  const tableW = 960;
  const colW = (tableW - labelW - 24) / Math.max(1, cols.length);
  // dock 条一行 156 高；整表行数少时行高放大（≤3 行 230，4 行 200，更多 170）
  const fullRowH = rows.length <= 3 ? 230 : rows.length === 4 ? 200 : 170;
  const rowHOf = (dock: boolean) => (dock ? 156 : fullRowH);
  const cellOf = (dock: boolean) => (dock ? 92 : Math.round(fullRowH * 0.55));
  const topY = fullY ?? Math.max(420, 860 - (110 + rows.length * fullRowH + 40) / 2);
  const litK = (r: number, c: number) => (s.lit && s.lit[0] === r && s.lit[1] === c ? E.out(clamp01((t - s.litAt) / 0.07)) : 0);
  const cellK = (r: number, c: number) => {
    const at = s.cellAt.get(`${r},${c}`);
    return at === undefined ? 0 : E.out(clamp01((t - at) / 0.3));
  };
  const header = (
    <div style={{display: 'flex', height: 100, alignItems: 'center', paddingLeft: labelW + 12}}>
      {cols.map((c, i) => (
        <div key={i} style={{width: colW, textAlign: 'center', fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, whiteSpace: 'nowrap'}}>{c}</div>
      ))}
    </div>
  );
  const rowView = (r: number, enterK: number, dim: number, dock: boolean) => {
    const rowH = rowHOf(dock);
    const cellSize = cellOf(dock);
    const row = rows[r];
    const tone = row.color ?? ROW_TONES[r % ROW_TONES.length];
    return (
      <div key={r} style={{display: 'flex', height: rowH - 12, marginBottom: 12, borderRadius: 16, overflow: 'hidden', background: `linear-gradient(90deg, ${rgba(tone, 0.95)}, ${rgba(tone, 0.55)})`, border: `1px solid ${rgba(C.cream, 0.14)}`, opacity: enterK * dim, transform: `translateX(${(1 - enterK) * 80}px)`}}>
        <div style={{width: labelW, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: rgba('#000000', 0.22), fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: C.cream, whiteSpace: 'nowrap'}}>{row.label}</div>
        <div style={{display: 'flex', paddingLeft: 12}}>
          {cols.map((_, c) => (
            <div key={c} style={{width: colW, height: rowH - 12}}>
              <CellView v={row.cells[c] ?? '?'} k={cellK(r, c)} lit={litK(r, c)} size={cellSize} />
            </div>
          ))}
        </div>
      </div>
    );
  };
  const dockView = () => {
    const k = dockA;
    const r = Math.max(0, Math.min(s.dockRow, s.rows - 1));
    return (
      <AbsoluteFill key="dock" style={{pointerEvents: 'none'}}>
        <div style={{position: 'absolute', left: (W - tableW) / 2, top: dockY, width: tableW, padding: '0 0 0 0', borderRadius: 20, background: rgba('#0E0D0B', 0.88), border: `2px solid ${rgba(C.cream, 0.22)}`, boxShadow: '0 18px 50px rgba(0,0,0,0.55)', transform: `translateY(${(1 - k) * 60}px)`, opacity: k, overflow: 'hidden'}}>
          <div style={{transform: 'scale(1)', transformOrigin: '0 0'}}>
            <div style={{height: 88, display: 'flex', alignItems: 'center', paddingLeft: labelW + 12}}>
              {cols.map((c, i) => (
                <div key={i} style={{width: colW, textAlign: 'center', fontFamily: F.smiley, fontWeight: 400, fontSize: 64, color: rgba(C.cream, 0.9), whiteSpace: 'nowrap'}}>{c}</div>
              ))}
            </div>
            <div style={{padding: '0 0 0 0'}}>{s.rows > 0 ? rowView(r, 1, 1, true) : null}</div>
          </div>
        </div>
      </AbsoluteFill>
    );
  };
  // full：进来时表是斜的，0.6 秒里慢慢回正一点（离开 full 时停在回正后的样子）
  const fullAt = s.mode === 'full' ? s.modeAt : -99;
  const settle = E.out(clamp01((t - fullAt) / 0.6));
  const rotY = -14 + 6 * settle;
  const rotX = 6 - 2 * settle;
  const fullView = () => (
    <AbsoluteFill key="full" style={{background: C.stage, opacity: fullA}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, ${rgba(C.teal, 0.12)}, transparent 65%)`}} />
      <div style={{position: 'absolute', left: (W - tableW) / 2 - 20, top: topY, width: tableW + 40, padding: 20, borderRadius: 24, background: rgba('#0E0D0B', 0.92), border: `2px solid ${rgba(C.cream, 0.25)}`, boxShadow: '0 40px 90px rgba(0,0,0,0.65)', transform: `perspective(1600px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${0.96 + 0.04 * fullA})`, transformOrigin: '50% 40%'}}>
        {header}
        {Array.from({length: s.rows}, (_, r) => rowView(r, E.out(clamp01((t - s.rowAt[r]) / 0.3)), !s.focusSet || s.focus === r ? 1 : 0.55, false))}
      </div>
    </AbsoluteFill>
  );
  return (
    <>
      {drawFull ? fullView() : null}
      {drawDock ? dockView() : null}
    </>
  );
};
