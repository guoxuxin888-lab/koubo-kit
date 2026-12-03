// 模板清单：编号、名称、所属层、口播信号、演示合成。目录页和缩略图脚本都读这里。
import React from 'react';
import {CK08Demo, CK08_FRAMES, CK09Demo, CK09_FRAMES, CK10Demo, CK10_FRAMES} from './demos/TalkDemos';
import {CK12Demo, CK12_FRAMES, CK13Demo, CK13_FRAMES, CK14Demo, CK14_FRAMES} from './demos/EvidenceDemos';
import {CK15Demo, CK15_FRAMES, CK16Demo, CK16_FRAMES, CK17Demo, CK17_FRAMES, CK18Demo, CK18_FRAMES, CK19Demo, CK19_FRAMES} from './demos/StructureDemos';
import {CK20Demo, CK20_FRAMES, CK21Demo, CK21_FRAMES, CK22Demo, CK22_FRAMES} from './demos/PracticeDemos';
import {ClaudeKitReel, REEL_FRAMES} from './demos/Reel';
import {CK23Demo, CK23_FRAMES, CK24Demo, CK24_FRAMES, CK25Demo, CK25_FRAMES, CK26Demo, CK26_FRAMES, CK28Demo, CK28_FRAMES, CK29Demo, CK29_FRAMES, CK30Demo, CK30_FRAMES, CK31Demo, CK31_FRAMES, CK32Demo, CK32_FRAMES, CK33Demo, CK33_FRAMES, CK34Demo, CK34_FRAMES} from './demos/MoreDemos';
import {CK03Demo, CK03_FRAMES, CK05Demo, CK05_FRAMES, CK06Demo, CK06_FRAMES, CK07Demo, CK07_FRAMES, CK11Demo, CK11_FRAMES, CK27Demo, CK27_FRAMES, CK35Demo, CK35_FRAMES} from './demos/MergeDemos';
import {CK36Demo, CK36_FRAMES} from './demos/WorksDemos';
import {CK37Demo, CK37_FRAMES} from './demos/MarkDemos';
import {CK38Demo, CK38_FRAMES, CK39Demo, CK39_FRAMES, CK40Demo, CK40_FRAMES, CK41Demo, CK41_FRAMES, CK42Demo, CK42_FRAMES, CK43Demo, CK43_FRAMES, CK44Demo, CK44_FRAMES, CK45Demo, CK45_FRAMES, CK46Demo, CK46_FRAMES} from './demos/RefDemos';
import {CK66Demo, CK66_FRAMES, CK67Demo, CK67_FRAMES, CK68Demo, CK68_FRAMES, CK69Demo, CK69_FRAMES, CK70Demo, CK70_FRAMES} from './demos/InkDemos';
import {CK60Demo, CK60_FRAMES, CK61Demo, CK61_FRAMES, CK62Demo, CK62_FRAMES, CK63Demo, CK63_FRAMES, CK64Demo, CK64_FRAMES, CK65Demo, CK65_FRAMES} from './demos/GlowDemos';
import {CK52ActDemo, CK52Demo,CK52_ACT_FRAMES, CK52_ACT_THUMB, CK52_FRAMES, CK52_THUMB} from './demos/CaptionFXDemo';
import {CK52ContextDemo, CK52_CTX_FRAMES} from './demos/CaptionFXContext';
import {CK01Demo, CK01_FRAMES, CK02Demo, CK02_FRAMES, CK04Demo, CK04_FRAMES} from './demos/SystemDemos';
import {CK78Demo, CK78_FRAMES, CK78bDemo, CK78b_FRAMES, CK78cDemo, CK78c_FRAMES, CK79Demo, CK79_FRAMES} from './demos/ShowcaseDemos';
import {CK88Demo, CK88_FRAMES} from './demos/StageShiftDemo';
import {CK90Demo, CK90_FRAMES, CK91Demo, CK91_FRAMES, CK92Demo, CK92_FRAMES, CK93Demo, CK93_FRAMES, CK94Demo, CK94_FRAMES, CK95Demo, CK95_FRAMES, CK96Demo, CK96_FRAMES} from './demos/ExplainerDemos';
import {CK71Demo, CK71_FRAMES, CK72Demo, CK72_FRAMES, CK73Demo, CK73_FRAMES, CK74Demo, CK74_FRAMES, CK75Demo, CK75_FRAMES, CK76Demo, CK76_FRAMES, CK77Demo, CK77_FRAMES, CK77bDemo, CK77b_FRAMES} from './demos/TutorialDemos';

export type Layer = '系统层' | '讲述层' | '证据层' | '结构层' | '实操层' | '插入层' | '样片';

export type Demo = {
  id: string; // Studio 合成 ID
  code: string; // CK01…
  name: string;
  layer: Layer;
  /** 什么时候用：口播里出现什么信号 */
  when: string;
  /** 参考来源（拆解笔记里的视频编号） */
  refs: string;
  component: React.FC;
  frames: number;
  /** 缩略图取第几帧 */
  thumb: number;
};

export const DEMOS: Demo[] = [
  {id: 'CK-Reel', code: '样片', name: '《AI 写脚本一股 AI 味》60 秒样片', layer: '样片', when: '整段原片按真实成片方式套模板，用来和 Codex 版对比', refs: '—', component: ClaudeKitReel, frames: REEL_FRAMES, thumb: Math.round(35 * 30)},
  {
    id: 'CK01-Presenter',
    code: 'CK01',
    name: '人物机位',
    layer: '系统层',
    when: '任何时候：讲图时人物缩成圆窗/方窗/侧窗，强调时推近',
    refs: '全部 22 条',
    component: CK01Demo,
    frames: CK01_FRAMES,
    thumb: 12 * 30,
  },
  {
    id: 'CK02-Chapter',
    code: 'CK02',
    name: '章节卡 → 章节签',
    layer: '系统层',
    when: '“第一…”“接下来说…”换段落；签会一直留在左上角',
    refs: 'V02 V05 V09 V14 V17 V19',
    component: CK02Demo,
    frames: CK02_FRAMES,
    thumb: 50,
  },
  {
    id: 'CK03-StepRail',
    code: 'CK03',
    name: '步骤轨 · 金属卡',
    layer: '系统层',
    when: '“分三步”“有几条”：先平铺看全局，讲到哪步收成侧栏、右边展开内容',
    refs: 'V05 V10 V11 V18 · 并入 Codex F03',
    component: CK03Demo,
    frames: CK03_FRAMES,
    thumb: Math.round(5 * 30),
  },
  {
    id: 'CK04-Backdrop',
    code: 'CK04',
    name: '母题底',
    layer: '系统层',
    when: '图形场景的底；一期选一种母题，全片统一',
    refs: 'V03 V07 V12 V14 V17 V19',
    component: CK04Demo,
    frames: CK04_FRAMES,
    thumb: 4 * 30,
  },
  {id: 'CK05-HoldCard', code: 'CK05', name: '手持卡 · 写实物件', layer: '讲述层', when: '抛出一个关键词或判断；连续几个词时同一张卡翻面', refs: 'V08 V12 V15 V17 V20', component: CK05Demo, frames: CK05_FRAMES, thumb: 7 * 30},
  {id: 'CK06-FlankCompare', code: 'CK06', name: '两侧对照 · 聚光灯舞台', layer: '讲述层', when: '“以前…现在…”“A 还是 B”：两张金属卡 + 写实物件，人物圆窗居中', refs: 'V01 V05 V06 V13 V15 V22 · 并入 Codex F02', component: CK06Demo, frames: CK06_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK07-MysterySlots', code: 'CK07', name: '占位揭晓 · 物件剪影', layer: '讲述层', when: '“有三种…”“问题出在哪”，先摆问号再逐个翻开', refs: 'V03 V12 V14 V16 V17 V21 V22 · 并入 Codex F19', component: CK07Demo, frames: CK07_FRAMES, thumb: 5 * 30},
  {id: 'CK08-BigNumber', code: 'CK08', name: '巨数', layer: '讲述层', when: '口播里出现一个要记住的数', refs: 'V04 V05 V07 V12 V14', component: CK08Demo, frames: CK08_FRAMES, thumb: 7 * 30},
  {id: 'CK09-RollCall', code: 'CK09', name: '点名快切', layer: '讲述层', when: '一口气点出一串工具名 / 人名', refs: 'V02 V13 V15（实测 0.5s 一个）', component: CK09Demo, frames: CK09_FRAMES, thumb: Math.round(1.3 * 30)},
  {id: 'CK10-GlitchBeat', code: 'CK10', name: '彩条梗', layer: '讲述层', when: '吐槽、反转、“为什么呢”这种节奏点，只占几帧', refs: 'V02 V12 V13 V14 V19 V21', component: CK10Demo, frames: CK10_FRAMES, thumb: Math.round(2.0 * 30)},
  {id: 'CK11-DocFocus', code: 'CK11', name: '文档聚焦 · 原文 + 中文解读', layer: '证据层', when: '拿出原文、稿子、截图；推到某一段，划重点 / 改稿 / 批注', refs: 'V02 V05 V07 V11 V13 V15 · 并入 Codex F07', component: CK11Demo, frames: CK11_FRAMES, thumb: Math.round(6.6 * 30)},
  {id: 'CK12-TiltTable', code: 'CK12', name: '倾斜表格', layer: '证据层', when: '几项东西按几个维度比；逐行讲、整列强调', refs: 'V05 V06 V07 V11 V15', component: CK12Demo, frames: CK12_FRAMES, thumb: Math.round(7.5 * 30)},
  {id: 'CK13-ChartCard', code: 'CK13', name: '图表卡', layer: '证据层', when: '有一组数要比大小 / 看趋势；聚焦一根柱子、拉倍数线', refs: 'V01 V03 V05 V21 V22', component: CK13Demo, frames: CK13_FRAMES, thumb: Math.round(5.2 * 30)},
  {id: 'CK14-RankBoard', code: 'CK14', name: '排行榜', layer: '证据层', when: '“谁排第一”；前几名先藏起来，一名一名揭晓', refs: 'V16', component: CK14Demo, frames: CK14_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK15-LayerStack', code: 'CK15', name: '分层架构', layer: '结构层', when: '“拆成几层”“底层是…上层是…”；讲到哪层抬起哪层', refs: 'V13 V17', component: CK15Demo, frames: CK15_FRAMES, thumb: Math.round(7 * 30)},
  {id: 'CK16-FlowChain', code: 'CK16', name: '链路图', layer: '结构层', when: '“先…再…最后…”的流程；某一环出问题可绕旁路', refs: 'V04 V05 V06 V09 V18 V20', component: CK16Demo, frames: CK16_FRAMES, thumb: Math.round(9 * 30)},
  {id: 'CK17-Flywheel', code: 'CK17', name: '飞轮', layer: '结构层', when: '“越…越…”的循环；越讲转得越快', refs: 'V08 V15', component: CK17Demo, frames: CK17_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK18-CardMatrix', code: 'CK18', name: '卡片矩阵', layer: '结构层', when: '“混在一起分不清 → 分门别类”；一堆东西点亮、打乱、归队', refs: 'V19 V22', component: CK18Demo, frames: CK18_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK19-UnitGrid', code: 'CK19', name: '方格单位图', layer: '结构层', when: '可数的量：拆成多少块、占多少份', refs: 'V13 V22', component: CK19Demo, frames: CK19_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK20-ScreenFocus', code: 'CK20', name: '录屏聚焦', layer: '实操层', when: '演示操作：推到要看的那一块，标步骤，必要时冻结；最后前后对比', refs: 'V02 V07 V09 V12 V23（反面）', component: CK20Demo, frames: CK20_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK21-PaperStack', code: 'CK21', name: '稿纸堆', layer: '实操层', when: '“越加越多”“十几页”“改了 N 稿”', refs: 'V14 V22', component: CK21Demo, frames: CK21_FRAMES, thumb: Math.round(8.2 * 30)},
  {id: 'CK22-PauseInsert', code: 'CK22', name: '暂停插评', layer: '插入层', when: '原片放到一半停下插一句点评，再接着放', refs: 'V10 V11 V15', component: CK22Demo, frames: CK22_FRAMES, thumb: Math.round(7 * 30)},
  {id: 'CK23-QuoteCard', code: 'CK23', name: '引语卡', layer: '讲述层', when: '引用某人原话：头像 + 大引号 + 关键词马克笔 + 原句', refs: 'V12 V14 V22', component: CK23Demo, frames: CK23_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK24-SideWords', code: 'CK24', name: '两侧大字 + 胸前横带', layer: '讲述层', when: '一句话拆成两个大字放头两侧；或一条概念横带压在胸前', refs: 'V03 V05 V13 V22', component: CK24Demo, frames: CK24_FRAMES, thumb: Math.round(5.5 * 30)},
  {id: 'CK25-ToggleBar', code: 'CK25', name: '双选项状态条', layer: '讲述层', when: '“到底是 A 还是 B”来回讨论，滑块在两端之间移动', refs: 'V10', component: CK25Demo, frames: CK25_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK26-SourceCard', code: 'CK26', name: '截图证据卡', layer: '证据层', when: '拿出新闻 / 推文 / 网页截图：推近、红框、数字卡、译文或批注条', refs: 'V07 V11 V13 V14 V15', component: CK26Demo, frames: CK26_FRAMES, thumb: Math.round(3.2 * 30)},
  {id: 'CK27-DeviceFrame', code: 'CK27', name: '设备框 · 写实电脑', layer: '证据层', when: '录屏贴在写实电脑屏幕上，再从屏幕里展开成大画面（手机版 DeviceFrame 仍可用）', refs: 'V02 V12 V17 · 并入 Codex F21', component: CK27Demo, frames: CK27_FRAMES, thumb: Math.round(1.6 * 30)},
  {id: 'CK28-RingGauge', code: 'CK28', name: '环形读数', layer: '证据层', when: '一个总量被一段段“扣出来”：预算、时间、份额', refs: 'V05', component: CK28Demo, frames: CK28_FRAMES, thumb: Math.round(7 * 30)},
  {id: 'CK29-ColumnMatrix', code: 'CK29', name: '列 × 层矩阵', layer: '结构层', when: '几个主体 × 几层，叠投资管道 / 合作细线；全片母图', refs: 'V13', component: CK29Demo, frames: CK29_FRAMES, thumb: Math.round(5.5 * 30)},
  {id: 'CK30-FlowList', code: 'CK30', name: '流向列表', layer: '结构层', when: '“谁 → 去了哪”，右端先剪影再揭晓', refs: 'V14', component: CK30Demo, frames: CK30_FRAMES, thumb: Math.round(7.5 * 30)},
  {id: 'CK31-Quadrant', code: 'CK31', name: '象限图', layer: '结构层', when: '几种做法放进两条轴，推近到要讲的那一个', refs: 'V17', component: CK31Demo, frames: CK31_FRAMES, thumb: Math.round(5.5 * 30)},
  {id: 'CK32-SpeakerBar', code: 'CK32', name: '说话人字幕条', layer: '系统层', when: '对谈 / 采访：头像 + 双语字幕条，换人只换头像', refs: 'V10', component: CK32Demo, frames: CK32_FRAMES, thumb: Math.round(4 * 30)},
  {id: 'CK33-AIBadge', code: 'CK33', name: '合规角标', layer: '系统层', when: 'AI 生成画面 / 示例数据 / 模拟演示的右上角标', refs: 'V14', component: CK33Demo, frames: CK33_FRAMES, thumb: Math.round(1.5 * 30)},
  {id: 'CK34-Recap', code: 'CK34', name: '片尾回顾', layer: '系统层', when: '片尾回放关键画面 + 谢谢观看', refs: 'V05 V06 V10 V11 V21', component: CK34Demo, frames: CK34_FRAMES, thumb: Math.round(7 * 30)},
  {id: 'CK35-MediaWall', code: 'CK35', name: '媒体墙走廊', layer: '结构层', when: '“这期用到的东西”“我试过这些”：镜头穿过一墙截图，停一张亮一张，最后落到显示器', refs: 'V02 V13 · 并入 Codex F24', component: CK35Demo, frames: CK35_FRAMES, thumb: Math.round(4.9 * 30)},
  {id: 'CK36-WorksWall', code: 'CK36', name: '作品数据墙', layer: '证据层', when: '“跑出了六条过万”“这几条的数据”：一排真实封面立起来、播放数数上去；回访“每条都不一样”时卡片错开、亮出每条讲的事', refs: '《用 AI 做自媒体》2026-10-10 入库', component: CK36Demo, frames: CK36_FRAMES, thumb: Math.round(8.5 * 30)},
  {id: 'CK37-MarkLine', code: 'CK37', name: '马克笔划重点', layer: '讲述层', when: '念原稿 / 逐字稿 / 聊天记录 / 评论 / 条款 / 新闻原句时，念到哪几个字就刷哪几个字（一段 1–2 处）；行内版 MarkedText 可放进任何组件的文字里', refs: '从 CK11 DocFocus marks 抽出 · 2026-10-11 入库', component: CK37Demo, frames: CK37_FRAMES, thumb: Math.round(3.6 * 30)},
  {id: 'CK38-PromptBar', code: 'CK38', name: '输入框 / 语音条', layer: '讲述层', when: '“我只跟 AI 说了一句…”：输入框逐字打出提示词、按发送、收成一个点再放大成下一场；语音条模式波形跟着人声跳；#指令可变成标签', refs: '参考片 0:04 1:43 2:35 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK38Demo, frames: CK38_FRAMES, thumb: Math.round(1.8 * 30)},
  {id: 'CK39-StoryLine', code: 'CK39', name: '故事线穿行', layer: '结构层', when: '一站一站讲：创业故事的几个节点、跑过的几家门店、本期目录。卡片挂在一条曲线上，镜头沿线飞，推进卡片铺满全屏讲完再拉出来', refs: '参考片 0:35 1:06 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK39Demo, frames: CK39_FRAMES, thumb: Math.round(12 * 30)},
  {id: 'CK40-SketchReveal', code: 'CK40', name: '线稿描画上色', layer: '讲述层', when: '讲“当年那件事”、人物 / 门店出场：铅笔把线稿一块块描出来，再从一点晕开成彩色 / 实拍；也能一笔一笔画简笔画', refs: '参考片 0:47 1:48 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK40Demo, frames: CK40_FRAMES, thumb: Math.round(8.4 * 30)},
  {id: 'CK41-CutoutCollage', code: 'CK41', name: '剪报拼贴', layer: '讲述层', when: '人物 + 年份节点（“2018 · 单干”）、门店 + 老板：主图立起，抠像人物带橙色纸边弹入、黑底名牌，年份黄块刷出，底部时间轴节点亮', refs: '参考片 0:37 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK41Demo, frames: CK41_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK42-CollectInto', code: 'CK42', name: '物件飞进容器', layer: '结构层', when: '“资料全放一个地方”“这些活全交给我们”：东西在容器上方排成弧、虚线指向容器口，讲到收进去时依次飞进去，容器每吃一件弹一下', refs: '参考片 1:14 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK42Demo, frames: CK42_FRAMES, thumb: Math.round(3.7 * 30)},
  {id: 'CK43-PileUp', code: 'CK43', name: '物件雨堆积', layer: '实操层', when: '“越堆越多”“每天这么多事”：物件从上方掉下来碰撞、滚动、堆成一堆（固定种子预算物理，逐帧确定）', refs: '参考片 1:35 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK43Demo, frames: CK43_FRAMES, thumb: Math.round(6 * 30)},
  {id: 'CK44-TitleForge', code: 'CK44', name: '字标三式', layer: '系统层', when: '片头字标、章节大标题、口号落版：blocks 黑白方块从右往左拼字 / ruler 大字收紧落定 + 刻度尺 / spacing 字距收拢去模糊', refs: '参考片 0:10 2:05 2:11 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK44Demo, frames: CK44_FRAMES, thumb: Math.round(3.5 * 30)},
  {id: 'CK45-RankRace', code: 'CK45', name: '柱状赛跑', layer: '证据层', when: '名次随时间变：门店月度单量、各渠道贡献此消彼长；期数跳动，条子变长变短、名次平滑换位，焦点项一直黄', refs: '参考片 0:19 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK45Demo, frames: CK45_FRAMES, thumb: Math.round(6 * 30)},
  {id: 'CK46-GeoRoute', code: 'CK46', name: '门店路线', layer: '证据层', when: '《主播跑门店》出发→到店：地图立起，镜头跟着车沿路线走、走过的路变蓝，到店弹落点卡，再扩出“方圆 X 公里”辐射圈（真实路线要用真实地图截图 + 真实地址描点）', refs: '参考片 0:25–0:35 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK46Demo, frames: CK46_FRAMES, thumb: Math.round(4 * 30)},
  {id: 'CK52-CaptionFX', code: 'CK52', name: '字幕动效 · 关键句花字', layer: '系统层', when: '关键句花字（不是全片字幕）：钩子、反转、数字、结论、要记住的词、收尾 CTA——30 种版式 + 3 种强调 + 15 种情绪词（2026-10-20 加人名条 7 式 / 残影 / 聚合 / 大字归位），每种写了场合（FX_WHEN）；动效 + 音效两层配对（fxSfx：动势 + 落点，1 秒最多 2 个）；颜色字体用本工程品牌（FX_THEME，可按片子改）；第二拍 t2 对准口播说出关键词；普通字幕用 fxMuteLines 让位；5–8 秒最多一次', refs: '《字幕高级感排版》参考片 4 条 32 段 + 第二批字幕片 5 条 66 段逐段拆解（CaptionFX.refs.ts）· 只学动效 / 音效 / 场合，不学颜色字体 · 2026-10-19 · 横竖版同一文件', component: CK52Demo, frames: CK52_FRAMES, thumb: CK52_THUMB},
  {id: 'CK52b-CaptionFX-InContext', code: 'CK52', name: '字幕动效 · 实拍用法', layer: '系统层', when: '同 CK52：在真实口播里怎么用——关键句换成花字（t2 对准说到关键词的那一下），竖版人物上移、花字放胸前，普通字幕用 fxMuteLines 让位，音效 fxSfx 自动挑', refs: 'CK52 配套实拍示例 · 2026-10-19', component: CK52ContextDemo, frames: CK52_CTX_FRAMES, thumb: 62},
  {id: 'CK52c-CaptionFX-Act', code: 'CK52', name: '字幕动效 · 情绪词表演', layer: '系统层', when: '吐槽、调侃、情绪词、反转后的感叹：字自己演出词义（碰碰车撞扁、拉链咬合、撕裂、说三遍、逐字倒下……），声音是这个动作的拟声，一种动作只配一个声；综艺感强，一条片子 1–2 次', refs: '第二批第 06 条 20 组“动画 + 音效”（做了有声音的 15 种）· 2026-10-20', component: CK52ActDemo, frames: CK52_ACT_FRAMES, thumb: CK52_ACT_THUMB},
  {id: 'CK60-GlowFigure', code: 'CK60', name: '发光小人舞台', layer: '讲述层', when: '纯配音讲心理、讲故事、没有真人素材：暗场 + 发亮地平线，不画五官的小人靠姿势和位置讲话；说话发声波圈，英雄时刻身后起光晕。一个舞台贯穿全片，只换人和姿势', refs: '参考片 13437875489375103 · 《什么道理都懂》2026-10-31 入库', component: CK60Demo, frames: CK60_FRAMES, thumb: Math.round(7.8 * 30)},
  {id: 'CK61-GhostStepOver', code: 'CK61', name: '慢动作跨过去', layer: '讲述层', when: '“从他身上跨了过去”“视而不见”“直接越过”：快步走来，到跟前慢下来拖三层残影跨过目标，再快步走掉；全片的刺点，1–2 次', refs: '《什么道理都懂》2026-10-31 入库', component: CK61Demo, frames: CK61_FRAMES, thumb: Math.round(3 * 30)},
  {id: 'CK62-BlurBlock', code: 'CK62', name: '安静字幕块 + 角标', layer: '系统层', when: '纯配音片的字幕：逐字模糊渐显，一句句叠成一块放在画面空处，说完整块虚掉，最后一句可加粗当落点；角标左上章节名、右下斜体出处。不和 CK52 花字同用', refs: '参考片 13437875489375103 · 《什么道理都懂》2026-10-31 入库', component: CK62Demo, frames: CK62_FRAMES, thumb: Math.round(6.9 * 30)},
  {id: 'CK63-BookDive', code: 'CK63', name: '翻书钻进去', layer: '讲述层', when: '“书里写过一个故事”“当年的原文”：暗场里书翻开，推进书页铺满全屏，故事用墨线小人在纸上演，讲完退回书、缩到角落', refs: '《什么道理都懂》2026-10-31 入库', component: CK63Demo, frames: CK63_FRAMES, thumb: Math.round(4 * 30)},
  {id: 'CK64-PageDrop', code: 'CK64', name: '从纸上落到现实', layer: '讲述层', when: '“书上写的事，真发生了”“理论遇到现实”：小窗书页里的人飞出来，落到路上闪一下；小窗也能单独放在角落作对照', refs: '《什么道理都懂》2026-10-31 入库', component: CK64Demo, frames: CK64_FRAMES, thumb: Math.round(3 * 30)},
  {id: 'CK65-SplitStat', code: 'CK65', name: '对半分屏 + 百分比', layer: '证据层', when: '两组对比实验、“A 组…B 组…”：左右两个世界同时演，讲到哪边另一边压暗，数字数上去、底部光条一起长；数字只放真实数据并挂出处', refs: '《什么道理都懂》2026-10-31 入库', component: CK65Demo, frames: CK65_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK66-InkRibbon', code: 'CK66', name: '水带 + 墨线游动物', layer: '结构层', when: '水、路、丝带、时间线这类“流过去”的东西：把原作纹理沿曲线弯过去并一直流动；小物沿曲线游，能碰到目标后快速拐走。有色底上用浅色纹理 + 透明水身，不要做成纸带', refs: '《齐白石三幅画》2026-11-01 入库', component: CK66Demo, frames: CK66_FRAMES, thumb: Math.round(3 * 30)},
  {id: 'CK67-PullReveal', code: 'CK67', name: '连续后退揭示', layer: '结构层', when: '代替硬切：特写其实是一幅作品的一小块，镜头一路退到整幅作品挂在墙上。作品、门店全景、一张大图的局部都适用；AI 视频自带运镜要先抵消', refs: '参考片 V52 · 《齐白石三幅画》2026-11-01 入库', component: CK67Demo, frames: CK67_FRAMES, thumb: Math.round(2.2 * 30)},
  {id: 'CK68-ScreenFold', code: 'CK68', name: '条屏依次打开', layer: '证据层', when: '一组作品、几个阶段、十二个月：一排竖幅像折页一样一条条翻开，每半拍一条，可整体甩走；放真实图', refs: '《齐白石三幅画》2026-11-01 入库', component: CK68Demo, frames: CK68_FRAMES, thumb: Math.round(2.6 * 30)},
  {id: 'CK69-FloodShore', code: 'CK69', name: '水漫转场 + 落笔生长', layer: '讲述层', when: '大进鼓换场：一片毛边纸色从下方漫上来，留一条岸线；人物站在这片纸上一起升起，下一幕从落点（笔尖）往外长出来，前后有因果', refs: '《齐白石三幅画》2026-11-01 入库', component: CK69Demo, frames: CK69_FRAMES, thumb: Math.round(3.6 * 30)},
  {id: 'CK70-SealSignature', code: 'CK70', name: '落款落印', layer: '系统层', when: '片尾署名、人物名、章节收束：大字逐字显影，小字跟上，卡重拍盖一枚印并轻震。印用真实素材，没有就不盖', refs: '《齐白石三幅画》2026-11-01 入库', component: CK70Demo, frames: CK70_FRAMES, thumb: Math.round(3 * 30)},
  {id: 'CK71-StepNav', code: 'CK71', name: '顶部步骤导航 + STEP 过场卡', layer: '系统层', when: '分几步讲的教程、流程（装软件、保养流程、开店步骤）：右上一排步骤全程常驻，讲到哪步哪步变黄、讲完打勾；换步时可加居中玻璃卡“STEP 2/6 · 第 2 步”（背景虚化、数字滚动、反光扫过），或在人物视线方向擦出一行大标题（不挡人）', refs: '2026-11-08 AI 教程参考片 A 0:19 起、B 各步开头', component: CK71Demo, frames: CK71_FRAMES, thumb: Math.round(7.2 * 30)},
  {id: 'CK72-ChoiceCards', code: 'CK72', name: '二选一选项卡', layer: '讲述层', when: '“到底选 A 还是 B”一次下结论：两三张卡并排，讲到哪个亮哪个，选定后亮黄边打勾、其余变灰；没选的可盖歪红章（“按积分收费”），选中的可数一个大数字（¥72 → ¥0）钉住结论', refs: '2026-11-08 AI 教程参考片 B 0:22–0:31', component: CK72Demo, frames: CK72_FRAMES, thumb: Math.round(7.5 * 30)},
  {id: 'CK73-CapacityBar', code: 'CK73', name: '容量条 · 装得下装不下', layer: '证据层', when: '“装不下”“满了”“够不够”：工位排满、预约满、预算、磁盘、内存；新内容作为带名字的块掉进条里，读数往下扣，满了变红跳“空间不足！”；也能把块拿走做前后对比', refs: '2026-11-08 AI 教程参考片 B 0:37–0:47、3:25–3:37、5:35', component: CK73Demo, frames: CK73_FRAMES, thumb: Math.round(5.6 * 30)},
  {id: 'CK74-ThresholdAxis', code: 'CK74', name: '刻度阈值轴', layer: '证据层', when: '“至少要到多少”“低于这个数就出事”：刹车片 3mm、胎纹 1.6mm、电瓶电压、版本号；阈值线落下，当前值牌子沿轴滑，掉到线下变红抖一下，下面挂原因 / 后果小卡', refs: '2026-11-08 AI 教程参考片 B 4:02–4:22', component: CK74Demo, frames: CK74_FRAMES, thumb: Math.round(6.2 * 30)},
  {id: 'CK75-ErrorTruth', code: 'CK75', name: '报错卡 · 真相拆解', layer: '证据层', when: '“看着吓人，其实是另一回事”：报错、故障灯、扣费单；红卡弹出关键词刷黄 → 误会气泡 + 歪章“先别…” → 真相绿条 + 多出来的一截标红 → 一刀截掉', refs: '2026-11-08 AI 教程参考片 B 3:02–3:17', component: CK75Demo, frames: CK75_FRAMES, thumb: Math.round(7.4 * 30)},
  {id: 'CK76-FieldDecode', code: 'CK76', name: '字段拆读', layer: '证据层', when: '一串看不懂的编码要逐段讲清：轮胎规格 225/55 R17 98V、机油 5W-30、车架号、文件名、型号；讲到哪段那段刷黄，底下弹出“xx = 什么意思”的签，签按讲的顺序排开', refs: '2026-11-08 AI 教程参考片 B 6:32–6:42', component: CK76Demo, frames: CK76_FRAMES, thumb: Math.round(8.6 * 30)},
  {id: 'CK77-Checklist', code: 'CK77', name: '清单逐项点亮', layer: '系统层', when: '“记住这几步”“检查这几项”、片尾要点：一列要点，没讲到的灰着，讲到哪项打黄勾；实拍背景花就加 plate 垫深色玻璃', refs: '2026-11-08 AI 教程参考片 A 2:06–2:10、B 6:57', component: CK77Demo, frames: CK77_FRAMES, thumb: Math.round(7.5 * 30)},
  {id: 'CK77b-PromptChecklist', code: 'CK77', name: '编辑框逐段写入 + 清单', layer: '系统层', when: '讲一段文字的结构（提示词、报价单、话术）：右边清单讲到哪项点亮，左边编辑框就逐字写进那一段', refs: '2026-11-08 AI 教程参考片 B 4:40–4:55', component: CK77bDemo, frames: CK77b_FRAMES, thumb: Math.round(10.8 * 30)},
  {id: 'CK78-BeatShowcase', code: 'CK78', name: '音乐卡点作品秀 · 全屏快切', layer: '结构层', when: '口播说完“长这样”“这些都是我做的”，停下几秒让音乐接管、作品自己说话：全屏按拍切，转场四种轮换，左下编号 + 名字，四角框跟拍跳；先看清 2 拍 → 中间 1 / 半拍 → 最后一件停 3–4 拍，重要切点放在有底鼓的拍上', refs: '2026-11-09 MotionGit Kinetic Tech 原 Demo B 组 0:43–0:48', component: CK78Demo, frames: CK78_FRAMES, thumb: Math.round(2.9 * 30)},
  {id: 'CK78b-BeatShowcaseWindow', code: 'CK78', name: '音乐卡点作品秀 · 窗口播放器', layer: '结构层', when: '作品是视频、要让人看清内容：中间一扇窗加速播放（左上 ▶▶ ×4），窗下写名字和标签，底部进度条；每件 2 拍，换件时窗轻转落定', refs: '2026-11-09 “产品宣传模板合集”成片 0:03–0:12；原 Demo F 组 3:13', component: CK78bDemo, frames: CK78b_FRAMES, thumb: Math.round(2.6 * 30)},
  {id: 'CK78c-BeatShowcaseGrid', code: 'CK78', name: '音乐卡点作品秀 · 网格爆发', layer: '结构层', when: '要强调“多”：做过多少条、多少家门店；1 → 2×2 → 3×3 …… 每拍加一级，左下计数一路涨到总数，切点上金光扫过，最后回到一件主作品停住。计数必须是真实数字', refs: '2026-11-09 MotionGit Kinetic Tech 原 Demo C 组 1:13–1:18', component: CK78cDemo, frames: CK78c_FRAMES, thumb: Math.round(3.4 * 30)},
  {id: 'CK79-WorksWall3D', code: 'CK79', name: '3D 作品墙', layer: '结构层', when: '口播说完“长这样”“这些都是我做的”，音乐进鼓那一拍起 6 秒：白闪，画面原来是墙正中一格、拉远成整面 3D 作品墙，每拍甩一下、几格弹出描金边，大数字数到总数（必须真实），最后整面墙旋转吸进中心接回口播。半拍 unit = 60/BPM/2', refs: '2026-11-09 MotionGit Kinetic Tech 原 Demo 0:04.65–0:10.78 A 组（逐帧 + 源码 broll.js）', component: CK79Demo, frames: CK79_FRAMES, thumb: Math.round(3.0 * 30)},
  {id: 'CK88-StageShift', code: 'CK88', name: '人物框变形', layer: '系统层', when: '整段口播里人物框跟着内容换：讲话以圆为主（右中 / 左中大圆、角上小圆，不放右下），讲重点、要看清表情变竖长大卡片或推近；只在出现新内容时换，0.3 秒到位轻弹（snap）或 0.45 秒顺滑（glide），框里人物到位后 6 秒慢推 2.5%。autoStage(beats) 按内容在哪边自动排框，stageFree(形状) 给出内容能放的区域', refs: '2026-11-09 作者给的三条参考片：Eva 风格合集、MotionGit 产品宣传、.motion 开源发布（逐帧：圆角卡缩成圆约 6 帧）· 横版专属，竖版另有一份', component: CK88Demo, frames: CK88_FRAMES, thumb: Math.round(12.0 * 30)},
  {id: 'CK90-LevelMap', code: 'CK90', name: '母图楼层', layer: '结构层', when: '配音片：一张图贯穿全片（分层 / 分类 / 地图）。讲到哪层镜头推过去、房间逐个点亮装图标，讲完退回；总结时插旗、上下箭头、三个问题', refs: '不露脸 7 条（2026-11-29）', component: CK90Demo, frames: CK90_FRAMES, thumb: 17 * 30},
  {id: 'CK91-BlurSwap', code: 'CK91', name: '虚化叠化换场 + 实拍垫底', layer: '系统层', when: '配音片的换场骨架：图表卡片后面垫压暗虚化的实拍，换幕虚出虚入，全片只用这一种', refs: '不露脸 7 条（2026-11-29）', component: CK91Demo, frames: CK91_FRAMES, thumb: 6 * 30},
  {id: 'CK92-MediaSpec', code: 'CK92', name: '素材大字 + 读数侧栏', layer: '证据层', when: '放官方演示 / 录屏 / 实拍：铺满 + 大标题 + 参数胶囊；或左素材右环形读数 / 对比条 / 清单，左下标来源', refs: '不露脸 7 条（2026-11-29）', component: CK92Demo, frames: CK92_FRAMES, thumb: 4 * 30},
  {id: 'CK93-SlotDock', code: 'CK93', name: '槽位装配 → 页签导航', layer: '结构层', when: '“这套东西由几部分组成”：空槽里一块块落进去，装齐收到顶上变页签，逐个展开讲', refs: '不露脸 7 条（2026-11-29）', component: CK93Demo, frames: CK93_FRAMES, thumb: 4 * 30},
  {id: 'CK94-ClockTimeline', code: 'CK94', name: '流水时间轴', layer: '结构层', when: '“发一句话就去睡了”“几点做完什么”：大时钟跳时间，时间线每到一站亮出做出来的东西，括号框总时长', refs: '不露脸 7 条（2026-11-29）', component: CK94Demo, frames: CK94_FRAMES, thumb: 12 * 30},
  {id: 'CK95-BlindTest', code: 'CK95', name: '同台盲测', layer: '证据层', when: '横评 / 两版对比：同一题几份成片并排，先写选手 A B C，看完公布名字、打分、过检查', refs: '不露脸 7 条（2026-11-29）', component: CK95Demo, frames: CK95_FRAMES, thumb: 12 * 30},
  {id: 'CK96-Balance', code: 'CK96', name: '天平取舍', layer: '讲述层', when: '“有代价，但是……”：左盘放代价，右盘一件件落下换来什么，天平往右沉，给结论', refs: '不露脸 7 条（2026-11-29）', component: CK96Demo, frames: CK96_FRAMES, thumb: 9 * 30},
];
