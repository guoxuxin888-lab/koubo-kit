// vibe-oss 全片配乐（vibe-studio 作曲引擎，原创合成，无采样）：100 BPM，一小节 2.4 秒，成片秒 = (小节号 − 1) × 2.4
//   bar 1   0.0   开头：23 段画面同时在播，一上来就满编制（没有画师 / 剪辑 / 版权歌）
//   bar 5   9.6   门槛拉到最低：鼓先退，只剩低音往下走
//   bar 6  12.0   “我把这套东西直接开源”：主和弦，动机升八度
//   bar 8  16.8   以前：小调、慢下来，压在“3 到 8 千”“两个星期”下面
//   bar 14 31.2   现在呢：转亮，律动回来
//   bar 24 55.2   里面有什么：22 种画风一种一种点，节奏最密
//   bar 35 81.6   怎么用：轻一点，留给口播
//   bar 42 98.4   新时代 / 改变是最痛苦的：几乎抽空
//   bar 44 103.2  用上打火机：点着那一下全部进来（全片唯一的大起）
//   bar 48 112.8  口播说完：片尾链接停 6 秒，慢慢收
export default {
  title: 'vibe-oss',
  bpm: 100,
  meter: 4,
  key: 'D',
  mode: 'aeolian',
  palette: 'glass-pulse',
  seed: 47,
  motif: {name: 'spark', notes: [[0, 1, 0.5, 0.7], [0.5, 5, 0.5, 0.62], [1, 4, 1, 0.72], [2, 3, 1, 0.64], [3, 5, 1, 0.6]]},
  sections: [
    {id: 'grid', role: '23 段画面：满编制', bars: 4, tension: 0.84, harmony: ['i', 'VI', 'III', 'VII'], motif: true},
    {id: 'floor', role: '门槛拉到最低：鼓退，低音下行', bars: 1, tension: 0.44, harmony: ['iv']},
    {id: 'open', role: '开源：主和弦，动机升八度', bars: 2, tension: 0.9, harmony: ['i', 'VII'], motif: true, motifOctave: 5},
    {id: 'before', role: '以前：慢、暗', bars: 6, tension: 0.46, harmony: ['i', 'iv', 'VI', 'Vsus4']},
    {id: 'now', role: '现在：转亮，律动回来', bars: 10, tension: 0.66, harmony: ['VI', 'III', 'VII', 'i']},
    {id: 'styles', role: '22 种画风：最密', bars: 11, tension: 0.72, harmony: ['i', 'VI', 'III', 'VII'], motif: true},
    {id: 'howto', role: '怎么用：轻，留给口播', bars: 7, tension: 0.52, harmony: ['VI', 'VII', 'i', 'i']},
    {id: 'quiet', role: '新时代：抽空', bars: 2, tension: 0.12, harmony: ['iv', 'Vsus4']},
    {id: 'fire', role: '打火机点着：全部进来', bars: 4, tension: 0.9, harmony: ['i', 'VI', 'III', 'VII'], motif: true, motifOctave: 5},
    {id: 'tail', role: '片尾链接：慢慢收', bars: 3, tension: 0.3, harmony: ['VI', 'i', 'i']},
  ],
  cues: {
    floor: {bar: 5, beat: 1},
    open: {bar: 6, beat: 1},
    before: {bar: 8, beat: 1},
    now: {bar: 14, beat: 1},
    styles: {bar: 24, beat: 1},
    howto: {bar: 35, beat: 1},
    quiet: {bar: 42, beat: 1},
    fire: {bar: 44, beat: 1},
    tail: {bar: 48, beat: 1},
  },
};
