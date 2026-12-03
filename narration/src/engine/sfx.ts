// 每种场景的音效（本幕秒 → 帧）。密度：同一秒最多 2 个。
import {SfxHit, blurSwapSfx, slotDockSfx} from '../kit';
import type {Panel, Scene, Sheet} from './types';

const panelSfx = (p: Panel, f: (s: number) => number): SfxHit[] => {
  if (p.kind === 'gather') return p.items.map((it, i) => ({at: f(it.at), name: i % 2 ? 'toy-drop' : 'land', volume: 0.24}) as SfxHit);
  if (p.kind === 'prompt') {
    return [
      ...p.attach.map((a) => ({at: f(a.at + 0.1), name: 'page', volume: 0.3}) as SfxHit),
      ...(p.paste ? [{at: f(p.paste.at), name: 'pop', volume: 0.24} as SfxHit] : []),
      {at: f(p.typeAt), name: 'typing', volume: 0.14},
      {at: f(p.sendAt), name: 'click', volume: 0.3},
    ];
  }
  if (p.kind === 'points') return p.items.map((c, i) => ({at: f(c.at), name: i % 2 ? 'click2' : 'click', volume: 0.24}) as SfxHit);
  if (p.kind === 'review') {
    return [...p.images.slice(1).map((i) => ({at: f(i.at + 0.1), name: 'whoosh-fast', volume: 0.18}) as SfxHit), ...p.checks.map((c, i) => ({at: f(c.at), name: i % 2 ? 'click2' : 'click', volume: 0.28}) as SfxHit)];
  }
  return [{at: f(p.shrinkAt + 0.3), name: 'whoosh-soft', volume: 0.24}, ...p.checks.map((c, i) => ({at: f(c.at), name: i === p.checks.length - 1 ? 'success' : 'click', volume: 0.26}) as SfxHit)];
};

const sceneSfx = (s: Scene, f: (s: number) => number): SfxHit[] => {
  switch (s.type) {
    case 'title':
      return s.lines.map((l) => ({at: f(l.at + 0.1), name: l.accent ? 'impact-deep' : 'whoosh-soft', volume: l.accent ? 0.34 : 0.2}) as SfxHit);
    case 'wall':
      return [
        {at: f(0.35), name: 'whoosh-cine', volume: 0.22},
        ...(s.count ? ([{at: f(s.count.at), name: 'tick', volume: 0.18}, {at: f(s.count.at + 0.55), name: 'ding', volume: 0.28}] as SfxHit[]) : []),
        ...(s.stamps ?? []).map((c) => ({at: f(c.at + 0.08), name: 'stamp', volume: 0.32}) as SfxHit),
      ];
    case 'numbers':
      return s.items.flatMap((it) => [{at: f(it.at), name: 'land', volume: 0.28}, {at: f(it.at + 0.5), name: 'ding', volume: 0.24}] as SfxHit[]);
    case 'versus':
      return [
        {at: f(s.left.at), name: 'land', volume: 0.26},
        {at: f(s.left.at + 0.55), name: 'pen', volume: 0.3},
        {at: f(s.right.at), name: 'whoosh-soft', volume: 0.22},
        {at: f(s.right.at + 0.55), name: 'ding', volume: 0.3},
        ...(s.right.sub ? [{at: f(s.right.sub.at), name: 'pop', volume: 0.22} as SfxHit] : []),
      ];
    case 'slots':
      return [...slotDockSfx({drops: s.drops, dockAt: s.dockAt, active: s.active, note: s.note}, 30), ...s.panels.flatMap((p) => panelSfx(p, f))];
    case 'proof':
      return [{at: f(0.1), name: 'whoosh-soft', volume: 0.2}];
    case 'reel':
      return [{at: f(0.1), name: 'whoosh-soft', volume: 0.2}, ...s.items.slice(1).map((it, i) => ({at: f(it.at), name: i % 2 ? 'whoosh-fast' : 'click', volume: 0.22}) as SfxHit)];
    case 'icon':
      return [
        ...s.items.flatMap((it, i) => [
          {at: f(it.at), name: it.accent ? 'land' : i % 2 ? 'toy-drop' : 'pop', volume: 0.24} as SfxHit,
          ...(it.neg ? [{at: f(it.at + 0.58), name: 'stamp', volume: 0.3} as SfxHit] : []),
        ]),
        ...(s.near ? ([{at: f(s.near.at + 0.1), name: 'whoosh-cine', volume: 0.22}, {at: f(s.near.at + (s.near.dur ?? 1.5) * 0.92), name: 'impact-deep', volume: 0.34}] as SfxHit[]) : []),
      ];
    case 'flow':
      return s.nodes.map((n, i) => ({at: f(n.at), name: i === s.nodes.length - 1 ? 'success' : i % 2 ? 'click2' : 'click', volume: 0.28}) as SfxHit);
    case 'cta':
      return [{at: f(0.15), name: 'pop', volume: 0.24}, {at: f(s.typeAt), name: 'typing', volume: 0.14}, {at: f(s.sendAt), name: 'click', volume: 0.3}, {at: f(s.big.at + 0.05), name: 'success', volume: 0.3}];
  }
};

/** 整片音效。scenes 里的时间已经是本幕秒，这里加上 from 换回成片帧。 */
export const sheetSfx = (sheet: Sheet, fps = 30): SfxHit[] => {
  const f = (s: number) => Math.round(s * fps);
  const hits = sheet.scenes.flatMap((s) => sceneSfx(s, f).map((h) => ({...h, at: h.at + f(s.from)})));
  return [...hits, ...blurSwapSfx(sheet.scenes.map((s) => ({at: s.from, node: null})), fps)].filter((h) => h.at >= 0).sort((a, b) => a.at - b.at);
};
