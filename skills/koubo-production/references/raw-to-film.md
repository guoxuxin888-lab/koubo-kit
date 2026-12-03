# 原片 + 脚本 → 剪辑表出片（横版快速路径，2026-11-09）

作者只给“录好的口播原片 + 脚本”，要 AI 自动出一条干净底片时，走这条路径：不写 TSX、不手算时间，AI 只写一张剪辑表 `projects/<slug>/edit/cut.json`。字段全表见工程 `剪辑速查.md`「剪辑表出片」。

> 2026-11-12：原片还没粗剪（有气口、重说、口误，或人声不到 −14 LUFS）时，先用 `koubo-rough-cut` skill 出 `aroll.mp4` / `voice.wav` / `captions.json`，再回到这里；`koubo-prep.mjs` 只适合已经剪干净的原片。出片不加 `--loudnorm`，照 [portrait-kit.md](portrait-kit.md)「声音」留余量后 `master`。

## 1. 先向作者要什么（一次问完，缺了再问）

必须：
1. **原片路径**：手机或相机导出的原文件，不用先剪，说错重录的都留着。
2. **最终脚本**：粘贴或文件路径，用来校对字幕、判断重录段留哪一遍。
3. **发哪个号**：作者号的字幕要替换敏感词（[sensitive-words.md](sensitive-words.md)），AI 账号（vibe 知识号）不替换。

可选，没有就按默认处理：
- 剪映导出的 SRT（比本地识别准）；没有就本地识别。
- 作品秀：作品图或录屏、**真实数量**、插在哪句之后。没给就不插，不编数字。
- 要打码的品牌、手机号、客户名。
- 片名；不给按脚本拟。

## 2. 备料（一条命令）

```bash
npm run film -- new <slug> "<片名>"
node ../tools/koubo-prep.mjs "<原片路径>" <slug>
```

`koubo-prep.mjs` 做四件事：画面转 H.264 yuv420p 到 `public/projects/<slug>/aroll.mp4`（原片已是 H.264 就拷流）；抽 48k 单声道人声 `voice.wav`，量峰值并给出建议 `voiceGain`；`silencedetect` 找停顿写 `source/pauses.json`（`cut` 是推荐切点）；本地识别字幕写 `source/asr.srt`。

- 识别模型 `tools\asr\ggml-small-q5_1.bin`。whisper.cpp **打不开中文路径**，模型不要挪到中文目录；原来 F 盘那份已经不在了。
- 16 秒人声识别约 1 秒。错字很多：英文名、产品名几乎全错（WorkBuddy 识别成 Body），偶尔出繁体字。

## 3. 校对字幕

以脚本为准逐条改 `asr.srt` 的文字，**时间不动**，另存 `source/字幕.srt`：
- 脚本里有、口播也这么说的：直接用脚本原字。
- 口播临场改了词、脚本里没有的：保留口播说的，列给作者确认，不擅自改成脚本（识别疑似错字只提建议，作者确认后才改）。
- 按发布号替换敏感词；“B放”是作者写的，不是错字。
- 单条超过约 16 个字的，在标点处拆成两条，时间按字数比例分。

## 4. 写剪辑表

对照脚本和 `字幕.srt` 找重录：同一句说了几遍，留**最后一遍说完整的**，其余剪掉；口误、长停顿、咳嗽也剪掉。每个口播段 `{"talk": [开始秒, 结束秒]}` 的边界取 `pauses.json` 里最近的 `cut`，不要切在字中间。

```json
{
  "voiceGain": 0.50,
  "srt": "source/字幕.srt",
  "segments": [
    {"talk": [0, 12.4]},
    {"talk": [15.1, 30.2]},
    {"showcase": "wall", "items": ["works/1.jpg", "works/2.jpg", "works/3.jpg", "works/4.jpg", "works/5.jpg", "works/6.jpg"],
     "counter": {"total": 36, "caption": "条作品"}},
    {"talk": [30.2, 95.5]}
  ]
}
```

- `aroll` / `voice` 用默认文件名就不用写；音乐默认 `drive-100`。
- 作品秀只在作者给了素材和数字时加，选法见 `剪辑速查.md`「口播中间插一段音乐作品秀」。

## 5. 校验、看帧、出片

```bash
npm run film -- check <slug>
npm run film -- build <slug>
npm run film -- still <slug> <每个切点前后各一帧> <作品秀开头、主作品、回口播>
npm run film -- render <slug> --proxy
npm run film -- render <slug> --loudnorm
```

- `check` 的 ✗ 必须改；“字幕跨段被裁”“剪掉后不足 0.5 秒”的 ⚠ 多半是切点没落在停顿上，回去挪切点。
- 交作者看代理片时附：剪辑表时间轴（`check` 的输出）、剪掉了哪几段及原因、待确认的字幕改动清单。作者过了再渲正式版。

## 6. 这条路径不管的

- 关键句花字 CK52、VI 图标卡片、人物缩成圆窗讲图：第二轮在生成的 `Film.tsx` 的 `<CutFilm>` 里写，时间用 `srcToOut(PLAN, 原片秒)` 换算。要做完整精修时，再按 SKILL.md 的 G1–G6 门禁走（章节、素材、五张图、样板），剪辑表做出来的底片就是 G0 的输入。
- 讲演示时人缩成圆窗：剪辑表口播段写 `shots`（`{"at": 秒, "mode": "circle", "anchor": "tr"}` / `"full"` / `"hidden"`；**圆窗只放左侧 `tl` / `bl` 或右上 `tr`，不放右下 `br`**：DY 账号头像、点赞按钮在右下，会盖住人脸，作者 2026-11-09 定），并在 Film.tsx 给 `<CutFilm sourceFocus={{x, y}}>` 传原片里脸的中心，不传按老机位裁、脸会偏。完整例子 作者的私有示例片 CK85、五步章节 + 提示词卡、演示窗、片尾五卡）。
- **人物框跟着内容不断换（CK88，2026-11-09 起推荐）**：不写 shots，在 Film.tsx 里按“新内容”写 beats（`{at, until, content: 'left' | 'right' | 'wide' | 'none', focus}`），`autoStage(beats)` 排出框，`<CutFilm stage={KEYS} under={<底图 />} sourceFocusTrack={脸轨迹}>`；内容放 `stageFree(形状)` 给的区域。讲话以圆为主，重点、看表情变大卡片，有新内容才换。人晃得多就按头巾跟脸（`projects/vibe-oss/edit/face-track.mjs`）。完整例子 `src/films/vibe-oss/`。
- 竖版工程还没有 `CutFilm`，竖版片子仍按 [portrait-kit.md](portrait-kit.md) 手写。人物层用 CK88 `StageShift`（作者 2026-11-11 定：竖版也要人物框变形，圆角卡 ↔ 圆，每段新内容换一次框）：keys 里讲话用 card / full / push，进模板时写 `circle-*` + `box` 指到模板留的头像位（清单卡、中带、人群中心）；人物自己换形状 `feel: snap`，进出模板 `glide`；手持晃动传 `sourceFocusTrack`。例子 portrait `studio/src/films/codex-half-year/Film.tsx`。
- 打码要在备料阶段一次做完再进片子（`剪辑速查.md`「省积分的做法」第 6 条）。

## 7. 一次出整片（作者 2026-11-09 认可，默认）

给了原片 + 定稿（内容包里的导演提示、事实表）就一次做完，不先交章节表和样板。按这个顺序：

1. **备料**：`film new` + `koubo-prep.mjs`（有剪映 SRT 就 `--no-asr`），字幕只改识别错字，写进 `source/字幕.srt`（改法写成脚本、原字幕不动）。口误和事实冲突先问作者，作者说保留就保留（vibe-oss 的“3–4 个星期 / 2 个星期”）。
2. **量脸**：全尺寸抽 4 帧量脸中心传 `sourceFocus`；人说话晃得多（±50 以上）就跑脸跟踪（例子 `projects/vibe-oss/edit/face-track.mjs`：按头巾每 0.2 秒找一次、前后 0.6 秒平滑），传 `sourceFocusTrack`。
3. **先选画面，再查模板、排框和内容**：按 [工程资产与 B-roll 路由](project-assets-and-broll.md) 执行“能用画面说明的内容，就优先用画面做 B-roll，字幕负责强调重点”。工具操作、PPT、剪辑流程优先对应真实界面、录屏和作品；流程、对比、关系用图标与 MG 表现动作和结果；不能只摆词卡，概念示意不能冒充真实成果。每块新内容选好素材和表达方式后跑 `kit-route.mjs "这句口播"`，在 BEATS 旁边注明用哪个模板（或“手写：原因”）。库里的模板分三种接法：自带整屏底的（CK06 `SpotlightPair`、CK65、CK79…）放 `under` 里包 Sequence，人物圆用 `box` 放到模板留的位置；不带底的卡片、图表（CK08、CK13、CK38、CK09…）放进 `stageFree` 区；自带人物机位的模板只取内容组件，人物仍由 CK88 管。然后在 `Scenes.tsx` 里按“新内容”写 BEATS（`content: left / right / wide / none`，重点句 `focus: true`），`autoStage` 排出 KEYS；内容放 `stageFree(形状)` 的区域。画面字只取口播原话和事实表里的数，数字照口播说的放。素材只用能公开的（私有片、别人的作品不放）。
4. **配乐**：复制 `skills/koubo-production/assets/templates/koubo-music/`，按第 1 步的时间写段落（模板头注释有写法和 vibe-oss 的段落表），`node projects/<slug>/edit/music/make-music.mjs`。音量：人声 voiceGain 0.5 时，说话段 0.15、开头 0.2、高潮 0.19、片尾没人声 0.36，最后 1.6 秒淡出。
5. **卡拍**：`const G = beatGrid(timeline.bpm)`；所有内容动作（弹出、切换、计时器、砸到底）的秒都过一遍 `onBeat(t, G)`，重点动作 `{div: 1}` 对整拍，换框 KEYS 的 at 也过一遍；音效的 at 用对拍后的同一个秒（`SfxTrack` 会把峰值对上）。`beatReport` 打印卡拍率，目标 ≥ 90%（挪不动的是和口播的字差太多，别硬挪）。
6. **检查和出片**：每个 BEAT 中间抽一帧（`film still`）看一遍，再看换框前后、高潮那一下的连续帧；`film render <slug> --loudnorm --keep`，量整片响度和真峰值。
7. **交付说明**：做了什么、文件在哪、哪几块画面是手写的（库里没有对应模板才手写）、和事实表不一致要作者定的地方（vibe-oss：口播“一条不到 10 块” vs 事实表 11–12 元）；内容包里补“制作记录”。
