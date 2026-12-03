# Claude 版动效库 · 使用说明（2026-10-09 确定版）

Codex 版模板库已归档；新视频的动效统一用 `src/claude-kit`（46 个模板）。
已发布的成片照常可渲染：它们用到的基础件（`KitVideo / KitShapes / KitMotion / KitPerson` 等 32 个文件）留在 `src/ui-kit` 没动，已逐字节验证。

## 做一期新视频（5 步）

1. **起步**：复制 `src/_template/KitNewVideo.tsx` 到 `src/<项目名>/`（Studio 里「Claude版动效库 → Kit-New-Video-Kit」可以先看效果）。新横屏主标题导入 `TITLE_GRADIENT_STYLE`：奶油金渐变、优设标题黑400、无白色偏移阴影；新模板已给章节大标题传此样式。
2. **素材**：原片转 H.264 放进 `public/projects/<项目名>/`；最终 SRT 转成字幕数据（格式同 `src/claude-kit/data/aroll-lines.ts`），字幕只认这一份。
3. **按句选模板**：逐句看口播在干什么，查下面的对照表。时间一律写“原片第几秒”，从 SRT 抄，不估。
4. **放进画面**：
   - 压在人物画面上的（章节签、手持卡、两侧对照、大字、状态条）→ 放在 `Over`；
   - 人物要缩成圆窗 / 侧窗、画面整体换成图形的（分层、链路、表格、文档、录屏）→ 放在 `Under`，同时在 `Presenter shots` 里把人物缩小；
   - 结构类模板用 `cues` 描述状态：`show` 出现、`focus` 聚焦（其余变暗）、`mark` 打勾 / 揭晓。同一张图可以全片反复回访，每次只改一处。
5. **检查与出片**：在 Studio 里逐段看；用 `node scripts/claude-kit-stills.cjs <目录> '[["合成ID",[帧号…]]]'` 抽帧检查；在「正式视频」里注册后再渲染。

完整示例：`src/claude-kit/demos/Reel.tsx`（《AI 写脚本一股 AI 味》60 秒，Studio 里 `CK-Reel`）。

## 规矩（写在代码里，不用记，但别违背）

- 节奏按参考视频实测（`PACE = 0.5`）：小卡片 2–4 帧进场，机位 0.2–0.3 秒，镜头 0.3–0.45 秒。
- 不挡脸、不挡字幕：卡片默认在你右侧视线方向，左侧墙面放章节签 / 步骤轨，字幕带 y 930 以下留空。
- 组件里不写死文案、不编数据；数字和出处由调用方给，示例 / AI 生成画面挂 `AIBadge` 角标。
- 写实物件统一用 `OBJ`（`public/claude-kit/objects`），讲到哪张卡哪张变金（`MetalCard`）。

## 物件图默认

**横版新片物件图默认用VI 3D 图标（作者 2026-10-29 定）**：模板里的物件（HoldCard / FlankCompare / MysterySlots / StepDeck 的 `object`、CollectInto / PileUp 的 `src: OBJ[...]` 等）一律写 `vi-xxx`（155 个，清单和每个能表示什么见 `src/claude-kit/core/vi-icons.ts`）；从老片复用时按 `src/claude-kit/demos/ViVsReal.tsx` 的 `REAL_TO_VI` 对照表换（brain→vi-ai-model-brain、task→vi-task-checklist-clipboard、mic→vi-audio-microphone…）。卡片、底色、动效保持原模板，不改。例外：要让人相信的真实实物 / 产品 / 证据（具体型号、门店实物）仍用写实图或真实照片；同一组卡片里不混用两种。对比图 `gallery/写实物件vsVI图标-横版对比.jpg`。老片不动。

**找 VI 图标（自动剪辑时照这个走）**：① 对每个要配物件的口播句，跑 `node ../tools/vi-icon-find.mjs "<句子里的关键词>"`（可一次给几个词，`--json` 给程序用），它先查口播别名表 `references/vi-icon-aliases.json`（238 个常用词，覆盖全部 155 个图标），再按图标名字 / 分类 / 用途打分；② 看结果里的“能表示什么”，写着“不表示 / 不证明…”的别硬用；③ 拿不准就看总览图 `public/UI/vi-3d-icons/catalog.jpg` 或文字索引 `references/vi-icons.md`；④ VI 里没有的行业物件（洗车、保养、贴膜、维修、美容养生）脚本会自动提示竖版的汽后 3D 图标（OBJ 的 icXxx）；⑤ 都没有就记缺口、不硬凑，让 Codex 用小云雀补生成，补完跑 `scripts/vi-icon-catalog.py` 重出总览图和索引，并把口播词加进别名表。

## 口播信号 → 模板

> **排画面前先查**（2026-11-10 起）：每块新内容先跑 `node ../tools/kit-route.mjs "这句口播"`（竖版加 `--portrait`），看候选模板的 when 原文，合适就用模板；都不合适才手写，交付说明里列出手写了哪几块、为什么。vibe-oss 曾经十几块画面库里有现成模板却手写，作者点出来才改。
>
> **CK06 接 CK88 人物框变形**（例子 `src/films/vibe-oss/Scenes.tsx` 的 `ComparePairs`）：`SpotlightPair` 自带整屏暗底，放进 `<CutFilm under>`（垫在人物下面），外面包 `<Sequence from>`，cue 写相对秒；这一段的 BEAT 写 `shape: 'circle-c'`，KEYS 里给它 `box: {x: 810, y: 350, w: 300, h: 300}`、`zoom: 1.25`，人物圆正好落在两张卡中间。两轮对比（费用、周期）就放两个 Sequence，前一轮最后 0.22 秒淡出、后一轮自带进场；cue：讲“以前”focus L → 讲“现在”focus R → mark L（✕）→ mark R（✓）；音效：focus 各一声 whoosh-soft 0.2、✕ stamp、✓ ding、换轮 page，时间全部过 `onBeat`。卡上标题（如“做一条视频的费用”）作者 11-10 认可保留。

关键句花字 → CK52（横竖通用，31 种版式 + 情绪词 15 种，场合表见 [caption-fx.md](caption-fx.md)）；竖版排版 CK53–59 与竖版位置见竖版工程 `使用说明.md`「口播信号 → 模板」。

### 系统层

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 任何时候：讲图时人物缩成圆窗/方窗/侧窗，强调时推近 | CK01 人物机位 | `Presenter · usePresenterGeo` | `CK01-Presenter` |
| “第一…”“接下来说…”换段落；签会一直留在左上角 | CK02 章节卡 → 章节签 | `Chapter · ChapterTag` | `CK02-Chapter` |
| “分三步”“有几条”：先平铺看全局，讲到哪步收成侧栏、右边展开内容 | CK03 步骤轨 · 金属卡 | `StepDeck（金属卡）· StepRail（轻量）` | `CK03-StepRail` |
| 图形场景的底；一期选一种母题，全片统一 | CK04 母题底 | `Backdrop · RingTunnel` | `CK04-Backdrop` |
| 对谈 / 采访：头像 + 双语字幕条，换人只换头像 | CK32 说话人字幕条 | `SpeakerBar` | `CK32-SpeakerBar` |
| AI 生成画面 / 示例数据 / 模拟演示的右上角标 | CK33 合规角标 | `AIBadge` | `CK33-AIBadge` |
| 片尾回放关键画面 + 谢谢观看 | CK34 片尾回顾 | `Recap` | `CK34-Recap` |
| 片头字标、章节大标题、口号落版：`blocks` 黑白方块从右往左拼字 / `ruler` 大字收紧落定 + 刻度尺 / `spacing` 字距收拢去模糊 | CK44 字标三式 | `TitleForge` | `CK44-TitleForge` |

### 讲述层

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 抛出一个关键词或判断；连续几个词时同一张卡翻面 | CK05 手持卡 · 写实物件 | `HoldCard` | `CK05-HoldCard` |
| “以前…现在…”“A 还是 B”：两张金属卡 + 写实物件，人物圆窗居中 | CK06 两侧对照 · 聚光灯舞台 | `SpotlightPair · FlankCompare`（配 CK88 的接法见本表下方） | `CK06-FlankCompare` |
| “有三种…”“问题出在哪”，先摆问号再逐个翻开 | CK07 占位揭晓 · 物件剪影 | `MysterySlots` | `CK07-MysterySlots` |
| 口播里出现一个要记住的数 | CK08 巨数 | `BigNumber` | `CK08-BigNumber` |
| 一口气点出一串工具名 / 人名 | CK09 点名快切 | `RollCall` | `CK09-RollCall` |
| 吐槽、反转、“为什么呢”这种节奏点，只占几帧 | CK10 彩条梗 | `GlitchBeat · ColorBars` | `CK10-GlitchBeat` |
| 引用某人原话：头像 + 大引号 + 关键词马克笔 + 原句 | CK23 引语卡 | `QuoteCard` | `CK23-QuoteCard` |
| 一句话拆成两个大字放头两侧；或一条概念横带压在胸前 | CK24 两侧大字 + 胸前横带 | `SideWords` | `CK24-SideWords` |
| “到底是 A 还是 B”来回讨论，滑块在两端之间移动 | CK25 双选项状态条 | `ToggleBar` | `CK25-ToggleBar` |
| 念原稿 / 逐字稿 / 聊天记录 / 评论 / 条款 / 新闻原句：念到哪几个字，马克笔刷哪几个字（一段 1–2 处、每处 ≤12 字）；纸面、深色玻璃压口播一侧、只有字三种底都用同一种马克笔（下半截黄底）；行内版 `MarkedText` 可放进任何组件的文字（截图里的字刷不了，用 CK26 红框） | CK37 马克笔划重点 | `MarkLine · MarkedText` | `CK37-MarkLine` |
| “我只跟 AI 说了一句…”、片尾抛问题、章节转场：输入框逐字打字 → 发送 → 收成一个点 → 圆形放大露出下一场（`next`）；`mode="voice"` 语音条波形用 `levels` 真实音量驱动（不给就是模拟波形，挂 AIBadge sim）；`chipAt` 让 #指令变标签 | CK38 输入框 / 语音条 | `PromptBar` | `CK38-PromptBar` |
| 讲“当年那件事”、人物 / 门店出场：铅笔把线稿一块块描出来，再从一点晕开成彩色 / 实拍（`line` + `color` 同尺寸透明 PNG）；`doodles` 一笔一笔画简笔画 | CK40 线稿描画上色 | `SketchReveal` | `CK40-SketchReveal` |
| 人物 + 年份节点（“2018 · 单干”）、门店 + 老板：主图立起 → 抠像人物带错位橙色纸边弹入 + 黑底名牌 → 年份黄块刷出 → 底部时间轴节点亮；`exitAt` 整组左滑接下一组（抠像必须是真实照片透明底） | CK41 剪报拼贴 | `CutoutCollage` | `CK41-CutoutCollage` |

### 证据层

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 拿出原文、稿子、截图；推到某一段，划重点 / 改稿 / 批注 | CK11 文档聚焦 · 原文 + 中文解读 | `DocFocus` | `CK11-DocFocus` |
| 几项东西按几个维度比；逐行讲、整列强调 | CK12 倾斜表格 | `TiltTable` | `CK12-TiltTable` |
| 有一组数要比大小 / 看趋势；聚焦一根柱子、拉倍数线 | CK13 图表卡 | `BarChart · LineChart` | `CK13-ChartCard` |
| “谁排第一”；前几名先藏起来，一名一名揭晓 | CK14 排行榜 | `RankBoard` | `CK14-RankBoard` |
| 拿出新闻 / 推文 / 网页截图：推近、红框、数字卡、译文或批注条 | CK26 截图证据卡 | `SourceCard` | `CK26-SourceCard` |
| 录屏贴在写实电脑屏幕上，再从屏幕里展开成大画面（手机版 DeviceFrame 仍可用） | CK27 设备框 · 写实电脑 | `DeviceShow（写实电脑）· DeviceFrame（手机）` | `CK27-DeviceFrame` |
| 一个总量被一段段“扣出来”：预算、时间、份额 | CK28 环形读数 | `RingGauge` | `CK28-RingGauge` |
| “跑出了六条过万”“这几条的数据”：一排真实封面立起来、播放数数上去；回访“每条都不一样”时卡片错开、亮出每条讲的事（3–8 条，note 写清数据来源） | CK36 作品数据墙 | `WorksWall` | `CK36-WorksWall` |
| 名次随时间变：门店月度单量、各渠道贡献此消彼长；期数跳，条子变长短、名次平滑换位，`focus` 那一项一直黄（`source` 写清出处） | CK45 柱状赛跑 | `RankRace` | `CK45-RankRace` |
| 《主播跑门店》出发→到店、门店方圆几公里：地图立起 → 镜头跟车沿路线走、走过的路变蓝 → 到店落点卡 → 辐射圈扩开、镜头拉远。真实路线用 `map` 传真实地图截图 + 按真实地址描点；不传 map 是“示意底图”，要挂 AIBadge sim | CK46 门店路线 | `GeoRoute` | `CK46-GeoRoute` |

### 结构层

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| “拆成几层”“底层是…上层是…”；讲到哪层抬起哪层 | CK15 分层架构 | `LayerStack` | `CK15-LayerStack` |
| “先…再…最后…”的流程；某一环出问题可绕旁路 | CK16 链路图 | `FlowChain` | `CK16-FlowChain` |
| “越…越…”的循环；越讲转得越快 | CK17 飞轮 | `Flywheel` | `CK17-Flywheel` |
| “混在一起分不清 → 分门别类”；一堆东西点亮、打乱、归队 | CK18 卡片矩阵 | `CardMatrix` | `CK18-CardMatrix` |
| 可数的量：拆成多少块、占多少份 | CK19 方格单位图 | `UnitGrid` | `CK19-UnitGrid` |
| 几个主体 × 几层，叠投资管道 / 合作细线；全片母图 | CK29 列 × 层矩阵 | `ColumnMatrix` | `CK29-ColumnMatrix` |
| “谁 → 去了哪”，右端先剪影再揭晓 | CK30 流向列表 | `FlowList` | `CK30-FlowList` |
| 几种做法放进两条轴，推近到要讲的那一个 | CK31 象限图 | `Quadrant` | `CK31-Quadrant` |
| “这期用到的东西”“我试过这些”：镜头穿过一墙截图，停一张亮一张，最后落到显示器 | CK35 媒体墙走廊 | `MediaWall` | `CK35-MediaWall` |
| 一站一站讲：创业故事几个节点、跑过的几家门店、本期目录。卡片挂在一条曲线上，小球沿线跑、镜头跟着飞；`look` 停在卡前、`enter` 推进去铺满全屏（卡里放图 / 视频 / 任意模板）、`overview` 全景 | CK39 故事线穿行 | `StoryLine` | `CK39-StoryLine` |
| “资料全放一个地方”“这些活全交给我们”：东西在容器上方排成弧、虚线指向容器口，`collectAt` 依次飞进去，容器每吃一件弹一下，收完亮一下（`collectTimes()` 给音效对位） | CK42 物件飞进容器 | `CollectInto` | `CK42-CollectInto` |

### 实操层

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 演示操作：推到要看的那一块，标步骤，必要时冻结；最后前后对比 | CK20 录屏聚焦 | `ScreenFocus · ResultSplit` | `CK20-ScreenFocus` |
| “越加越多”“十几页”“改了 N 稿” | CK21 稿纸堆 | `PaperStack` | `CK21-PaperStack` |
| “越堆越多”“每天这么多事”：物件从上方掉下来碰撞、滚动、堆成一堆；物理按固定种子预算（60Hz），拖时间轴 / 30·60fps 结果一致；`pileHits()` 给落地音效挑点 | CK43 物件雨堆积 | `PileUp` | `CK43-PileUp` |

### 插入层

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 原片放到一半停下插一句点评，再接着放 | CK22 暂停插评 | `PauseInsert` | `CK22-PauseInsert` |

> 2026-10-18 新增 CK38–CK46：拆《Agent + Remotion》参考片（`gallery/analysis/ref-20261018-agent-remotion/`），演示合成在 `demos/RefDemos.tsx`。

### 音乐卡点作品秀（CK78–79，2026-11-09 从 MotionGit 开源模板原 Demo 吸收；下一个号 CK89（CK88 人物框变形横竖各一份），CK80–84、CK86–87 是竖版专属模板（CK80–83 骨架、CK84 3D 浮卡、CK86 人群汇聚、CK87 竖向年份尺），CK85 是横版案例刷屏开场，见 portrait-kit.md）

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 口播说完“长这样”“这些都是我做的”，停几秒让音乐接管：全屏按拍切，转场四种轮换，最后一件停住 | CK78 全屏快切 | `BeatShowcase variant="cut" · beatCuts · showcaseSfx` | `CK78-BeatShowcase` |
| 作品是视频、要看清内容：窗里加速播放，窗下名字和标签 | CK78 窗口播放器 | `BeatShowcase variant="window"` | `CK78b-BeatShowcaseWindow` |
| 强调“多”：网格每拍加一级，计数涨到总数（必须真实），最后回到主作品 | CK78 网格爆发 | `BeatShowcase variant="grid"` | `CK78c-BeatShowcaseGrid` |
| 口播说完“长这样”“这些都是我做的”，进鼓那一拍起 6 秒：白闪，从墙正中一格拉远成整面 3D 作品墙，每拍甩一下、几格弹出描金边，数到总数（必须真实），整面墙吸进中心接回口播。**首选** | CK79 3D 作品墙 | `WorksWall3D · worksWallSfx` | `CK79-WorksWall3D` |
| 开头讲“最近特别火的××”“你肯定刷到过”，口播不停：两侧封面列随拍滚，接着铺满成封面墙，一束光挑出几张代表作，落 NOW TRENDING 标题，回到人时左右出账号卡、大数字数上去（封面和数字都用真实主页截图） | CK85 案例刷屏开场 | `CoverRush · coverRushSfx` | — |
| 整段口播里人物框跟着内容换（参考片里圆角卡 ↔ 圆头像不断变）：讲话以圆为主（右中 / 左中大圆、左上 / 右上 / 左下小圆，不放右下），讲重点、看表情变竖长大卡片或推近，有新内容才换，0.3 秒到位轻弹 | CK88 人物框变形（横竖各一份；配 `core/beat.ts` 的 `onBeat` 把内容动作对到音乐半拍上） | `StageShift · autoStage · stageFree · stageSfx`；剪辑表出片 `<CutFilm stage={KEYS} under={...} sourceFocusTrack={...}>`，示例 src/films/vibe-oss/（按头巾跟脸 projects/vibe-oss/edit/face-track.mjs） | `CK88-StageShift` |

> 配乐：没有现成鼓点曲时用 `scripts/make-showcase-music.py` 合成 drive-100（100 BPM，进鼓在 4.8 秒和 28.8 秒，半拍 0.3 秒），拍点表同名 `.beats.json`。交付版渲染加 `--loudnorm`。
> 用法：作品秀是插在口播中间的一段，口播停、音乐响、作品主导画面，回口播时音乐 0.4 秒压到垫底再退出。切点用 `beatCuts(开始秒, 拍长, [2,1,1,0.5,0.5,1,4])` 从真实拍长生成；开场、主作品、回口播放在有鼓的拍上。音乐先用 `scripts/beats.mjs` 测鼓点，选有鼓的段落；合成曲用合成时的精确 BPM。拆解 `gallery/analysis/ref-20261109-beat-showcase/方案.md`。

### AI 教程片（CK71–77，2026-11-08 两条 AI 教程参考片入库；横版专用，竖版下一个号从 CK78 起）

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 分几步讲的教程、流程：右上一排步骤全程常驻，讲到哪步哪步变黄、讲完打勾；换步时加居中玻璃卡“STEP 2/6 · 第 2 步”（底下画面用 `StepBlur` 包住一起虚化）或人物视线方向擦出一行大标题（`variant: 'side'`，不挡人） | CK71 顶部步骤导航 + STEP 过场卡 | `StepNav · StepCards · StepBlur · stepCardSfx · stepNavSfx` | `CK71-StepNav` |
| 一串看不懂的编码逐段讲：轮胎规格、机油标号、车架号、文件名；讲到哪段那段刷黄，底下弹“xx = 什么意思”的签按顺序排开，讲过的保留 | CK76 字段拆读 | `FieldDecode · fieldDecodeSfx` | `CK76-FieldDecode` |
| “到底选 A 还是 B”一次下结论：讲到哪张亮哪张，选定后亮黄边打勾、其余变灰；没选的可盖歪红章，选中的可数一个大数字钉住结论 | CK72 二选一选项卡 | `ChoiceCards · choiceSfx` | `CK72-ChoiceCards` |
| “装不下”“满了”“够不够”：带名字的块掉进条里，读数往下扣，满了变红跳“空间不足！”；块能拿走做前后对比；可描边挂签、旁边写结论 | CK73 容量条 | `CapacityBar · capacitySfx` | `CK73-CapacityBar` |
| “至少要到多少”“低于这个数就出事”：阈值线落下，当前值牌子沿轴滑，掉到线下变红抖一下，下面挂原因 / 后果小卡 | CK74 刻度阈值轴 | `ThresholdAxis · thresholdSfx` | `CK74-ThresholdAxis` |
| “看着吓人其实是另一回事”：红色报错关键词刷黄 → 误会气泡 + 歪章 → 真相绿条 + 多出的一截标红 → 一刀截掉 | CK75 报错卡 · 真相拆解 | `ErrorTruth · errorTruthSfx` | `CK75-ErrorTruth` |
| “记住这几步”、检查清单、片尾要点：没讲到的灰着，讲到哪项打黄勾；讲一段文字的结构时，左边编辑框跟着逐段写入 | CK77 清单逐项点亮 | `Checklist · PromptChecklist · checklistSfx` | `CK77-Checklist` · `CK77b-PromptChecklist` |

> 拆解和方案：`gallery/analysis/ref-20261108-two-refs/方案.md`；演示在 `demos/TutorialDemos.tsx`（CK72–75、CK77b 用参考片原例，正式用时换成本片真实内容）。
> 坑：center 过场卡不要用 CSS `backdrop-filter` 虚化背景，渲染里会出对称的怪色块；用 `StepBlur` 直接模糊底下那层。

### 名画动起来（CK66–70，2026-11-01《齐白石三幅画》定稿入库）

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 水、路、时间线“流过去”：原作纹理沿曲线弯过去并一直流动；小物沿曲线游，碰到目标后拐走。有色底上用浅色纹理 + 透明水身，不要做成纸带 | CK66 水带 + 墨线游动物 | `InkRibbon · InkSwimmer · ribbonBez` | `CK66-InkRibbon` |
| 代替硬切：特写其实是作品的一小块，镜头一路退到整幅挂在墙上；AI 视频自带运镜要先抵消 | CK67 连续后退揭示 | `PullReveal` | `CK67-PullReveal` |
| 一组作品、几个阶段：竖幅像折页一条条翻开，每半拍一条，可整体甩走；放真实图 | CK68 条屏依次打开 | `ScreenFold` | `CK68-ScreenFold` |
| 大进鼓换场：毛边纸色漫上来留岸线，人物站在纸上一起升起，下一幕从笔尖长出 | CK69 水漫转场 + 落笔生长 | `FloodShore · InkGrow · InkTouch` | `CK69-FloodShore` |
| 片尾署名、人物名：大字逐字显影，卡重拍盖印；印用真实素材，没有就不盖 | CK70 落款落印 | `SealSignature` | `CK70-SealSignature` |

### 纯配音小人片（CK60–65，2026-10-31《什么道理都懂》定稿入库）

没有真人素材、靠配音讲故事的片子，这组可以撑满全片。字体默认品牌字，片子要换传 `font`；演示在 `demos/GlowDemos.tsx`。

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 纯配音讲心理、讲故事：暗场 + 发亮地平线，不画五官的小人靠姿势和位置讲话；说话发声波圈，英雄时刻起光晕；一个舞台贯穿全片 | CK60 发光小人舞台 | `GlowMan · GlowRoad · GlowDoor · SoundRings · GlowHalo · FIG · figAt · figWalk` | `CK60-GlowFigure` |
| “从他身上跨了过去”“视而不见”：快步走来，到跟前慢动作拖三层残影跨过去，再快步走掉；全片的刺点，1–2 次 | CK61 慢动作跨过去 | `GhostStepOver` | `CK61-GhostStepOver` |
| 纯配音片的字幕：逐字模糊渐显，叠成一块放在画面空处，说完整块虚掉，最后一句可加粗；角标左上章节名、右下斜体出处（不和 CK52 花字同用） | CK62 安静字幕块 + 角标 | `BlurBlock · blurRow · SourceCorner` | `CK62-BlurBlock` |
| “书里写过一个故事”“当年的原文”：书翻开，推进书页铺满全屏，墨线小人（`glow={0}`）在纸上演，讲完退回、缩到角落 | CK63 翻书钻进去 | `BookDive` | `CK63-BookDive` |
| “书上写的事，真发生了”：小窗书页里的人飞出来落到路上，闪一下；小窗也能单独放角落作对照 | CK64 从纸上落到现实 | `PageDrop · MiniPage` | `CK64-PageDrop` |
| 两组对比实验、“A 组…B 组…”：左右两个世界同时演，讲到哪边另一边压暗，数字数上去、光条一起长；只放真实数据并挂出处 | CK65 对半分屏 + 百分比 | `SplitHalf · SplitStat · SplitDivider` | `CK65-SplitStat` |

## 查看与维护

| 要做什么 | 命令 / 位置 |
|---|---|
| 看所有模板 | `gallery/index.html`（悬停播放） |
| 在 Studio 里看 | `npm run dev` →「Claude版动效库」 |
| 改了模板后重出缩略图 / 预览 / 样片 / 目录页 | `npm run kit:thumbs` · `npm run kit:previews` · `npm run kit:reel` · `npm run kit:catalog` |
| 当初为什么这样做 | `gallery/analysis/`（23 条参考视频的三遍拆解） |
| 两版对比记录 | `compare.html`、`merge-2026-10-09/` |

新增模板：放进 `src/claude-kit/<层>/`，在 `demos/` 写演示、在 `registry.ts` 登记（编号接着 CK71；CK47–51、CK53–59 是竖版专属号，CK52 字幕动效横竖通用，见 [caption-fx.md](caption-fx.md)），再跑上面四条命令。

## 音效（2026-10-11 重做 · `core/sfx.tsx`）

- 声音库 `KIT_SFX`：24 个片段，取自作者音效库 `D:\1、作者\音效库`，裁短、峰值统一 -6 dBFS，放 `public/claude-kit/sfx`；每个片段的峰值时刻实测写在表里。
- 调用 `<SfxTrack hits={[{at: 动作帧, name}]} />`：默认把**峰值**对准动作帧；打字、滴答、马克笔对准**开始**。
- 分层：大时刻 = Riser + Impact / 推近 `whoosh-cine`；动作拟音 = 纸 `page`、红笔 `pen`、马克笔 `marker`、卡落 `land`、盖章 `stamp`、手写 `touch`、数字滚动 `tick`、录屏 `mouse`+`typing`；界面 = `click`/`click2`、`pop`、`ding`。
- 规矩：声音跟着画面动作走，不是“出现就 whoosh”；1 秒最多 2 个；同类轮换版本（click/click2、page/page2）；口播密的地方留白；音乐在揭晓前让出、结尾略扬。
- 每条片子单独一个 `sound.ts`，时间写成 `T(target) + 与画面相同的偏移`。示例：`src/ai-best-time/sound.ts`、`coldopen.tsx`。

## VI 3D 图标（2026-10-29）
- 155 个 kit-vi 3D 图标（简洁立体3D哑光软塑，Codex 用小云雀 / 即梦生成）已进横竖两个工程：文件 `public/UI/vi-3d-icons/cutouts/`，清单 `core/vi-icons.ts`（每个图标写了能表示什么、不能表示什么）。
- **用法：老模板的 `object` / `obj` 直接写 `vi-xxx`**（如 CK06 `object: 'vi-laptop-computer'`、CK54 `obj: 'vi-content-idea-seed'`），卡片、底色、动效保持原模板。演示 Studio「VI-IconsInKit」。
- 作者 2026-10-29 看过 VI 卡片 / 三色底板 / 软塑体块 / 玩具动效的风格板后否决（“很丑”）：**卡片保持老模板，只用图标**。`core/vi.tsx` 留作试做记录，片子里不要用；所有模板缩略图与试做前逐张一致。
- 横版对比（2026-10-29）：同一套 CK05 / CK06 / CK07 / CK03 / CK42 分别用写实物件图和 VI 图标，对比图 `gallery/写实物件vsVI图标-横版对比.jpg`，Studio「Tool-VI-vs-Real」「Tool-VI-vs-Real-VI」；写实物件 → VI 图标的对应表在 `demos/ViVsReal.tsx` 的 `REAL_TO_VI`（brain→vi-ai-model-brain、task→vi-task-checklist-clipboard、mic→vi-audio-microphone…）。

## 2026-11-12 · CK89 对决场景（竖版专属）+ 三个武器音效

- CK89 `Showdown`（竖版 `studio/src/claude-kit/talk/Showdown.tsx`）：比喻演出来的第一个场景模板——砍刀对机关枪。用法、分层和“做新场景”的办法见 [portrait-kit.md](portrait-kit.md)「画面感」。横版没有这个文件，只占号；下一个空号 **CK90**。
- `core/sfx.tsx`（横竖共用，已同步）加 `gunshot`（单发 0.3 秒，连发 = 每 0.1 秒排一发）、`gun-cock`（拉栓）、`blade`（刀光），从作者音效库 `01_剪辑效果音/09_武器打斗` 裁，竖版 `scripts/make-showdown-sfx.mjs` 重出到两个工程的 `public/claude-kit/sfx`。

## 2026-11-29 · 配音解说模板 CK90–CK96（不露脸片，横版；下一个号 CK97）

拆作者给的 7 条不露脸参考片（实际 6 条）入库，源码 `src/claude-kit/explainer/`，深浅两套主题，只依赖 core（不依赖人物层）。拆解与场合表：横版工程 `gallery/analysis/ref-20261129-faceless-narration/notes.md`。口播片里也能用。数字、时间、分数只写查得到的真实记录。

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 一张图贯穿全片：分层、分类、地图、“一共就三层”，讲到哪层推过去、房间点亮装图标 | CK90 母图楼层 | `LevelMap` | `CK90-LevelMap` |
| 配音片换场：图表卡片后垫虚化实拍，换幕虚出虚入 | CK91 虚化叠化换场 | `BlurSwap` | `CK91-BlurSwap` |
| 放官方演示 / 录屏 / 发布消息，带参数胶囊或右侧环形读数、对比条、清单，左下标来源 | CK92 素材大字 + 读数侧栏 | `MediaSpec` | `CK92-MediaSpec` |
| “这套东西由几部分组成”“装进一个产品”：落槽装配再收成顶部页签 | CK93 槽位装配 → 页签 | `SlotDock` | `CK93-SlotDock` |
| “发一句话就去睡了”“几点做完什么”：大时钟 + 时间线 + 总时长括号 | CK94 流水时间轴 | `ClockTimeline` | `CK94-ClockTimeline` |
| 横评、盲测、“你猜哪个是谁做的”：选手 A B C → 公布 → 打分 → 过检查 | CK95 同台盲测 | `BlindTest` | `CK95-BlindTest` |
| “有代价，但是……”“少拿一点换……”：天平一件件落下 | CK96 天平取舍 | `Balance` | `CK96-Balance` |

> 不露脸的配音解说片（配音 + 画面、没有真人出镜）走单独工程 `kit-narration`（2026-11-29 作者定建）：一份片表出横版和竖版，动效库引用本库不复制；用法看那边 README.md。


## 2026-11-29 · 竖版不露脸参考片 P1 五项：CK97 + CK14b / CK38b / CK08b / CK05b（竖版专属；下一个号 CK98）

拆作者给的 4 条竖版参考片（`Downloads\不露脸AI视频剪辑\竖版\`：3 条 GitHub 涨星榜 + 1 条 11 月 AI 大事），作者点“先做 P1 五项”。源码在竖版工程 `studio/src/claude-kit/`，演示 `demos/RundownDemos.tsx`，深浅两套主题；拆解和全部 60 种做法的场合表：竖版工程 `library/gallery/analysis/ref-20261129-portrait-faceless/分析.md`。用法见 [portrait-kit.md](portrait-kit.md)。真人片、不露脸片都能用。

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| “这期 / 这个月盘点 N 个”“第 X 个”“一共 N 个，3 个管…剩下的管…”：截图飞成网格、点到哪格亮哪格、放大进入、退回、片尾盖词 | CK97 盘点母图 | `RundownGrid` | `CK97-RundownGrid` |
| “第 X 名是…一周涨了…”“第 X 个工具 / 门店 / 案例”出场：名次、名字、滚数、短签 | CK14b 名次名牌 | `RankPlate` | `CK14b-RankPlate` |
| 片尾“评论区告诉我”“评论区扣 / 打 X”：评论框打字、发送、换大字 | CK38b 评论区输入框 | `CommentBox` | `CK38b-CommentBox` |
| 一口气说两三个数、几个数字连着讲、单量 / 占比 / 发行价募资估值 | CK08b 数字卡叠 | `StatStack` | `CK08b-StatStack` |
| 下判断、贴标签、吐槽：“一看就是 AI 做的”“AI 腔”“破发”“全是不好的口碑”“×0” | CK05b 通用盖章 | `StampLayer` | `CK05b-StampLayer` |

## 2026-12-01 · 竖版不露脸参考片 P2 三项：CK98 + CK83b / CK06c（竖版专属；下一个号 CK99）

作者说“P2 做完”。源码在竖版工程 `studio/src/claude-kit/`，演示 `demos/RundownP2Demos.tsx`，用法见 [portrait-kit.md](portrait-kit.md)。

| 口播信号 | 模板 | 组件 | Studio 演示 |
|---|---|---|---|
| 一段有起伏的经过：“本来 / 最后 / 回去”“开业 → 出事 → 翻身”“哪天…哪天…结果…”，好事坏事分颜色 | CK98 事件时间线卡 | `EventChevrons` | `CK98-EventChevrons` |
| “三个变化”“三连发”“开店三个坑”，每一条都有一张图 | CK83b 编号标题堆叠 + 配图 | `HeadlineStack` | `CK83b-HeadlineStack` |
| 两个数一比就有结论：“砍到上一代三分之一”“以前 ¥X 现在 ¥Y”“A 是 B 的几倍” | CK06c 上下对比巨数 | `VersusNumber` | `CK06c-VersusNumber` |
