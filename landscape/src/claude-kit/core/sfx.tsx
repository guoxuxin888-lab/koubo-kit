// 音效系统：声音挂在画面动作上，不按“出现就 whoosh”平铺。
// 素材取自作者音效库 D:\1、作者\音效库（sfx_index.json），裁成短片段、峰值统一 -6 dBFS，放 public/claude-kit/sfx。
// peak = 片段里最响那一下的秒数（实测）。默认把峰值对准动作帧；anchor 'start' 的（打字、滴答、马克笔）对准开始。
// 用法：<SfxTrack hits={[{at: 动作帧, name: 'pen'}]} />。分层与密度规矩见 README「音效」。
import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from 'remotion';

export const KIT_SFX = {
  'whoosh-soft': {src: 'claude-kit/sfx/whoosh-soft.mp3', peak: 0.186, vol: 0.3}, // 镜头动：人物缩成小窗 / 卡片滑入
  'whoosh-fast': {src: 'claude-kit/sfx/whoosh-fast.mp3', peak: 0.106, vol: 0.3}, // 快切、短距离甩入
  'whoosh-cine': {src: 'claude-kit/sfx/whoosh-cine.mp3', peak: 0.489, vol: 0.35}, // 大画面推近、主场景登场（峰值对准落位）
  'impact-deep': {src: 'claude-kit/sfx/impact-deep.mp3', peak: 0.002, vol: 0.45}, // 重点落地：开场第一帧、标题砸下
  'impact-big': {src: 'claude-kit/sfx/impact-big.mp3', peak: 1.182, vol: 0.4}, // 章节级高潮（自带 1.2s 前冲）
  'riser': {src: 'claude-kit/sfx/riser.mp3', peak: 1.663, vol: 0.32, anchor: 'peak'}, // 揭晓前上升（峰值对准揭晓那一帧）
  'subdrop': {src: 'claude-kit/sfx/subdrop.mp3', peak: 0.007, vol: 0.4}, // 情绪下坠、反转
  'page': {src: 'claude-kit/sfx/page.mp3', peak: 0.215, vol: 0.4}, // 纸 / 文档出现、卡片翻面
  'page2': {src: 'claude-kit/sfx/page2.mp3', peak: 0.14, vol: 0.35}, // 同上，第二个版本（轮换用）
  'pen': {src: 'claude-kit/sfx/pen.mp3', peak: 0.017, vol: 0.4}, // 红笔划掉
  'marker': {src: 'claude-kit/sfx/marker.mp3', peak: 0.317, vol: 0.3, anchor: 'start'}, // 马克笔刷过（start 对准刷的起点）
  'land': {src: 'claude-kit/sfx/land.mp3', peak: 0.006, vol: 0.4}, // 卡片 / 封面 / 便利贴落下
  'stamp': {src: 'claude-kit/sfx/stamp.mp3', peak: 0.004, vol: 0.5}, // 盖章
  'touch': {src: 'claude-kit/sfx/touch.mp3', peak: 0.002, vol: 0.3}, // 手写字出现、轻触
  'click': {src: 'claude-kit/sfx/click.mp3', peak: 0.002, vol: 0.25}, // 界面选中、逐项点亮
  'click2': {src: 'claude-kit/sfx/click2.mp3', peak: 0.002, vol: 0.25}, // 同上，第二个版本
  'mouse': {src: 'claude-kit/sfx/mouse.mp3', peak: 0.002, vol: 0.3}, // 录屏里点鼠标
  'typing': {src: 'claude-kit/sfx/typing.mp3', peak: 1.143, vol: 0.16, anchor: 'start'}, // 录屏里打字（start 对准开始打）
  'pop': {src: 'claude-kit/sfx/pop.mp3', peak: 0.002, vol: 0.25}, // 小标签 / 气泡弹出
  'ding': {src: 'claude-kit/sfx/ding.mp3', peak: 0.009, vol: 0.3}, // 结论、数字被看清那一下
  'tick': {src: 'claude-kit/sfx/tick.mp3', peak: 0.002, vol: 0.22, anchor: 'start'}, // 数字滚动（start 对准开始数）
  'success': {src: 'claude-kit/sfx/success.mp3', peak: 0.254, vol: 0.3}, // 完成、成片、合成
  'glitch': {src: 'claude-kit/sfx/glitch.mp3', peak: 0.308, vol: 0.3}, // 彩条梗、故障切换
  'snap': {src: 'claude-kit/sfx/snap.mp3', peak: 0.013, vol: 0.35}, // 一键替换、变身
  // ── 层音（2026-10-11 按作者《6.10 音效组合玩法》补：动势 / 底层 / 收尾） ──
  'swell': {src: 'claude-kit/sfx/swell.mp3', peak: 2.137, vol: 0.28}, // 慢慢堆起，峰值在尾（Swell + Impact 的前半）
  'drone': {src: 'claude-kit/sfx/drone.mp3', peak: 1.006, vol: 0.1, anchor: 'start'}, // 低沉底层，铺 4 秒（只当底，不抢口播）
  'zap': {src: 'claude-kit/sfx/zap.mp3', peak: 0.003, vol: 0.22}, // 电流、科技感切换
  'stinger': {src: 'claude-kit/sfx/stinger.mp3', peak: 0.014, vol: 0.28}, // 短促一刺：悬念揭晓、顿点
  'bassdrop': {src: 'claude-kit/sfx/bassdrop.mp3', peak: 0.003, vol: 0.35}, // 低频下坠：段落落地、收尾
  // ── 综艺 / 拟声（2026-10-20 为 CK52 情绪词、人名条、残影从作者音效库裁：02 综艺强调、05 成功奖励、Foley） ──
  'ding3': {src: 'claude-kit/sfx/ding3.mp3', peak: 0.286, vol: 0.28, anchor: 'start'}, // 叮叮叮三声：强调三遍、列点连弹
  'idea': {src: 'claude-kit/sfx/idea.mp3', peak: 0.129, vol: 0.3}, // 叮-灵光一现：“有想法了”“有办法了”
  'squash': {src: 'claude-kit/sfx/squash.mp3', peak: 0.005, vol: 0.32}, // 综艺挤压：字撞到一起压扁、搞笑放大缩小
  'maraca': {src: 'claude-kit/sfx/maraca.mp3', peak: 0.027, vol: 0.22, anchor: 'start'}, // 沙锤：摇摆、晃动、俏皮
  'knock': {src: 'claude-kit/sfx/knock.mp3', peak: 0.163, vol: 0.32}, // 清脆敲击：逐字交替放大（敲锣打鼓）、吐槽点睛
  'zipper': {src: 'claude-kit/sfx/zipper.mp3', peak: 0.454, vol: 0.32}, // 拉链：字上下错开再咬合
  'tear': {src: 'claude-kit/sfx/tear.mp3', peak: 0.122, vol: 0.32}, // 撕纸：撕裂字、撕开揭晓
  'coins': {src: 'claude-kit/sfx/coins.mp3', peak: 0.394, vol: 0.26}, // 金币散落：Q / 数字带残影、赚到
  'sparkle': {src: 'claude-kit/sfx/sparkle.mp3', peak: 0.156, vol: 0.24}, // 闪亮提示：名字发光出场、闪亮登场
  'gear': {src: 'claude-kit/sfx/gear.mp3', peak: 0.678, vol: 0.26, anchor: 'start'}, // 齿轮转动：几个词聚到一起、圆柱滚动
  'fail': {src: 'claude-kit/sfx/fail.mp3', peak: 0.183, vol: 0.34}, // 错误-轻柔：失望下垂、电量耗尽倒下
  // ── VI 玩具动效（2026-10-29：塑料体块落桌、弹出） ──
  'toy-drop': {src: 'claude-kit/sfx/toy-drop.mp3', peak: 0.504, vol: 0.3}, // 物件掉到桌面（Foley 掉落）：ViIcon / ViBlock 掉落回弹
  'toy-pop': {src: 'claude-kit/sfx/toy-pop.mp3', peak: 0.002, vol: 0.28}, // 软塑弹出：ViChip / 数字牌 pop
  // ── 武器（2026-11-12 为竖版 CK89 对决场景从作者音效库 09_武器打斗 裁；竖版 scripts/make-showdown-sfx.mjs 重出） ──
  'gunshot': {src: 'claude-kit/sfx/gunshot.mp3', peak: 0.009, vol: 0.3}, // 单发枪声 0.3 秒：连发 = 每 0.1 秒排一发，和火光一一对上
  'gun-cock': {src: 'claude-kit/sfx/gun-cock.mp3', peak: 0.201, vol: 0.32}, // 拉栓上膛：机关枪亮出来、“准备好了”
  'blade': {src: 'claude-kit/sfx/blade.mp3', peak: 0.077, vol: 0.3}, // 刀出鞘 / 刀光：砍刀亮出来、“一刀”
} as const;
export type KitSfxName = keyof typeof KIT_SFX;

/** 音效总增益：2026-10-11 作者听《用AI做自媒体》反馈“音效有点小” → 整体 ×1.7（约 +4.6 dB），各声音相对轻重不变 */
export const SFX_MASTER = 1.7;
export type SfxHit = {
  /** 画面动作发生的帧（相对当前 Sequence） */
  at: number;
  name: KitSfxName;
  /** 覆盖默认音量（默认值已按人声 −6~−12 dB 调过） */
  volume?: number;
};

/**
 * 组合音效（笔记《6.10 音效组合玩法》：底层 + 动势 + 落点，组合不是叠加）。
 * 每层 [声音, 相对动作帧的偏移（帧，峰值对准）, 音量?]；用 combo(name, 动作帧) 展开成 SfxHit[]。
 * 一段里只留一个真正的重拍：trailer / brand / land 全片各用 1–2 次。
 */
export const SFX_COMBOS = {
  reveal: [['riser', 0], ['impact-deep', 0]], // Riser + Hit：先蓄力再钉住，关键字/主题出现
  trailer: [['riser', 0], ['whoosh-fast', -2], ['impact-deep', 0]], // Riser + Swish + Hit：高光章节、主题落版
  push: [['riser', 0, 0.2], ['whoosh-cine', 0]], // Riser + Whoosh：大画面推近/登场
  turn: [['swell', 0], ['impact-deep', 1, 0.32]], // Swell + Impact：前后对比、结果翻面
  land: [['bassdrop', 0], ['impact-deep', 10, 0.34]], // Bass Drop + Hit：Drop 先行，Hit 延后 10 帧，压住收尾
  brand: [['impact-deep', 0], ['subdrop', 0, 0.3]], // Deep Boom + Sub Drop：片头第一帧
  stampHit: [['stamp', 0], ['impact-deep', 0, 0.22]], // 盖章 + 轻重拍：结论被盖实
  operate: [['mouse', 0], ['typing', 5, 0.12]], // Click + Typing：Click 先行 5 帧，录屏操作
  tech: [['glitch', 0], ['zap', 2]], // Glitch + Zap：彩条梗、AI/设备异常切换
  question: [['drone', 0]], // 底层：抛出问题时铺一层低音，答案揭晓再给落点
} as const satisfies Record<string, readonly (readonly [KitSfxName, number, number?])[]>;
export type SfxComboName = keyof typeof SFX_COMBOS;

/** 把组合展开成音效列表：at = 动作帧；gain 乘在每层音量上 */
export const combo = (name: SfxComboName, at: number, gain = 1): SfxHit[] =>
  (SFX_COMBOS[name] as readonly (readonly [KitSfxName, number, number?])[]).map(([n, off, v]) => ({
    at: Math.round(at) + off,
    name: n,
    volume: (v ?? (KIT_SFX[n] as {vol: number}).vol) * gain,
  }));

export type SfxSourceOverrides = Partial<Record<KitSfxName, {src: string; peak: number; anchor?: 'start' | 'peak'}>>;

/** Per-film trimmed/level-matched derivatives; omitted overrides keep the library source unchanged. */
export const SfxTrack: React.FC<{hits: SfxHit[]; /** 本条片子再乘的增益，默认 1 */ gain?: number; sourceOverrides?: SfxSourceOverrides}> = ({hits, gain = 1, sourceOverrides}) => {
  const {fps} = useVideoConfig();
  return (
    <>
      {hits.map((h, i) => {
        const s = {...KIT_SFX[h.name], ...sourceOverrides?.[h.name]} as {src: string; peak: number; vol: number; anchor?: 'start' | 'peak'};
        const lead = s.anchor === 'start' ? 0 : Math.round(s.peak * fps);
        const start = Math.round(h.at) - lead;
        const trim = start < 0 ? -start : 0;
        return (
          <Sequence key={i} from={Math.max(0, start)} layout="none">
            <Audio src={staticFile(s.src)} volume={Math.min(1, (h.volume ?? s.vol) * SFX_MASTER * gain)} trimBefore={trim || undefined} />
          </Sequence>
        );
      })}
    </>
  );
};
