// 口播片配乐总谱模板（例子是 2026-11-09 vibe-oss《Vibe大赏知识工作台和skill免费开源》，作者认可）。
// 写法：
// 1. 先列口播的情绪转折（开头抓人 → 痛点 → 转折 → 展示 → 怎么用 → 金句前安静 → 高潮 → 片尾），每个转折写成一段。
// 2. 选 bpm：一小节（4 拍）最好接近一两句话，口播片常用 96–108。小节长 = 240 / bpm 秒。
// 3. 每段 bars = 这段口播长度 ÷ 小节长取整，段落交界尽量落在转折那句话开头 ±0.3 秒（cues 写小节号，跑完看输出的秒对不对）。
// 4. tension 决定谁演奏：0.05 和弦 · 0.28 铺底 · 0.42 低音 · 0.62 鼓 · 0.78 细碎节奏 · 0.85 高音点缀。
//    说话段 0.45–0.72；开头和高潮 0.84–0.9；金句前抽空到 0.1–0.2；片尾 0.3 慢慢收。全片只留一个最大的起（tension 0.9 + motifOctave 5）。
// 5. Film.tsx 里音量：人声 voiceGain 0.5 时，音乐说话段 0.15、开头 0.2、高潮 0.19、片尾没人声 0.36，最后 1.6 秒淡出（比人声低约 10 dB）。
// 6. 画面动作用 core/beat.ts 的 onBeat 对到半拍上（最多挪 0.15 秒），重点动作对整拍、对段落线。
// vibe-oss 的段落（100 BPM，一小节 2.4 秒，成片秒 = (小节 − 1) × 2.4）：
//   bar 1   0.0   开头：23 段画面同时在播，一上来就满编制
//   bar 5   9.6   门槛拉到最低：鼓先退，只剩低音往下走
//   bar 6  12.0   “我把这套东西直接开源”：主和弦，动机升八度
//   bar 8  16.8   以前：小调、慢下来
//   bar 14 31.2   现在呢：转亮，律动回来
//   bar 24 55.2   22 种画风一种一种点：节奏最密
//   bar 35 81.6   怎么用：轻一点，留给口播
//   bar 42 98.4   新时代 / 改变是最痛苦的：几乎抽空
//   bar 44 103.2  用上打火机：全部进来（全片唯一的大起）
//   bar 48 112.8  口播说完：片尾链接停 6 秒，慢慢收
export default {
  title: 'koubo-music',
  bpm: 100,
  meter: 4,
  key: 'D',
  mode: 'aeolian', // 先压后扬的内容用小调；轻松、生活类可用 'ionian' / 'mixolydian'
  palette: 'glass-pulse', // AI、科技题；其他音色见 vibe-studio/engine/voices.mjs
  seed: 47,
  motif: {name: 'spark', notes: [[0, 1, 0.5, 0.7], [0.5, 5, 0.5, 0.62], [1, 4, 1, 0.72], [2, 3, 1, 0.64], [3, 5, 1, 0.6]]},
  sections: [
    {id: 'grid', role: '开头抓人：满编制', bars: 4, tension: 0.84, harmony: ['i', 'VI', 'III', 'VII'], motif: true},
    {id: 'floor', role: '下坠：鼓退，低音下行', bars: 1, tension: 0.44, harmony: ['iv']},
    {id: 'open', role: '主题句：主和弦，动机升八度', bars: 2, tension: 0.9, harmony: ['i', 'VII'], motif: true, motifOctave: 5},
    {id: 'before', role: '痛点：慢、暗', bars: 6, tension: 0.46, harmony: ['i', 'iv', 'VI', 'Vsus4']},
    {id: 'now', role: '转折：转亮，律动回来', bars: 10, tension: 0.66, harmony: ['VI', 'III', 'VII', 'i']},
    {id: 'styles', role: '展示：最密', bars: 11, tension: 0.72, harmony: ['i', 'VI', 'III', 'VII'], motif: true},
    {id: 'howto', role: '怎么用：轻，留给口播', bars: 7, tension: 0.52, harmony: ['VI', 'VII', 'i', 'i']},
    {id: 'quiet', role: '金句前：抽空', bars: 2, tension: 0.12, harmony: ['iv', 'Vsus4']},
    {id: 'fire', role: '高潮：全部进来', bars: 4, tension: 0.9, harmony: ['i', 'VI', 'III', 'VII'], motif: true, motifOctave: 5},
    {id: 'tail', role: '片尾：慢慢收', bars: 3, tension: 0.3, harmony: ['VI', 'i', 'i']},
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
