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
// 竖版专属（2026-10-18）
export * from './system/PortraitCaptions';
export * from './system/PunchZoom';
export * from './talk/ChestPop';
export * from './system/TopTitle';
export * from './system/SplitStage';
// 竖版参考片“小Lin说”吸收（2026-11-09，竖版专属）
export * from './system/BandStage';
export * from './structure/MotherMap';
export * from './evidence/GrowTable';
export * from './talk/SlotCard';
export * from './talk/ChestTag';
export * from './evidence/FloatCard';
export * from './structure/CrowdGather';
export * from './system/YearRuler';
export * from './structure/DotField';
export * from './evidence/PhotoTags';
export * from './talk/PhotoNameplate';
export * from './system/CardStage';
export * from './talk/StripSets';
// 画面比喻场景（2026-11-12，竖版专属）
export * from './talk/Showdown';
// 自动取景和空位（2026-11-12 第 0 期）
export * from './system/slots';
// 片表（2026-11-13 第 1 期）：读 film.json 直接出片
export * from './sheet/SheetFilm';
export {checkSheet, makeTimeline, describeContracts} from './sheet/core';
// 竖版不露脸参考片 4 条吸收（2026-11-29，竖版专属；CK90–96 横版已占，盘点母图从 CK97 起）
export * from './structure/RundownGrid';
export * from './evidence/RankPlate';
export * from './talk/CommentBox';
export * from './talk/StatStack';
export * from './talk/StampLayer';
// 竖版不露脸参考片 P2 三项（2026-12-01，竖版专属）
export * from './structure/EventChevrons';
export * from './talk/HeadlineStack';
export * from './talk/VersusNumber';
