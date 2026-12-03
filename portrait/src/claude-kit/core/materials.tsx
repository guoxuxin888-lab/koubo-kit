// 质感：暗色玻璃卡、纸面卡、胶囊签、双语标题、金属数字、扫光、线性图标。
import React from 'react';
import {Img, staticFile} from 'remotion';
import {VI_OBJ} from './vi-icons';
import {C, F, R} from './tokens';
import {clamp01, rgba} from './time';

const NOISE = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`,
)}")`;

export const noiseLayer = (opacity = 0.08): React.CSSProperties => ({
  position: 'absolute',
  inset: 0,
  backgroundImage: NOISE,
  opacity,
  mixBlendMode: 'overlay',
  pointerEvents: 'none',
  borderRadius: 'inherit',
});

type Box = {w?: number | string; h?: number | string; radius?: number; pad?: number | string; style?: React.CSSProperties; children?: React.ReactNode};

/** 暗色玻璃卡。glow 0..1 控制聚焦发光；over = 压在视频上（带背景模糊）。 */
export const Glass: React.FC<Box & {accent?: string; glow?: number; over?: boolean; edge?: boolean}> = ({
  w,
  h,
  radius = R.card,
  pad = 28,
  accent = C.yellow,
  glow = 0,
  over = false,
  edge = true,
  style,
  children,
}) => {
  const g = clamp01(glow);
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        padding: pad,
        boxSizing: 'border-box',
        borderRadius: radius,
        background: over
          ? 'linear-gradient(155deg, rgba(40,36,32,0.70) 0%, rgba(18,16,14,0.74) 100%)'
          : 'linear-gradient(155deg, rgba(50,45,40,0.96) 0%, rgba(26,23,20,0.97) 52%, rgba(17,15,13,0.98) 100%)',
        backdropFilter: over ? 'blur(16px) saturate(1.15)' : undefined,
        border: `1.5px solid ${g > 0.01 ? rgba(accent, 0.35 + 0.55 * g) : C.line}`,
        boxShadow: [
          '0 28px 70px rgba(0,0,0,0.42)',
          'inset 0 1px 0 rgba(255,255,255,0.10)',
          g > 0.01 ? `0 0 ${46 * g}px ${rgba(accent, 0.42 * g)}` : '',
        ]
          .filter(Boolean)
          .join(', '),
        color: C.cream,
        overflow: 'hidden',
        ...style,
      }}
    >
      {edge ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${rgba(accent, 0.0)}, ${rgba(accent, 0.25 + 0.75 * g)} 30%, ${rgba(accent, 0.0)} 90%)`,
          }}
        />
      ) : null}
      <div style={noiseLayer(0.07)} />
      <div style={{position: 'relative', height: '100%'}}>{children}</div>
    </div>
  );
};

/** 纸面卡：文档、图表、表格的底。 */
export const Paper: React.FC<Box & {tone?: 'white' | 'cream'}> = ({w, h, radius = 16, pad = 36, tone = 'white', style, children}) => (
  <div
    style={{
      position: 'relative',
      width: w,
      height: h,
      padding: pad,
      boxSizing: 'border-box',
      borderRadius: radius,
      background: tone === 'white' ? 'linear-gradient(180deg, #FFFFFF 0%, #F8F4EC 100%)' : `linear-gradient(180deg, ${C.cream} 0%, ${C.paper} 100%)`,
      boxShadow: '0 34px 80px rgba(0,0,0,0.48), 0 2px 6px rgba(0,0,0,0.18)',
      color: C.ink,
      overflow: 'hidden',
      ...style,
    }}
  >
    <div style={noiseLayer(0.12)} />
    <div style={{position: 'relative', height: '100%'}}>{children}</div>
  </div>
);

export const Chip: React.FC<{
  children: React.ReactNode;
  bg?: string;
  color?: string;
  size?: number;
  border?: string;
  style?: React.CSSProperties;
}> = ({children, bg = C.yellow, color = C.ink, size = 22, border, style}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: size * 0.35,
      padding: `${size * 0.32}px ${size * 0.75}px`,
      borderRadius: R.chip,
      background: bg,
      color,
      border,
      fontFamily: F.body,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 1.1,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </span>
);

/** 中文大字 + 英文小字。中文用优设标题黑，英文字距拉开。 */
export const Bi: React.FC<{
  zh: React.ReactNode;
  en?: string;
  size?: number;
  color?: string;
  enColor?: string;
  align?: 'left' | 'center' | 'right';
  gap?: number;
  style?: React.CSSProperties;
}> = ({zh, en, size = 56, color = C.cream, enColor, align = 'left', gap, style}) => (
  <div style={{textAlign: align, ...style}}>
    <div style={{fontFamily: F.display, fontSize: size, lineHeight: 1.08, color, letterSpacing: size > 80 ? 2 : 1, whiteSpace: 'pre-line'}}>{typeof zh === "string" ? tight(zh) : zh}</div>
    {en ? (
      <div
        style={{
          marginTop: gap ?? size * 0.16,
          fontFamily: F.body,
          fontWeight: 600,
          fontSize: Math.max(13, size * 0.24),
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: enColor ?? rgba(C.cream, 0.55),
        }}
      >
        {en}
      </div>
    ) : null}
  </div>
);

/** 金属金字（巨数用）。tone: gold / cream / red */
export const metal = (tone: 'gold' | 'cream' | 'red' = 'gold'): React.CSSProperties => ({
  backgroundImage:
    tone === 'gold'
      ? 'linear-gradient(178deg, #FFF8DF 0%, #FFE59A 34%, #E9AE33 58%, #FFE7A6 78%, #C98A1C 100%)'
      : tone === 'red'
        ? 'linear-gradient(178deg, #FFD3C9 0%, #FF6A4D 40%, #E11916 62%, #FF8E73 82%, #A80E0B 100%)'
        : 'linear-gradient(178deg, #FFFFFF 0%, #FFF8EF 45%, #D9CBB8 70%, #FFFDF7 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.45))',
});

/** 扫光：p 从 0 到 1 时，一道斜光从左扫到右。放在 overflow:hidden 的卡片里。 */
export const Sheen: React.FC<{p: number; color?: string; width?: number}> = ({p, color = 'rgba(255,255,255,0.22)', width = 160}) =>
  p <= 0 || p >= 1 ? null : (
    <div
      style={{
        position: 'absolute',
        top: '-20%',
        bottom: '-20%',
        left: `${-30 + p * 160}%`,
        width,
        transform: 'skewX(-18deg)',
        background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        pointerEvents: 'none',
      }}
    />
  );

/** 编号徽章 */
export const Num: React.FC<{n: number | string; size?: number; bg?: string; color?: string; style?: React.CSSProperties}> = ({
  n,
  size = 44,
  bg = C.red,
  color = C.cream,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: bg,
      color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: F.display,
      fontSize: size * 0.58,
      flex: 'none',
      ...style,
    }}
  >
    {n}
  </div>
);

// 线性图标（24 网格）。只画通用符号，不仿制任何品牌标志。
const PATHS: Record<string, string> = {
  check: 'M5 12.5l4.2 4.2L19 7',
  cross: 'M6 6l12 12M18 6L6 18',
  question: 'M9.2 9a3 3 0 1 1 4.6 2.5c-1.1.7-1.8 1.4-1.8 2.7M12 18h.01',
  arrow: 'M4 12h15M13 6l6 6-6 6',
  down: 'M12 4v15M6 13l6 6 6-6',
  up: 'M12 20V5M6 11l6-6 6 6',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4.5v15l12-7.5z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5',
  chat: 'M4 5h16v11H9l-5 4z',
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  spark: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
  warn: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  ban: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.6 5.6l12.8 12.8',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  pen: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  loop: 'M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4',
  cursor: 'M5 3l13 7-6 1.6L9.5 18z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  megaphone: 'M3 10v4h3l8 5V5l-8 5zM6 14l1.5 5h2.5l-1.4-5M17.5 9a4 4 0 0 1 0 6M20 6.5a8 8 0 0 1 0 11',
};

export type IconName = keyof typeof PATHS;

export const Icon: React.FC<{name: IconName | string; size?: number; color?: string; stroke?: number; fill?: boolean; style?: React.CSSProperties}> = ({
  name,
  size = 28,
  color = C.cream,
  stroke = 2.2,
  fill = false,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{flex: 'none', ...style}}>
    <path
      d={PATHS[name] ?? PATHS.spark}
      fill={fill ? color : 'none'}
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** 优设标题黑的空格很宽：标题里的空格一律换成细空格。 */
export const tight = (s: string) => s.replace(/ +/g, ' ');

/** 估算一行字的宽度（单位：字号）。中文 ≈1，英文数字 ≈0.62。 */
export const textUnits = (s: string) =>
  Math.max(
    ...s.split('\n').map((line) => Array.from(line).reduce((a, ch) => a + (/[\u0000-ÿ ]/.test(ch) ? (/\s| /.test(ch) ? 0.22 : 0.62) : 1.04), 0)),
  );

/** 让标题在 avail 宽度内放得下的字号。 */
export const fitSize = (s: string, avail: number, max: number, min = 28) => Math.max(min, Math.min(max, Math.floor(avail / Math.max(1, textUnits(tight(s))))));

// ── 写实物件 + 金属卡（2026-10-09 并入：对比中 Codex 版靠这两样赢了 6 组）──

/** 汽后写实物件（2026-10-19 即梦生成，public/claude-kit/objects-auto，2048 透明、底部基线 1792，和 AI 物件同规格）。已并入 OBJ，模板的 object 参数直接写名字。 */
export const OBJ_AUTO = {
  washGun: 'claude-kit/objects-auto/png/A01-pressure-washer-gun.png', // A01 高压洗车水枪
  foamCannon: 'claude-kit/objects-auto/png/A02-foam-cannon.png', // A02 泡沫喷壶
  shampooJug: 'claude-kit/objects-auto/png/A03-wash-shampoo-jug.png', // A03 洗车液桶
  towels: 'claude-kit/objects-auto/png/A04-microfiber-towels.png', // A04 擦车巾
  washMitt: 'claude-kit/objects-auto/png/A05-wash-mitt-sponge.png', // A05 洗车手套和海绵
  wheelBrushes: 'claude-kit/objects-auto/png/A06-wheel-brushes.png', // A06 轮毂刷和轮胎刷
  vacuum: 'claude-kit/objects-auto/png/A07-vacuum-nozzle.png', // A07 吸尘器吸头和软管
  coatingKit: 'claude-kit/objects-auto/png/A08-ceramic-coating-kit.png', // A08 镀晶套装
  polisher: 'claude-kit/objects-auto/png/A09-polisher.png', // A09 抛光机
  washerFluid: 'claude-kit/objects-auto/png/A10-washer-fluid.png', // A10 玻璃水
  interiorBrushes: 'claude-kit/objects-auto/png/A11-interior-brushes.png', // A11 内饰清洁刷组
  detailCart: 'claude-kit/objects-auto/png/A12-detailing-cart.png', // A12 洗车工具推车
  oilJug: 'claude-kit/objects-auto/png/B01-engine-oil-jug.png', // B01 机油桶
  oilFilter: 'claude-kit/objects-auto/png/B02-oil-filter.png', // B02 机油滤芯
  airFilter: 'claude-kit/objects-auto/png/B03-air-filter.png', // B03 空气滤芯
  brakePads: 'claude-kit/objects-auto/png/B04-brake-pads.png', // B04 刹车片
  tire: 'claude-kit/objects-auto/png/B05-tire.png', // B05 轮胎
  wheel: 'claude-kit/objects-auto/png/B06-wheel-tire.png', // B06 轮毂和轮胎
  torqueWrench: 'claude-kit/objects-auto/png/B07-torque-wrench-set.png', // B07 扭力扳手和套筒
  floorJack: 'claude-kit/objects-auto/png/B08-floor-jack.png', // B08 卧式千斤顶
  obdScanner: 'claude-kit/objects-auto/png/B09-obd-scanner.png', // B09 诊断仪
  wipers: 'claude-kit/objects-auto/png/B10-wiper-blades.png', // B10 雨刷片
  battery: 'claude-kit/objects-auto/png/B11-car-battery.png', // B11 蓄电池
  sparkPlugs: 'claude-kit/objects-auto/png/B12-spark-plugs.png', // B12 火花塞
  intakeClipboard: 'claude-kit/objects-auto/png/C01-intake-clipboard.png', // C01 接车单夹板
  workOrders: 'claude-kit/objects-auto/png/C02-work-orders.png', // C02 派工单
  carKey: 'claude-kit/objects-auto/png/C03-car-key.png', // C03 车钥匙和号码牌
  memberCards: 'claude-kit/objects-auto/png/C04-member-cards.png', // C04 会员卡
  coupons: 'claude-kit/objects-auto/png/C05-wash-coupons.png', // C05 洗车券
  receipt: 'claude-kit/objects-auto/png/C06-receipt.png', // C06 收银小票
  megaphone: 'claude-kit/objects-auto/png/C07-megaphone.png', // C07 扩音喇叭
  carModel: 'claude-kit/objects-auto/png/C08-car-model.png', // C08 小轿车模型
  lightbox: 'claude-kit/objects-auto/png/C09-shop-lightbox.png', // C09 空白门店灯箱
  appointmentBook: 'claude-kit/objects-auto/png/C10-appointment-book.png', // C10 预约登记本
  intakeTablet: 'claude-kit/objects-auto/png/C11-intake-tablet.png', // C11 接车平板
  reviewPlaque: 'claude-kit/objects-auto/png/C12-review-plaque.png', // C12 好评牌
  filmRoll: 'claude-kit/objects-auto/png/F01-window-film-roll.png', // F01 窗膜卷
  filmTools: 'claude-kit/objects-auto/png/F02-film-tools.png', // F02 贴膜刮板和热风枪
  dashcam: 'claude-kit/objects-auto/png/F03-dash-camera.png', // F03 行车记录仪
  fragrance: 'claude-kit/objects-auto/png/F04-car-fragrance.png', // F04 车载香氛
  minorService: 'claude-kit/objects-auto/png/G01-minor-service-kit.png', // G01 小保养套装
  majorService: 'claude-kit/objects-auto/png/G02-major-service-parts.png', // G02 大保养配件组合
  cabinFilter: 'claude-kit/objects-auto/png/G03-cabin-filter.png', // G03 空调滤芯
  brakeFluid: 'claude-kit/objects-auto/png/G04-brake-fluid.png', // G04 刹车油
  coolant: 'claude-kit/objects-auto/png/G05-coolant-jug.png', // G05 防冻液
  drainPan: 'claude-kit/objects-auto/png/G06-oil-drain-pan.png', // G06 接油盆
  pos: 'claude-kit/objects-auto/png/H01-pos-terminal.png', // H01 收银POS机
  scheduleBoard: 'claude-kit/objects-auto/png/H02-schedule-board.png', // H02 排班白板
  dailyReport: 'claude-kit/objects-auto/png/H03-daily-report.png', // H03 营业日报表夹板
  ledger: 'claude-kit/objects-auto/png/H04-ledger-calculator.png', // H04 账本和计算器
} as const;

/** 3D 图标 93 个（2026-10-19 即梦生成，作者选 3D 立体风格；2048 透明、居中）：洗车门店 I、保养 J、维修发动机 K、贴膜改装 L、美容养生 Y。已并入 OBJ：手持卡 / 揭晓卡的 object 写 icXxx；不是证据，不用挂 AI 角标。 */
export const ICON_AUTO = {
  // I 洗车门店
  icBasicWash: 'claude-kit/objects-auto/icons/png/I01-basic-wash.png', // I01 普洗
  icDetailWash: 'claude-kit/objects-auto/icons/png/I02-detail-wash.png', // I02 精洗
  icSprayGun: 'claude-kit/objects-auto/icons/png/I03-spray-gun.png', // I03 高压水枪
  icFoam: 'claude-kit/objects-auto/icons/png/I04-foam-car.png', // I04 泡沫
  icTowel: 'claude-kit/objects-auto/icons/png/I05-towel-wipe.png', // I05 擦车
  icVacuum: 'claude-kit/objects-auto/icons/png/I06-vacuum.png', // I06 吸尘
  icWheel: 'claude-kit/objects-auto/icons/png/I07-wheel.png', // I07 轮毂
  icGlass: 'claude-kit/objects-auto/icons/png/I08-glass.png', // I08 玻璃
  icCoating: 'claude-kit/objects-auto/icons/png/I09-coating.png', // I09 镀晶
  icInterior: 'claude-kit/objects-auto/icons/png/I10-interior.png', // I10 内饰
  icPolish: 'claude-kit/objects-auto/icons/png/I11-polish.png', // I11 打蜡抛光
  icBooking: 'claude-kit/objects-auto/icons/png/I12-booking.png', // I12 预约
  icFast: 'claude-kit/objects-auto/icons/png/I13-fast.png', // I13 快
  icMemberCard: 'claude-kit/objects-auto/icons/png/I14-member-card.png', // I14 会员卡
  icCoupon: 'claude-kit/objects-auto/icons/png/I15-coupon.png', // I15 洗车券
  icReview: 'claude-kit/objects-auto/icons/png/I16-review.png', // I16 好评
  icShop: 'claude-kit/objects-auto/icons/png/I17-shop.png', // I17 门店
  icHandover: 'claude-kit/objects-auto/icons/png/I18-handover.png', // I18 交车
  icReturn: 'claude-kit/objects-auto/icons/png/I19-return.png', // I19 回头客
  icMegaphone: 'claude-kit/objects-auto/icons/png/I20-megaphone.png', // I20 喇叭
  icNearby: 'claude-kit/objects-auto/icons/png/I21-nearby.png', // I21 附近
  icBlowDry: 'claude-kit/objects-auto/icons/png/I22-blow-dry.png', // I22 吹干
  icTireShine: 'claude-kit/objects-auto/icons/png/I23-tire-shine.png', // I23 轮胎上光
  icWax: 'claude-kit/objects-auto/icons/png/I24-wax.png', // I24 打蜡
  icSanitize: 'claude-kit/objects-auto/icons/png/I25-sanitize.png', // I25 除味消毒
  icScratch: 'claude-kit/objects-auto/icons/png/I26-scratch-repair.png', // I26 漆面修复
  icTunnelWash: 'claude-kit/objects-auto/icons/png/I27-tunnel-wash.png', // I27 洗车机
  icQueue: 'claude-kit/objects-auto/icons/png/I28-queue.png', // I28 排队
  icLounge: 'claude-kit/objects-auto/icons/png/I29-lounge.png', // I29 休息区
  icParking: 'claude-kit/objects-auto/icons/png/I30-parking.png', // I30 停车位
  icRain: 'claude-kit/objects-auto/icons/png/I31-rain.png', // I31 雨天
  icPriceList: 'claude-kit/objects-auto/icons/png/I32-price-list.png', // I32 报价单
  icGift: 'claude-kit/objects-auto/icons/png/I33-gift.png', // I33 赠品
  icTopUp: 'claude-kit/objects-auto/icons/png/I34-top-up.png', // I34 储值
  icStaff: 'claude-kit/objects-auto/icons/png/I35-staff.png', // I35 员工
  icServiceCall: 'claude-kit/objects-auto/icons/png/I36-service-call.png', // I36 客服
  icFilming: 'claude-kit/objects-auto/icons/png/I37-filming.png', // I37 拍视频
  // J 保养
  icEngineOil: 'claude-kit/objects-auto/icons/png/J01-engine-oil.png', // J01 机油
  icOilFilter: 'claude-kit/objects-auto/icons/png/J02-oil-filter.png', // J02 机滤
  icAirFilter: 'claude-kit/objects-auto/icons/png/J03-air-filter.png', // J03 空滤
  icCabinFilter: 'claude-kit/objects-auto/icons/png/J04-cabin-filter.png', // J04 空调滤芯
  icSparkPlug: 'claude-kit/objects-auto/icons/png/J05-spark-plug.png', // J05 火花塞
  icBrakePads: 'claude-kit/objects-auto/icons/png/J06-brake-pads.png', // J06 刹车片
  icBrakeFluid: 'claude-kit/objects-auto/icons/png/J07-brake-fluid.png', // J07 刹车油
  icCoolant: 'claude-kit/objects-auto/icons/png/J08-coolant.png', // J08 防冻液
  icBattery: 'claude-kit/objects-auto/icons/png/J09-battery.png', // J09 电瓶
  icTires: 'claude-kit/objects-auto/icons/png/J10-tires.png', // J10 轮胎
  icWipers: 'claude-kit/objects-auto/icons/png/J11-wipers.png', // J11 雨刷
  icServicePack: 'claude-kit/objects-auto/icons/png/J12-service-package.png', // J12 保养套餐
  // K 维修 · 发动机 · 烧机油
  icEngine: 'claude-kit/objects-auto/icons/png/K01-engine.png', // K01 发动机
  icGearbox: 'claude-kit/objects-auto/icons/png/K02-gearbox.png', // K02 变速箱
  icLift: 'claude-kit/objects-auto/icons/png/K03-lift.png', // K03 举升机
  icRepair: 'claude-kit/objects-auto/icons/png/K04-repair.png', // K04 维修
  icDiagnosis: 'claude-kit/objects-auto/icons/png/K05-diagnosis.png', // K05 检测
  icCheckEngine: 'claude-kit/objects-auto/icons/png/K06-check-engine.png', // K06 故障灯
  icOilBurning: 'claude-kit/objects-auto/icons/png/K07-oil-burning.png', // K07 烧机油
  icCarbon: 'claude-kit/objects-auto/icons/png/K08-carbon.png', // K08 积碳
  icDipstick: 'claude-kit/objects-auto/icons/png/K09-dipstick.png', // K09 机油尺
  icOilLeak: 'claude-kit/objects-auto/icons/png/K10-oil-leak.png', // K10 漏油
  icNoise: 'claude-kit/objects-auto/icons/png/K11-noise.png', // K11 异响
  icOverheat: 'claude-kit/objects-auto/icons/png/K12-overheat.png', // K12 水温高
  icAc: 'claude-kit/objects-auto/icons/png/K13-ac.png', // K13 空调不凉
  icAlignment: 'claude-kit/objects-auto/icons/png/K14-alignment.png', // K14 四轮定位
  // L 贴膜 · 改装
  icWindowFilm: 'claude-kit/objects-auto/icons/png/L01-window-film.png', // L01 窗膜
  icPpf: 'claude-kit/objects-auto/icons/png/L02-ppf.png', // L02 隐形车衣
  icWrap: 'claude-kit/objects-auto/icons/png/L03-wrap.png', // L03 改色膜
  icHeatFilm: 'claude-kit/objects-auto/icons/png/L04-heat-film.png', // L04 前挡隔热
  icSqueegee: 'claude-kit/objects-auto/icons/png/L05-squeegee.png', // L05 刮板
  icHeatGun: 'claude-kit/objects-auto/icons/png/L06-heat-gun.png', // L06 热风枪
  icDashcam: 'claude-kit/objects-auto/icons/png/L07-dashcam.png', // L07 行车记录仪
  icFragrance: 'claude-kit/objects-auto/icons/png/L08-fragrance.png', // L08 车载香氛
  icFloorMats: 'claude-kit/objects-auto/icons/png/L09-floor-mats.png', // L09 脚垫
  icAmbientLight: 'claude-kit/objects-auto/icons/png/L10-ambient-light.png', // L10 氛围灯
  // Y 美容 · 养生
  icMoxa: 'claude-kit/objects-auto/icons/png/Y01-moxibustion.png', // Y01 艾灸
  icCupping: 'claude-kit/objects-auto/icons/png/Y02-cupping.png', // Y02 拔罐
  icMassage: 'claude-kit/objects-auto/icons/png/Y03-massage.png', // Y03 推拿按摩
  icHeadSpa: 'claude-kit/objects-auto/icons/png/Y04-head-spa.png', // Y04 头疗
  icMakeup: 'claude-kit/objects-auto/icons/png/Y05-makeup.png', // Y05 化妆
  icLipstick: 'claude-kit/objects-auto/icons/png/Y06-lipstick.png', // Y06 口红
  icNails: 'claude-kit/objects-auto/icons/png/Y07-nails.png', // Y07 美甲
  icFaceMask: 'claude-kit/objects-auto/icons/png/Y08-face-mask.png', // Y08 面膜
  icEssentialOil: 'claude-kit/objects-auto/icons/png/Y09-essential-oil.png', // Y09 精油
  icFootSpa: 'claude-kit/objects-auto/icons/png/Y10-foot-spa.png', // Y10 足疗
  icGuaSha: 'claude-kit/objects-auto/icons/png/Y11-gua-sha.png', // Y11 刮痧
  icLashes: 'claude-kit/objects-auto/icons/png/Y12-lashes.png', // Y12 美睫
  icHair: 'claude-kit/objects-auto/icons/png/Y13-hair.png', // Y13 美发
  icAroma: 'claude-kit/objects-auto/icons/png/Y14-aroma.png', // Y14 香薰
  icSauna: 'claude-kit/objects-auto/icons/png/Y15-sauna.png', // Y15 汗蒸
  icHerbs: 'claude-kit/objects-auto/icons/png/Y16-herbs.png', // Y16 草本
  icHealthTea: 'claude-kit/objects-auto/icons/png/Y17-tea.png', // Y17 养生茶
  icNeck: 'claude-kit/objects-auto/icons/png/Y18-neck.png', // Y18 肩颈
  icSpaStones: 'claude-kit/objects-auto/icons/png/Y19-spa-stones.png', // Y19 SPA
  icSkinCheck: 'claude-kit/objects-auto/icons/png/Y20-skin-check.png', // Y20 皮肤检测
} as const;

/** 汽后竖版场景底图（9:16，1440×2560，AI 生成：用在成片里要挂 CK33「AI 生成画面」角标，不当真实门店证据）。 */
export const SCENE_AUTO = {
  washBay: 'claude-kit/objects-auto/scenes/D01-wash-bay.jpg', // D01 洗车工位
  detailHands: 'claude-kit/objects-auto/scenes/D02-detail-hands.jpg', // D02 精洗特写
  shopFront: 'claude-kit/objects-auto/scenes/D03-shop-front.jpg', // D03 门店门头
  intakeArea: 'claude-kit/objects-auto/scenes/D04-intake-area.jpg', // D04 接车区
  lounge: 'claude-kit/objects-auto/scenes/D05-lounge.jpg', // D05 客户休息区
  workshop: 'claude-kit/objects-auto/scenes/D06-workshop-lift.jpg', // D06 维修车间
  shopNight: 'claude-kit/objects-auto/scenes/D07-shop-night.jpg', // D07 夜晚门店
  neighborhood: 'claude-kit/objects-auto/scenes/D08-neighborhood.jpg', // D08 街区俯瞰
  tintInstall: 'claude-kit/objects-auto/scenes/D09-tint-install.jpg', // D09 贴膜施工
  dashcamView: 'claude-kit/objects-auto/scenes/D10-dashcam-view.jpg', // D10 车内记录仪
  ventFragrance: 'claude-kit/objects-auto/scenes/D11-vent-fragrance.jpg', // D11 出风口香氛
  oilChange: 'claude-kit/objects-auto/scenes/D12-oil-change.jpg', // D12 小保养施工
  partsDisplay: 'claude-kit/objects-auto/scenes/D13-parts-display.jpg', // D13 大保养配件摆盘
  morningMeeting: 'claude-kit/objects-auto/scenes/D14-morning-meeting.jpg', // D14 门店早会
  managerDesk: 'claude-kit/objects-auto/scenes/D15-manager-desk.jpg', // D15 店长办公桌
  reception: 'claude-kit/objects-auto/scenes/D16-reception-counter.jpg', // D16 前台收银
  storeroom: 'claude-kit/objects-auto/scenes/D17-parts-storeroom.jpg', // D17 配件仓库
  paintBeads: 'claude-kit/objects-auto/scenes/E01-paint-beads.jpg', // E01 车漆水珠
  washFoam: 'claude-kit/objects-auto/scenes/E02-wash-foam.jpg', // E02 洗车泡沫
} as const;
export type SceneName = keyof typeof SCENE_AUTO;

/** 写实透明物件（public/claude-kit/objects，来自 UI/realistic-ai-objects，即梦生成）。 */
export const OBJ = {
  task: 'claude-kit/objects/01-task-clipboard.png',
  manual: 'claude-kit/objects/02-skill-manual.png',
  files: 'claude-kit/objects/03-knowledge-files.png',
  toolbox: 'claude-kit/objects/04-skill-toolbox.png',
  review: 'claude-kit/objects/05-review-manuscript.png',
  laptop: 'claude-kit/objects/06-laptop.png',
  monitor: 'claude-kit/objects/07-monitor.png',
  ssd: 'claude-kit/objects/08-portable-ssd.png',
  brain: 'claude-kit/objects/09-brain-model.png',
  robot: 'claude-kit/objects/10-robot-arm.png',
  gpu: 'claude-kit/objects/11-gpu.png',
  server: 'claude-kit/objects/12-server-rack.png',
  bill: 'claude-kit/objects/13-calculator-bill.png',
  tokens: 'claude-kit/objects/14-counting-tokens.png',
  stopwatch: 'claude-kit/objects/15-stopwatch.png',
  mic: 'claude-kit/objects/16-microphone.png',
  camera: 'claude-kit/objects/17-camera.png',
  clapper: 'claude-kit/objects/18-clapperboard.png',
  headphones: 'claude-kit/objects/19-headphones.png',
  phone: 'claude-kit/objects/20-smartphone.png',
  router: 'claude-kit/objects/21-router.png',
  serviceRobot: 'claude-kit/objects/daily-20261012-service-robot.png',
  networkConnector: 'claude-kit/objects/daily-20261012-network-connector.png',
  usbConnector: 'claude-kit/objects/daily-20261012-usb-connector.png',
  ...OBJ_AUTO,
  ...ICON_AUTO,
  ...VI_OBJ, // VI 3D 图标（2026-10-29），键名 vi-xxx
} as const;
export type ObjName = keyof typeof OBJ;

/** 物件图：silhouette = 剪影（未揭晓），否则带落地阴影。 */
/** maxW：宽物件（相机、耳机）按宽度封顶，等比缩小，不往两侧溢出压字 */
export const ObjImg: React.FC<{name: ObjName; h: number; maxW?: number; silhouette?: number; style?: React.CSSProperties}> = ({name, h, maxW, silhouette = 0, style}) => (
  <Img
    src={staticFile(OBJ[name])}
    style={{
      ...(maxW ? {maxHeight: h, maxWidth: maxW, height: 'auto'} : {height: h}),
      width: 'auto',
      display: 'block',
      filter:
        silhouette > 0.01
          ? `brightness(${1 - silhouette}) contrast(${1 + silhouette}) drop-shadow(0 10px 18px rgba(0,0,0,0.5))`
          : 'drop-shadow(0 18px 22px rgba(0,0,0,0.55)) drop-shadow(0 4px 6px rgba(0,0,0,0.35))',
      opacity: 1 - 0.45 * silhouette,
      ...style,
    }}
  />
);

/** 金属卡：暗枪灰拉丝底 + 内描边 + 角饰；active 0→1 时整张卡变金色（讲到哪张哪张亮）。 */
export const MetalCard: React.FC<{
  w: number | string;
  h: number | string;
  active?: number;
  radius?: number;
  pad?: number | string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({w, h, active = 0, radius = 18, pad = 0, style, children}) => {
  const a = clamp01(active);
  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        borderRadius: radius,
        overflow: 'hidden',
        boxSizing: 'border-box',
        boxShadow: `0 26px 50px rgba(0,0,0,0.55), 0 2px 0 rgba(255,255,255,0.12) inset, 0 -2px 0 rgba(0,0,0,0.5) inset${a > 0.01 ? `, 0 0 ${50 * a}px ${rgba(C.yellow, 0.45 * a)}` : ''}`,
        ...style,
      }}
    >
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, #6A655E 0%, #3A3631 38%, #24211E 70%, #34302B 100%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(165deg, #FFF0B0 0%, #FFD24A 30%, #E8A923 62%, #F8CF55 100%)', opacity: a}} />
      <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 3px)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 90% 60% at 30% 0%, rgba(255,255,255,0.22), transparent 60%)'}} />
      <div style={{position: 'absolute', inset: 9, borderRadius: Math.max(4, radius - 8), border: `1.5px solid ${a > 0.5 ? 'rgba(90,60,0,0.35)' : 'rgba(255,255,255,0.16)'}`}} />
      {[
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].map(([x, y], i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            [x ? 'right' : 'left']: 5,
            [y ? 'bottom' : 'top']: 5,
            width: 14,
            height: 14,
            borderStyle: 'solid',
            borderColor: a > 0.5 ? 'rgba(90,60,0,0.55)' : 'rgba(255,255,255,0.4)',
            borderWidth: `${y ? 0 : 2}px ${x ? 2 : 0}px ${y ? 2 : 0}px ${x ? 0 : 2}px`,
          }}
        />
      ))}
      <div style={noiseLayer(0.1)} />
      <div style={{position: 'relative', width: '100%', height: '100%', padding: pad, boxSizing: 'border-box'}}>{children}</div>
    </div>
  );
};
