---
name: koubo-narration
description: 人不出镜的配音片（配音 + 画面，一份片表出横版和竖版）：配音和原稿对出字幕、素材自动找和打码、按原话自动排片表、渲染和母带。用户说做一条不露脸 / 无人出镜 / 配音解说 / 纯画面的片子，或给了录音（mp3 / wav）和原稿、字幕让剪成片时使用。真人对着镜头讲的口播用 koubo-cut（竖版）或 koubo-production（横版）。
---

# 人不出镜的配音片

工程在仓库的 `narration/`，命令都在那个目录里跑。它借横版工程 `../landscape` 的依赖和动效库：**不要在 narration 里 `npm install`**，第一次先跑 `npm run film -- setup`（建依赖联接、拷字体和音效）。横版没装依赖的，先重新跑仓库安装脚本加 `-WithNarration`。

详细用法看 `narration/README.md`。

## 流程

1. **建片**：`npm run film -- new <slug> "片名"`（slug 小写英文、数字、连字符）。
2. **配音**：放 `public/projects/<slug>/voice.wav`（mp3 先用 ffmpeg 转 wav），原稿放 `projects/<slug>/source/原稿.txt`。只有字幕没有原稿的，把字幕的字连起来当原稿。
3. **字幕**：

   ```
   node scripts/captions.mjs public/projects/<slug>/voice.wav projects/<slug>/source/原稿.txt projects/<slug>/source/字幕.srt
   ```

   字用原稿、时间按配音识别对上。对得上不足四成的句子会点名，告诉用户要听一下。
4. **素材**：问用户要素材文件夹（他做过的东西的截图、录屏、成品），再跑：

   ```
   node scripts/assets.mjs <slug> --from "<文件夹>=<这是什么>" [--from "<别人的素材>=<说明>!peer"] [--cases]
   ```

   会自动打码（品牌名、电话，词表在 `library/mask-rules.json`）、记来源，出 `assets-check.jpg`。**打码检查图要给用户看一眼**：半透明水印、Logo 图形认不出来。
5. **片表**：`node scripts/draft.mjs <slug> --title "片名"`。每屏按 ①视频案例 ②图片案例 ③动画模板 ④金属卡关键词 找，不出纯文字屏；屏上只放关键词，整句交给字幕。手改过的不覆盖，重排加 `--force`。
6. **看帧、出片**：

   ```
   npm run film -- build <slug>
   npm run film -- still <slug> 5 20 40 --comp FilmV
   npm run film -- render <slug> 竖      （横 / 竖 / 不写=都出）
   ```

   成片在 `projects/<slug>/delivery/`，已经母带到 −13 LUFS。

## 规矩

- 讲到“做了什么”，画面要放真做出来的东西；找不到就列出来问用户要，不要拿不相干的图凑。
- 别人的素材加 `!peer`，打码、记来源；客户的东西没打码不能用。
- 竖版留白：左右 ≥ 90 px，内容在 y 270–1250，块与块之间 ≥ 70 px。
- 交付时说清：成片路径和时长、每屏用了什么、哪几屏没有真画面用了什么替代、哪些没看过 / 没听过。
