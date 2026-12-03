// Claude 版动效库 · 统一入口
//   import {Presenter, Chapter, HoldCard, LayerStack, ...} from '../claude-kit';
export * from './core';
// 系统层
export * from './system/Chapter';
export * from './system/StepRail';
// 讲述层
export * from './talk/HoldCard';
export * from './talk/FlankCompare';
export * from './talk/MysterySlots';
export * from './talk/BigNumber';
export * from './talk/RollCall';
export * from './talk/GlitchBeat';
export * from './talk/MarkLine';
// 证据层
export * from './evidence/DocFocus';
export * from './evidence/WorksWall';
export * from './evidence/TiltTable';
export * from './evidence/ChartCard';
export * from './evidence/RankBoard';
// 结构层
export * from './structure/LayerStack';
export * from './structure/FlowChain';
export * from './structure/Flywheel';
export * from './structure/CardMatrix';
export * from './structure/UnitGrid';
// 实操层 / 插入层
export * from './practice/ScreenFocus';
export * from './practice/PaperStack';
export * from './insert/PauseInsert';
// 第二批（2026-10-09 补拆后新增）
export * from './talk/QuoteCard';
export * from './talk/SideWords';
export * from './talk/ToggleBar';
export * from './evidence/SourceCard';
export * from './evidence/DeviceFrame';
export * from './evidence/RingGauge';
export * from './structure/ColumnMatrix';
export * from './structure/FlowList';
export * from './structure/Quadrant';
export * from './system/SpeakerBar';
export * from './system/AIBadge';
export * from './system/Recap';
// 并入 Codex 长处（2026-10-09）
export * from './system/StepDeck';
export * from './evidence/DeviceShow';
export * from './structure/MediaWall';
// 《Agent + Remotion》参考片入库（2026-10-18）
export * from './talk/PromptBar';
export * from './structure/StoryLine';
export * from './talk/SketchReveal';
export * from './talk/CutoutCollage';
export * from './structure/CollectInto';
export * from './practice/PileUp';
export * from './system/TitleForge';
export * from './evidence/RankRace';
export * from './evidence/GeoRoute';
// 《什么道理都懂》入库（2026-10-31）
export * from './talk/GlowFigure';
export * from './talk/GhostStepOver';
export * from './system/BlurBlock';
export * from './talk/BookDive';
export * from './talk/PageDrop';
export * from './evidence/SplitStat';
// 《齐白石三幅画》入库（2026-11-01）
export * from './structure/InkRibbon';
export * from './structure/PullReveal';
export * from './evidence/ScreenFold';
export * from './talk/FloodShore';
export * from './system/SealSignature';
export * from './system/StepNav';
export * from './evidence/FieldDecode';
export * from './talk/ChoiceCards';
export * from './evidence/CapacityBar';
export * from './evidence/ThresholdAxis';
export * from './evidence/ErrorTruth';
export * from './system/Checklist';
export * from './structure/BeatShowcase';
export * from './structure/WorksWall3D';
