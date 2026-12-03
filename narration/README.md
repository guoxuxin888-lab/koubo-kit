# 配音片工程（人不出镜）

没有真人出镜的片子：一段配音（自己录，或用配音工具生成）+ 画面。一份片表同时出横版 1920×1080 和竖版 1080×1920。

## 和别的工程的关系

- **动效库只在 `../landscape/src/claude-kit`**，本工程经 `src/kit.ts` 引用，不复制。
- **依赖借用横版工程**：先在 `../landscape` 里 `npm install`（安装脚本加 `-WithNarration` 会做），再在本目录跑 `npm run film -- setup`：建一个指向 `../landscape/node_modules` 的联接，并从横版拷字体和音效。本目录**不要 `npm install`**。
- 渲染借横版 `scripts/render-film.mjs`，母带借 `../rough-cut`（成片 −13 LUFS）。
- `public/` 里不要放联接或快捷方式，打包渲染会出错。

## 先渲示例

示例 `auto-oss` 是 vibe-studio 开源介绍的配音，片表是程序按原稿自动排的：

```bash
npm run film -- setup
npm run film -- build auto-oss
npm run film -- render auto-oss 竖
```

成片在 `projects/auto-oss/delivery/`。去掉 `竖` 就横竖都出。

## 做一条片

```bash
npm run film -- new my-slug "片名"
```

1. **配音**：放 `public/projects/<slug>/voice.wav`，原稿放 `projects/<slug>/source/原稿.txt`。
2. **字幕**：字用原稿，时间按配音识别对上（起点误差中位 0.1 秒以内）。对得上不足四成的句子会点名，要听一下。

   ```bash
   node scripts/captions.mjs public/projects/my-slug/voice.wav projects/my-slug/source/原稿.txt projects/my-slug/source/字幕.srt
   ```

3. **素材**：给素材文件夹（`=说明`；别人的素材加 `!peer`），或加 `--cases` 用 koubo 的案例画面库。程序会自动打码、记原路径和 SHA-256，出 `assets.json` 和打码检查图 `assets-check.jpg`。**检查图一定要人看一眼**：半透明水印、Logo 图形 OCR 认不出。要打码的词写在 `library/mask-rules.json`。

   ```bash
   node scripts/assets.mjs my-slug --from "D:/素材/主图=团购主图" --from "D:/素材/同行=同行主图!peer" --cases
   ```

4. **冷开场**（可选）：开头是观点句、后面有证据画面时，`draft` 会提示把证据句挪到最前。配音在句间停顿处剪开重拼，原件备份在 `source/原始/`。

   ```bash
   node scripts/coldopen.mjs my-slug --apply
   ```

5. **片表**：按原话自动排画面，屏上的字只取原话里的关键词，整句交给字幕。每屏按 ①视频案例 ②图片案例 ③动画模板 ④金属卡关键词 找，不出纯文字屏。手改过的不覆盖，重排加 `--force`。

   ```bash
   node scripts/draft.mjs my-slug --title "片名"
   ```

6. `npm run film -- build my-slug` → `npm run film -- still my-slug 5 20 40 --comp FilmV` 看帧 → `npm run film -- render my-slug`。

手写片表也行：改 `projects/<slug>/sheet.json`，再 build、看帧、渲染。场景有 title、proof（证据画面）、wall（视频 / 图片墙）、reel（点名换片）、icon（金属卡关键词）、points（分步页签）等，格式看示例的 `sheet.json` 和 `src/engine/types.ts`。

## 授权

和仓库其他部分一样：代码 MIT。示例 `auto-oss` 的配音是作者自己的声音，只许在本项目里演示；画风示意片来自 [vibe-studio](https://github.com/guoxuxin888-lab/vibe-studio)。原片里讲到的三国演义片段没有公开，示例里那一屏换成了画风示意片。
