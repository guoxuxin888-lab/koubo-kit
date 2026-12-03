// 口播提示（Cue）：把“讲到哪、亮哪个”写成一串时间点，所有结构模板共用。
//
//   cues={[
//     {at: 0.4, show: ['a', 'b', 'c'], stagger: 0.12},  // 依次出现
//     {at: 3.2, focus: 'b'},                            // b 亮，其余压暗
//     {at: 6.0, mark: 'b', focus: null},                // b 打勾，恢复全亮
//   ]}
//
// 每个元素的状态会一直保留，直到被后面的 cue 改掉 —— 这就是“母图回访”。
import {useMemo} from 'react';
import {E, track, useSec} from './time';

export type Ids = string | string[];
export type Cue = {
  at: number;
  show?: Ids;
  hide?: Ids;
  /** 聚焦：这些亮，其余可见元素压暗；null = 取消聚焦 */
  focus?: Ids | null;
  /** 标记：已完成 / 已揭晓 / 打勾，具体含义由模板决定 */
  mark?: Ids;
  unmark?: Ids;
  /** show 列表内依次出现的间隔（秒） */
  stagger?: number;
  dur?: number;
};

export type Snap = {
  vis: number; // 0 隐藏 → 1 可见
  foc: number; // 1 = 正被聚焦
  dim: number; // 1 = 别人被聚焦，自己压暗
  mark: number; // 1 = 已标记
  shownAt: number; // 最近一次出现的时间（秒），未出现为 Infinity
  markedAt: number;
  focusAt: number;
};

type K = {at: number; vis: number; foc: number; dim: number; mark: number; dur?: number};

const arr = (x: Ids | null | undefined): string[] => (x == null ? [] : Array.isArray(x) ? x : [x]);

export const resolveCues = (cues: Cue[], ids: string[]) => {
  const st: Record<string, {vis: number; mark: number}> = {};
  ids.forEach((id) => (st[id] = {vis: 0, mark: 0}));
  const keys: Record<string, K[]> = {};
  const shown: Record<string, number> = {};
  const marked: Record<string, number> = {};
  const focused: Record<string, number> = {};
  ids.forEach((id) => {
    keys[id] = [];
    shown[id] = Infinity;
    marked[id] = Infinity;
    focused[id] = Infinity;
  });
  let focusSet: Set<string> | null = null;
  const sorted = [...cues].sort((a, b) => a.at - b.at);
  for (const c of sorted) {
    const showList = arr(c.show);
    const offset = (id: string) => (c.stagger ? Math.max(0, showList.indexOf(id)) * c.stagger : 0);
    showList.forEach((id) => {
      if (!st[id]) return;
      if (st[id].vis === 0) shown[id] = c.at + offset(id);
      st[id].vis = 1;
    });
    arr(c.hide).forEach((id) => st[id] && (st[id].vis = 0));
    if (c.focus !== undefined) {
      focusSet = c.focus === null ? null : new Set(arr(c.focus));
      arr(c.focus).forEach((id) => {
        if (!st[id]) return;
        if (st[id].vis === 0) shown[id] = c.at;
        st[id].vis = 1;
        focused[id] = c.at;
      });
    }
    arr(c.mark).forEach((id) => {
      if (!st[id]) return;
      st[id].mark = 1;
      marked[id] = c.at;
    });
    arr(c.unmark).forEach((id) => st[id] && (st[id].mark = 0));
    for (const id of ids) {
      const f = focusSet;
      keys[id].push({
        at: c.at + (showList.includes(id) ? offset(id) : 0),
        vis: st[id].vis,
        foc: f && f.has(id) ? 1 : 0,
        dim: f && !f.has(id) ? 1 : 0,
        mark: st[id].mark,
        dur: c.dur,
      });
    }
  }
  return {keys, shown, marked, focused};
};

/** 返回 (id) => 当前时刻的状态快照。dur 是状态过渡时长。 */
export const useCues = (cues: Cue[], ids: string[], dur = 0.55) => {
  const t = useSec();
  const resolved = useMemo(() => resolveCues(cues, ids), [cues, ids]);
  return (id: string): Snap => {
    const ks = resolved.keys[id] ?? [];
    const field = (f: 'vis' | 'foc' | 'dim' | 'mark') =>
      track(
        t,
        ks.map((k) => ({at: k.at, v: k[f], dur: k.dur})),
        dur,
        E.out,
        0,
      );
    return {
      vis: field('vis'),
      foc: field('foc'),
      dim: field('dim'),
      mark: field('mark'),
      shownAt: resolved.shown[id] ?? Infinity,
      markedAt: resolved.marked[id] ?? Infinity,
      focusAt: resolved.focused[id] ?? Infinity,
    };
  };
};

/** 一串时间点里，当前处在第几个（-1 表示还没开始）。 */
export const stepIndex = (t: number, ats: number[]) => {
  let i = -1;
  ats.forEach((a, k) => {
    if (t >= a) i = k;
  });
  return i;
};
