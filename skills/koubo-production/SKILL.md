---
name: koubo-production
description: 用 koubo-kit 把真人口播原片和定稿做成横版或竖版成片：备料、校字幕、剪辑表、人物框变形（CK88）、按口播查动效模板、原创配乐、画面卡拍、分段渲染和交付检查。用户给了口播原片和稿子、要剪口播视频、要用动效库、要配乐卡拍时使用。
---

# 口播出片（koubo-kit）

仓库根目录里：横版工程 `landscape/`，竖版工程 `portrait/`，工具 `tools/`，本说明 `skills/koubo-production/`。命令都在对应工程目录下跑。

## 先问齐三样

1. **原片路径**：手机或相机导出的原文件，不用先剪。
2. **定稿**：粘贴或文件，用来校对字幕。
3. **横版还是竖版、发在哪里**：决定画幅、字幕位置、要不要做敏感词替换。

可选：剪映等工具导出的 SRT（比本地识别准）、要放进片子的作品图和真实数字、要打码的东西。缺事实就问，不要自己编数字。

## 一次出整片的 7 步

详细写法见 [references/raw-to-film.md](references/raw-to-film.md)，横版完整例子是 `landscape/src/films/vibe-oss/`。

1. **备料**：
   ```bash
   npm run film -- new <slug> "<片名>"
   node ../tools/koubo-prep.mjs <原片> <slug>
   ```
   产出：H.264 画面、48k 人声、建议音量、停顿点、本地识别字幕。识别模型放 `tools/asr/`，也可以用环境变量 `WHISPER_MODEL` 指定。字幕只改识别错字，存成 `projects/<slug>/source/字幕.srt`。口误、事实冲突先问作者，作者说保留就保留。
2. **量脸**：全尺寸抽 4 帧，量出人脸中心传给 `sourceFocus`。人说话晃得多，就逐 0.2 秒跟踪，传 `sourceFocusTrack`，例子见 `projects/vibe-oss/edit/face-track.mjs`。
3. **先查模板，再排人物框和内容**：
   - 每块新内容先跑 `node ../tools/kit-route.mjs "这句口播"`，合适就用模板，库里没有才手写，并写明原因。
   - 在 `Scenes.tsx` 按“新内容”写 BEATS：`content: left / right / wide / none`，重点句加 `focus: true`。再用 `autoStage` 排出人物框（CK88）。
   - 讲话时以圆为主，讲重点、要看清表情时变大卡片，有新内容才换；圆不放右下角。
   - 模板接 CK88 有三种情况：
     - 自带整屏底的（如 CK06）放进 `<CutFilm under>`，外面包 `Sequence`，人物圆用 `box` 放到模板留出的位置；
     - 卡片、图表放进 `stageFree(形状)` 给出的区域；
     - 自带人物机位的模板，只取它的内容部分。
4. **配乐**：复制 [assets/templates/koubo-music/](assets/templates/koubo-music/) 到 `projects/<slug>/edit/music/`，按口播的情绪转折写段落：开头满编制 → 痛点暗 → 转折亮 → 展示最密 → 讲方法轻 → 金句前抽空 → 全片唯一的大起 → 片尾收。然后跑 `node projects/<slug>/edit/music/make-music.mjs`。说话段音乐比人声低约 10 dB。
5. **卡拍**：用 `src/claude-kit/core/beat.ts`，`beatGrid(bpm)` 加 `onBeat(秒)`。所有画面动作、音效、换框的时间都对到最近的半拍上，最多挪 0.15 秒；重点动作对整拍。用 `beatReport` 看卡拍率，目标 90% 以上。
6. **检查和出片**：每段抽一帧看画面（`npm run film -- still <slug> 秒…`），再看换框前后、高潮那一下。然后渲染：
   ```bash
   npm run film -- render <slug> --loudnorm --keep
   ```
   量整片响度，目标 -14 LUFS 左右，真峰值不超过 -1.5 dB。带 `--keep` 渲染，以后小改只重渲那一分钟（`--resume`）。
7. **交付说明**：做了什么、文件在哪、哪几块是手写的、哪里和事实不一致要作者定。

## 规矩

- 字幕照录音实际说的出，只改识别错字。
- 画面上的字只取口播原话和有出处的数字。
- 一条片子只留一个最大的音效，其余是轻的；声音挂在画面动作上。
- 转场要有因果：同一个东西换状态要动过去，不硬切。
- 别人的作品、账号截图默认打码；参考视频只学动效、节奏和场合，不学颜色字体，也不提交进仓库。

## 动效库

- 路由表：[references/claude-kit.md](references/claude-kit.md)，口播信号 → 模板。
- 竖版说明：[references/portrait-kit.md](references/portrait-kit.md)。
- 全部演示合成：在 `landscape/` 或 `portrait/` 里 `npm run dev`。
