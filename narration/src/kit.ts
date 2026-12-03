// 动效库只在横版工程维护（landscape/src/claude-kit），这里引用、不复制。
// 片子和引擎只从这个文件取库里的东西；要新模板去横版工程入库（按那边的版本管理规范登记）。
export {C, F} from '../../landscape/src/claude-kit/core/tokens';
export {E, SPR, clamp01, mix, prog, rgba, springAt, useSec} from '../../landscape/src/claude-kit/core/time';
export {beatGrid, onBeat} from '../../landscape/src/claude-kit/core/beat';
export {KitThemeProvider, useKitTheme} from '../../landscape/src/claude-kit/core/kitTheme';
export type {KitThemeName} from '../../landscape/src/claude-kit/core/kitTheme';
export {Captions, useBrandFonts} from '../../landscape/src/claude-kit/core/captions';
export type {Line} from '../../landscape/src/claude-kit/core/captions';
export {SfxTrack} from '../../landscape/src/claude-kit/core/sfx';
export type {SfxHit} from '../../landscape/src/claude-kit/core/sfx';
export {Icon, MetalCard, fitSize, textUnits, tight} from '../../landscape/src/claude-kit/core/materials';
export {ExStage, Flash, MediaFill, roll, useEx} from '../../landscape/src/claude-kit/explainer/ex';
export type {Ex} from '../../landscape/src/claude-kit/explainer/ex';
export {BlurSwap, blurSwapSfx} from '../../landscape/src/claude-kit/explainer/BlurSwap';
export type {SwapScene} from '../../landscape/src/claude-kit/explainer/BlurSwap';
export {SlotDock, slotDockSfx} from '../../landscape/src/claude-kit/explainer/SlotDock';
