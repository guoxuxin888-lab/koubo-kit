# koubo-kit · 拖进口播原片，AI 照卡答几道题，出一条竖版成片

**手机拍的口播原片 → 去停顿、去重说、定响度 → AI 照卡答题（改错字、标重点、选画面）→ 带推镜、字幕排版、音效、原创配乐的竖版成片。**

不收费、不要 API key、全部在你自己电脑上跑。答题用你手上的 AI 就行：WorkBuddy、豆包、Kimi、Claude Code、Codex 都可以，豆包网页版的免费模式也能答。

一个仓库三样东西：**竖版口播一键出片**（主线）、**横版口播**（动效库 + 剪辑表）、**人不出镜的配音片**（配音 + 画面，一份片表出横竖两版）。

作者：**红头巾新哥**。这套工具是我自己每天剪口播用的，开源出来给大家用。

**[→ 使用教程](docs/使用教程.md)**　·　**[→ 案例](docs/案例.md)**　·　**[→ 让 AI 帮你装（AI-INSTALL）](AI-INSTALL.md)**

---

## 成片

| 这条就是仓库里的示例：30 秒原片进去，出 24 秒成片 | 另一条：讲“用 AI 自动剪辑”的口播 |
|---|---|
| [![45岁以上高管出来动不动就摆架子](docs/showcase/demo-9674.jpg)](docs/showcase/demo-9674.mp4) | [![赶紧用上Gemini反重力自动剪辑](docs/showcase/gemini-antigravity.jpg)](docs/showcase/gemini-antigravity.mp4) |
| **[▶ 看成片](docs/showcase/demo-9674.mp4)** · 原片在 [`examples/demo/`](examples/demo/) | **[▶ 看成片](docs/showcase/gemini-antigravity.mp4)** |

示例原片 `examples/demo/IMG_9674.mp4` 和它做好的样子（`portrait/src/films/demo`）都在仓库里：装好以后先渲它，确认环境没问题；再拿这条原片自己走一遍答卡，对照做好的样子看差在哪。

---

## 它做了什么

1. **粗剪**：去气口和长停顿、说了两遍的留后面那遍、删结巴和半句；人声定到 −13.5 LUFS（压缩 + 限幅，不是硬加音量）；默认 1.1 倍速；量出脸在哪。
2. **程序排一版保底片**：开头人物全屏；重点词说出口那一帧推近、说完拉回，带音效；重点句换成排版字幕；讲到“做了什么”自动配你自己的真画面；原创配乐，画面卡拍子。
3. **AI 照卡答题**：程序一张张发卡（粗剪对不对、错字、哪句是重点、这里放什么画面、这个比喻要不要演出来），AI 只回一行 JSON。拿不准就用程序建议，结果不会比保底片差。
4. **体检、出片**：渲染前查字压脸、出界、叠字、响度；出片后母带到 −13 LUFS。

暗色（暖黑舞台）和亮色（奶油舞台）两套，每条片自己选。

---

## 三步上手（Windows）

### 1. 装

三种装法，挑一种：

- **让 AI 装（最省事）**：把这句话发给你的 AI（Claude Code、Codex、WorkBuddy、Kimi Code 这类能跑命令的）：

  > 请按 https://github.com/guoxuxin888-lab/koubo-kit/blob/main/AI-INSTALL.md 帮我把 koubo-kit 装好，并把技能装进你自己。

- **一行命令**：打开 PowerShell，粘贴回车：

  ```powershell
  irm https://raw.githubusercontent.com/guoxuxin888-lab/koubo-kit/main/setup/bootstrap.ps1 | iex
  ```

- **下载压缩包**：GitHub 页面右上角 Code → Download ZIP，解压到**纯英文、没有空格**的路径（比如 `D:\koubo-kit`），双击 `setup\install-windows.cmd`。

默认只装竖版；要横版加 `-WithLandscape`，要配音片加 `-WithNarration`（比如 `setup\install-windows.cmd -WithNarration`）。安装会自动装好 Node、FFmpeg、渲染用的浏览器、识别模型，默认走国内镜像；最后渲一帧示例片到 `out\setup-check.jpg`，并把答卡技能装进你的 AI。第一次大约 10–20 分钟，要下载几百 MB（渲染浏览器约 120 MB、识别模型约 190 MB、工程依赖若干）。装好后随时可以跑 `node koubo\koubo.mjs doctor` 自检。

### 2. 先渲示例片

```powershell
cd portrait
npm run film -- render demo
```

成片在 `portrait\projects\demo\delivery\Film.mp4`。

### 3. 剪你自己的

把口播原片（手机拍的 MOV / MP4 都行）**拖到 `koubo\start-cut.bat` 上**。它会切块、识别，然后打开**片场页面**；照页面上的步骤，把卡片复制给你的 AI，把它回的那一行贴回来。全部答完点“检查”，再点“渲染出片”。

会用 Agent 的，直接跟它说：

> 用 koubo-cut 帮我剪这条口播：D:\视频\原片.MOV

---

## 用哪个 AI

| 你用的 | 怎么答卡 |
|---|---|
| WorkBuddy | 装 `koubo-cut` 技能（安装脚本打包在 `out\skills-zip\`，技能面板里导入），能接 MCP 更稳 |
| Claude Code / Codex / Kimi Code | 安装脚本直接装好 `koubo-cut` 技能，说“用 koubo-cut 帮我剪……” |
| 豆包、Kimi 网页版等只能聊天的 | 用片场页面复制粘贴；先把 `koubo\skills\dist\doubao\口播答卡-智能体设定.md` 里的设定发给它（豆包用免费的快速模式就行） |

每条片开一个新对话，别让它看到别的片子的答案。

### 技能（Skill）

安装脚本会把这几个技能装进你的 AI（Claude Code、Codex 四个都装；Kimi Code 装前三个里的答卡、粗剪和配音片；WorkBuddy 打包答卡技能）：

| 技能 | 干什么 | 在哪 |
|---|---|---|
| `koubo-cut` | 竖版一键出片：从原片开始，照卡答题，检查、渲染 | `koubo/skills/src/koubo-cut.md`（安装时按本机路径生成） |
| `koubo-rough-cut` | 只做粗剪：去停顿、重说留后一遍、定响度、出字幕 | `skills/koubo-rough-cut/` |
| `koubo-production` | 精剪：横版剪辑表、动效库、手写片子 | `skills/koubo-production/` |
| `koubo-narration` | 人不出镜的配音片：配音 + 原稿 → 字幕 → 素材 → 片表 → 成片 | `skills/koubo-narration/` |

不用安装脚本的话，把这些文件夹复制到你 AI 的技能目录（比如 `~/.claude/skills/`）也行。

---

## 换成你自己的样子

- **颜色**：改 `portrait\src\brand.json`（主色、强调色、舞台色），全片跟着变。
- **亮色版**：片表 `film.json` 里加 `"theme": "light"`；新片用 `koubo start <原片> --theme light`。人物全屏时字幕照旧白字黑影，落在奶油舞台上自动换墨黑字、红色重点。
- **案例画面库**：口播讲到“我用 AI 做了什么”，程序会去库里找你做过的东西的画面。用 `node koubo\koubo.mjs cases add <文件> "这段能证明什么"` 把你的截图、录屏加进去；成片目录可以写进 `koubo\config.local.json`（照 `config.example.json`）。
- **片表**：每条片的画面都写在 `portrait\src\films\<片名>\film.json`，不用写代码。能填什么：`node koubo\koubo.mjs types`。

---

## 进阶：横版和动效库

`landscape\` 是横版 1920×1080 工程，适合会用 Claude Code / Codex 的人手写片子：剪辑表出片、人物框跟着内容变形、按口播查模板、原创配乐卡拍子。横版 75 个、竖版 71 个动效模板，演示见下面的[动效模板一览](#动效模板一览)。

横版示例片 `landscape\src\films\vibe-oss`（《Vibe大赏知识工作台和skill免费开源》）可以直接重渲：

```powershell
cd landscape
npm install
npm run film -- render vibe-oss --loudnorm
```

让 AI 做横版：把原片路径、定稿发给它，说“读 `skills\koubo-production\SKILL.md`，照里面的流程做一条横版口播片”。安装脚本会把这个技能一起装进 Claude Code 和 Codex。

---

## 人不出镜的配音片

`narration\` 是配音片工程：没有真人出镜，一段配音（自己录，或用配音工具生成）+ 画面，一份片表同时出横版和竖版。

- **字幕**：字用原稿，时间按配音自动对上。
- **素材**：给它素材文件夹，自动打码（品牌名、电话）、记来源，出一张打码检查图给你过目。
- **片表**：按原话自动排画面，每屏按 视频案例 → 图片案例 → 动画 → 金属卡关键词 找，不出纯文字屏；屏上只放关键词，整句交给字幕。
- **示例** `auto-oss`：vibe-studio 开源介绍的配音，片表是程序自动排的。

```powershell
setup\install-windows.cmd -WithNarration
cd narration
npm run film -- build auto-oss
npm run film -- render auto-oss 竖
```

用法见 [`narration/README.md`](narration/README.md)。

---

## 常见问题

- **装到一半失败**：改好报错说的那一项，再运行一次 `setup\install-windows.cmd`，装好的步骤会跳过。
- **路径里有中文**：识别引擎打不开中文路径，整个仓库要放在纯英文路径里。原片放哪都行。
- **GitHub 打不开**：换个网络下载 ZIP；装的过程本身走国内镜像，不用访问 GitHub。
- **渲染时磁盘满**：渲染会临时复制一份素材，留 10 GB 以上空间。
- **标题字体不一样**：仓库只带开源字体（Noto Sans SC、得意黑），竖版字幕本来就是得意黑；横版用的另几款字体要自己下载放进 `public\brand\fonts\`，再去掉 `src\theme.ts` 里对应那行的注释。
- **macOS / Linux**：还没做安装脚本。手动步骤见 [AI-INSTALL.md](AI-INSTALL.md) 的“手动分步”，片场页面和命令都能用，只有 `.bat` 双击不行。

---

## 授权

- **代码**：MIT，见 [LICENSE](LICENSE)。
- **Remotion 不是 MIT**：个人和小团队免费，规模大一点的公司商用要买 Remotion 的公司授权。详见 [NOTICE.md](NOTICE.md)。
- **示例原片、成片、作者的人像和声音**：只许在本项目里演示和学习，不许用在别的作品里，不许拿去换脸、配音、冒充。
- **VI 3D 图标**：署名、非商业使用。
- **音乐、音效**：全部由代码合成，没有采样。

---

## 动效模板一览

点缩略图看演示片（演示片在 Releases 里，点了会下载或在线播放）。全部模板的“口播里出现什么话 → 用哪个模板”对照表，见 [`skills/koubo-production/references/claude-kit.md`](skills/koubo-production/references/claude-kit.md)。

### 横版 1920×1080（75 个模板，80 个演示）

<details open><summary><b>系统层</b>（18）</summary>

<table>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK01-Presenter.mp4"><img src="landscape/gallery/thumbs/CK01-Presenter.jpg" width="260"></a><br><b>CK01</b> 人物机位<br><sub>任何时候</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK02-Chapter.mp4"><img src="landscape/gallery/thumbs/CK02-Chapter.jpg" width="260"></a><br><b>CK02</b> 章节卡 → 章节签<br><sub>“第一…”“接下来说…”换段落</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK03-StepRail.mp4"><img src="landscape/gallery/thumbs/CK03-StepRail.jpg" width="260"></a><br><b>CK03</b> 步骤轨 · 金属卡<br><sub>“分三步”“有几条”</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK04-Backdrop.mp4"><img src="landscape/gallery/thumbs/CK04-Backdrop.jpg" width="260"></a><br><b>CK04</b> 母题底<br><sub>图形场景的底</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK32-SpeakerBar.mp4"><img src="landscape/gallery/thumbs/CK32-SpeakerBar.jpg" width="260"></a><br><b>CK32</b> 说话人字幕条<br><sub>对谈 / 采访</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK33-AIBadge.mp4"><img src="landscape/gallery/thumbs/CK33-AIBadge.jpg" width="260"></a><br><b>CK33</b> 合规角标<br><sub>AI 生成画面 / 示例数据 / 模拟演示的右上角标</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK34-Recap.mp4"><img src="landscape/gallery/thumbs/CK34-Recap.jpg" width="260"></a><br><b>CK34</b> 片尾回顾<br><sub>片尾回放关键画面 + 谢谢观看</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK44-TitleForge.mp4"><img src="landscape/gallery/thumbs/CK44-TitleForge.jpg" width="260"></a><br><b>CK44</b> 字标三式<br><sub>片头字标、章节大标题、口号落版</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK52-CaptionFX.mp4"><img src="landscape/gallery/thumbs/CK52-CaptionFX.jpg" width="260"></a><br><b>CK52</b> 字幕动效 · 关键句花字<br><sub>关键句花字</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK52b-CaptionFX-InContext.mp4"><img src="landscape/gallery/thumbs/CK52b-CaptionFX-InContext.jpg" width="260"></a><br><b>CK52</b> 字幕动效 · 实拍用法<br><sub>同 CK52</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK52c-CaptionFX-Act.mp4"><img src="landscape/gallery/thumbs/CK52c-CaptionFX-Act.jpg" width="260"></a><br><b>CK52</b> 字幕动效 · 情绪词表演<br><sub>吐槽、调侃、情绪词、反转后的感叹</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK62-BlurBlock.mp4"><img src="landscape/gallery/thumbs/CK62-BlurBlock.jpg" width="260"></a><br><b>CK62</b> 安静字幕块 + 角标<br><sub>纯配音片的字幕</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK70-SealSignature.mp4"><img src="landscape/gallery/thumbs/CK70-SealSignature.jpg" width="260"></a><br><b>CK70</b> 落款落印<br><sub>片尾署名、人物名、章节收束</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK71-StepNav.mp4"><img src="landscape/gallery/thumbs/CK71-StepNav.jpg" width="260"></a><br><b>CK71</b> 顶部步骤导航 + STEP 过场卡<br><sub>分几步讲的教程、流程</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK77-Checklist.mp4"><img src="landscape/gallery/thumbs/CK77-Checklist.jpg" width="260"></a><br><b>CK77</b> 清单逐项点亮<br><sub>“记住这几步”“检查这几项”、片尾要点</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK77b-PromptChecklist.mp4"><img src="landscape/gallery/thumbs/CK77b-PromptChecklist.jpg" width="260"></a><br><b>CK77</b> 编辑框逐段写入 + 清单<br><sub>讲一段文字的结构</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK88-StageShift.mp4"><img src="landscape/gallery/thumbs/CK88-StageShift.jpg" width="260"></a><br><b>CK88</b> 人物框变形<br><sub>整段口播里人物框跟着内容换</sub></td>
<td valign="top" width="260"><br><b>CK91</b> 虚化叠化换场 + 实拍垫底<br><sub>配音片的换场骨架</sub></td>
</tr>
</table>

</details>

<details><summary><b>讲述层</b>（20）</summary>

<table>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK05-HoldCard.mp4"><img src="landscape/gallery/thumbs/CK05-HoldCard.jpg" width="260"></a><br><b>CK05</b> 手持卡 · 写实物件<br><sub>抛出一个关键词或判断</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK06-FlankCompare.mp4"><img src="landscape/gallery/thumbs/CK06-FlankCompare.jpg" width="260"></a><br><b>CK06</b> 两侧对照 · 聚光灯舞台<br><sub>“以前…现在…”“A 还是 B”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK07-MysterySlots.mp4"><img src="landscape/gallery/thumbs/CK07-MysterySlots.jpg" width="260"></a><br><b>CK07</b> 占位揭晓 · 物件剪影<br><sub>“有三种…”“问题出在哪”，先摆问号再逐个翻开</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK08-BigNumber.mp4"><img src="landscape/gallery/thumbs/CK08-BigNumber.jpg" width="260"></a><br><b>CK08</b> 巨数<br><sub>口播里出现一个要记住的数</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK09-RollCall.mp4"><img src="landscape/gallery/thumbs/CK09-RollCall.jpg" width="260"></a><br><b>CK09</b> 点名快切<br><sub>一口气点出一串工具名 / 人名</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK10-GlitchBeat.mp4"><img src="landscape/gallery/thumbs/CK10-GlitchBeat.jpg" width="260"></a><br><b>CK10</b> 彩条梗<br><sub>吐槽、反转、“为什么呢”这种节奏点，只占几帧</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK23-QuoteCard.mp4"><img src="landscape/gallery/thumbs/CK23-QuoteCard.jpg" width="260"></a><br><b>CK23</b> 引语卡<br><sub>引用某人原话</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK24-SideWords.mp4"><img src="landscape/gallery/thumbs/CK24-SideWords.jpg" width="260"></a><br><b>CK24</b> 两侧大字 + 胸前横带<br><sub>一句话拆成两个大字放头两侧</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK25-ToggleBar.mp4"><img src="landscape/gallery/thumbs/CK25-ToggleBar.jpg" width="260"></a><br><b>CK25</b> 双选项状态条<br><sub>“到底是 A 还是 B”来回讨论，滑块在两端之间移动</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK37-MarkLine.mp4"><img src="landscape/gallery/thumbs/CK37-MarkLine.jpg" width="260"></a><br><b>CK37</b> 马克笔划重点<br><sub>念原稿 / 逐字稿 / 聊天记录 / 评论 / 条款 / 新闻原句时，念到哪几个…</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK38-PromptBar.mp4"><img src="landscape/gallery/thumbs/CK38-PromptBar.jpg" width="260"></a><br><b>CK38</b> 输入框 / 语音条<br><sub>“我只跟 AI 说了一句…”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK40-SketchReveal.mp4"><img src="landscape/gallery/thumbs/CK40-SketchReveal.jpg" width="260"></a><br><b>CK40</b> 线稿描画上色<br><sub>讲“当年那件事”、人物 / 门店出场</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK41-CutoutCollage.mp4"><img src="landscape/gallery/thumbs/CK41-CutoutCollage.jpg" width="260"></a><br><b>CK41</b> 剪报拼贴<br><sub>人物 + 年份节点、门店 + 老板</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK60-GlowFigure.mp4"><img src="landscape/gallery/thumbs/CK60-GlowFigure.jpg" width="260"></a><br><b>CK60</b> 发光小人舞台<br><sub>纯配音讲心理、讲故事、没有真人素材</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK61-GhostStepOver.mp4"><img src="landscape/gallery/thumbs/CK61-GhostStepOver.jpg" width="260"></a><br><b>CK61</b> 慢动作跨过去<br><sub>“从他身上跨了过去”“视而不见”“直接越过”</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK63-BookDive.mp4"><img src="landscape/gallery/thumbs/CK63-BookDive.jpg" width="260"></a><br><b>CK63</b> 翻书钻进去<br><sub>“书里写过一个故事”“当年的原文”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK64-PageDrop.mp4"><img src="landscape/gallery/thumbs/CK64-PageDrop.jpg" width="260"></a><br><b>CK64</b> 从纸上落到现实<br><sub>“书上写的事，真发生了”“理论遇到现实”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK69-FloodShore.mp4"><img src="landscape/gallery/thumbs/CK69-FloodShore.jpg" width="260"></a><br><b>CK69</b> 水漫转场 + 落笔生长<br><sub>大进鼓换场</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK72-ChoiceCards.mp4"><img src="landscape/gallery/thumbs/CK72-ChoiceCards.jpg" width="260"></a><br><b>CK72</b> 二选一选项卡<br><sub>“到底选 A 还是 B”一次下结论</sub></td>
<td valign="top" width="260"><br><b>CK96</b> 天平取舍<br><sub>“有代价，但是……”</sub></td>
</tr>
</table>

</details>

<details><summary><b>证据层</b>（18）</summary>

<table>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK11-DocFocus.mp4"><img src="landscape/gallery/thumbs/CK11-DocFocus.jpg" width="260"></a><br><b>CK11</b> 文档聚焦 · 原文 + 中文解读<br><sub>拿出原文、稿子、截图</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK12-TiltTable.mp4"><img src="landscape/gallery/thumbs/CK12-TiltTable.jpg" width="260"></a><br><b>CK12</b> 倾斜表格<br><sub>几项东西按几个维度比</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK13-ChartCard.mp4"><img src="landscape/gallery/thumbs/CK13-ChartCard.jpg" width="260"></a><br><b>CK13</b> 图表卡<br><sub>有一组数要比大小 / 看趋势</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK14-RankBoard.mp4"><img src="landscape/gallery/thumbs/CK14-RankBoard.jpg" width="260"></a><br><b>CK14</b> 排行榜<br><sub>“谁排第一”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK26-SourceCard.mp4"><img src="landscape/gallery/thumbs/CK26-SourceCard.jpg" width="260"></a><br><b>CK26</b> 截图证据卡<br><sub>拿出新闻 / 推文 / 网页截图</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK27-DeviceFrame.mp4"><img src="landscape/gallery/thumbs/CK27-DeviceFrame.jpg" width="260"></a><br><b>CK27</b> 设备框 · 写实电脑<br><sub>录屏贴在写实电脑屏幕上，再从屏幕里展开成大画面</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK28-RingGauge.mp4"><img src="landscape/gallery/thumbs/CK28-RingGauge.jpg" width="260"></a><br><b>CK28</b> 环形读数<br><sub>一个总量被一段段“扣出来”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK36-WorksWall.mp4"><img src="landscape/gallery/thumbs/CK36-WorksWall.jpg" width="260"></a><br><b>CK36</b> 作品数据墙<br><sub>“跑出了六条过万”“这几条的数据”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK45-RankRace.mp4"><img src="landscape/gallery/thumbs/CK45-RankRace.jpg" width="260"></a><br><b>CK45</b> 柱状赛跑<br><sub>名次随时间变</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK46-GeoRoute.mp4"><img src="landscape/gallery/thumbs/CK46-GeoRoute.jpg" width="260"></a><br><b>CK46</b> 门店路线<br><sub>《主播跑门店》出发→到店</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK65-SplitStat.mp4"><img src="landscape/gallery/thumbs/CK65-SplitStat.jpg" width="260"></a><br><b>CK65</b> 对半分屏 + 百分比<br><sub>两组对比实验、“A 组…B 组…”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK68-ScreenFold.mp4"><img src="landscape/gallery/thumbs/CK68-ScreenFold.jpg" width="260"></a><br><b>CK68</b> 条屏依次打开<br><sub>一组作品、几个阶段、十二个月</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK73-CapacityBar.mp4"><img src="landscape/gallery/thumbs/CK73-CapacityBar.jpg" width="260"></a><br><b>CK73</b> 容量条 · 装得下装不下<br><sub>“装不下”“满了”“够不够”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK74-ThresholdAxis.mp4"><img src="landscape/gallery/thumbs/CK74-ThresholdAxis.jpg" width="260"></a><br><b>CK74</b> 刻度阈值轴<br><sub>“至少要到多少”“低于这个数就出事”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK75-ErrorTruth.mp4"><img src="landscape/gallery/thumbs/CK75-ErrorTruth.jpg" width="260"></a><br><b>CK75</b> 报错卡 · 真相拆解<br><sub>“看着吓人，其实是另一回事”</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK76-FieldDecode.mp4"><img src="landscape/gallery/thumbs/CK76-FieldDecode.jpg" width="260"></a><br><b>CK76</b> 字段拆读<br><sub>一串看不懂的编码要逐段讲清</sub></td>
<td valign="top" width="260"><br><b>CK92</b> 素材大字 + 读数侧栏<br><sub>放官方演示 / 录屏 / 实拍</sub></td>
<td valign="top" width="260"><br><b>CK95</b> 同台盲测<br><sub>横评 / 两版对比</sub></td>
</tr>
</table>

</details>

<details><summary><b>结构层</b>（20）</summary>

<table>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK15-LayerStack.mp4"><img src="landscape/gallery/thumbs/CK15-LayerStack.jpg" width="260"></a><br><b>CK15</b> 分层架构<br><sub>“拆成几层”“底层是…上层是…”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK16-FlowChain.mp4"><img src="landscape/gallery/thumbs/CK16-FlowChain.jpg" width="260"></a><br><b>CK16</b> 链路图<br><sub>“先…再…最后…”的流程</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK17-Flywheel.mp4"><img src="landscape/gallery/thumbs/CK17-Flywheel.jpg" width="260"></a><br><b>CK17</b> 飞轮<br><sub>“越…越…”的循环</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK18-CardMatrix.mp4"><img src="landscape/gallery/thumbs/CK18-CardMatrix.jpg" width="260"></a><br><b>CK18</b> 卡片矩阵<br><sub>“混在一起分不清 → 分门别类”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK19-UnitGrid.mp4"><img src="landscape/gallery/thumbs/CK19-UnitGrid.jpg" width="260"></a><br><b>CK19</b> 方格单位图<br><sub>可数的量</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK29-ColumnMatrix.mp4"><img src="landscape/gallery/thumbs/CK29-ColumnMatrix.jpg" width="260"></a><br><b>CK29</b> 列 × 层矩阵<br><sub>几个主体 × 几层，叠投资管道 / 合作细线</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK30-FlowList.mp4"><img src="landscape/gallery/thumbs/CK30-FlowList.jpg" width="260"></a><br><b>CK30</b> 流向列表<br><sub>“谁 → 去了哪”，右端先剪影再揭晓</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK31-Quadrant.mp4"><img src="landscape/gallery/thumbs/CK31-Quadrant.jpg" width="260"></a><br><b>CK31</b> 象限图<br><sub>几种做法放进两条轴，推近到要讲的那一个</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK35-MediaWall.mp4"><img src="landscape/gallery/thumbs/CK35-MediaWall.jpg" width="260"></a><br><b>CK35</b> 媒体墙走廊<br><sub>“这期用到的东西”“我试过这些”</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK39-StoryLine.mp4"><img src="landscape/gallery/thumbs/CK39-StoryLine.jpg" width="260"></a><br><b>CK39</b> 故事线穿行<br><sub>一站一站讲</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK42-CollectInto.mp4"><img src="landscape/gallery/thumbs/CK42-CollectInto.jpg" width="260"></a><br><b>CK42</b> 物件飞进容器<br><sub>“资料全放一个地方”“这些活全交给我们”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK66-InkRibbon.mp4"><img src="landscape/gallery/thumbs/CK66-InkRibbon.jpg" width="260"></a><br><b>CK66</b> 水带 + 墨线游动物<br><sub>水、路、丝带、时间线这类“流过去”的东西</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK67-PullReveal.mp4"><img src="landscape/gallery/thumbs/CK67-PullReveal.jpg" width="260"></a><br><b>CK67</b> 连续后退揭示<br><sub>代替硬切</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK78-BeatShowcase.mp4"><img src="landscape/gallery/thumbs/CK78-BeatShowcase.jpg" width="260"></a><br><b>CK78</b> 音乐卡点作品秀 · 全屏快切<br><sub>口播说完“长这样”“这些都是我做的”，停下几秒让音乐接管、作品自己说话</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK78b-BeatShowcaseWindow.mp4"><img src="landscape/gallery/thumbs/CK78b-BeatShowcaseWindow.jpg" width="260"></a><br><b>CK78</b> 音乐卡点作品秀 · 窗口播放器<br><sub>作品是视频、要让人看清内容</sub></td>
</tr>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK78c-BeatShowcaseGrid.mp4"><img src="landscape/gallery/thumbs/CK78c-BeatShowcaseGrid.jpg" width="260"></a><br><b>CK78</b> 音乐卡点作品秀 · 网格爆发<br><sub>要强调“多”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK79-WorksWall3D.mp4"><img src="landscape/gallery/thumbs/CK79-WorksWall3D.jpg" width="260"></a><br><b>CK79</b> 3D 作品墙<br><sub>口播说完“长这样”“这些都是我做的”，音乐进鼓那一拍起 6 秒</sub></td>
<td valign="top" width="260"><br><b>CK90</b> 母图楼层<br><sub>配音片</sub></td>
</tr>
<tr>
<td valign="top" width="260"><br><b>CK93</b> 槽位装配 → 页签导航<br><sub>“这套东西由几部分组成”</sub></td>
<td valign="top" width="260"><br><b>CK94</b> 流水时间轴<br><sub>“发一句话就去睡了”“几点做完什么”</sub></td>
</tr>
</table>

</details>

<details><summary><b>实操层</b>（3）</summary>

<table>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK20-ScreenFocus.mp4"><img src="landscape/gallery/thumbs/CK20-ScreenFocus.jpg" width="260"></a><br><b>CK20</b> 录屏聚焦<br><sub>演示操作</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK21-PaperStack.mp4"><img src="landscape/gallery/thumbs/CK21-PaperStack.jpg" width="260"></a><br><b>CK21</b> 稿纸堆<br><sub>“越加越多”“十几页”“改了 N 稿”</sub></td>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK43-PileUp.mp4"><img src="landscape/gallery/thumbs/CK43-PileUp.jpg" width="260"></a><br><b>CK43</b> 物件雨堆积<br><sub>“越堆越多”“每天这么多事”</sub></td>
</tr>
</table>

</details>

<details><summary><b>插入层</b>（1）</summary>

<table>
<tr>
<td valign="top" width="260"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/landscape-CK22-PauseInsert.mp4"><img src="landscape/gallery/thumbs/CK22-PauseInsert.jpg" width="260"></a><br><b>CK22</b> 暂停插评<br><sub>原片放到一半停下插一句点评，再接着放</sub></td>
</tr>
</table>

</details>

### 竖版 1080×1920（71 个模板，90 个演示）

<details open><summary><b>系统层</b>（23）</summary>

<table>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK01-Presenter.mp4"><img src="portrait/gallery/thumbs/CK01-Presenter.jpg" width="150"></a><br><b>CK01</b> 人物机位<br><sub>任何时候</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK02-Chapter.mp4"><img src="portrait/gallery/thumbs/CK02-Chapter.jpg" width="150"></a><br><b>CK02</b> 章节卡 → 章节签<br><sub>“第一…”“接下来说…”换段落</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK03-StepRail.mp4"><img src="portrait/gallery/thumbs/CK03-StepRail.jpg" width="150"></a><br><b>CK03</b> 步骤轨 · 金属卡<br><sub>“分三步”“有几条”</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK04-Backdrop.mp4"><img src="portrait/gallery/thumbs/CK04-Backdrop.jpg" width="150"></a><br><b>CK04</b> 母题底<br><sub>图形场景的底</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK32-SpeakerBar.mp4"><img src="portrait/gallery/thumbs/CK32-SpeakerBar.jpg" width="150"></a><br><b>CK32</b> 说话人字幕条<br><sub>对谈 / 采访</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK33-AIBadge.mp4"><img src="portrait/gallery/thumbs/CK33-AIBadge.jpg" width="150"></a><br><b>CK33</b> 合规角标<br><sub>AI 生成画面 / 示例数据 / 模拟演示的右上角标</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK34-Recap.mp4"><img src="portrait/gallery/thumbs/CK34-Recap.jpg" width="150"></a><br><b>CK34</b> 片尾回顾<br><sub>片尾回放关键画面 + 谢谢观看</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK44-TitleForge.mp4"><img src="portrait/gallery/thumbs/CK44-TitleForge.jpg" width="150"></a><br><b>CK44</b> 字标三式<br><sub>片头字标、章节大标题、口号落版</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK47-PortraitCaptions.mp4"><img src="portrait/gallery/thumbs/CK47-PortraitCaptions.jpg" width="150"></a><br><b>CK47</b> 竖版字幕<br><sub>竖版全片字幕</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK48-PunchZoom.mp4"><img src="portrait/gallery/thumbs/CK48-PunchZoom.jpg" width="150"></a><br><b>CK48</b> 节奏推镜<br><sub>竖版留存主节奏</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK50-TopTitle.mp4"><img src="portrait/gallery/thumbs/CK50-TopTitle.jpg" width="150"></a><br><b>CK50</b> 顶部标题条<br><sub>全程挂在头顶的问题 / 判断标题 + 栏目签，刷到就知道这条讲什么</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK51-SplitStage.mp4"><img src="portrait/gallery/thumbs/CK51-SplitStage.jpg" width="150"></a><br><b>CK51</b> 图不挡人 · 人物上移 / 底部托盘<br><sub>卡片和图不压人</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK51-Compare.mp4"><img src="portrait/gallery/thumbs/CK51-Compare.jpg" width="150"></a><br><b>CK51</b> 图不挡人 · 三种版式对比<br><sub>同一段手持卡 / 数据图分别用 A 上人下图、B 人物上移、C 底部托盘演一遍，…</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK52-CaptionFX.mp4"><img src="portrait/gallery/thumbs/CK52-CaptionFX.jpg" width="150"></a><br><b>CK52</b> 字幕动效 · 关键句花字<br><sub>关键句花字</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK52b-CaptionFX-InContext.mp4"><img src="portrait/gallery/thumbs/CK52b-CaptionFX-InContext.jpg" width="150"></a><br><b>CK52</b> 字幕动效 · 实拍用法<br><sub>同 CK52</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK52c-CaptionFX-Act.mp4"><img src="portrait/gallery/thumbs/CK52c-CaptionFX-Act.jpg" width="150"></a><br><b>CK52</b> 字幕动效 · 情绪词表演<br><sub>吐槽、调侃、情绪词、反转后的感叹</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-VI-IconsInKit.mp4"><img src="portrait/gallery/thumbs/VI-IconsInKit.jpg" width="150"></a><br><b>VI</b> VI 图标进老模板<br><sub>VI 3D 图标放进老模板</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK53-StageLayout.mp4"><img src="portrait/gallery/thumbs/CK53-StageLayout.jpg" width="150"></a><br><b>CK53</b> 人物 × 画面 主次版式<br><sub>口播里要给画面让位时，按“谁是主角”挑人物框位置</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK53b-CardCaption.mp4"><img src="portrait/gallery/thumbs/CK53b-CardCaption.jpg" width="150"></a><br><b>CK53</b> 人物 × 画面 · 居中圆角卡 + 两行字幕<br><sub>一句话里后半句是重点</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK53c-TitleFlank.mp4"><img src="portrait/gallery/thumbs/CK53c-TitleFlank.jpg" width="150"></a><br><b>CK53</b> 人物 × 画面 · 顶部标题卡 + 两侧巨字夹人<br><sub>开一个新话题再下一个强判断</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK80-BandStage.mp4"><img src="portrait/gallery/thumbs/CK80-BandStage.jpg" width="150"></a><br><b>CK80</b> 中带素材 · 人不离场<br><sub>竖版 B-roll 默认版式</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK87-YearRuler.mp4"><img src="portrait/gallery/thumbs/CK87-YearRuler.jpg" width="150"></a><br><b>CK87</b> 竖向年份尺<br><sub>讲一段经历 / 发展史</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK88-StageShift.mp4"><img src="portrait/gallery/thumbs/CK88-StageShift.jpg" width="150"></a><br><b>CK88</b> 人物框变形<br><sub>整段口播里人物框跟着内容换</sub></td>
</tr>
</table>

</details>

<details><summary><b>讲述层</b>（25）</summary>

<table>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK05-HoldCard.mp4"><img src="portrait/gallery/thumbs/CK05-HoldCard.jpg" width="150"></a><br><b>CK05</b> 手持卡 · 写实物件<br><sub>抛出一个关键词或判断</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK06-FlankCompare.mp4"><img src="portrait/gallery/thumbs/CK06-FlankCompare.jpg" width="150"></a><br><b>CK06</b> 两侧对照 · 聚光灯舞台<br><sub>“以前…现在…”“A 还是 B”</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK06b-ChestPair.mp4"><img src="portrait/gallery/thumbs/CK06b-ChestPair.jpg" width="150"></a><br><b>CK06</b> 两侧对照 · 胸前 logo 对<br><sub>两个对象并列</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK07-MysterySlots.mp4"><img src="portrait/gallery/thumbs/CK07-MysterySlots.jpg" width="150"></a><br><b>CK07</b> 占位揭晓 · 物件剪影<br><sub>“有三种…”“问题出在哪”，先摆问号再逐个翻开</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK08-BigNumber.mp4"><img src="portrait/gallery/thumbs/CK08-BigNumber.jpg" width="150"></a><br><b>CK08</b> 巨数<br><sub>口播里出现一个要记住的数</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK09-RollCall.mp4"><img src="portrait/gallery/thumbs/CK09-RollCall.jpg" width="150"></a><br><b>CK09</b> 点名快切<br><sub>一口气点出一串工具名 / 人名</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK10-GlitchBeat.mp4"><img src="portrait/gallery/thumbs/CK10-GlitchBeat.jpg" width="150"></a><br><b>CK10</b> 彩条梗<br><sub>吐槽、反转、“为什么呢”这种节奏点，只占几帧</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK23-QuoteCard.mp4"><img src="portrait/gallery/thumbs/CK23-QuoteCard.jpg" width="150"></a><br><b>CK23</b> 引语卡<br><sub>引用某人原话</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK24-SideWords.mp4"><img src="portrait/gallery/thumbs/CK24-SideWords.jpg" width="150"></a><br><b>CK24</b> 两侧大字 + 胸前横带<br><sub>一句话拆成两个大字放头两侧</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK25-ToggleBar.mp4"><img src="portrait/gallery/thumbs/CK25-ToggleBar.jpg" width="150"></a><br><b>CK25</b> 双选项状态条<br><sub>“到底是 A 还是 B”来回讨论，滑块在两端之间移动</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK37-MarkLine.mp4"><img src="portrait/gallery/thumbs/CK37-MarkLine.jpg" width="150"></a><br><b>CK37</b> 马克笔划重点<br><sub>念原稿 / 逐字稿 / 聊天记录 / 评论 / 条款 / 新闻原句时，念到哪几个…</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK38-PromptBar.mp4"><img src="portrait/gallery/thumbs/CK38-PromptBar.jpg" width="150"></a><br><b>CK38</b> 输入框 / 语音条<br><sub>“我只跟 AI 说了一句…”</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK40-SketchReveal.mp4"><img src="portrait/gallery/thumbs/CK40-SketchReveal.jpg" width="150"></a><br><b>CK40</b> 线稿描画上色<br><sub>讲“当年那件事”、人物 / 门店出场</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK41-CutoutCollage.mp4"><img src="portrait/gallery/thumbs/CK41-CutoutCollage.jpg" width="150"></a><br><b>CK41</b> 剪报拼贴<br><sub>人物 + 年份节点、门店 + 老板</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK49-ChestPop.mp4"><img src="portrait/gallery/thumbs/CK49-ChestPop.jpg" width="150"></a><br><b>CK49</b> 胸前花字<br><sub>判断、数字、反转那一个词</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK49b-ChestTag.mp4"><img src="portrait/gallery/thumbs/CK49b-ChestTag.jpg" width="150"></a><br><b>CK49</b> 胸前花字 · 小玻璃签<br><sub>一个词的判断 / 概念 / 标签</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK52d-PhotoNameplate.mp4"><img src="portrait/gallery/thumbs/CK52d-PhotoNameplate.jpg" width="150"></a><br><b>CK52</b> 字幕动效 · 人名条带照片<br><sub>介绍说话的人自己、门店老板 / 技师 / 合作方，或者引用某人的话之前</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK56-ChatBubbles.mp4"><img src="portrait/gallery/thumbs/CK56-ChatBubbles.jpg" width="150"></a><br><b>CK56</b> 对话气泡<br><sub>复述一段对话</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK83-SlotCard.mp4"><img src="portrait/gallery/thumbs/CK83-SlotCard.jpg" width="150"></a><br><b>CK83</b> 竖排清单卡<br><sub>“三大关键”“开店三个坑”“选机油看三点”——一个要讲很久、中间会岔出去的清单</sub></td>
<td valign="top" width="150"><br><b>CK89</b> 对决场景 · 砍刀对机关枪<br><sub>口播里出现“旧办法打不过新办法”的比喻</sub></td>
</tr>
<tr>
<td valign="top" width="150"><br><b>CK38</b> 输入框 · 评论区<br><sub>片尾真实互动</sub></td>
<td valign="top" width="150"><br><b>CK08</b> 巨数 · 数字卡叠<br><sub>一口气说 2–4 个数</sub></td>
<td valign="top" width="150"><br><b>CK05</b> 手持卡 · 通用盖章<br><sub>下判断、贴标签、吐槽</sub></td>
<td valign="top" width="150"><br><b>CK83</b> 竖排清单卡 · 编号标题堆叠 + 配图<br><sub>“三个变化”“三连发”“开店三个坑”，每一条都有一张图</sub></td>
</tr>
<tr>
<td valign="top" width="150"><br><b>CK06</b> 两侧对照 · 上下对比巨数<br><sub>两个数一比就有结论</sub></td>
</tr>
</table>

</details>

<details><summary><b>证据层</b>（17）</summary>

<table>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK11-DocFocus.mp4"><img src="portrait/gallery/thumbs/CK11-DocFocus.jpg" width="150"></a><br><b>CK11</b> 文档聚焦 · 原文 + 中文解读<br><sub>拿出原文、稿子、截图</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK12-TiltTable.mp4"><img src="portrait/gallery/thumbs/CK12-TiltTable.jpg" width="150"></a><br><b>CK12</b> 倾斜表格<br><sub>几项东西按几个维度比</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK13-ChartCard.mp4"><img src="portrait/gallery/thumbs/CK13-ChartCard.jpg" width="150"></a><br><b>CK13</b> 图表卡<br><sub>有一组数要比大小 / 看趋势</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK14-RankBoard.mp4"><img src="portrait/gallery/thumbs/CK14-RankBoard.jpg" width="150"></a><br><b>CK14</b> 排行榜<br><sub>“谁排第一”</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK26-SourceCard.mp4"><img src="portrait/gallery/thumbs/CK26-SourceCard.jpg" width="150"></a><br><b>CK26</b> 截图证据卡<br><sub>拿出新闻 / 推文 / 网页截图</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK27-DeviceFrame.mp4"><img src="portrait/gallery/thumbs/CK27-DeviceFrame.jpg" width="150"></a><br><b>CK27</b> 设备框 · 写实电脑<br><sub>录屏贴在写实电脑屏幕上，再从屏幕里展开成大画面</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK28-RingGauge.mp4"><img src="portrait/gallery/thumbs/CK28-RingGauge.jpg" width="150"></a><br><b>CK28</b> 环形读数<br><sub>一个总量被一段段“扣出来”</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK36-WorksWall.mp4"><img src="portrait/gallery/thumbs/CK36-WorksWall.jpg" width="150"></a><br><b>CK36</b> 作品数据墙<br><sub>“跑出了六条过万”“这几条的数据”</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK45-RankRace.mp4"><img src="portrait/gallery/thumbs/CK45-RankRace.jpg" width="150"></a><br><b>CK45</b> 柱状赛跑<br><sub>名次随时间变</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK46-GeoRoute.mp4"><img src="portrait/gallery/thumbs/CK46-GeoRoute.jpg" width="150"></a><br><b>CK46</b> 门店路线<br><sub>《主播跑门店》出发→到店</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK57-CardDeck.mp4"><img src="portrait/gallery/thumbs/CK57-CardDeck.jpg" width="150"></a><br><b>CK57</b> 卡片轮换（菜单式）<br><sub>介绍一组项目 / 套餐 / 菜单</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK58-ProductRail.mp4"><img src="portrait/gallery/thumbs/CK58-ProductRail.jpg" width="150"></a><br><b>CK58</b> 产品侧轨<br><sub>逐个介绍几样产品 / 配件</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK59-LensCallout.mp4"><img src="portrait/gallery/thumbs/CK59-LensCallout.jpg" width="150"></a><br><b>CK59</b> 放大镜标注<br><sub>指出一张图里的几个部位</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK59b-PhotoTags.mp4"><img src="portrait/gallery/thumbs/CK59b-PhotoTags.jpg" width="150"></a><br><b>CK59</b> 放大镜标注 · 照片人物挂标签<br><sub>一张有人的照片给里面的人一个个挂签</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK82-GrowTable.mp4"><img src="portrait/gallery/thumbs/CK82-GrowTable.jpg" width="150"></a><br><b>CK82</b> 累积对比表<br><sub>几种渠道 / 门店 / 方案比价格、比服务、比质保，要隔一段回来补一行</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK84-FloatCard.mp4"><img src="portrait/gallery/thumbs/CK84-FloatCard.jpg" width="150"></a><br><b>CK84</b> 3D 浮卡<br><sub>营业额 / 单量走势、价格对比、后台截图、检测报告——拿出证据并让观众看清一个数</sub></td>
</tr>
<tr>
<td valign="top" width="150"><br><b>CK14</b> 排行榜 · 名次名牌<br><sub>“第 X 名是…一周涨了…”“第 X 个工具 / 门店 / 案例”——榜单、盘点…</sub></td>
</tr>
</table>

</details>

<details><summary><b>结构层</b>（21）</summary>

<table>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK15-LayerStack.mp4"><img src="portrait/gallery/thumbs/CK15-LayerStack.jpg" width="150"></a><br><b>CK15</b> 分层架构<br><sub>“拆成几层”“底层是…上层是…”</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK16-FlowChain.mp4"><img src="portrait/gallery/thumbs/CK16-FlowChain.jpg" width="150"></a><br><b>CK16</b> 链路图<br><sub>“先…再…最后…”的流程</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK17-Flywheel.mp4"><img src="portrait/gallery/thumbs/CK17-Flywheel.jpg" width="150"></a><br><b>CK17</b> 飞轮<br><sub>“越…越…”的循环</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK18-CardMatrix.mp4"><img src="portrait/gallery/thumbs/CK18-CardMatrix.jpg" width="150"></a><br><b>CK18</b> 卡片矩阵<br><sub>“混在一起分不清 → 分门别类”</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK19-UnitGrid.mp4"><img src="portrait/gallery/thumbs/CK19-UnitGrid.jpg" width="150"></a><br><b>CK19</b> 方格单位图<br><sub>可数的量</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK19b-DotField.mp4"><img src="portrait/gallery/thumbs/CK19b-DotField.jpg" width="150"></a><br><b>CK19</b> 方格单位图 · 点阵巨数<br><sub>一个很大的数要有量感</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK29-ColumnMatrix.mp4"><img src="portrait/gallery/thumbs/CK29-ColumnMatrix.jpg" width="150"></a><br><b>CK29</b> 列 × 层矩阵<br><sub>几个主体 × 几层，叠投资管道 / 合作细线</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK30-FlowList.mp4"><img src="portrait/gallery/thumbs/CK30-FlowList.jpg" width="150"></a><br><b>CK30</b> 流向列表<br><sub>“谁 → 去了哪”，右端先剪影再揭晓</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK31-Quadrant.mp4"><img src="portrait/gallery/thumbs/CK31-Quadrant.jpg" width="150"></a><br><b>CK31</b> 象限图<br><sub>几种做法放进两条轴，推近到要讲的那一个</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK35-MediaWall.mp4"><img src="portrait/gallery/thumbs/CK35-MediaWall.jpg" width="150"></a><br><b>CK35</b> 媒体墙走廊<br><sub>“这期用到的东西”“我试过这些”</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK39-StoryLine.mp4"><img src="portrait/gallery/thumbs/CK39-StoryLine.jpg" width="150"></a><br><b>CK39</b> 故事线穿行<br><sub>一站一站讲</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK42-CollectInto.mp4"><img src="portrait/gallery/thumbs/CK42-CollectInto.jpg" width="150"></a><br><b>CK42</b> 物件飞进容器<br><sub>“资料全放一个地方”“这些活全交给我们”</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK54-TagLayout.mp4"><img src="portrait/gallery/thumbs/CK54-TagLayout.jpg" width="150"></a><br><b>CK54</b> 词签 / 物件排法<br><sub>口播在列举并列的 2–4 样东西</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK54b-CloseupStrips.mp4"><img src="portrait/gallery/thumbs/CK54b-CloseupStrips.jpg" width="150"></a><br><b>CK54</b> 词签 / 物件排法 · 局部特写条<br><sub>并列几样东西要看细节</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK54c-CardTrio.mp4"><img src="portrait/gallery/thumbs/CK54c-CardTrio.jpg" width="150"></a><br><b>CK54</b> 词签 / 物件排法 · 竖卡三连<br><sub>并列 2–3 样东西、每样有张图</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK54d-CityStrips.mp4"><img src="portrait/gallery/thumbs/CK54d-CityStrips.jpg" width="150"></a><br><b>CK54</b> 词签 / 物件排法 · 城市竖条<br><sub>并列几个地方 / 场景</sub></td>
</tr>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK55-StripReveal.mp4"><img src="portrait/gallery/thumbs/CK55-StripReveal.jpg" width="150"></a><br><b>CK55</b> 三条带点亮<br><sub>列举 2–4 个有画面的东西，要讲到哪个亮哪个</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK81-MotherMap.mp4"><img src="portrait/gallery/thumbs/CK81-MotherMap.jpg" width="150"></a><br><b>CK81</b> 竖向母图<br><sub>讲“钱 / 客 / 货怎么流”“谁欠谁”“一条链断在哪”，而且要讲好几分钟、中间…</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK86-CrowdGather.mp4"><img src="portrait/gallery/thumbs/CK86-CrowdGather.jpg" width="150"></a><br><b>CK86</b> 人群汇聚<br><sub>“一个人 / 一家店 ↔ 一大群人”</sub></td>
<td valign="top" width="150"><br><b>CK97</b> 盘点母图（目录网格）<br><sub>“这期 / 这个月盘点 N 个…”“第 X 个”“一共 N 个，3 个管…剩下的…</sub></td>
</tr>
<tr>
<td valign="top" width="150"><br><b>CK98</b> 事件时间线卡<br><sub>一段有起伏的经过</sub></td>
</tr>
</table>

</details>

<details><summary><b>实操层</b>（3）</summary>

<table>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK20-ScreenFocus.mp4"><img src="portrait/gallery/thumbs/CK20-ScreenFocus.jpg" width="150"></a><br><b>CK20</b> 录屏聚焦<br><sub>演示操作</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK21-PaperStack.mp4"><img src="portrait/gallery/thumbs/CK21-PaperStack.jpg" width="150"></a><br><b>CK21</b> 稿纸堆<br><sub>“越加越多”“十几页”“改了 N 稿”</sub></td>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK43-PileUp.mp4"><img src="portrait/gallery/thumbs/CK43-PileUp.jpg" width="150"></a><br><b>CK43</b> 物件雨堆积<br><sub>“越堆越多”“每天这么多事”</sub></td>
</tr>
</table>

</details>

<details><summary><b>插入层</b>（1）</summary>

<table>
<tr>
<td valign="top" width="150"><a href="https://github.com/guoxuxin888-lab/koubo-kit/releases/download/gallery/portrait-CK22-PauseInsert.mp4"><img src="portrait/gallery/thumbs/CK22-PauseInsert.jpg" width="150"></a><br><b>CK22</b> 暂停插评<br><sub>原片放到一半停下插一句点评，再接着放</sub></td>
</tr>
</table>

</details>


---

## 目录结构

| 目录 | 内容 |
|---|---|
| `koubo\` | 出片入口：`start` 一步出片、`next / answer` 答卡、`check` 体检、`doctor` 自检、片场页面、MCP、答卡技能包源 |
| `rough-cut\` | 粗剪工具箱：切块识别、剪辑单、去停顿、定响度、量脸、字幕、母带（MIT，只靠 Node + FFmpeg） |
| `portrait\` | 竖版 1080×1920 Remotion 工程：片表渲染、竖版动效库、示例片 demo |
| `landscape\` | 横版 1920×1080 Remotion 工程：动效库、剪辑表出片、示例片 vibe-oss |
| `narration\` | 人不出镜的配音片：自动字幕、素材打码、自动片表，一份片表出横竖两版；示例 auto-oss |
| `skills\koubo-production\` | 给 Claude Code / Codex 的精剪说明、模板路由表、配乐模板 |
| `setup\` | 安装脚本、技能安装 |
| `tools\` | 作曲引擎（来自 [vibe-studio](https://github.com/guoxuxin888-lab/vibe-studio)）、音效合成、模板查找 |
| `examples\demo\` | 示例原片 |
| `docs\showcase\` | README 里的成片 |

## 相关项目

- [vibe-studio](https://github.com/guoxuxin888-lab/vibe-studio)：没有真人出镜的知识动画。本仓库的作曲引擎来自它。
