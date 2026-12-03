import {staticFile} from 'remotion';

export const colors = {
  cream: '#FFF8EF',
  ink: '#141414',
  red: '#E11916',
  yellow: '#FFC533',
  teal: '#1D7F78',
  white: '#FFFEF9',
  muted: '#7A7166',
  khaki: '#B99A72',
  lightKhaki: '#E7D6BF',
  // macOS 窗口三点 + 暗色标题条（成品页窗口 chrome 用，2026-10-25 CH07 并排页入库）
  winBg: '#2A2A2A',
  winR: '#FF5F57',
  winY: '#FEBC2E',
  winG: '#28C840',
};

let fontPromise: Promise<void> | null = null;

export const loadFonts = () => {
  if (fontPromise) return fontPromise;
  const style = document.createElement('style');
  style.textContent = `
    @font-face{font-family:KitSans;src:url('${staticFile('brand/fonts/NotoSansSC-VF.ttf')}') format('truetype');font-weight:100 900;font-display:block;}
    /* 需要另行下载的字体，放进 public/brand/fonts/ 后去掉注释：@font-face{font-family:KitDisplay;src:url('${staticFile('brand/fonts/优设标题黑.ttf')}') format('truetype');font-weight:400;font-display:block;} */
    /* 需要另行下载的字体，放进 public/brand/fonts/ 后去掉注释：@font-face{font-family:KitCaption;src:url('${staticFile('brand/fonts/AlibabaPuHuiTi-SemiBold.woff2')}') format('woff2');font-weight:600;font-display:block;} */
    @font-face{font-family:KitSmiley;src:url('${staticFile('brand/fonts/SmileySans-Oblique.woff2')}') format('woff2');font-weight:400;font-display:block;}
    /* 需要另行下载的字体，放进 public/brand/fonts/ 后去掉注释：@font-face{font-family:KitCaptionHeavy;src:url('${staticFile('brand/fonts/AlibabaPuHuiTi-Heavy.woff2')}') format('woff2');font-weight:900;font-display:block;} */
    /* 需要另行下载的字体，放进 public/brand/fonts/ 后去掉注释：@font-face{font-family:KitHighlight;src:url('${staticFile('brand/fonts/AlimamaShuHeiTi-Bold.woff2')}') format('woff2');font-weight:700;font-display:block;} */
  `;
  document.head.appendChild(style);
  fontPromise = Promise.all([
    document.fonts.load('900 48px KitSans', '作者').catch(() => []),
    document.fonts.load('400 96px KitDisplay', '提示词身份经历语气案例').catch(() => []),
    document.fonts.load('600 48px KitCaption', '字幕测试柔和阴影').catch(() => []),
    document.fonts.load('900 64px KitCaptionHeavy', '字幕动效关键句花字测试').catch(() => []),
    document.fonts.load('400 64px KitSmiley', '字幕动效关键句花字测试').catch(() => []),
    document.fonts.load('700 96px KitHighlight', '章节总结重点文字').catch(() => []),
  ]).then(() => undefined);
  return fontPromise;
};

export const font = 'KitSans, "Microsoft YaHei", sans-serif';
export const captionFont = 'KitCaption, KitSans, "Microsoft YaHei", sans-serif';
/** 阿里巴巴普惠体 Heavy：CK52 关键句花字 / 字幕动效（2026-10-20 作者：优设标题黑不适合字幕，试普惠体） */
/** 得意黑：CK52 花字 / 字幕动效默认字体（2026-10-20 作者定，横竖统一） */
export const smileyFont = 'KitSmiley, KitCaption, KitSans, "Microsoft YaHei", sans-serif';
export const captionHeavyFont = 'KitCaptionHeavy, KitCaption, KitSans, "Microsoft YaHei", sans-serif';
export const highlightFont = 'KitHighlight, KitSans, "Microsoft YaHei", sans-serif';
export const displayFont = 'KitDisplay, KitHighlight, KitSans, "Microsoft YaHei", sans-serif';
export const titleGradient = 'linear-gradient(180deg, #FFFDF4 0%, #FFF3C8 42%, #FFE087 78%, #FFC533 100%)';
export const avatarRingGradient = 'linear-gradient(135deg, rgba(183,15,12,.7) 0%, rgba(225,25,22,.7) 52%, rgba(242,74,29,.7) 72%, rgba(255,197,51,.7) 100%)';
export const monoFont = 'Consolas, "JetBrains Mono", "Courier New", monospace'; // 时间码、编号、路径（动效语法 2）
