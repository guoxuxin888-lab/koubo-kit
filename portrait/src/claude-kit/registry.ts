// 模板清单：编号、名称、所属层、口播信号、演示合成。目录页和缩略图脚本都读这里。
import React from 'react';
import {CK08Demo, CK08_FRAMES, CK09Demo, CK09_FRAMES, CK10Demo, CK10_FRAMES} from './demos/TalkDemos';
import {CK12Demo, CK12_FRAMES, CK13Demo, CK13_FRAMES, CK14Demo, CK14_FRAMES} from './demos/EvidenceDemos';
import {CK15Demo, CK15_FRAMES, CK16Demo, CK16_FRAMES, CK17Demo, CK17_FRAMES, CK18Demo, CK18_FRAMES, CK19Demo, CK19_FRAMES} from './demos/StructureDemos';
import {CK20Demo, CK20_FRAMES, CK21Demo, CK21_FRAMES, CK22Demo, CK22_FRAMES} from './demos/PracticeDemos';
import {CK23Demo, CK23_FRAMES, CK24Demo, CK24_FRAMES, CK25Demo, CK25_FRAMES, CK26Demo, CK26_FRAMES, CK28Demo, CK28_FRAMES, CK29Demo, CK29_FRAMES, CK30Demo, CK30_FRAMES, CK31Demo, CK31_FRAMES, CK32Demo, CK32_FRAMES, CK33Demo, CK33_FRAMES, CK34Demo, CK34_FRAMES} from './demos/MoreDemos';
import {CK03Demo, CK03_FRAMES, CK05Demo, CK05_FRAMES, CK06Demo, CK06_FRAMES, CK07Demo, CK07_FRAMES, CK11Demo, CK11_FRAMES, CK27Demo, CK27_FRAMES, CK35Demo, CK35_FRAMES} from './demos/MergeDemos';
import {CK36Demo, CK36_FRAMES} from './demos/WorksDemos';
import {CK37Demo, CK37_FRAMES} from './demos/MarkDemos';
import {LayoutCompareDemo, LAYOUT_COMPARE_FRAMES} from './demos/LayoutCompare';
import {CK47Demo, CK47_FRAMES, CK48Demo, CK48_FRAMES, CK49Demo, CK49_FRAMES, CK50Demo, CK50_FRAMES, CK51Demo, CK51_FRAMES, PortraitCaseDemo, PORTRAIT_CASE_FRAMES} from './demos/PortraitDemos';
import {CK38Demo, CK38_FRAMES, CK39Demo, CK39_FRAMES, CK40Demo, CK40_FRAMES, CK41Demo, CK41_FRAMES, CK42Demo, CK42_FRAMES, CK43Demo, CK43_FRAMES, CK44Demo, CK44_FRAMES, CK45Demo, CK45_FRAMES, CK46Demo, CK46_FRAMES} from './demos/RefDemos';
import {CK52ActDemo, CK52Demo, CK52_ACT_FRAMES, CK52_ACT_THUMB, CK52_FRAMES, CK52_THUMB} from './demos/CaptionFXDemo';
import {CK52ContextDemo, CK52_CTX_FRAMES} from './demos/CaptionFXContext';
import {VI_ICONS_FRAMES, VI_ICONS_THUMB, ViIconsDemo} from './demos/ViIconsDemo';
import {CK53Demo, CK53_FRAMES, CK53_THUMB} from './demos/StageLayoutDemo';
import {CK54Demo, CK54_FRAMES, CK54_THUMB} from './demos/TagLayoutDemo';
import {CK55Demo, CK55_FRAMES, CK55_THUMB, CK56Demo, CK56_FRAMES, CK56_THUMB} from './demos/StripChatDemo';
import {CK57Demo, CK57_FRAMES, CK57_THUMB, CK58Demo, CK58_FRAMES, CK58_THUMB, CK59Demo, CK59_FRAMES, CK59_THUMB} from './demos/ProductShowDemo';
import {CK80Demo, CK80_FRAMES, CK80_THUMB, CK81Demo, CK81_FRAMES, CK81_THUMB, CK82Demo, CK82_FRAMES, CK82_THUMB, CK83Demo, CK83_FRAMES, CK83_THUMB, CK49bDemo, CK49B_FRAMES, CK49B_THUMB, CK06bDemo, CK06B_FRAMES, CK06B_THUMB, CK84Demo, CK84_FRAMES, CK84_THUMB} from './demos/PortraitRefDemos';
import {CK86Demo, CK86_FRAMES, CK86_THUMB, CK87Demo, CK87_FRAMES, CK87_THUMB, CK19bDemo, CK19B_FRAMES, CK19B_THUMB, CK59bDemo, CK59B_FRAMES, CK59B_THUMB, CK52dDemo, CK52D_FRAMES, CK52D_THUMB, CK53bDemo, CK53B_FRAMES, CK53B_THUMB, CK53cDemo, CK53C_FRAMES, CK53C_THUMB, CK54bDemo, CK54B_FRAMES, CK54B_THUMB, CK54cDemo, CK54C_FRAMES, CK54C_THUMB, CK54dDemo, CK54D_FRAMES, CK54D_THUMB} from './demos/PortraitBatch2Demos';
import {CK88Demo, CK88_FRAMES, CK88_THUMB} from './demos/StageShiftDemo';
import {CK89Demo, CK89_FRAMES, CK89_THUMB} from './demos/ShowdownDemo';
import {CK01Demo, CK01_FRAMES, CK02Demo, CK02_FRAMES, CK04Demo, CK04_FRAMES} from './demos/SystemDemos';
import {CK97Demo, CK97_FRAMES, CK97_THUMB, CK14bDemo, CK14B_FRAMES, CK14B_THUMB, CK38bDemo, CK38B_FRAMES, CK38B_THUMB, CK08bDemo, CK08B_FRAMES, CK08B_THUMB, CK05bDemo, CK05B_FRAMES, CK05B_THUMB} from './demos/RundownDemos';
import {CK98Demo, CK98_FRAMES, CK98_THUMB, CK83bDemo, CK83B_FRAMES, CK83B_THUMB, CK06cDemo, CK06C_FRAMES, CK06C_THUMB} from './demos/RundownP2Demos';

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
  {
    id: 'CK01-Presenter',
    code: 'CK01',
    name: '人物机位',
    layer: '系统层',
    when: '任何时候：讲图时人物缩成圆窗/方窗/侧窗，强调时推近',
    refs: '全部 22 条',
    component: CK01Demo,
    frames: CK01_FRAMES,
    thumb: Math.round(5 * 30)},
  {
    id: 'CK02-Chapter',
    code: 'CK02',
    name: '章节卡 → 章节签',
    layer: '系统层',
    when: '“第一…”“接下来说…”换段落；签会一直留在左上角',
    refs: 'V02 V05 V09 V14 V17 V19',
    component: CK02Demo,
    frames: CK02_FRAMES,
    thumb: Math.round(1.2 * 30)},
  {
    id: 'CK03-StepRail',
    code: 'CK03',
    name: '步骤轨 · 金属卡',
    layer: '系统层',
    when: '“分三步”“有几条”：先平铺看全局，讲到哪步收成侧栏、右边展开内容',
    refs: 'V05 V10 V11 V18 · 并入 Codex F03',
    component: CK03Demo,
    frames: CK03_FRAMES,
    thumb: Math.round(4 * 30)},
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
  {id: 'CK05-HoldCard', code: 'CK05', name: '手持卡 · 写实物件', layer: '讲述层', when: '抛出一个关键词或判断；连续几个词时同一张卡翻面', refs: 'V08 V12 V15 V17 V20', component: CK05Demo, frames: CK05_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK06-FlankCompare', code: 'CK06', name: '两侧对照 · 聚光灯舞台', layer: '讲述层', when: '“以前…现在…”“A 还是 B”：两张金属卡 + 写实物件，人物圆窗居中', refs: 'V01 V05 V06 V13 V15 V22 · 并入 Codex F02', component: CK06Demo, frames: CK06_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK06b-ChestPair', code: 'CK06', name: '两侧对照 · 胸前 logo 对', layer: '讲述层', when: '两个对象并列（4S 店 vs 快修店、普洗 vs 精洗、想要的 vs 得到的）：一左一右两块小玻璃签夹着人，说到第一个出左边、说到第二个出右边，隔一句“选定”——选中的变亮（坏结果变红）、另一块压暗；每块 ≤ 440×200，人物不上移', refs: '小Lin说 M01 6:21 微软 / MACROHARD、M04 4:55 扩张导向 / 品牌导向、M05 5:07 tsmc / intel · 逐帧 d3/P1–P3 + 频谱 · 2026-11-09 · 竖版变体', component: CK06bDemo, frames: CK06B_FRAMES, thumb: CK06B_THUMB},
  {id: 'CK07-MysterySlots', code: 'CK07', name: '占位揭晓 · 物件剪影', layer: '讲述层', when: '“有三种…”“问题出在哪”，先摆问号再逐个翻开', refs: 'V03 V12 V14 V16 V17 V21 V22 · 并入 Codex F19', component: CK07Demo, frames: CK07_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK08-BigNumber', code: 'CK08', name: '巨数', layer: '讲述层', when: '口播里出现一个要记住的数', refs: 'V04 V05 V07 V12 V14', component: CK08Demo, frames: CK08_FRAMES, thumb: Math.round(4 * 30)},
  {id: 'CK09-RollCall', code: 'CK09', name: '点名快切', layer: '讲述层', when: '一口气点出一串工具名 / 人名', refs: 'V02 V13 V15（实测 0.5s 一个）', component: CK09Demo, frames: CK09_FRAMES, thumb: Math.round(1.3 * 30)},
  {id: 'CK10-GlitchBeat', code: 'CK10', name: '彩条梗', layer: '讲述层', when: '吐槽、反转、“为什么呢”这种节奏点，只占几帧', refs: 'V02 V12 V13 V14 V19 V21', component: CK10Demo, frames: CK10_FRAMES, thumb: Math.round(2.6 * 30)},
  {id: 'CK11-DocFocus', code: 'CK11', name: '文档聚焦 · 原文 + 中文解读', layer: '证据层', when: '拿出原文、稿子、截图；推到某一段，划重点 / 改稿 / 批注', refs: 'V02 V05 V07 V11 V13 V15 · 并入 Codex F07', component: CK11Demo, frames: CK11_FRAMES, thumb: Math.round(6 * 30)},
  {id: 'CK12-TiltTable', code: 'CK12', name: '倾斜表格', layer: '证据层', when: '几项东西按几个维度比；逐行讲、整列强调', refs: 'V05 V06 V07 V11 V15', component: CK12Demo, frames: CK12_FRAMES, thumb: Math.round(8.5 * 30)},
  {id: 'CK13-ChartCard', code: 'CK13', name: '图表卡', layer: '证据层', when: '有一组数要比大小 / 看趋势；聚焦一根柱子、拉倍数线', refs: 'V01 V03 V05 V21 V22', component: CK13Demo, frames: CK13_FRAMES, thumb: Math.round(5.2 * 30)},
  {id: 'CK14-RankBoard', code: 'CK14', name: '排行榜', layer: '证据层', when: '“谁排第一”；前几名先藏起来，一名一名揭晓', refs: 'V16', component: CK14Demo, frames: CK14_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK15-LayerStack', code: 'CK15', name: '分层架构', layer: '结构层', when: '“拆成几层”“底层是…上层是…”；讲到哪层抬起哪层', refs: 'V13 V17', component: CK15Demo, frames: CK15_FRAMES, thumb: Math.round(8 * 30)},
  {id: 'CK16-FlowChain', code: 'CK16', name: '链路图', layer: '结构层', when: '“先…再…最后…”的流程；某一环出问题可绕旁路', refs: 'V04 V05 V06 V09 V18 V20', component: CK16Demo, frames: CK16_FRAMES, thumb: Math.round(8 * 30)},
  {id: 'CK17-Flywheel', code: 'CK17', name: '飞轮', layer: '结构层', when: '“越…越…”的循环；越讲转得越快', refs: 'V08 V15', component: CK17Demo, frames: CK17_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK18-CardMatrix', code: 'CK18', name: '卡片矩阵', layer: '结构层', when: '“混在一起分不清 → 分门别类”；一堆东西点亮、打乱、归队', refs: 'V19 V22', component: CK18Demo, frames: CK18_FRAMES, thumb: Math.round(13 * 30)},
  {id: 'CK19-UnitGrid', code: 'CK19', name: '方格单位图', layer: '结构层', when: '可数的量：拆成多少块、占多少份', refs: 'V13 V22', component: CK19Demo, frames: CK19_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK19b-DotField', code: 'CK19', name: '方格单位图 · 点阵巨数', layer: '结构层', when: '一个很大的数（5 公里里几千户、一年 365 天、几百个会员）要有量感：满屏小圆点 0.8 秒从上往下铺开，中间一个数字框（小标题 + 大数字）0.2 秒从虚到实；讲到其中一部分时那部分点从中间往外（或从头往后）亮起来；人物 0.45 秒缩成右上头像', refs: '小Lin说 M08 6:21、M11 1:52–2:11、M12 3:14 · 逐帧 b2/D1–D3 fD · 2026-11-09 · 竖版变体', component: CK19bDemo, frames: CK19B_FRAMES, thumb: CK19B_THUMB},
  {id: 'CK20-ScreenFocus', code: 'CK20', name: '录屏聚焦', layer: '实操层', when: '演示操作：推到要看的那一块，标步骤，必要时冻结；最后前后对比', refs: 'V02 V07 V09 V12 V23（反面）', component: CK20Demo, frames: CK20_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK21-PaperStack', code: 'CK21', name: '稿纸堆', layer: '实操层', when: '“越加越多”“十几页”“改了 N 稿”', refs: 'V14 V22', component: CK21Demo, frames: CK21_FRAMES, thumb: Math.round(8.6 * 30)},
  {id: 'CK22-PauseInsert', code: 'CK22', name: '暂停插评', layer: '插入层', when: '原片放到一半停下插一句点评，再接着放', refs: 'V10 V11 V15', component: CK22Demo, frames: CK22_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK23-QuoteCard', code: 'CK23', name: '引语卡', layer: '讲述层', when: '引用某人原话：头像 + 大引号 + 关键词马克笔 + 原句', refs: 'V12 V14 V22', component: CK23Demo, frames: CK23_FRAMES, thumb: Math.round(3.4 * 30)},
  {id: 'CK24-SideWords', code: 'CK24', name: '两侧大字 + 胸前横带', layer: '讲述层', when: '一句话拆成两个大字放头两侧；或一条概念横带压在胸前', refs: 'V03 V05 V13 V22', component: CK24Demo, frames: CK24_FRAMES, thumb: Math.round(3 * 30)},
  {id: 'CK25-ToggleBar', code: 'CK25', name: '双选项状态条', layer: '讲述层', when: '“到底是 A 还是 B”来回讨论，滑块在两端之间移动', refs: 'V10', component: CK25Demo, frames: CK25_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK26-SourceCard', code: 'CK26', name: '截图证据卡', layer: '证据层', when: '拿出新闻 / 推文 / 网页截图：推近、红框、数字卡、译文或批注条', refs: 'V07 V11 V13 V14 V15', component: CK26Demo, frames: CK26_FRAMES, thumb: Math.round(3.2 * 30)},
  {id: 'CK27-DeviceFrame', code: 'CK27', name: '设备框 · 写实电脑', layer: '证据层', when: '录屏贴在写实电脑屏幕上，再从屏幕里展开成大画面（手机版 DeviceFrame 仍可用）', refs: 'V02 V12 V17 · 并入 Codex F21', component: CK27Demo, frames: CK27_FRAMES, thumb: Math.round(5 * 30)},
  {id: 'CK28-RingGauge', code: 'CK28', name: '环形读数', layer: '证据层', when: '一个总量被一段段“扣出来”：预算、时间、份额', refs: 'V05', component: CK28Demo, frames: CK28_FRAMES, thumb: Math.round(6 * 30)},
  {id: 'CK29-ColumnMatrix', code: 'CK29', name: '列 × 层矩阵', layer: '结构层', when: '几个主体 × 几层，叠投资管道 / 合作细线；全片母图', refs: 'V13', component: CK29Demo, frames: CK29_FRAMES, thumb: Math.round(5.5 * 30)},
  {id: 'CK30-FlowList', code: 'CK30', name: '流向列表', layer: '结构层', when: '“谁 → 去了哪”，右端先剪影再揭晓', refs: 'V14', component: CK30Demo, frames: CK30_FRAMES, thumb: Math.round(7.5 * 30)},
  {id: 'CK31-Quadrant', code: 'CK31', name: '象限图', layer: '结构层', when: '几种做法放进两条轴，推近到要讲的那一个', refs: 'V17', component: CK31Demo, frames: CK31_FRAMES, thumb: Math.round(5.5 * 30)},
  {id: 'CK32-SpeakerBar', code: 'CK32', name: '说话人字幕条', layer: '系统层', when: '对谈 / 采访：头像 + 双语字幕条，换人只换头像', refs: 'V10', component: CK32Demo, frames: CK32_FRAMES, thumb: Math.round(4 * 30)},
  {id: 'CK33-AIBadge', code: 'CK33', name: '合规角标', layer: '系统层', when: 'AI 生成画面 / 示例数据 / 模拟演示的右上角标', refs: 'V14', component: CK33Demo, frames: CK33_FRAMES, thumb: Math.round(1.5 * 30)},
  {id: 'CK34-Recap', code: 'CK34', name: '片尾回顾', layer: '系统层', when: '片尾回放关键画面 + 谢谢观看', refs: 'V05 V06 V10 V11 V21', component: CK34Demo, frames: CK34_FRAMES, thumb: Math.round(7 * 30)},
  {id: 'CK35-MediaWall', code: 'CK35', name: '媒体墙走廊', layer: '结构层', when: '“这期用到的东西”“我试过这些”：镜头穿过一墙截图，停一张亮一张，最后落到显示器', refs: 'V02 V13 · 并入 Codex F24', component: CK35Demo, frames: CK35_FRAMES, thumb: Math.round(4.9 * 30)},
  {id: 'CK36-WorksWall', code: 'CK36', name: '作品数据墙', layer: '证据层', when: '“跑出了六条过万”“这几条的数据”：一排真实封面立起来、播放数数上去；回访“每条都不一样”时卡片错开、亮出每条讲的事', refs: '《用 AI 做自媒体》2026-10-10 入库', component: CK36Demo, frames: CK36_FRAMES, thumb: Math.round(8.5 * 30)},
  {id: 'CK37-MarkLine', code: 'CK37', name: '马克笔划重点', layer: '讲述层', when: '念原稿 / 逐字稿 / 聊天记录 / 评论 / 条款 / 新闻原句时，念到哪几个字就刷哪几个字（一段 1–2 处）；行内版 MarkedText 可放进任何组件的文字里', refs: '从 CK11 DocFocus marks 抽出 · 2026-10-11 入库', component: CK37Demo, frames: CK37_FRAMES, thumb: Math.round(6.5 * 30)},
  {id: 'CK38-PromptBar', code: 'CK38', name: '输入框 / 语音条', layer: '讲述层', when: '“我只跟 AI 说了一句…”：输入框逐字打出提示词、按发送、收成一个点再放大成下一场；语音条模式波形跟着人声跳；#指令可变成标签', refs: '参考片 0:04 1:43 2:35 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK38Demo, frames: CK38_FRAMES, thumb: Math.round(1.8 * 30)},
  {id: 'CK39-StoryLine', code: 'CK39', name: '故事线穿行', layer: '结构层', when: '一站一站讲：创业故事的几个节点、跑过的几家门店、本期目录。卡片挂在一条曲线上，镜头沿线飞，推进卡片铺满全屏讲完再拉出来', refs: '参考片 0:35 1:06 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK39Demo, frames: CK39_FRAMES, thumb: Math.round(12 * 30)},
  {id: 'CK40-SketchReveal', code: 'CK40', name: '线稿描画上色', layer: '讲述层', when: '讲“当年那件事”、人物 / 门店出场：铅笔把线稿一块块描出来，再从一点晕开成彩色 / 实拍；也能一笔一笔画简笔画', refs: '参考片 0:47 1:48 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK40Demo, frames: CK40_FRAMES, thumb: Math.round(8.4 * 30)},
  {id: 'CK41-CutoutCollage', code: 'CK41', name: '剪报拼贴', layer: '讲述层', when: '人物 + 年份节点（“2018 · 单干”）、门店 + 老板：主图立起，抠像人物带橙色纸边弹入、黑底名牌，年份黄块刷出，底部时间轴节点亮', refs: '参考片 0:37 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK41Demo, frames: CK41_FRAMES, thumb: Math.round(4.5 * 30)},
  {id: 'CK42-CollectInto', code: 'CK42', name: '物件飞进容器', layer: '结构层', when: '“资料全放一个地方”“这些活全交给我们”：东西在容器上方排成弧、虚线指向容器口，讲到收进去时依次飞进去，容器每吃一件弹一下', refs: '参考片 1:14 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK42Demo, frames: CK42_FRAMES, thumb: Math.round(3.7 * 30)},
  {id: 'CK43-PileUp', code: 'CK43', name: '物件雨堆积', layer: '实操层', when: '“越堆越多”“每天这么多事”：物件从上方掉下来碰撞、滚动、堆成一堆（固定种子预算物理，逐帧确定）', refs: '参考片 1:35 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK43Demo, frames: CK43_FRAMES, thumb: Math.round(6 * 30)},
  {id: 'CK44-TitleForge', code: 'CK44', name: '字标三式', layer: '系统层', when: '片头字标、章节大标题、口号落版：blocks 黑白方块从右往左拼字 / ruler 大字收紧落定 + 刻度尺 / spacing 字距收拢去模糊', refs: '参考片 0:10 2:05 2:11 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK44Demo, frames: CK44_FRAMES, thumb: Math.round(3.5 * 30)},
  {id: 'CK45-RankRace', code: 'CK45', name: '柱状赛跑', layer: '证据层', when: '名次随时间变：门店月度单量、各渠道贡献此消彼长；期数跳动，条子变长变短、名次平滑换位，焦点项一直黄', refs: '参考片 0:19 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK45Demo, frames: CK45_FRAMES, thumb: Math.round(6 * 30)},
  {id: 'CK46-GeoRoute', code: 'CK46', name: '门店路线', layer: '证据层', when: '《主播跑门店》出发→到店：地图立起，镜头跟着车沿路线走、走过的路变蓝，到店弹落点卡，再扩出“方圆 X 公里”辐射圈（真实路线要用真实地图截图 + 真实地址描点）', refs: '参考片 0:25–0:35 · 《Agent + Remotion》参考片 2026-10-18 入库', component: CK46Demo, frames: CK46_FRAMES, thumb: Math.round(4 * 30)},
  {id: 'CK-PortraitCase', code: '竖版样片', name: '《普洗精洗投放》22 秒竖版样片', layer: '样片', when: '竖版五个专属模板合在一起用：顶部标题条 + 节奏推镜 + 胸前花字 + 上人下图 + 竖版字幕', refs: '作者 2026-10-18 定稿实拍前 22 秒', component: PortraitCaseDemo, frames: PORTRAIT_CASE_FRAMES, thumb: Math.round(4.9 * 30)},
  {id: 'CK47-PortraitCaptions', code: 'CK47', name: '竖版字幕', layer: '系统层', when: '竖版全片字幕：下三分之一，得意黑 64px、无底色、阴影 90%；一次一行、每行 ≤10 字，超了在词与词之间断开、后半句接着出，行业词 / 重点词不拆（只认最终 SRT 派生字幕）', refs: '洗车精剪样片字幕排法 · '+'竖版专属 · 2026-10-18', component: CK47Demo, frames: CK47_FRAMES, thumb: Math.round(2.6 * 30)},
  {id: 'CK48-PunchZoom', code: 'CK48', name: '节奏推镜', layer: '系统层', when: '竖版留存主节奏：重点句推近、说完拉回；ease 缓推 0.65s（1.0→1.13），snap 跳切推镜给反转和狠话；可按重点词自动生成', refs: '竖版专属 · 2026-10-18', component: CK48Demo, frames: CK48_FRAMES, thumb: Math.round(1.5 * 30)},
  {id: 'CK49-ChestPop', code: 'CK49', name: '胸前花字', layer: '讲述层', when: '判断、数字、反转那一个词：在胸前砸出大字（描边 + 回弹 + 微倾），不压脸不抢字幕，一句最多一个', refs: '竖版专属 · 2026-10-18', component: CK49Demo, frames: CK49_FRAMES, thumb: Math.round(5.1 * 30)},
  {id: 'CK49b-ChestTag', code: 'CK49', name: '胸前花字 · 小玻璃签', layer: '讲述层', when: '一个词的判断 / 概念 / 标签（投放、5公里、消费升级）：一块 ≤ 500×200 的品牌色玻璃签贴在胸前偏下，0.15 秒从虚到实，可带一个 3D 图标；换签时旧签同一帧消失；人物不上移（作者 2026-11-09 定）。要砸出来、要记住的大字仍用 CK49 胸前花字', refs: '小Lin说 M03 0:17 私募信贷、M06 0:28 消费升级、M07 1:47 性价比优势 · 逐帧 d3/C1–C3 + 频谱 · 2026-11-09 · 竖版变体', component: CK49bDemo, frames: CK49B_FRAMES, thumb: CK49B_THUMB},
  {id: 'CK50-TopTitle', code: 'CK50', name: '顶部标题条', layer: '系统层', when: '全程挂在头顶的问题 / 判断标题 + 栏目签，刷到就知道这条讲什么；平台顶栏下、脸上方，最多两行', refs: '竖版专属 · 2026-10-18', component: CK50Demo, frames: CK50_FRAMES, thumb: Math.round(3 * 30)},
  {id: 'CK51-SplitStage', code: 'CK51', name: '图不挡人 · 人物上移 / 底部托盘', layer: '系统层', when: '卡片和图不压人：2–4 秒的短卡片（手持卡、巨数、引语）用人物上移 liftShots（胸前一块 ≤500×200 的小签不上移，2026-11-09 定），卡片落下半屏；要细看的证据 / 图表 / 截图用人物上移 + 底部托盘 BottomSheet；需要明显分区（前后对照）才用带框的上人下图 SplitStage', refs: '竖版专属 · 2026-10-18', component: CK51Demo, frames: CK51_FRAMES, thumb: Math.round(5.8 * 30)},
  {id: 'CK51-Compare', code: 'CK51', name: '图不挡人 · 三种版式对比', layer: '系统层', when: '同一段手持卡 / 数据图分别用 A 上人下图、B 人物上移（liftShots）、C 底部托盘（BottomSheet）演一遍，选版式用', refs: '2026-10-19 作者同意做样片对比', component: LayoutCompareDemo, frames: LAYOUT_COMPARE_FRAMES, thumb: Math.round(9.5 * 30)},
  {id: 'CK52-CaptionFX', code: 'CK52', name: '字幕动效 · 关键句花字', layer: '系统层', when: '关键句花字（不是全片字幕）：钩子、反转、数字、结论、要记住的词、收尾 CTA——30 种版式 + 3 种强调 + 15 种情绪词（2026-10-20 加人名条 7 式 / 残影 / 聚合 / 大字归位），每种写了场合（FX_WHEN）；动效 + 音效两层配对（fxSfx：动势 + 落点，1 秒最多 2 个）；颜色字体用本工程品牌（FX_THEME，可按片子改）；第二拍 t2 对准口播说出关键词；普通字幕用 fxMuteLines 让位；5–8 秒最多一次', refs: '《字幕高级感排版》参考片 4 条 32 段 + 第二批字幕片 5 条 66 段逐段拆解（CaptionFX.refs.ts）· 只学动效 / 音效 / 场合，不学颜色字体 · 2026-10-19 · 横竖版同一文件', component: CK52Demo, frames: CK52_FRAMES, thumb: CK52_THUMB},
  {id: 'CK52b-CaptionFX-InContext', code: 'CK52', name: '字幕动效 · 实拍用法', layer: '系统层', when: '同 CK52：在真实口播里怎么用——关键句换成花字（t2 对准说到关键词的那一下），竖版人物上移、花字放胸前，普通字幕用 fxMuteLines 让位，音效 fxSfx 自动挑', refs: 'CK52 配套实拍示例 · 2026-10-19', component: CK52ContextDemo, frames: CK52_CTX_FRAMES, thumb: 62},
  {id: 'CK52c-CaptionFX-Act', code: 'CK52', name: '字幕动效 · 情绪词表演', layer: '系统层', when: '吐槽、调侃、情绪词、反转后的感叹：字自己演出词义（碰碰车撞扁、拉链咬合、撕裂、说三遍、逐字倒下……），声音是这个动作的拟声，一种动作只配一个声；综艺感强，一条片子 1–2 次', refs: '第二批第 06 条 20 组“动画 + 音效”（做了有声音的 15 种）· 2026-10-20', component: CK52ActDemo, frames: CK52_ACT_FRAMES, thumb: CK52_ACT_THUMB},
  {id: 'CK52d-PhotoNameplate', code: 'CK52', name: '字幕动效 · 人名条带照片', layer: '讲述层', when: '介绍说话的人自己、门店老板 / 技师 / 合作方，或者引用某人的话之前：胸前一块深色名牌（大名字 + 一行身份），右边一张这个人的小照片冒出上沿；0.2 秒从下往上浮进来，照片晚 0.08 秒冒出；500×176，按胸前小签规则人物不上移', refs: '小Lin说 M04 1:02、M09 5:28 · 逐帧 b2/N1 N2 fN · 2026-11-09 · 竖版变体', component: CK52dDemo, frames: CK52D_FRAMES, thumb: CK52D_THUMB},
  {id: 'VI-IconsInKit', code: 'VI', name: 'VI 图标进老模板', layer: '系统层', when: 'VI 3D 图标（kit-vi，155 个）放进老模板：object / obj 写 vi-xxx（如 vi-laptop-computer），卡片、底色、动效保持原模板（作者 2026-10-29 定：图标用 VI，卡片不改）', refs: 'public/UI/vi-3d-icons · core/vi-icons.ts 的 VI_OBJ · 2026-10-29', component: ViIconsDemo, frames: VI_ICONS_FRAMES, thumb: VI_ICONS_THUMB},
  {id: 'CK53-StageLayout', code: 'CK53', name: '人物 × 画面 主次版式', layer: '系统层', when: '口播里要给画面让位时，按“谁是主角”挑人物框位置：满屏 / 上画面下人物 / 上人物下画面 / 画面为主人物小卡 / 人物为主画面小卡 / 人物居中背景虚化（可加弧形字）/ 人物边角 + 标题大字 / 画面满屏人物右下 / 蒙版切块局部特写；框之间 0.45 秒缓动变形，人声不断；一条片子切 2–3 种，切换落在句子之间；STAGE_CAPTION_Y 给每种版式的字幕高度', refs: '参考片第二批 10（人物画面 5 种主次）/ 09（6 种分区）/ 11（7 个人物画面手法）· 只学版式和变形，不学颜色字体 · 2026-10-20 · 竖版专属', component: CK53Demo, frames: CK53_FRAMES, thumb: CK53_THUMB},
  {id: 'CK53b-CardCaption', code: 'CK53', name: '人物 × 画面 · 居中圆角卡 + 两行字幕', layer: '系统层', when: '一句话里后半句是重点（“最后记住的是 / 以后不要再来了”）：人物 0.45 秒缩成画面中间一张圆角竖卡（带 6° 斜、0.6 秒转正），卡下两行字——第一行白、第二行红色更大 0.15 秒从左往右擦出；这段普通字幕让位', refs: '竖版字幕参考 S02 8.1–9.2 · 逐帧 b2/fS2b · 2026-11-09 · 竖版变体', component: CK53bDemo, frames: CK53B_FRAMES, thumb: CK53B_THUMB},
  {id: 'CK53c-TitleFlank', code: 'CK53', name: '人物 × 画面 · 顶部标题卡 + 两侧巨字夹人', layer: '系统层', when: '开一个新话题再下一个强判断（“口碑 / 服务不好”）：头顶一张暗色标题卡 0.2 秒滑下（大标题红、小标题打字式出），再在人物两边各冲进一列金色巨字（带模糊落定）；人物不动', refs: '竖版字幕参考 S02 2.8–4.8 · 逐帧 b2/fS2a · 2026-11-09 · 竖版变体', component: CK53cDemo, frames: CK53C_FRAMES, thumb: CK53C_THUMB},
  {id: 'CK54-TagLayout', code: 'CK54', name: '词签 / 物件排法', layer: '结构层', when: '口播在列举并列的 2–4 样东西（三种服务、三样配件、三个原因）：左侧词签列 / 斜阶梯图卡 / 上卡下人 / 身上交错 / 物件横排 / 胸前托盘 / 圆图标列 / 三角式；每项跟着口播逐个出（ats），配 3D 图标（obj）或图片（img），只放名字不放解释句；每种排法配好人物位置（见文件头注释）', refs: '参考片第二批 08（8 种画中画 + 词签）/ 04（物件卡 8 种进入）/ 09（三角式、三段式）· 2026-10-20 · 竖版专属', component: CK54Demo, frames: CK54_FRAMES, thumb: CK54_THUMB},
  {id: 'CK54b-CloseupStrips', code: 'CK54', name: '词签 / 物件排法 · 局部特写条', layer: '结构层', when: '并列几样东西要看细节（普洗 / 精洗 / 投放，轮毂 / 漆面 / 玻璃）：人物 0.45 秒往下让，头顶一条条横的特写图从顶上滑下来、旧的往下挪，条右边一个大字签', refs: '竖版字幕参考 S01 8.0–9.5 · 逐帧 b2/fS1b · 2026-11-09 · 竖版变体', component: CK54bDemo, frames: CK54B_FRAMES, thumb: CK54B_THUMB},
  {id: 'CK54c-CardTrio', code: 'CK54', name: '词签 / 物件排法 · 竖卡三连', layer: '结构层', when: '并列 2–3 样东西、每样有张图（三种服务、三类车）：胸前偏下一张张竖卡从下面弹上来（带斜、略过头回落），卡头色带写名字；卡高 360，人物配 liftShots 上移', refs: '竖版字幕参考 S01 12.4–13.9 · 逐帧 b2/fS1c · 2026-11-09 · 竖版变体', component: CK54cDemo, frames: CK54C_FRAMES, thumb: CK54C_THUMB},
  {id: 'CK54d-CityStrips', code: 'CK54', name: '词签 / 物件排法 · 城市竖条', layer: '结构层', when: '并列几个地方 / 场景（门店 / 小区 / 前台，几个城市）：整屏竖着切成几条，每条一张图 + 竖排大字，新的一条 0.3 秒从右边挤进来、其他条变窄；人物 0.45 秒缩成左下小窗', refs: '竖版字幕参考 S01 0.4–1.9 · 逐帧 b2/fS1a · 2026-11-09 · 竖版变体', component: CK54dDemo, frames: CK54D_FRAMES, thumb: CK54D_THUMB},
  {id: 'CK55-StripReveal', code: 'CK55', name: '三条带点亮', layer: '结构层', when: '列举 2–4 个有画面的东西，要讲到哪个亮哪个：h 横条（一起滑进来全灰，说到哪条哪条变彩色 + 大字落下）/ v 竖条（编号 01 02 03 依次翻出，底下写名字）；画面用真实素材', refs: '参考片第二批 04（火锅 / 烧烤 / 龙虾 黑白转彩色）/ 09（三段式）· 2026-10-20 · 竖版专属', component: CK55Demo, frames: CK55_FRAMES, thumb: CK55_THUMB},
  {id: 'CK56-ChatBubbles', code: 'CK56', name: '对话气泡', layer: '讲述层', when: '复述一段对话（客户问 / 我答、评论区问答、私信重演）：头像左右交替，气泡先弹框再逐字打出，超出屏幕整列上推；真实对话要有出处，不编', refs: '参考片第二批 07 第五种 / 09 三角式 / 04 交替头像 · 2026-10-20 · 竖版专属', component: CK56Demo, frames: CK56_FRAMES, thumb: CK56_THUMB},
  {id: 'CK57-CardDeck', code: 'CK57', name: '卡片轮换（菜单式）', layer: '证据层', when: '介绍一组项目 / 套餐 / 菜单（保养套餐、门店服务）：底部一张标题卡固定，上面的图卡一张张从后面顶上来，换图同时换名字和一句说明；人物缩到右上圆框', refs: '参考片第二批 12“早餐吃什么” · 2026-10-20 · 竖版专属', component: CK57Demo, frames: CK57_FRAMES, thumb: CK57_THUMB},
  {id: 'CK58-ProductRail', code: 'CK58', name: '产品侧轨', layer: '证据层', when: '逐个介绍几样产品 / 配件（机油、滤芯、刹车片、轮胎）：产品图斜着飞进来落定，背后一行超大名字，右侧一列缩略图标出当前第几个；人物放左下圆框', refs: '参考片第二批 12“收音麦 / 云台 / 相机 / 电脑” · 2026-10-20 · 竖版专属', component: CK58Demo, frames: CK58_FRAMES, thumb: CK58_THUMB},
  {id: 'CK59-LensCallout', code: 'CK59', name: '放大镜标注', layer: '证据层', when: '指出一张图里的几个部位（刹车片磨损、轮胎纹路、漆面划痕、底盘磕碰）：圆形放大镜依次圈住部位，圈里放大 2 倍，下面写名字 + 一句说明；图要真实拍摄', refs: '参考片第二批 12 手机部位放大镜 · 2026-10-20 · 竖版专属', component: CK59Demo, frames: CK59_FRAMES, thumb: CK59_THUMB},
  {id: 'CK59b-PhotoTags', code: 'CK59', name: '放大镜标注 · 照片人物挂标签', layer: '证据层', when: '一张有人的照片（团队照、客户照、现场照）给里面的人一个个挂签：点 + 引线 + 品牌色玻璃签 0.13 秒从虚到实，签角小标晚 2 帧弹出；照片慢推，人物 0.45 秒缩成左上头像', refs: '小Lin说 M08 4:58–5:32、M05 5:18 · 逐帧 b2/P1 P2 fP · 2026-11-09 · 竖版变体', component: CK59bDemo, frames: CK59B_FRAMES, thumb: CK59B_THUMB},
  {id: 'CK80-BandStage', code: 'CK80', name: '中带素材 · 人不离场', layer: '系统层', when: '竖版 B-roll 默认版式：讲到一件事要给看得见的东西（门店实拍、施工过程、新闻画面）又不想让人消失——横素材放中间一条带、背后同一素材虚化铺满，人物缩成右上圆头像（嘴一直在动），左上章节签跨镜头常驻；人物 ↔ 中带 0.45 秒平滑过渡（中带从中线打开、人物缩成头像），带里连切 0.2 秒叠化，一句话可连切 2–4 个镜头；字幕在带下方（CK47 默认位置）', refs: '小Lin说 12 条竖版口播（M01 0:20、M07 0:14、M12 1:10…）· 逐帧 d2/B1–B3 · 2026-11-09 · 竖版专属', component: CK80Demo, frames: CK80_FRAMES, thumb: CK80_THUMB},
  {id: 'CK81-MotherMap', code: 'CK81', name: '竖向母图', layer: '结构层', when: '讲“钱 / 客 / 货怎么流”“谁欠谁”“一条链断在哪”，而且要讲好几分钟、中间插别的画面再回来：节点用通道连着、箭头一直在流；每次回来是上次的样子，只改一处（加节点、换流向、翻牌换名、贴注释签、聚焦压暗）；进出 0.45 秒过渡（淡入稍放大 / 人物放大盖过来），人物缩成头像', refs: '小Lin说·私募信贷 M03 0:36–5:49（回访 10 余次）· 逐帧 d2/G1 G2 · 2026-11-09 · 竖版专属', component: CK81Demo, frames: CK81_FRAMES, thumb: CK81_THUMB},
  {id: 'CK82-GrowTable', code: 'CK82', name: '累积对比表', layer: '证据层', when: '几种渠道 / 门店 / 方案比价格、比服务、比质保（4S 店 / 快修店 / 自己买），要隔一段回来补一行：人物缩成头像、整表斜着在后面淡进来、讲一种加一行，格子先是“？”说到哪翻哪，最关键那格亮黄 + 叮；平时缩成胸前一条只露当前行（人物配 liftShots 上移）', refs: '小Lin说·免税 M13 0:24–6:16 · 逐帧 d2/T1–T3 + 频谱 · 2026-11-09 · 竖版专属', component: CK82Demo, frames: CK82_FRAMES, thumb: CK82_THUMB},
  {id: 'CK83-SlotCard', code: 'CK83', name: '竖排清单卡', layer: '讲述层', when: '“三大关键”“开店三个坑”“选机油看三点”——一个要讲很久、中间会岔出去的清单：空卡落下、槽每 2 帧掉一个，讲到哪个翻哪个（好的金底、坑红底）；人物说话时缩成胸前左边一列小签；回到卡时（人物 0.45 秒缩成头像）下一个先亮、卡带一点 3D 斜，人物头像压在卡右上角', refs: '小Lin说 M05“三大关键”、M08“核心问题”、M10“为什么开源” · 逐帧 d2/S1–S3 + 频谱 · 2026-11-09 · 竖版专属', component: CK83Demo, frames: CK83_FRAMES, thumb: CK83_THUMB},
  {id: 'CK84-FloatCard', code: 'CK84', name: '3D 浮卡', layer: '证据层', when: '营业额 / 单量走势、价格对比、后台截图、检测报告——拿出证据并让观众看清一个数：人物 0.45 秒缩成远角圆头像，浅色卡斜放在暗底上（进来 0.3 秒转斜），图表先出空坐标轴、柱子从左到右长出来（或折线从左往右画），点亮一个数：浅色横带 + 大数字滚出来 + 叮；批注签竖线指过去；换状态 0.5 秒平滑转到另一个角度 / 正放缩小（头像跟着卡角滑，点亮一起淡掉；作者 11-09 看样片要求不硬切），卡掉出画面退场。柱子 ≤ 6 根，字都是得意黑 64 以上', refs: '小Lin说 M04 0:06–0:18 / 2:20、M06 2:19、M09 0:43、M12 0:06 · 逐帧 d3/F1–F5 + 频谱 · 2026-11-09 · 竖版专属', component: CK84Demo, frames: CK84_FRAMES, thumb: CK84_THUMB},
  {id: 'CK86-CrowdGather', code: 'CK86', name: '人群汇聚', layer: '结构层', when: '“一个人 / 一家店 ↔ 一大群人”（5 公里里的人、老客户、会员、口碑）：人物 0.45 秒缩成中间的圆头像，上下两片小人头像轻轻漂；两侧挂标签 + 数字（可滚）；光束从人群射进来（in）或从中间射出去（out），光束上一个词；tint 把人群从中间往外染红（坏口碑）/ 染金（会员）', refs: '小Lin说 M08 1:31–1:43、3:39 · 逐帧 b2/G1 G2 fG + 频谱 · 2026-11-09 · 竖版专属', component: CK86Demo, frames: CK86_FRAMES, thumb: CK86_THUMB},
  {id: 'CK87-YearRuler', code: 'CK87', name: '竖向年份尺', layer: '系统层', when: '讲一段经历 / 发展史（门店几年、“本来 / 最后 / 以后”）：配 CK80 中带，左边一根竖尺，当前格变大变黄，指针 0.35 秒滑过去；每挪一格一声轻点击', refs: '小Lin说 M07 0:50–0:56 · 逐帧 b2/Y1 fY · 2026-11-09 · 竖版专属', component: CK87Demo, frames: CK87_FRAMES, thumb: CK87_THUMB},
  {id: 'CK88-StageShift', code: 'CK88', name: '人物框变形', layer: '系统层', when: '整段口播里人物框跟着内容换：讲话以圆为主（头顶左右小圆、左中 / 右中大圆、正中大圆嵌在圆环人群里），讲重点、要看清表情变上半屏大卡片或推近；只在出现新内容时换，0.3 秒到位轻弹（snap）或 0.45 秒顺滑（glide），到位后 6 秒慢推 2.5%；框和内容都在字幕带以上、避开右侧按钮。autoStage(beats) 按内容在哪自动排框，stageFree(形状) 给出内容能放的区域', refs: '2026-11-09 作者给的三条参考片：Eva 风格合集、MotionGit 产品宣传、.motion 开源发布（逐帧：圆角卡缩成圆约 6 帧）· 竖版专属，横版另有一份', component: CK88Demo, frames: CK88_FRAMES, thumb: CK88_THUMB},
  {id: 'CK89-Showdown', code: 'CK89', name: '对决场景 · 砍刀对机关枪', layer: '讲述层', when: '口播里出现“旧办法打不过新办法”的比喻（大刀对机枪、冷兵器对热兵器、手工对机器、降维打击）：不摆词签，把比喻演出来——人物缩成上面一条矮卡片，下面左边戴斗笠的人举着大砍刀冲过去，右边系头巾的人端机关枪进来一梭子打过去，冲的人中弹倒地、斗笠飞了、砍刀转着飞出去插在地上；两块名牌写的是“谁”（还没用X / 用上X），武器不写字；每发枪声对一下火光；分 under / over 两层放，砍刀飞起来压到人物卡片下沿', refs: '原创 · 作者 2026-11-12 看 codex-machine-gun v1：“大砍刀 / 机关枪词签不形象，以后动画要有画面感” · 竖版专属', component: CK89Demo, frames: CK89_FRAMES, thumb: CK89_THUMB},
  {id: 'CK97-RundownGrid', code: 'CK97', name: '盘点母图（目录网格）', layer: '结构层', when: '“这期 / 这个月盘点 N 个…”“第 X 个”“一共 N 个，3 个管…剩下的管…”：截图从四周歪着飞进来 0.7 秒排成网格、标题落下；口播点到哪个那格亮边、其余压暗；进入某项时那格 0.45 秒放大成主图（其余虚掉），下面接 CK14b 名牌或证据；讲完退回网格、下一格亮（母图回访）；片尾回到网格，说到哪个就在那格盖一个词。不露脸片整条靠它串；真人片人物 0.45 秒缩成右上（或左上）圆头像，不放右下。2–9 格，图按原比例放进格子不裁，字都是得意黑 64 以上', refs: '竖版不露脸参考片 v1 / v2 / v4 GitHub 涨星榜、v3 11 月 AI 大事 · 逐帧 v1_gridzoom / v1_recap / v3_endwall · 2026-11-29 · 竖版专属（CK90–96 横版已占，从 CK97 起）', component: CK97Demo, frames: CK97_FRAMES, thumb: CK97_THUMB},
  {id: 'CK14b-RankPlate', code: 'CK14', name: '排行榜 · 名次名牌', layer: '证据层', when: '“第 X 名是…一周涨了…”“第 X 个工具 / 门店 / 案例”——榜单、盘点里每一项第一次出场：“No.1 第一名”小签弹出，名字从左往右写出来带下划线，数字滚到位（叮），最后刷出一条高亮短签；主图在上（配 CK97 时由母图放大得到，不配时自己传 img）。真人片不传图，人物上移（rankShots 默认 lift）。数字要真实有出处', refs: '竖版不露脸参考片 v1 / v2 / v4（每项出场都用，共 29 次）· 逐帧 v1_gridzoom 8.6–9.9 · 2026-11-29 · 竖版专属', component: CK14bDemo, frames: CK14B_FRAMES, thumb: CK14B_THUMB},
  {id: 'CK38b-CommentBox', code: 'CK38', name: '输入框 · 评论区', layer: '讲述层', when: '片尾真实互动：“评论区告诉我”“评论区扣 / 打 X”——评论框滑上来，逐字打出关键词，发送键亮、点下去，评论带头像出现，面板头换成大字“评论区扣 X”（关键词用重点色）。真人片人物上移（commentShots）。产品和 CTA 没定前不加领资料、私信之类的承诺', refs: '竖版不露脸参考片 4 条片尾 · 逐帧 v1_cta 205–210 · 作者 2026-10-02 用过“评论区：打skill” · 2026-11-29 · 竖版专属', component: CK38bDemo, frames: CK38B_FRAMES, thumb: CK38B_THUMB},
  {id: 'CK08b-StatStack', code: 'CK08', name: '巨数 · 数字卡叠', layer: '讲述层', when: '一口气说 2–4 个数（“昨天投放 12 单 / 平时自然流 7 到 9 单”“948 个 → 65.8% → 35 个”“发行价 / 募资 / 估值”）：一张数字卡落下、数字滚到位；下一张从下面进来，前面的往上挪、缩成一行变暗，左边细线串起来；可带百分比条；最后一张可换亮底。≤ 2 张人物上移，3–4 张人物缩成右上圆头像（statShots）。数字只写真实、查得到的', refs: '竖版不露脸参考片 v3（4 次）、v4（2 次）· 逐帧 v3_statstack 196–208、v4_bars 154–159 · 2026-11-29 · 竖版专属', component: CK08bDemo, frames: CK08B_FRAMES, thumb: CK08B_THUMB},
  {id: 'CK05b-StampLayer', code: 'CK05', name: '手持卡 · 通用盖章', layer: '讲述层', when: '下判断、贴标签、吐槽（“一看就是 AI 做的”“这种话就是 AI 腔”“不到一周就破发”“手动剪辑 ×0”“全是不好的口碑”）：先在那句下面划一道红线，章从 2 倍大砸下来歪着落定，冲击圈 + 轻抖；能叠在任何画面上（卡片、截图、图表、母图格子），连盖用 stampCascade（只首尾出重声）。一条片子 1–2 次', refs: '竖版不露脸参考片 v1 / v2 / v3 / v4（7 次）· 逐帧 v1_stamp 151.0–151.6、v2_stamps 111.7–112.3、v3_chart 236–237 · 2026-11-29 · 竖版专属', component: CK05bDemo, frames: CK05B_FRAMES, thumb: CK05B_THUMB},
  {id: 'CK98-EventChevrons', code: 'CK98', name: '事件时间线卡', layer: '结构层', when: '一段有起伏的经过（“本来 / 最后 / 回去”“开业 → 出事 → 翻身”“2018 单干 → 半年做到… → 一周决定…”）：先竖着摆出 2–3 个空的箭头槽，口播讲到哪段就落下哪一格（上沿日期签 + 一句话），好事金、坏事红、转折青，前面的格子稍压暗。比 CK87 年份尺多了起伏和好坏颜色。人物 0.45 秒缩成右上（或左上）圆头像（chevronShots）。左右留 90、格间 70、都在 y 1250 以上', refs: '竖版不露脸参考片 v3《11 月 AI 大事》4:14–4:22 · 逐帧 v3_timeline 253–262 · 2026-12-01 · 竖版专属', component: CK98Demo, frames: CK98_FRAMES, thumb: CK98_THUMB},
  {id: 'CK83b-HeadlineStack', code: 'CK83', name: '竖排清单卡 · 编号标题堆叠 + 配图', layer: '讲述层', when: '“三个变化”“三连发”“开店三个坑”，每一条都有一张图（实拍、截图）：先一句大字（“11 月最明显的 3 个变化”）缩走，“01 …”落在上面、下面一张配图；讲下一条时接在下面，前面的缩小、编号变成空心灰字，配图跟着换。2–4 条。人物缩成右上（或左上）圆头像（headShots）', refs: '竖版不露脸参考片 v3《11 月 AI 大事》0:03–0:09、0:30–0:37、1:37–1:49（4 次）· 逐帧 v3_heads 2.5–10.3 · 2026-12-01 · 竖版专属', component: CK83bDemo, frames: CK83B_FRAMES, thumb: CK83B_THUMB},
  {id: 'CK06c-VersusNumber', code: 'CK06', name: '两侧对照 · 上下对比巨数', layer: '讲述层', when: '两个数一比就有结论（“砍到上一代三分之一”“以前一条外包 ¥X，现在 ¥Y”“A 号最高 2.0W，B 号最高 5.4W”）：上卡出数，中间 VS 圆标弹出，下卡的数滚上来、数完换亮底，下面可压一句结论。竖版左右分屏太挤，所以上下放。人物缩成右上（或左上）圆头像（versusShots）。数字只写真实、查得到的', refs: '竖版不露脸参考片 v3《11 月 AI 大事》0:23–0:29 · 2026-12-01 · 竖版专属', component: CK06cDemo, frames: CK06C_FRAMES, thumb: CK06C_THUMB},
];
