// 时间工具：画面动作的时间都从字幕来，不写死秒。
//   T(n)        第 n 行开始说的时刻（n 从 1 起）
//   W(n, '词')  第 n 行里这个词说出来的时刻（按字数比例估）；词不在这一行会直接报错，不会悄悄用错
//   两个都已经对到音乐的半拍上（最多挪 0.15 秒）；重点动作用 B() 对整拍
// 不 import 别的文件，方便单独用 node 跑。
export type Cap = {from: number; to: number; text: string};

export const makeBeats = (caps: Cap[], bpm: number) => {
  const beat = 60 / bpm;
  const snap = (sec: number, div = 2, maxShift = 0.15) => {
    const unit = beat / div;
    const s = Math.round(sec / unit) * unit;
    return Math.abs(s - sec) <= maxShift + 1e-6 ? +s.toFixed(4) : +sec.toFixed(4);
  };
  const line = (n: number) => {
    const l = caps[n - 1];
    if (!l) throw new Error(`没有第 ${n} 行字幕（一共 ${caps.length} 行）`);
    return l;
  };
  const rawW = (n: number, word: string) => {
    const l = line(n);
    const i = [...l.text].findIndex((_, k) => l.text.slice(k).startsWith(word));
    if (i < 0) throw new Error(`第 ${n} 行没有“${word}”，这一行是：${l.text}`);
    return l.from + (i / [...l.text].length) * (l.to - l.from);
  };
  return {
    /** 第 n 行开始（对半拍） */
    T: (n: number) => snap(line(n).from),
    /** 第 n 行里某个词（对半拍） */
    W: (n: number, word: string) => snap(rawW(n, word)),
    /** 第 n 行结束 */
    E: (n: number) => line(n).to,
    /** 任意秒对到整拍（重点动作） */
    B: (sec: number) => snap(sec, 1),
    /** 任意秒对到半拍 */
    b: (sec: number) => snap(sec),
    beat,
  };
};
