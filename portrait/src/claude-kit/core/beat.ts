// 画面动作卡音乐拍子（作者 2026-11-09：“以后就这么做，画面动作卡到音乐拍子上”）。横竖两个工程各一份，内容相同。
// 口播片的动作本来按“说到哪个字”定时间；onBeat 把它挪到最近的半拍上，但最多挪 maxShift（默认 0.15 秒），
// 挪多了就不挪——宁可不卡拍，也不让画面和口播的字脱节。
// 配乐用 vibe-studio 引擎生成时，make-music.mjs 会写出 music.timeline.json（bpm、各段起点），直接拿 bpm 来建拍格。
//
//   import timeline from '<public>/projects/<slug>/music.timeline.json';
//   const G = beatGrid(timeline.bpm);        // 音乐从成片 0 秒开始；不是就传 offset = 音乐第一拍在成片的秒
//   const at = onBeat(11.37, G);             // 11.37 → 11.40（100 BPM 半拍 0.3 秒）
//   const ats = onBeats([2.3, 3.13, 4.9], G);
//   const strong = onBeat(103.25, G, {div: 1});  // 重点动作对整拍
export type BeatGrid = {bpm: number; /** 音乐第一拍在成片的秒 */ offset: number};

export const beatGrid = (bpm: number, offset = 0): BeatGrid => ({bpm, offset});
export const beatLen = (g: BeatGrid) => 60 / g.bpm;

export type OnBeatOptions = {
  /** 每拍分几格：2 = 半拍（默认），1 = 整拍（重点动作），4 = 十六分 */
  div?: number;
  /** 最多挪多少秒，超过就保持原时间（默认 0.15，和口播的字对不上就不挪） */
  maxShift?: number;
};

/** 某个动作的秒 → 最近的拍格（挪不动就原样返回） */
export const onBeat = (sec: number, g: BeatGrid, {div = 2, maxShift = 0.15}: OnBeatOptions = {}) => {
  const unit = beatLen(g) / div;
  const snapped = g.offset + Math.round((sec - g.offset) / unit) * unit;
  return Math.abs(snapped - sec) <= maxShift + 1e-6 ? +snapped.toFixed(4) : sec;
};

export const onBeats = (secs: number[], g: BeatGrid, o?: OnBeatOptions) => secs.map((s) => onBeat(s, g, o));

/** 第 n 小节第 beat 拍（都从 1 数）在成片的秒，写音乐段落线、作品秀切点用 */
export const barAt = (g: BeatGrid, bar: number, beat = 1, meter = 4) => g.offset + ((bar - 1) * meter + (beat - 1)) * beatLen(g);

/** 自检：一组动作里有几个落在拍格上（交片前打印，卡拍率太低说明配乐速度和口播节奏不合） */
export const beatReport = (secs: number[], g: BeatGrid, div = 2, tol = 1 / 30) => {
  const unit = beatLen(g) / div;
  const hit = secs.filter((s) => {
    const r = (s - g.offset) / unit;
    return Math.abs(r - Math.round(r)) * unit <= tol;
  }).length;
  return {hit, total: secs.length, rate: secs.length ? hit / secs.length : 0};
};
