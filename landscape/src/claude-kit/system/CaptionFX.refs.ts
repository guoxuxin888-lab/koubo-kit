// CK52 参考片配方全表（2026-10-19 逐段拆解 4 条《字幕高级感排版》，共 32 段，一段不漏；2026-10-20 第二批 5 条字幕片 66 段（w1–w6；w6 开头 7 秒是片头介绍）接在后面）。
// 横版、竖版两个工程逐字节相同。只记“动效 + 音效 + 场合”，参考片的颜色、字体不学（我们用 FX_THEME 品牌色）。
// 视频：v1 = 13436892534708424，v2 = 13436892543667229，v3 = 13436892551680849，v4 = 13436892506697652（本地参考片目录）
// 拆解证据（逐段 8 帧 + 配方面板截图）：横版工程 gallery/analysis/ref-20261019-caption-fx/
import type {FxLayoutName} from './CaptionFX';

export type FxRef = {
  id: string; // v{视频}-{段}
  time: string; // 段落时间（秒）
  shown: string; // 画面上的字（参考片原样，只作识别用）
  anim: string; // 剪映动画配方（入场 / 强调 / 出场 + 关键帧）
  sfx: string; // 剪映音效配方（通常两层：动势 + 落点）
  layout: FxLayoutName | 'emph'; // 落到我们哪个模板（emph = 用片段的 emph 强调实现）
  ours: string; // 我们的实现：预设 + 自动配的音效
};

export const FX_REFS: FxRef[] = [
  {id: 'v1-1', time: '0.0–1.3', shown: '字幕可以 / 这样玩', anim: '滚入 + 文字拉链 + 向右滑动', sfx: '齿轮 + 回忆刷一下', layout: 'zipperInsert', ours: 'rollIn ×2（上下半截）→ 分开 → zipper 小字；whoosh-fast → click'},
  {id: 'v1-2', time: '1.3–2.8', shown: '重点词如何 放大', anim: '复古打字机 + 生长 + 位置关键帧', sfx: '键盘打字长音效2 + 按空格键', layout: 'typeGrow', ours: 'typewriter（光标）→ 缩小让位 → grow；typing → click → ding'},
  {id: 'v1-3', time: '2.8–4.7', shown: '字幕 / 不仅可以这么排', anim: '吸入 + 辉光 + 不透明度关键帧', sfx: '一滴水滴声 + 风铃魔法转场', layout: 'keyUnder', ours: 'suckIn → blurGlow + glow；whoosh-cine → ding → zap'},
  {id: 'v1-4', time: '4.7–6.9', shown: '并且可以 / 这么排', anim: '放大 + 激光雕刻 + 不透明度关键帧', sfx: '按空格键 + 高音闪光转场', layout: 'laserOver', ours: 'zoomIn → 小字 zoomIn 压中间 + laser，原句变淡；pop → click → stinger'},
  {id: 'v1-5', time: '6.9–8.4', shown: '甚 可以这么排 至', anim: '模糊发光 + 向右缓入', sfx: 'UI 滑动线条按钮音效 + PPT 转场粒子滑动', layout: 'splitFly', ours: '首尾 blurGlow 从两侧飞入 → 中间 slideRight；zap → ding → whoosh-soft'},
  {id: 'v1-6', time: '8.4–10.5', shown: '视频怎样 / 才有吸引力？', anim: '放大 + 位置关键帧', sfx: '回忆刷一下 + 诡异的滴水声', layout: 'punct', ours: 'zoomIn → 缩到上方 → slideRight → 问号 zoomIn；pop → whoosh-soft → impact-deep'},
  {id: 'v1-7', time: '10.5–12.7', shown: '记得点赞收藏 / 下次直接用！', anim: '折叠 + 羽化向右擦开 + 位置关键帧', sfx: '书本翻页声 + 铁飞快移动', layout: 'punct', ours: "punct style 'wipe'：fold → wipe → 叹号 zoomIn；page → marker → impact-deep"},
  {id: 'v2-1', time: '0.0–1.6', shown: '字幕可以这样玩（“这样玩”变色）', anim: '圆柱体滚动 + 切分字幕', sfx: '收线 + tick', layout: 'emph', ours: "rollIn + emph 'recolor'（emphFrom 选后半句）；whoosh-fast → tick"},
  {id: 'v2-2', time: '1.6–3.2', shown: '还能这样玩（整句灌色）', anim: '竖向渐变', sfx: '化学试剂', layout: 'emph', ours: "fade + emph 'gradientFill'；swell"},
  {id: 'v2-3', time: '3.2–4.7', shown: '字幕 → 还能 / 这么玩', anim: '向上翻转 + 弹簧 + 不透明度关键帧', sfx: '页面切换 + 嘟咚提示音 + 手指点击', layout: 'flipSwap', ours: '原词 zoomIn → 新词 flipUp 逐字盖掉 → 变淡 → 小字 zoomIn；page2 → land → click'},
  {id: 'v2-4', time: '4.7–6.1', shown: '怎么突出重点 / 字幕（下划线）', anim: '模糊滚动 + 折叠 + 放大 + 位置关键帧', sfx: '齿轮 + 报纸折叠或展开', layout: 'leadKey', ours: 'blurRoll → 缩到上方 → fold + 下划线；whoosh-soft → page → land'},
  {id: 'v2-5', time: '6.1–7.6', shown: '字幕还可以 / 拼音 / 这样排版', anim: '右下擦开 + 左移弹动 + 位置关键帧', sfx: '横幅展开3 + 轻重灯打开', layout: 'romanize', ours: 'wipe → 小字 fade → bounceLeft；marker → snap → land'},
  {id: 'v2-6', time: '7.6–9.7', shown: '字幕 / 还能 + 这样排版 你会了吗', anim: '翻动 + 模糊 + 不透明度关键帧', sfx: '鼠标敲击声 + 闪回', layout: 'stagger2', ours: '两行错位露出 → 中间压结论 shrinkIn、两行变淡；whoosh-soft → land'},
  {id: 'v2-7', time: '9.7–11.5', shown: '点赞 / 收藏 / 下次用', anim: '放大 + 向左滑动 + 向左滑动', sfx: '交互界面触屏按钮提示音 + 移动镜头', layout: 'cta', ours: 'zoomIn → slideLeft ×N 阶梯；pop → whoosh-soft → land'},
  {id: 'v3-1', time: '0.0–1.2', shown: '字幕 还能这样玩（透视 + 倒影）', anim: '向右露出 + 向下滑动 + 变形 + 不透明度关键帧', sfx: '“呼”的转场音效 + 键盘空格声', layout: 'tilt3d', ours: 'revealRight + revealDown，透视倾斜 + 倒影；whoosh-fast → tick'},
  {id: 'v3-2', time: '1.2–1.8', shown: '重点字幕 · 拆解一', anim: '向右露出 + 翻动 + 变形 + 不透明度关键帧', sfx: '摩擦 + tick', layout: 'list', ours: '总词 revealRight → 第一条 flip；whoosh-soft → page'},
  {id: 'v3-3', time: '1.8–2.4', shown: '· 拆解二 · 拆解三', anim: '向右露出 + 翻动', sfx: '摩擦 + tick', layout: 'list', ours: '每条 flip，跟着口播一条条出（itemAts）；page ×N'},
  {id: 'v3-4', time: '2.4–4.6', shown: '拆解一 / 二 / 三 → 字幕总结', anim: '向下露出 + 激光雕刻 + 溶解', sfx: '嗖、咻 + 高音闪光转场', layout: 'cascadeSum', ours: '阶梯 revealDown → laser → dissolve 出场 → 总结词 blurGlow；whoosh-soft → stinger → ding'},
  {id: 'v3-5', time: '4.6–6.0', shown: '重点词 / 的概括描述（深色底条）', anim: '雪光模糊 + 打字机IV', sfx: 'UI 界面按钮点击 + 打字声', layout: 'keyCaption', ours: 'blurGlow → 深色底条 typewriter；zap → ding → typing'},
  {id: 'v3-6', time: '6.0–7.4', shown: '字幕 / 排版技巧（下半羽化）', anim: '放大 + 向上露出 + 蒙版羽化', sfx: 'PPT 切换的声音 + 报纸折叠或展开', layout: 'fadeBase', ours: "zoomIn + mask 'top' → 小字 revealUp；pop → whoosh-soft"},
  {id: 'v3-7', time: '7.4–10.3', shown: '宇 怎么排版 幕 → 排版 / 字 幕', anim: '折叠 + 向下露出 + 蒙版羽化', sfx: '书本翻页声 + PPT 切换的声音', layout: 'vertical', ours: '大字两半 fold → 竖排小字 revealDown（后半段的“排版压字幕”用 fadeBase）；page → whoosh-soft'},
  {id: 'v3-8', time: '10.3–11.7', shown: '字幕 / 排版技巧（发光）', anim: '发光闪入 + 透视滑入 + 不透明度关键帧', sfx: '科幻屏幕闪烁故障 + 电子提示音', layout: 'maskOver', ours: 'blurGlow → 变淡 → 小字 perspective；zap → ding → whoosh-fast'},
  {id: 'v3-9', time: '11.7–13.2', shown: '字幕 … 怎么 → 排版', anim: '放大 + 位置关键帧', sfx: '铁飞快移动 + UI 界面按钮点击', layout: 'converge', ours: '两词从两侧飞到中间 → blurOut → 关键词 shrinkIn；whoosh-fast → land'},
  {id: 'v3-10', time: '13.2–14.8', shown: '点赞收藏下次用（扫一遍变色）', anim: '逐字旋入 + 圆形扫描', sfx: '破1 + 旋转（Rotate）', layout: 'spinRecolor', ours: "spinIn → emph 'recolor'（from / to 选字）；snap → ding → tick"},
  {id: 'v4-1', time: '0.0–1.3', shown: '字幕可以 / 这样玩', anim: '滚入 + 向右滑动 + 文字拉链', sfx: '齿轮 + 回忆刷一下', layout: 'zipperInsert', ours: '同 v1-1'},
  {id: 'v4-2', time: '1.3–2.8', shown: '其他内容 / 写在这里 → 重点内容在这', anim: '向右露出 + 向左露出 + 缩小 + 不透明度关键帧', sfx: '嘿嘿 + 按空格键', layout: 'stagger2', ours: 'revealRight / revealLeft → 结论 shrinkIn、两行变淡；whoosh-soft → land'},
  {id: 'v4-3', time: '2.8–4.4', shown: '重点字幕 / 也可以这样放', anim: '收拢 + 吸入 + 不透明度关键帧', sfx: '枪拉栓 + 综艺照相咔嚓', layout: 'stackCollapse', ours: '铺垫 suckIn → 主张 collapse、铺垫变淡；whoosh-cine → stamp'},
  {id: 'v4-4', time: '4.4–6.0', shown: '字幕 → 还可以这么排版', anim: '辉光 + 放大 + 位置关键帧', sfx: '综艺开始系统音 + 移动镜头', layout: 'keyThenLine', ours: '关键词 blurGlow + glow → 缩到右上 → 整句 zoomIn；zap → ding → whoosh-soft'},
  {id: 'v4-5', time: '6.0–7.0', shown: '视觉叠放 / 重点词（底纹）', anim: '放大 + 缩小 + 不透明度关键帧', sfx: 'UI 界面按钮点击', layout: 'underlay', ours: '小字 zoomIn → 底纹大字 shrinkIn 半透明；pop'},
  {id: 'v4-6', time: '7.0–8.9', shown: '重点字幕[甚至可以] → 这么排版', anim: '折叠 + 渐显 + 缩小 + 缩小', sfx: '报纸折叠或展开 + 点击按钮音效', layout: 'block', ours: 'fold → 色块擦出 → 换词 shrinkIn；page → marker → land'},
  {id: 'v4-7', time: '8.9–10.4', shown: '重点[还能这样]字幕', anim: '向右露出 + 向左露出 + 放大 + 位置关键帧', sfx: '科技点击系统音 + 铅笔画', layout: 'insert', ours: '两半露出 → 挤开 → 插入词 zoomIn；whoosh-soft → pop → land'},
  {id: 'v4-8', time: '10.4–12.2', shown: '好用的话 / 欢迎 · 点赞', anim: '随机打字机 + 向右露出 + 向左露出 + 不透明度关键帧', sfx: '字幕展现背景音 + 移动镜头', layout: 'underlayPair', ours: '大字 randomType → 变淡 → 两个小词左右露出；typing → click → whoosh-soft'},

  // ── 第二批（2026-10-20，本地参考片目录 12 条里的 5 条字幕片；排版片 7 条见 CK53–59）──
  // w1 = …168990770（同系列 7 组，全部已有）· w2 = …184366846（人名条）· w3 = …201121579（研宋体 10 组）· w5 = …230922028（真人实战 23 段）· w6 = …248139666（动画 + 音效 20 组）
  // 拆解证据：竖版工程 library/gallery/analysis/ref-20261020-caption-layout/（分析.md + sheets/）
  {id: 'w1-1', time: '0.0–1.4', shown: '字幕 排版 → 字幕怎么排版 + 好看', anim: '收拢 + 滚入 + 水平翻转 + 不透明度关键帧', sfx: '字幕展现音 + tick', layout: 'converge', ours: '两词汇合 → 关键词；大字垫底可再叠 underlay'},
  {id: 'w1-2', time: '1.4–2.9', shown: '字幕 / 怎么排版好看', anim: '折叠 + 向下滑动 + 不透明度关键帧', sfx: '报纸折叠展开 + 笔划', layout: 'maskOver', ours: '大字出现变淡，小字压中线'},
  {id: 'w1-3', time: '2.9–4.9', shown: '-字幕怎么 / 排版好看- + 重点', anim: '向右露出 + 向左露出 + 雪光模糊', sfx: '科技点击 + 高音闪光转场', layout: 'stagger2', ours: '错位两行 + 中间结论（大字垫底版用 underlay）'},
  {id: 'w1-4', time: '4.9–6.6', shown: '字幕 / mumu zai jian la / 排版 + ？', anim: '向右露出 + 向左露出 + 开幕 + 放大', sfx: '报纸折叠展开 + 透明滴水声', layout: 'romanize', ours: '两行夹拼音；问号用 punct'},
  {id: 'w1-5', time: '6.6–8.3', shown: '字幕该 / 怎么排版好看', anim: '放大 + 向左模糊 + 位置关键帧', sfx: '轻盈灯打开 + 综艺照相咔嚓', layout: 'splitFly', ours: '前半句放大，后半句带模糊甩入'},
  {id: 'w1-6', time: '8.3–9.7', shown: '重点字幕 / 怎么排版 → 才好看', anim: '向下露出 + 向上露出 + 放大 + 不透明度 / 位置关键帧', sfx: '鼠标敲击 + UI 界面按钮点击', layout: 'fadeBase', ours: '两行出现 → 大字盖上、两行压暗（也可 stackCollapse）'},
  {id: 'w1-7', time: '9.7–11.8', shown: '点赞收藏 → 下次用', anim: '左移弹动 + 滑入 + 滑出', sfx: '闪回 + 收银机叮', layout: 'flipSwap', ours: '换词；收尾也可 cta'},
  {id: 'w2-1', time: '0.0–1.3', shown: '名字 / Mingzi + 人物或产品重点写这里 + 拼音', anim: '模糊发光 + 向左模糊 + 位置关键帧', sfx: 'Gate Hit + PPT 转场粒子滑动擦除', layout: 'nameplate', ours: "style 'slash'：名字 blurGlow → 介绍 slideLeft；sparkle → whoosh-soft"},
  {id: 'w2-2', time: '1.3–2.5', shown: '名字 ｜ 人物或者物品介绍都可以 + 色块“关键重点可以写这里”', anim: '右下擦开 + 线性蒙版', sfx: '综艺照相咔嚓', layout: 'nameplate', ours: "style 'bar'：wipe + 竖线长出 + 色块擦出；marker → snap"},
  {id: 'w2-3', time: '2.5–3.8', shown: '名字 关键信息写这 + 细线 + 介绍 + 拼音', anim: '雪光模糊 + 镂空跳入 + 放大', sfx: '高音闪光转场', layout: 'nameplate', ours: "style 'line'：名字 blurGlow + 右侧两行 + 细线长出 + 下面一行；zap → ding"},
  {id: 'w2-4', time: '3.8–5.6', shown: '· 这里也 · 可以写 + 名字（色块反白）+ 介绍', anim: '随机打字机 + 向右模糊 II + 颜色 / 位置关键帧 + 线性蒙版', sfx: '键盘打字长音效 + “呼”的转场', layout: 'nameplate', ours: "style 'type'：typewriter → blockAt 色块擦到名字底下、字反白；typing → whoosh-fast"},
  {id: 'w2-5', time: '5.6–7.1', shown: '名字（白 → 品牌色）+ 两行带点介绍', anim: '随机落下 + 向上露出 + 颜色 / 位置关键帧', sfx: '落地声 + 综艺照相咔嚓', layout: 'nameplate', ours: "style 'drop'：drop 逐字落下 → recolor + 上移 → revealRight；whoosh-soft → land → tick"},
  {id: 'w2-6', time: '7.1–8.7', shown: '名字 + 色块介绍 + 拼音', anim: '圆柱体滚动 + 向下露出', sfx: '齿轮 + 横幅展开', layout: 'nameplate', ours: "style 'roll'：rollIn → 色块 revealDown；gear → marker"},
  {id: 'w2-7', time: '8.7–10.0', shown: '记得 + 下划线 + 点赞收藏下次用 + 拼音', anim: '粒子汇聚 + 滚入', sfx: '宝石闪光 + 收银', layout: 'nameplate', ours: "style 'cta'：suckIn（吸入代替粒子）+ underline → rollIn；sparkle → whoosh-fast"},
  {id: 'w3-01', time: '0.0–1.6', shown: '关键词重点放大', anim: '向下滑动 + 关键帧放大 + 位移 + 颜色变化', sfx: '摩擦 + 鼓', layout: 'emph', ours: "整句出来后关键词原地放大变色：emph 'recolor' + leadKey"},
  {id: 'w3-02', time: '1.6–3.2', shown: '高级感 · 字幕排版 · 口播（三层错落）', anim: '向上滑动 + 向下滑动 + 关键帧位移 + 放大', sfx: '挥棍子 + 滴提示音', layout: 'converge', ours: '两个小词错位 → 主词放大落中间'},
  {id: 'w3-03', time: '3.2–4.2', shown: '高级感 / 字幕排版（叠放）', anim: '折叠', sfx: '快速翻页', layout: 'flipSwap', ours: '两行叠放翻过'},
  {id: 'w3-04', time: '4.2–5.6', shown: '高级感（下方半透明残影）→ 字幕排版', anim: '向上滑动 + 不透明度关键帧 + 折叠', sfx: '唰 + 报纸折叠或展现', layout: 'echo', ours: "style 'trail'：主词上滑 + 两层残影跟随 → 散掉；whoosh-soft"},
  {id: 'w3-05', time: '5.6–7.4', shown: '向下滑动 / 字幕滚入', anim: '向下滑动 + 关键帧位移 + 滚入', sfx: '嗖嗖 + 叮收音机提示', layout: 'stagger2', ours: '错位两行'},
  {id: 'w3-06', time: '7.4–9.6', shown: '时间 · 地点 · 人物 → 场景', anim: '关键帧位移 + 放大', sfx: '唰 + 转动齿轮 + 亮一下', layout: 'gather', ours: '三个词散开依次弹出 → 一起飞向中心缩小 → 总结词 blurGlow；pop ×3 → whoosh-fast → ding'},
  {id: 'w3-07', time: '9.6–11.0', shown: '半透明 → 突出重点', anim: '放大 + 关键帧缩放 + 向下露出', sfx: '闪光 + 拉栓', layout: 'fadeBase', ours: '大字半透明 → 重点词从下面露出叠上'},
  {id: 'w3-08', time: '11.0–12.6', shown: '向右缓入 | 向左露出（竖排两列）', anim: '向左露出 + 向右换入', sfx: '呼 + 嗖嗖', layout: 'vertical', ours: '竖排两列'},
  {id: 'w3-09', time: '12.6–13.8', shown: '突然出现', anim: '放大 + 关键帧缩小 + 不透明度', sfx: 'woosh + 突然出现音效', layout: 'emph', ours: "从很大缩小砸进：enter 'shrinkIn'（block / converge 的关键词同款）"},
  {id: 'w3-10', time: '13.8–15.2', shown: '重点词排版（出场带两层残影下滑）', anim: '入场向下滑动 + 出场向下滑动', sfx: '回忆刷一下', layout: 'echo', ours: "style 'trail'：出场 exit 'slideDown'"},
  {id: 'w5-01', time: '0.0–1.0', shown: '你的脸 / 就是你（左下）', anim: '小字渐显 → 关键词弹入（目测）', sfx: '嗖', layout: 'stagger2', ours: '小字 + 大字两级，放左下（fxBox portrait-lowleft）'},
  {id: 'w5-02', time: '1.0–2.2', shown: '最好的 / 风 / 水（右上竖排）', anim: '向下露出（竖排，目测）', sfx: '滴提示音', layout: 'vertical', ours: '竖排关键词放右上（fxBox portrait-side）'},
  {id: 'w5-03', time: '2.2–2.8', shown: '很多人（普通字幕）', anim: '—', sfx: '滴提示音', layout: 'emph', ours: '普通字幕，不做花字'},
  {id: 'w5-04', time: '2.8–3.6', shown: '很多人 愿意花 + 几万块（右下带两层残影）', anim: '关键词斜落 + 残影（目测）', sfx: '金币到账', layout: 'echo', ours: "style 'stack' + keySfx 'coins'"},
  {id: 'w5-05', time: '3.6–4.6', shown: '甚至几十万（普通字幕）', anim: '渐显', sfx: '闪现', layout: 'emph', ours: '普通字幕'},
  {id: 'w5-06', time: '4.6–5.3', shown: '买包包（顶部）', anim: '羽化向右擦开（目测）', sfx: '叮', layout: 'stagger2', ours: '放顶部（fxBox portrait-top）'},
  {id: 'w5-07', time: '5.3–5.8', shown: '买包包 / 买高定（顶部错位）', anim: '弹入', sfx: '叮', layout: 'stagger2', ours: '错位两行，放顶部'},
  {id: 'w5-08', time: '5.8–7.8', shown: '却总在投资脸的事情上（普通字幕）', anim: '—', sfx: '嗖 · 咚', layout: 'emph', ours: '普通字幕'},
  {id: 'w5-09', time: '7.8–8.4', shown: '犹豫（压在普通字幕中间）', anim: '翻动', sfx: '透明的滴水声', layout: 'insert', ours: '句中插入（字幕不让位，关键词翻在正中）'},
  {id: 'w5-10', time: '8.4–9.3', shown: '对比价格（顶部）', anim: '翻动 + 向上露出', sfx: '撤、播放结束（面板字小，目测）', layout: 'keyThenLine', ours: '关键词顶部亮出'},
  {id: 'w5-11', time: '9.3–11.0', shown: '也许有的时候 / 在潜意识里边（普通字幕）+ 顶部人名标题条出现', anim: '渐显', sfx: '—', layout: 'emph', ours: '人名标题条：特定场合可用、字要大（CK50 TopTitle size ≥ 76）；只介绍一次用 nameplate'},
  {id: 'w5-12', time: '11.0–12.3', shown: '已经把奢侈品（普通字幕）', anim: '羽化擦开', sfx: '—', layout: 'emph', ours: '普通字幕'},
  {id: 'w5-13', time: '12.3–13.0', shown: '已经把 + 标上（换词放大）', anim: '翻动', sfx: '滴提示音', layout: 'keyThenLine', ours: '先换词再出主词'},
  {id: 'w5-14', time: '13.0–13.9', shown: '标上 / 价格（斜排）', anim: '新选（目测）', sfx: '金币散落', layout: 'stagger2', ours: '关键词斜下方补一个；钱 / 价格配 coins'},
  {id: 'w5-15', time: '13.9–14.6', shown: '却不觉得', anim: '羽化擦开', sfx: '—', layout: 'emph', ours: '普通字幕'},
  {id: 'w5-16', time: '14.6–15.3', shown: '却不觉得 / 自己的脸（斜排）', anim: '新选（目测）', sfx: '咚', layout: 'stagger2', ours: '错位两行'},
  {id: 'w5-17', time: '15.3–16.3', shown: '有这样的价值', anim: '写入（扫光）', sfx: '一滴水滴声', layout: 'emph', ours: "emph 'gradientFill' / 'laser'"},
  {id: 'w5-18', time: '16.3–17.8', shown: '外在包装（满宽大字）→ 不过是 / 外在包装', anim: '向左擦出 + 弹入', sfx: '综艺口哨（目测）', layout: 'settle', ours: '大字先行，说完缩回和铺垫凑两行'},
  {id: 'w5-19', time: '17.8–18.7', shown: '不过是 / 外在包装 + 锦上添花（压上）', anim: '向左擦出 + 弹入 + 水平翻转', sfx: '滴提示音', layout: 'settle', ours: 'settle 的 next：flip 翻转压上，前两行变淡'},
  {id: 'w5-20', time: '18.7–19.5', shown: '而你的颜值呢（普通字幕）', anim: '—', sfx: '滴提示音', layout: 'emph', ours: '普通字幕'},
  {id: 'w5-21', time: '19.5–20.0', shown: '才是你', anim: '羽化擦开', sfx: '滴提示音', layout: 'emph', ours: '普通字幕'},
  {id: 'w5-22', time: '20.0–20.9', shown: '才是你 / 最宝贵的财富', anim: '羽化擦开 + 雪光模糊', sfx: '仙尘音效（目测）', layout: 'keyUnder', ours: '小字 + 大字雪光模糊；结尾金句'},
  {id: 'w6-01', time: '7.4–8.4', shown: '闪亮登场', anim: '文字闪现（入场）', sfx: 'tada 闪亮登场', layout: 'act', ours: "kind 'flash'：blurGlow + glow；sparkle"},
  {id: 'w6-02', time: '8.4–9.8', shown: '放大震动', anim: '放大震动（入场）', sfx: '震惊时刻', layout: 'act', ours: "kind 'shock'：shrinkIn + 衰减抖动；impact-deep"},
  {id: 'w6-03', time: '9.8–10.8', shown: '波浪弹跳', anim: '波浪弹跳（入场）', sfx: '综艺转场出现', layout: 'act', ours: "kind 'bounce'：逐字 zoomIn + 波浪；pop"},
  {id: 'w6-04', time: '10.8–12.5', shown: '喷涌', anim: '喷涌（循环）：小字从中心一串喷出', sfx: '快板', layout: 'act', ours: '未做：作者音效库没有快板声'},
  {id: 'w6-05', time: '12.5–14.1', shown: '一起摇摆', anim: '摇摆 I（循环）', sfx: '摇摆音乐', layout: 'act', ours: "kind 'sway'：pop + 左右摇摆；maraca（沙锤代替）"},
  {id: 'w6-06', time: '14.1–15.2', shown: '如此丝滑', anim: '波浪 III（循环）', sfx: '综艺可爱跳声弹簧音', layout: 'act', ours: "kind 'wave'：沿波浪起伏；whoosh-soft（没有弹簧声）"},
  {id: 'w6-07', time: '15.2–16.0', shown: '文字拉链', anim: '文字拉链（循环）', sfx: '拉链音效', layout: 'act', ours: "kind 'zipper'：单双字上下咬合；zipper（作者 Foley 库拉链）"},
  {id: 'w6-08', time: '16.0–16.6', shown: '碰碰车', anim: '碰碰车（入场）：字从两侧撞到一起压扁', sfx: '综艺卡通挤压', layout: 'act', ours: "kind 'squash'：两半撞到中间 + squash；whoosh-fast → squash"},
  {id: 'w6-09', time: '16.6–17.7', shown: '转晕头', anim: '环形滚动（循环）', sfx: '转晕声', layout: 'act', ours: '未做：没有转晕声'},
  {id: 'w6-10', time: '17.7–18.3', shown: '数字撕裂', anim: '数字撕裂（入场）：一条线 → 撕开错位', sfx: '磁带撕裂', layout: 'act', ours: "kind 'tear'：细线 → 红蓝错位撕开；tear（撕纸）"},
  {id: 'w6-11', time: '18.3–19.9', shown: '土拨鼠呐喊', anim: '超强晃动 II（循环）', sfx: '啊！土拨鼠叫声', layout: 'act', ours: "kind 'shake'：一直抖；stinger（没有叫声）"},
  {id: 'w6-12', time: '19.9–21.6', shown: '快跑快跑', anim: '排队入场（循环）', sfx: '快速逃跑', layout: 'act', ours: "kind 'queue'：从右边跑进来 + 小跳；whoosh-fast"},
  {id: 'w6-13', time: '21.6–22.7', shown: '重要强调（叠三遍）', anim: '强调三遍（循环）', sfx: '叮叮叮', layout: 'act', ours: "kind 'repeat3'：叠三层一层比一层大；ding3"},
  {id: 'w6-14', time: '22.7–24.6', shown: '敲锣打鼓', anim: '放大缩小（循环）：逐字交替', sfx: '喜庆氛围，敲锣打鼓唢呐', layout: 'act', ours: "kind 'beat'：逐字交替放大；knock（清脆敲击代替）"},
  {id: 'w6-15', time: '24.6–26.1', shown: '快气蒸发了', anim: '情绪加载（循环）', sfx: '火车鸣笛', layout: 'act', ours: '未做：没有鸣笛声'},
  {id: 'w6-16', time: '26.1–27.5', shown: '哎，失望', anim: '超强波浪（循环）', sfx: '综艺卡通失望衰', layout: 'act', ours: "kind 'droop'：逐字往下耷拉；fail"},
  {id: 'w6-17', time: '27.5–28.3', shown: '电量耗尽', anim: '躺下（出场）', sfx: '低电量提示音', layout: 'act', ours: "kind 'lieDown'：逐字倒下出场；fail"},
  {id: 'w6-18', time: '28.3–29.4', shown: '有想法了', anim: '雪光模糊（入场）', sfx: '想到好点子', layout: 'act', ours: "kind 'idea'：blurGlow；idea（叮-灵光一现）"},
  {id: 'w6-19', time: '29.4–30.2', shown: '动一动', anim: '晃动（循环）', sfx: '可爱跑步 bibibi', layout: 'act', ours: "kind 'shake' 或 'queue'（没有跑步声）"},
  {id: 'w6-20', time: '30.2–31.0', shown: '摇一摇', anim: '摇摆（循环）', sfx: '小黄鸭 Honk 声', layout: 'act', ours: "kind 'sway'：maraca（没有鸭叫）"},
];

/** 从参考片里归纳的通用规律（写进文档的“怎么配”） */
export const FX_RULES = [
  '每段两层声：入场动势（打字、嗖、翻页、吸入）+ 关键词落定的落点（空格键、咔嚓、水滴、叮、粒子）；1 秒最多 2 个',
  '一段只有一个主角：关键词最大、用强调色；其余字小一号、用主色或变淡；主角出来时旁边的字变淡（不透明度关键帧）让位',
  '两拍节奏：第一拍铺垫（小字 / 前半句），第二拍亮关键词——第二拍对准口播说出关键词的那一下（t2）',
  '位置关键帧最常用：前半句缩小挪到角上给关键词让位，或被插进来的词挤开',
  '每段 1.2–2.2 秒；整句动画 0.4–0.6 秒，逐字间隔 0.04–0.08 秒；收尾 CTA 可以长一点',
  '同一种入场不要连着用两段；钩子 / 收尾用最强的（拉链劈开、激光、旋入），中间用安静的（露出、渐显、羽化）',
  // 第二批（2026-10-20）
  '关键句位置要轮换：胸前、头顶上方、右侧竖排、左下斜排轮着用，连续两次不放同一处，永远避开脸（fxBox 的 portrait-top / portrait-side / portrait-lowleft）',
  '普通字幕小白字不动，关键句换强调色、放大 2–3 倍；关键词可以直接接在普通字幕右下方出来（几万块），也可以翻在普通字幕正中（犹豫）',
  '情绪词：字自己演出词义，声音是这个动作的拟声，一种动作只配一个声（碰碰车 → 挤压、拉链 → 拉链、电量耗尽 → 低电量）',
  '数量、Q、情绪最重的词带两层残影；人物 / 门店第一次出场用人名条出现一次，不全程挂',
];
