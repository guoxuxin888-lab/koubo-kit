// 竖版演示用口播字幕：vibe-oss 原片前 22 秒（sample/portrait-sample.mp4 + voice-clean.wav），由字幕.srt 生成。
// 演示合成里卡片上的字是各模板自己的示例文案，和这段口播内容无关。
import {Line} from '../core/captions';

export const PORTRAIT_LINES: Line[] = [
 {
  "from": 0,
  "to": 2.3,
  "text": "你现在看到的这23段画面"
 },
 {
  "from": 2.3,
  "to": 3.133,
  "text": "没有一个画师"
 },
 {
  "from": 3.133,
  "to": 3.866,
  "text": "没有一个剪辑"
 },
 {
  "from": 3.866,
  "to": 4.666,
  "text": "也没有人"
 },
 {
  "from": 4.666,
  "to": 6.5,
  "text": "买任何的版权的歌曲"
 },
 {
  "from": 6.5,
  "to": 8.433,
  "text": "全都是AI写代码做出来的"
 },
 {
  "from": 8.533,
  "to": 9.933,
  "text": "做视频的门槛"
 },
 {
  "from": 9.933,
  "to": 11.366,
  "text": "真的被拉到了"
 },
 {
  "from": 11.366,
  "to": 12.1,
  "text": "最低了"
 },
 {
  "from": 12.1,
  "to": 14.066,
  "text": "我把这套东西直接开源"
 },
 {
  "from": 14.066,
  "to": 15.866,
  "text": "你免费拿去用"
 },
 {
  "from": 15.933,
  "to": 18.4,
  "text": "以前你做一个2分钟的知识动画"
 },
 {
  "from": 18.4,
  "to": 19.466,
  "text": "你找动画公司"
 }
];

/** 重点词（与字幕同时刻） */
export const PORTRAIT_HIGHLIGHTS = [{"from":0,"to":2.3,"text":"23段"},{"from":12.1,"to":14.066,"text":"开源"},{"from":14.066,"to":15.866,"text":"免费拿去用"}];

/** 两行一组字幕的起句 */
export const PORTRAIT_PAIR_STARTS = ["你现在看到的这23段画面","也没有人","做视频的门槛","我把这套东西直接开源","你找动画公司"];

/** 字幕拆行时不拆开的词 */
export const PORTRAIT_KEEP = ['23段', '开源', '免费', 'AI', '知识动画', '动画公司'];
