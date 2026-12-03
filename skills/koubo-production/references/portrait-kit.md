# 竖版口播 · 工程与动效库（2026-10-19）

作者 2026-10-18 决定横版、竖版分成两个剪辑工程（这一条取代 SKILL.md 历史段落里“竖版暂停”的说法，只对竖版口播剪辑生效；新增实体 3D 仍暂停）：

| | 横版 | 竖版 |
|---|---|---|
| 工程 | `landscape` | `portrait` |
| 动效库 | `src/claude-kit`（CK01–46） | `studio/src/claude-kit`（CK01–46 竖版化 + 竖版专属 CK47–51 + CK52 字幕动效横竖通用 + 竖版排版 CK53–59 + 竖版骨架 CK80–83 + 3D 浮卡 CK84 + 人群汇聚 CK86、竖向年份尺 CK87（CK85 横版）+ 人物框变形 CK88（横竖各一份），下一个 CK89） |
| 说明 | [claude-kit.md](claude-kit.md) | `library/gallery-portrait/使用说明.md`（口播信号 → 模板 · 竖版位置） |

同一编号两边是同一个动效；只在一边需要的就只做一边，用到另一边时再移植。

## 作者已确认的竖版风格（2026-10-18）

- 字幕：CK47 `PortraitCaptions`，得意黑 64px、无底色、黑色阴影不透明度 90%，下三分之一（底边距 500）；2026-10-19 作者改为**一次一行、每行 ≤10 字**，超了在词与词之间断开、后半句接着出（Intl.Segmenter 分词 + 规则，`keep` 行业词不拆，`breaks` 手动断）。作者说的“10px”按字面渲出来看不见，给了 10/52/64/74 对比后定 64。
- 图不挡人（2026-10-19 作者定 B + C 组合）：短卡片（手持卡、巨数、引语、马克笔，2–4 秒）用人物上移 `liftShots`（人仍满屏，脸推到 y≈480，卡片放 y≈1000）；要细看的证据 / 图表 / 截图用人物上移 + 底部托盘 `BottomSheet`；带框上人下图 `splitShots`/`SplitStage` 只用于前后对照这类要分区的场景。字幕、花字、细状态条可以压在全屏人物上。胸前一块宽 ≤ 500、高 ≤ 200 的小签（一个词、logo 对）不上移人物，直接贴胸前偏下（2026-11-09 作者定）；更大的、几块叠成一列（CK83 side）或横贯胸前的条（CK82 dock）照旧上移。
- 人物是画面核心：竖拍全身机位默认放大 1.38 倍到半身，脸在 x 540 / y 720；推镜加大：跳切 ×1.28、缓推 ×1.18（CK48 `PunchZoom`）。
- 口播人物默认保留原片颜色：Presenter 和 StageShift 均默认 `grade="none"`，不自动叠加美颜、粉白或风格化调色。旧版 `core/grade.tsx` 仅供需要且明确指定的镜头使用；已有成片须重新渲染才能去掉旧滤镜。
- 花字（CK49 `ChestPop`）胸前、每句最多一个；顶部标题条（CK50 `TopTitle`，作者 2026-10-20 更正：顶部标题条**特定场合可以有**——人物 / 门店出场介绍、系列栏目名、整条只讲一件事需要一直提示主题时；之前不行是因为两条片子都默认挂了、而且字太小。用的时候字要大（`size` ≥ 76，在片子里传参，不改模板默认值），不是每条都挂；人物出场优先用 CK52 `fx.nameplate` 出现一次；开场 / 章节大标题仍用 CK44 字标三式，关键句用 CK52）；讲依据用上人下图（CK51 `SplitStage`）。

## 字幕最低位置硬限制（2026-10-19）

作者用普通口播与作品托盘两张标注图确认：以普通字幕的高度作为最低线，字幕可以更高，不能更低。1080×1920画布使用 `bottom >= 500`（64px单行字幕框下沿不低于 y≈1420）；CK47在组件内强制限制。出现作品托盘时，把字幕移到托盘上方，例如托盘 top1040 配字幕 bottom900，不再使用 bottom300。退出作品段时字幕跟人物回落，不在嘴部停留；双行旧模式整组上移保留行间距。

## 竖版安全区

顶部约 160px、右侧 x 940 以右 y 1000–1640、底部 y 1640 以下被平台 UI 盖住；头顶 y 110–440 放标题 / 章节签，脸 y 520–960 不压，胸前 y 880–1280 放卡片和花字，字幕 y 1300–1440。

## 流程

粗剪：用 `koubo-rough-cut` skill（工具箱 `rough-cut`，横竖共用：按停顿切块逐块识别 → 剪辑单 keep / drop → 去停顿、去噪、人声定到 −13.5 LUFS、变速按 `koubo-rough-cut` 默认 → 自查 → 字幕）；精剪：Remotion 竖版库（直接用粗剪产物，不二次变速；SRT / captions.json 唯一字幕源、敏感词替换、音效挂动作）。

## 竖版必做：CK52 花字表（作者 2026-10-31 定，横版暂不适用）

每条竖版片子都由剪辑的 AI 自己选花字，不用作者逐句指导；作者只看表、提意见。

1. **什么时候做**：章节和词级时间有了之后、写 Remotion 代码之前，先列花字表，写进 `visual-plan.json` 的 `captionFxPlan`。
2. **每行写什么**：口播原句 → 花字上的字（只取原话，按敏感词口径）→ CK52 版式（查 `caption-fx.md` 场合表 / 代码 `FX_WHEN`）→ `at` / `t2`（t2 对准说出关键词，取词级转写）→ 盒子位置 `fxBox` → 为什么选这句。
3. **选句规则**：钩子、反转、数字、结论、要记住的词、收尾 CTA 优先；5–8 秒最多一处；同一版式别反复用；关键句位置轮换（胸前 / 头顶 / 右侧竖排 / 左下斜排），永远避开脸；`fx.act` 情绪词一条最多 1–2 次；普通字幕用 `fxMuteLines` 让位。
4. **不用也要写明**：整条或某段不放花字时，在 `captionFxPlan.skipReason` 写原因，不能直接漏掉。
5. **给作者过目**：正式渲染前把花字表发给作者扫一眼，要改的在表上改；作者说“直接出”就不用等。
6. **验收**：渲染后逐处抽帧，查字有没有压脸、和普通字幕有没有重复、第二拍和口播对不对得上。

## 字幕动效怎么排（2026-11-12 作者：“没看到你用上字幕动效库”，在上面花字表的基础上加严）

> 2026-11-14 起，片表出的片不照这一节手排：在 `captions.marks` 里标重点，程序按作用选版式、拆字、定节奏（见 SKILL.md「字幕排版系统」）。这一节留给手写 `Film.tsx` 的片子，也是程序规则的来源。

codex-machine-gun v1 全片 48 秒只用了 2 处 CK52，作者直接指出。花字表原来只写了上限（5–8 秒最多一处），没写下限，于是就排少了。以后：

1. **先出草稿**：字幕定了就跑 `node ../tools/caption-fx-plan.mjs <captions.json> --out projects/<slug>/edit`，它逐句标口播信号、给候选版式、算出“至少排几处”（时长 ÷ 8，向上取整）和信号最稀的一段。草稿只是线索，定稿自己填最后一列。
2. **密度**：平均 8 秒一处、最密 5 秒一处；**连续 12 秒没有任何字幕动效，只能是因为这段在放实拍 / 演场景**，并在表里写明。中带放实拍时也可以在带下面出一处（见位置表）。
3. **句型 → 版式**（和 `FX_WHEN` 一致，先看这张）：

| 口播里出现 | 用 |
|---|---|
| 疑问、反问 | `punct`（可以留着当下一段的小标题） |
| A 变成 B、不是 A 是 B、从…到… | `flipSwap` / `insert` / `block`（swap） |
| 数字、数量、钱、时间 | `typeGrow` / `echo` / `keyUnder` |
| 分别说了几样，最后归成一个 | `gather` / `converge` / `cascadeSum` |
| 第一、第二、第三；连着几句同一个开头 | `list`，或中带 / 卡片逐个出 + 章节签 |
| 铺垫一句 + 主张一句 | `stackCollapse` / `leadKey` / `laserOver` |
| 情绪最重的那个词 | `echo`；吐槽、泄气、得意用 `act`（全片 1–2 次） |
| 最要命的两三个字 | `block` |
| 号召（一定要、记住、评论区扣…） | `cta` / `spinRecolor` / `punct`（wipe） |
| 比喻（就像、相当于） | **先想能不能演成场景（下一节），不是花字** |

4. **位置跟着人物框走**（CK88）：

| 人物框 | 字幕动效放哪 |
|---|---|
| 上半屏大卡片 `card` | 卡片下面那条 `stageFree('card')`（y 1080–1280） |
| 头顶小圆 / 中带（CK80） | 中带下面到字幕上沿（y 1010–1280） |
| 正中大圆（CK86 人群） | 圆的左侧 / 下面 |
| 全屏 / 推近 | 胸前；**近景（脸一直占到 y 1100 以下）没有胸前可放**——放字幕位（y 1210–1480）并让那一行普通字幕让位，或先把人物换成大卡片 |

   相邻两处不放同一个位置；永远不压脸。动效出来时要是上一块内容还没收干净（场景、中带还在淡出），就晚 0.3 秒出。
5. **不重复**：同一种版式全片只用一次（清单类最多两次）。
6. **顶替还是并存**：动效写的是整句 → 那一行普通字幕让位（用行号过滤，不用 `fxMuteLines` 按时间窗一刀切，会连带吞掉后面的行）；只是句里的关键词 → 字幕照出。
7. **表写在哪**：定稿表写进 `Film.tsx` 花字那一段的头注释（时间 / 原话 / 信号 / 版式 / 位置），渲染前给作者过目（作者说“直接出”就不等）。
8. **验收**：每处抽两帧（刚出来、落定），查压脸、和字幕重复、和别的内容叠在一起、字号 ≥ 64（得意黑偏窄，看着小就调 `u`）。

实例：`studio/src/films/codex-machine-gun/Film.tsx`（48.8 秒 7 处：punct / gather / echo / stackCollapse / flipSwap / block / act，位置轮换 5 种）。

## 画面感：比喻和对比要演出来（作者 2026-11-12）

作者看 v1 的原话：“大砍刀和机关枪不形象，能不能就有个人拿机关枪、一个人拿砍刀，被击毙了。以后动画要有画面感，而不是简单的分逻辑的呈现文字分类。”

- **词签、卡片只配抽象的并列**（三种服务、几个步骤）。口播里一出现**比喻、对比、故事、动作**（大刀对机枪、蚂蚁搬家、踩坑、漏水的桶、赛跑……），先问一句“这句话能不能演出来”：有角色、有物件、有动作、有结果。能演就做成一小段场景，不摆两块字。
- 一条片至少找出 1 处演出来（脚本里真没有比喻也没有对比时，在计划里写明）。最该演的是**开头钩子里的那个比喻**。
- 场景里**不给物件贴名字**（砍刀就画砍刀）；字只留“谁是谁”——把比喻两头对回主题的名牌（还没用Codex / 用上Codex）。
- 动作卡在字上：说到哪个东西，哪个东西出来；结果（倒地、翻车、赢了）落在这句话说完之前。动作再对到音乐的半拍。
- 声音跟动作一一对上（每发枪声对一下火光、落地一声、插地一声），不是铺一条环境声。
- 人不离场：人物缩成矮卡片 / 圆，场景放在它下面；场景收干净了下一块内容再出。
- 卡通剪影，不出血、不出真人受伤的细节。

**CK89 `Showdown`**（`talk/Showdown.tsx`）：“旧办法打不过新办法”——左边戴斗笠举大砍刀的冲过去，右边系头巾端机关枪的进来一梭子，冲的人倒地、斗笠飞了、砍刀转着飞出去插在地上，右边名牌点亮。
- `ShowdownSpec`：`at` 场景出现 → `charge` 说到“大砍刀”亮刀 → `reveal` 说到“机关枪”端枪进来 → `fire` 开火（`shots` 9 发，`shotEvery` 可设成 1/6 拍）→ `stickAt` 砍刀插地 → `until` 收走；`left.label` / `right.label` 两块名牌，`left.labelAt` + `labelFrom` 可以让名牌先当小签挂在卡片下面再滑过去。
- 人物框：这段用 `{shape: 'card', box: SHOWDOWN.cardBox}`（矮卡片 940×500）。分两层：`<Showdown layer="under">` 放 StageShift 的 `under`，`<Showdown layer="over">` 放 StageShift 后面——砍刀飞起来会压到人物卡片下沿。
- 音效 `showdownSfx`（刀光 `blade`、拉栓 `gun-cock`、逐发 `gunshot`、落地、插地、名牌点亮）；枪声盖着人声时把第一发之后的压到七成。三个武器音效从作者音效库裁的，`node scripts/make-showdown-sfx.mjs` 重出。
- **做新场景**：直接复用这个文件里的人偶骨架（`rig` 正向关节、`reach` 两节手臂够到一个点、`toWorld` 转画面坐标、姿势之间 `lerpPose`），换道具和动作；做成模板入库、占新编号，不写死在某条片里。先出 8–10 张静帧拼图自己看一遍故事读不读得懂，再渲。

## 声音：人声标准和混音（作者 2026-11-12：“口播的人物声音太小了”）

- **人声 −13.5 LUFS、峰值 ≤ −1.5 dB**，粗剪时就做好（`koubo-rough-cut` 的 `cut` / `voice`）。不是“加 15 dB”：手机原声 −24 LUFS、峰值却在 −1 dBFS，硬加会削波；只用重压缩又会把气口抬起来。开工先 `probe` 量 `voice.wav`，不到 −14 就先回去定响度，**不要拿 −24 LUFS 的人声直接做片**。
- **音乐比人声低 10–12 dB**：配乐文件 −14 LUFS 时，说话段音量 0.27 左右，开头 / 高潮 0.32，给重音效让位的段落 0.25。
- **音效** `<SfxTrack gain={1.6 × HEADROOM}>`（人声响了，音效跟着抬约 4 dB）。
- **留余量再母带**：人声、音乐、音效三路都乘 `HEADROOM = 0.7`（StageShift 传 `muted`，人声自己放一条 `<Audio volume={HEADROOM}>`）——不留的话三路相加会顶过 0 dB，渲染出的 16 位 wav 直接削波。渲染**不加 `--loudnorm`**，出来约 −16 LUFS，再跑 `node rough-cut/src/cli.mjs master <Film.mp4> <Film-vN.mp4>` 推到 −13 LUFS、真峰值 ≤ −1.5 dB（只增益 + 限幅，画面不重编码）。
- 交付说明里写三个数：人声响度、整片响度、真峰值。


## 坑

- Node 25 `fs.cpSync` 遇到中文路径原生崩溃（bash exit 127、无报错），竖版工程脚本用 `copyDir` 逐个复制。
- 竖版演示用的口播是 `studio/public/sample/portrait-sample.mp4`（无声）+ `voice-clean.wav`；Presenter 默认就用它并自动配人声。

## 字号下限（2026-10-19）

- 作者 2026-10-19：优设标题黑的字比字幕还小就看不清——画面上任何一行字（花字小引、卡片标题、卡片大字）最终字号不小于字幕：竖版 ≥ 64px、横版 ≥ 46px，带缩小位移的按缩小后算；标题类做大（竖版 90px 以上）。
- 2026-10-20 作者看前后对比后定：**已有模板的字号不改**（整批放大后很多字开始换行、版式乱了）——31 个模板已原样还原（缩略图逐张对比与改前一致），字号下限只管 CK52 关键句花字和以后新做的字；某个模板在片子里显得小，就在那条片子里单独调，不改模板。改前改后对比留档在 `library/gallery-portrait/sizefix-20261019/`。

## 排版模板 CK53–59（2026-10-20，第二批 7 条排版片，竖版专属）
只学版式、进入方式、音效和场合，颜色字体不学。演示画面是即梦生成的汽后场景（AI 图不当证据），成片换真实素材。横版工程暂未移植。（编号见下方 CK80–83 一节）

| 编号 | 文件 | 什么时候用 |
|---|---|---|
| CK53 `StageLayout` | `system/StageLayout.tsx` | 人物 × 画面主次 9 个位置：`full` 满屏 · `top` 上画面下人物 · `bottom` 上人物下画面 · `mediaMain` 画面为主人物小卡 · `personMain` 人物为主画面小卡 · `center` 人物圆框居中背景虚化（`arc` / `arcTop` 弧形字）· `corner` 人物右上圆头像 + 左上大字标题 · `lowRight` 画面满屏人物右下 · `pieces` 蒙版切块局部特写（`detailFocus`）。框之间 0.45 秒变形，人声不断；一条片子切 2–3 种，切换落在句子之间；`STAGE_CAPTION_Y` 给每种的字幕高度；每步可传 `shot` 覆盖人物镜头（近景原片要调小倍数，如《AI将替代工薪阶层》v4 收尾 zoom 1.1）、`arcAt` / `arcTopAt` 让弧形字对准说到的那一下；本身不铺底色，下面垫的结构画面会露出来 |
| CK54 `TagLayout` | `structure/TagLayout.tsx` | 列举 2–4 样东西，8 种排法：`column` 左侧词签列 · `stairs` 斜阶梯图卡 · `stack` 上卡下人 · `zigzag` 身上交错 · `row` 物件横排 · `tray` 胸前托盘 · `icons` 圆图标列 · `orbit` 三角式；`obj` 直接用 3D 图标库；每项跟着口播逐个出（`ats`），`tagSfx` 配声 |
| CK55 `StripReveal` | `structure/StripReveal.tsx` | 列举 2–4 个有画面的东西：`h` 横条一起滑进来全灰，说到哪条哪条变彩色 + 大字；`v` 竖条编号 01 02 03 依次翻出 |
| CK56 `ChatBubbles` | `talk/ChatBubbles.tsx` | 复述对话（客户问 / 我答、评论区问答）：头像左右交替，先弹框再打字，超出屏幕整列上推；真实对话要有出处 |
| CK57 `CardDeck` | `evidence/ProductShow.tsx` | 项目 / 套餐菜单：底部标题卡固定，图卡一张张从后面顶上来 |
| CK58 `ProductRail` | `evidence/ProductShow.tsx` | 逐个介绍产品 / 配件（机油、滤芯、刹车片、轮胎）：产品飞入 + 背后大名字 + 右侧缩略轨 |
| CK59 `LensCallout` | `evidence/ProductShow.tsx` | 指出一张图里几个部位（刹车片、轮胎纹路、漆面）：圆形放大镜依次圈住 + 名字 + 一句说明 |

- `core/presenter.tsx` 的 Shot 加了 `radius` / `ring`（0 = 不要圆角 / 白边，上下分屏用），旧片不受影响。
- 新做的字按字号下限（竖版 64）设计；已有模板字号不改。 字体：得意黑（`F.smiley`，作者 2026-10-20 定，和字幕统一）。

## 竖版骨架 CK80–83（2026-11-09，“小Lin说”12 条竖版财经口播，竖版专属）
作者 11-09 定“走一条跟横版不一样的路”，先做前 4 个。竖版是**上中下**三层（人在上、内容在中带、字幕在下），不是横版的左右；B-roll 时人不离场；一条片子一两张母图 / 母表 / 清单卡反复回访、每次只改一处。拆解：`library/gallery/analysis/ref-20261109-portrait-motion/分析.md`（逐帧量过的段落写在各文件头注释）。只学版式、切法和音效，颜色字体走品牌、字一律得意黑 ≥ 64。演示合成 `demos/PortraitRefDemos.tsx`（普洗精洗 22 秒实拍，画面字只取口播原话）。**下一个编号 CK84（横竖共用编号）。**

| 编号 | 文件 | 什么时候用 |
|---|---|---|
| CK80 `BandStage` | `system/BandStage.tsx` | 竖版 B-roll 默认版式：`segs` 每段 `{at, clip?}`，有 clip = 横素材放中带（y 400–1280）+ 同素材虚化铺满 + 人物缩成右上圆头像，没 clip = 人物满屏；人物 ↔ 中带 0.45 秒过渡（中带从中线上下打开、人物缩成头像；合上时人物放大盖过来），带里连切 0.2 秒叠化，一句话可连切 2–4 个镜头；`tags` 左上章节签跨镜头常驻（换字一声 click，`bandSfx`）；字幕用 CK47 默认位置正好在带下方；AI 生成的素材挂 CK33 |
| CK81 `MotherMap` | `structure/MotherMap.tsx` | 讲“钱 / 客 / 货怎么流”要讲好几分钟：`nodes`（plate 名牌 / crowd 一群人 / icon 3D 图标）+ `links`（通道里箭头一直流，`flow` forward / back / stop）+ `notes` 注释签；`steps` 每步只改一处（show / focus 聚焦压暗 / relabel 翻牌 / flow）；`windows` 进出时段，回访是上次的状态；人物用 Presenter 缩成头像（0.45 秒，镜头 dur 0.9）；通道太短时字签自动挪到旁边；`mapSfx` |
| CK82 `GrowTable` | `evidence/GrowTable.tsx` | 几种渠道 / 门店 / 方案比价格、服务、质保：`mode` full 整表斜着在后面淡进来（人物 0.45 秒缩成头像） / dock 缩成胸前一条只露当前行（人物配 `lift`）；`rows` 讲一种加一行，格子先是“？”，`reveal` 说到哪格翻哪格，`lit` 最关键那格亮黄 + 叮；单元格 `yes` / `no` / 任意字；整表放 Presenter `under`（`layer="full"`）、胸前条放上面（`layer="over"`）；`growSfx` |
| CK83 `SlotCard` | `talk/SlotCard.tsx` | “三大关键”“开店三个坑”这种要讲很久、中间会岔出去的清单：空卡落下、槽每 2 帧掉一个；`reveal` 翻出（`tone: 'bad'` 红底配 subdrop，其他金底配 ding）；`side` 人物说话时缩成胸前左边一列小签；回访 `next` 先亮下一个、卡带 3D 斜；头像压卡右上角用 `slotAvatarBox()`；分层同 CK82；`slotSfx` |

- **人物 ↔ 图不硬切（作者 2026-11-09 定）**：参考片这里都是同一帧换完，作者看样片说不流畅 → CK80–84 一律 0.45 秒过渡：人物缩成头像 / 放大回来（Presenter 镜头 dur 0.9，× PACE 0.5），图在人物后面淡入、被放大的人物盖住时淡掉；胸前条 / 小签等人物落位再出来，不能同时出现两张表；中带合上用 E.in，人物盖住之前不露黑。人物缩放、模板没出声的那几下挂一层轻气声。
- 第一批（CK49 / CK06 变体 + CK84）已做，见下一节。
- 胸前小签（宽 ≤ 500、高 ≤ 200）不上移人物（2026-11-09 作者定）；CK82 dock 条、CK83 side 一列签仍配 `liftShots`。

## 竖版第一批 CK49 / CK06 变体 + CK84（2026-11-09，作者点“先做第一批”）
同样从“小Lin说”逐帧 + 频谱测过（证据 `claude-kit-analysis/ref-20261109-portrait-motion/`，帧拼表在当天会话临时目录，结论写进源码注释）。都遵守 11-09 的“胸前小签不上移”：人物照常 full。

| 模板 | 代码 | 用法 |
|---|---|---|
| CK49 变体 `ChestTag` 小玻璃签 | `talk/ChestTag.tsx` | 一个词的概念 / 标签：`tags` 每块 `{at, until, text, icon?, tone?}`，胸前 y≈1120、宽 ≤ 500、高 136；品牌色玻璃（dark / teal / red / yellow）；0.15 秒从虚到实 + 稍大缩回；同一时刻只挂一块，换签旧签同一帧消失，出场 0.15 秒淡掉（换签时新旧叠化）；字 ≤ 6 个（带图标 ≤ 4 个）；`chestTagSfx` 轻气声 + 轻触（轮换）。要“砸”出来的大字仍用 CK49 `ChestPop` |
| CK06 变体 `ChestPair` 胸前 logo 对 | `talk/ChestTag.tsx` | 两个对象并列：`pairs` 每组 `{left, right, pick?, until}`，左右各一块 ≤ 440×200 放肩到胸 y≈910（避开右侧平台按钮），说到哪个出哪个；`pick` 选定：选中的 0.15 秒变亮黄（`tone: 'red'` 变红、配 subdrop）、另一块压暗；`chestPairSfx` 左右各一声（pop / toy-pop 轮换）+ 选定前 2 帧一声叮 |
| CK84 `FloatCard` 3D 浮卡 | `evidence/FloatCard.tsx` | 拿出数据 / 截图证据、看清一个数：`charts`（bars / line / image）+ `steps`：`angle` 'r' / 'l' 进来（人物 0.45 秒缩成远角头像）（0.3 秒从接近正放转到斜 26°）或换角度、'flat' 正放缩小（卡在画面里换角度是 0.5 秒平滑转，头像跟着卡角滑、留在原来那一侧，点亮的横带和大数字 0.25 秒淡掉——参考片这里是硬切，作者 11-09 看样片说不流畅，改平滑）；`show` 换图（卡在画面里是 0.17 秒叠化）；`hold` 先只出空坐标轴、`grow` 再长柱（3 根间隔 0.13 秒，多根更密，每根 0.25 秒略回弹）/ 折线 1 秒画完；`lit` 浅色横带 + 大数字 0.6 秒滚到位；`note` 竖线 + 红签；`hide` 卡往下掉出。人物镜头用 `floatShots(steps)`（远角圆头像，进出和换角度都是 0.45–0.5 秒过渡），音效 `floatSfx`。柱 ≤ 6 根，字全是得意黑 64 以上（标题 72，≤ 9 字），不画刻度小字；`bg` 可换成虚化压暗的实物图 |

- 第二批（人群汇聚、竖向年份尺和 CK19 / 52 / 53 / 54 / 59 变体）已做，见下一节。

## 竖版第二批 CK86–87 + CK19 / 52 / 53 / 54 / 59 变体（2026-11-09，作者说“继续”）
同样逐帧 + 频谱测过（“小Lin说” M04 M05 M07 M08 M09 M11 M12 + 两条竖版字幕参考片 S01 S02），参考片里的硬切一律改成 0.45 秒过渡（人物缩放 / 让位用各模板的 `xxxShots`），没有一帧出现或消失的东西。演示都在 `demos/PortraitBatch2Demos.tsx`。

| 模板 | 代码 | 用法 |
|---|---|---|
| CK86 `CrowdGather` 人群汇聚 | `structure/CrowdGather.tsx` | “一个人 / 一家店 ↔ 一大群人”：`crowdShots(windows)` 人物缩成中间圆头像；上下两片小人头像轻轻漂；`stats` 两侧标签 + 数字（`count` 可滚，`at` 晚出）；`steps`：`beams` in / out 光束（0.18 秒长出、上面一个词）、`tint` red / gold 从中间往外染；`crowdSfx` |
| CK87 `YearRuler` 竖向年份尺 | `system/YearRuler.tsx` | 配 CK80 中带放在 `BandStage` children 里：`labels`（年份或“本来 / 最后 / 以后”，≤ 4 字）+ `steps {at, i}`；当前格 88 黄、其他 64 淡，指针 0.35 秒滑过去；`rulerSfx` 每格一声轻点击 |
| CK19 变体 `DotField` 点阵巨数 | `structure/DotField.tsx` | 大数有量感：`dotShots` 人物缩成右上头像；点阵 0.8 秒从上往下铺开（边缘虚）；`callout {big, sub, below?}` 中间数字框 0.2 秒从虚到实；`lit {count, color, order: center / linear, dur}` 一部分点按顺序亮起；`dotSfx` |
| CK59 变体 `PhotoTags` 照片挂标签 | `evidence/PhotoTags.tsx` | 团队照 / 客户照 / 现场照：`photoTagShots` 人物缩成左上头像；照片慢推；`pins {at, x, y, text, badge?, side?, tone?}` 点 + 引线 + 玻璃签 0.13 秒虚进，角标晚 2 帧弹出；`photoTagSfx` |
| CK52 变体 `PhotoNameplate` 人名条带照片 | `talk/PhotoNameplate.tsx` | 介绍一个人：胸前 500×176 深色名牌（名字 72 ≤ 4 字 + 身份 64 ≤ 6 字），右边小照片冒出上沿；0.2 秒从下浮进、照片晚 0.08 秒；人物不上移；`nameplateSfx` |
| CK53 变体 `CardCaption` 居中圆角卡 + 两行字幕 | `system/CardStage.tsx` | 后半句是重点：`cardShots` 人物 0.45 秒缩成居中圆角竖卡，外面包 `CardTilt`（缩小时斜 6°，落定转正），`CardBackdrop` 放后面；`CardCaption` 第一行白 64、第二行红 96 从左往右擦出；这段普通字幕让位；`cardCaptionSfx` |
| CK53 变体 `TitleFlank` 顶部标题卡 + 两侧巨字夹人 | `system/CardStage.tsx` | 新话题 + 强判断：标题卡 0.2 秒从上滑下（大标题红 120、小标题 64 打字式出），`flank {left, right}` 两列金色巨字 190 带模糊冲进来；人物不动；`titleFlankSfx` |
| CK54 变体 `CloseupStrips` 局部特写条 | `talk/StripSets.tsx` | 并列几样要看细节：`stripShots` 人物 0.45 秒往下让（上沿融进底色），`StripBackdrop` 放后面；新条从顶上滑下、旧条往下挪，条右边 80 号字签；`closeupSfx` |
| CK54 变体 `CardTrio` 竖卡三连 | `talk/StripSets.tsx` | 并列 2–3 样有图：胸前偏下竖卡从下面弹上来（带斜、略过头回落），卡头色带 64 号字；卡高 360，人物配 `liftShots`；`trioSfx` |
| CK54 变体 `CityStrips` 城市竖条 | `talk/StripSets.tsx` | 并列几个地方：`cityShots` 人物缩成左下小窗；整屏竖条，新条 0.3 秒从右边挤进来，竖排 110 号字（数字不躺倒）；`citySfx` |

- CK88 `StageShift` 人物框变形（`system/StageShift.tsx`，竖版自己一份）：一路口播在全屏（半身）/ 推近 / 上半屏大卡片 / 头顶小圆 / 左中右中大圆 / 正中大圆（嵌在圆环、人群里）之间换框，讲话以圆为主，看表情变大卡片，有新内容才换；框和内容都在字幕带以上、避开右侧按钮，默认保留原片颜色。`autoStage(beats)`（content: below / left / right / center / none，focus）+ `stageFree` + `stageSfx`；演示 `demos/StageShiftDemo.tsx`。画面动作卡音乐拍子用 `core/beat.ts`（`onBeat` 对半拍、最多挪 0.15 秒，横竖同一份），一次出整片的做法见 raw-to-film.md 第 7 节。
- CK89 `Showdown` 对决场景（`talk/Showdown.tsx`，竖版专属，2026-11-12 原创）：见下面「画面感」。
- **竖版不露脸参考片 P1 五项**（2026-11-29，作者点“先做 P1 五项”；拆解 `library/gallery/analysis/ref-20261129-portrait-faceless/分析.md`，演示 `demos/RundownDemos.tsx`）：
  - CK97 `RundownGrid` 盘点母图（`structure/RundownGrid.tsx`）：“这期盘点 N 个 / 第 X 个 / 一共 N 个，3 个管…”——`steps` 里 `show` 汇聚、`spot` 聚光、`enter` 放大成主图（`RUNDOWN_HERO`，下面从 `RUNDOWN_BELOW` 起接 CK14b）、`back` 退回、`mark` 盖词、`hide`；`rundownShots` 人物缩成右上（或左上）圆，`rundownSfx`。不露脸片整条靠它串。
  - CK14b `RankPlate` 名次名牌（`evidence/RankPlate.tsx`）：每一项第一次出场，名次 → 名字 → 滚数 → 短签；配 CK97 不传 `img`；`rankShots` 默认人物上移，`rankSfx`。
  - CK38b `CommentBox` 评论区输入框（`talk/CommentBox.tsx`）：片尾真实互动“评论区扣 / 打 X”，`big` 里 `{k}` 是关键词；`commentShots` 上移，`commentSfx`。产品和 CTA 没定前不加领资料、私信承诺。
  - CK08b `StatStack` 数字卡叠（`talk/StatStack.tsx`）：一口气 2–4 个数，新卡从下面进、旧卡缩成一行；`statShots` ≤ 2 张上移、3–4 张缩圆，`statSfx`。
  - CK05b `StampLayer` 通用盖章（`talk/StampLayer.tsx`）：下判断 / 贴标签 / 吐槽，叠在任何画面上，`underline.at` 对准口播先划线，连盖 `stampCascade`；`stampSfx`。一条片子 1–2 次。
  - 留白（作者 2026-11-29）：左右各留 90，内容在 y 1250 以上，上下两块隔 70，卡里字离边 56。还没接进片表。
- **竖版不露脸参考片 P2 三项**（2026-12-01，作者说“P2 做完”；演示 `demos/RundownP2Demos.tsx`），都是整屏内容、人物缩成右上（或左上）圆头像：
  - CK98 `EventChevrons` 事件时间线卡（`structure/EventChevrons.tsx`）：一段有起伏的经过，先摆 2–3 个空箭头槽，讲到哪段落哪格（`date` 日期签 + `text` 一句话），`tone` up 金 / down 红 / turn 青；`chevronShots`、`chevronSfx`。
  - CK83b `HeadlineStack` 编号标题堆叠 + 配图（`talk/HeadlineStack.tsx`）：“三个变化 / 三个坑”且每条有图，`intro` 开头大字缩走，新条接在下面、讲过的缩成空心灰编号、图跟着换；`headShots`、`headSfx`。
  - CK06c `VersusNumber` 上下对比巨数（`talk/VersusNumber.tsx`）：上卡 → VS → 下卡滚数换亮底 → `verdict` 结论条；`versusShots`、`versusSfx`。
  - 亮色片：人物缩成圆这几段（CK97 / CK98 / CK83b / CK06c、CK08b 的 circle）字幕落在奶油舞台上，`PortraitCaptions` 传 `ink` 时段。
- **8 个新模板接片表**（2026-12-01，作者看完预览说“都行，接片表”）：片表里写 `rundown`（CK97）、`rank`（CK14b）、`comment`（CK38b）、`stats`（CK08b）、`timeline`（CK98）、`heads`（CK83b）、`versus`（CK06c），顶层 `stamps`（CK05b）。字段看 `koubo types --project portrait`；谁来排：规则导演只自动排 `comment`（片尾“评论区扣 / 打 X”），`stats` / `versus` / `timeline` 发答卡，`rundown` / `rank` / `heads` / `stamps` 只手写（要配图、要判断位置）。七种整屏镜头人物都缩成右上 230 小圆、字幕动效只放字幕位、亮色字幕程序自动换墨黑。细则在《剪辑速查》“竖版片表的新镜头”。
- 下一个空号 **CK99**（CK85 横版案例刷屏开场，CK86–87、CK89 竖版，CK88 横竖各一份，CK90–96 横版配音解说，CK97–98 竖版）。

## VI 3D 图标（2026-10-29）
- 155 个 kit-vi 3D 图标（简洁立体3D哑光软塑，Codex 用小云雀 / 即梦生成）已进横竖两个工程：文件 `public/UI/vi-3d-icons/cutouts/`，清单 `core/vi-icons.ts`（每个图标写了能表示什么、不能表示什么）。
- **用法：老模板的 `object` / `obj` 直接写 `vi-xxx`**（如 CK06 `object: 'vi-laptop-computer'`、CK54 `obj: 'vi-content-idea-seed'`），卡片、底色、动效保持原模板。演示 Studio「VI-IconsInKit」。
- 作者 2026-10-29 看过 VI 卡片 / 三色底板 / 软塑体块 / 玩具动效的风格板后否决（“很丑”）：**卡片保持老模板，只用图标**。`core/vi.tsx` 留作试做记录，片子里不要用；所有模板缩略图与试做前逐张一致。
- **找 VI 图标（自动剪辑时照这个走）**：① 对每个要配物件的口播句，跑 `node ../tools/vi-icon-find.mjs "<句子里的关键词>"`（可一次给几个词，`--json` 给程序用），它先查口播别名表 `references/vi-icon-aliases.json`（238 个常用词，覆盖全部 155 个图标），再按图标名字 / 分类 / 用途打分；② 看结果里的“能表示什么”，写着“不表示 / 不证明…”的别硬用；③ 拿不准就看总览图 `public/UI/vi-3d-icons/catalog.jpg` 或文字索引 `references/vi-icons.md`；④ VI 里没有的行业物件（洗车、保养、贴膜、维修、美容养生）脚本会自动提示竖版的汽后 3D 图标（OBJ 的 icXxx）；⑤ 都没有就记缺口、不硬凑，让 Codex 用小云雀补生成，补完跑 `scripts/vi-icon-catalog.py` 重出总览图和索引，并把口播词加进别名表。
