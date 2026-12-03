// 片表类型。projects/<slug>/sheet.json 里时间写台词锚点（"L3"、"L3.end"、"L16+0.6"），build 时换成秒。
// 场景里的组件拿到的时间已经换成“本幕开始 = 0 秒”。

export type Side = {
  at: number;
  kicker: string;
  zh: string;
  /** 竖版换行写法（用 \n） */
  zhV?: string;
  sub?: {at: number; zh: string};
};

export type Check = {at: number; zh: string};

export type Panel = {id: string; from: number} & (
  | {kind: 'gather'; items: {at: number; zh: string; img?: string}[]}
  | {kind: 'prompt'; kicker: string; attach: {at: number; img: string; zh: string}[]; paste?: {at: number; zh: string}; typeAt: number; text: string; sendAt: number}
  | {kind: 'review'; images: {at: number; src: string}[]; checks: Check[]}
  /** 自动排的通用一步：这一步说的几句话逐句点亮，有配图就放图 */
  | {kind: 'points'; img?: string; items: Check[]}
  | {kind: 'phone'; hero: string; list: string[]; shrinkAt: number; checks: Check[]}
);

/** 镜头推移关键帧（本幕秒，2026-12-02）：x / y = 画面里对准哪一块（0 = 左 / 上边，1 = 右 / 下边），z = 放大倍数（1 = 刚好铺满框）。
 *  相邻两帧之间整段缓动推过去；要先停再动就写两帧一样的。 */
export type Pan = {at: number; x: number; y: number; z?: number}[];

/** 竖版高框（2026-12-02）：proof / reel 的竖版画面框默认 16:9；tall = 用满内容区（y 300 / 有标题 450 起，到 1250 减去下面的名字条），
 *  竖的海报、易拉宝、截图不用缩成小条。横版不受影响。fit：contain 时空白处垫一层虚化的同图。 */
type Framed = {tall?: boolean; fit?: 'cover' | 'contain'; pan?: Pan};

export type Scene = {from: number; /** 垫底图（会虚化压暗） */ bed?: string; bedDim?: number} & (
  | {type: 'title'; kicker?: string; lines: {at: number; zh: string; zhV?: string; accent?: boolean}[]}
  /** images 里可以是 .mp4（静音播放，建议用小尺寸代理） */
  | {type: 'wall'; images: string[]; count?: {at: number; value: number; unit: string; label: string}; stamps?: Check[]}
  | {type: 'numbers'; items: {at: number; prefix?: string; value: number; unit: string; label: string}[]}
  | {type: 'versus'; title?: string; left: Side; right: Side}
  | {type: 'slots'; title: string; slots: {id: string; zh: string; sub?: string}[]; drops: number[]; note?: Check; dockAt: number; active: {at: number; id: string}[]; panels: Panel[]}
  | {type: 'flow'; title?: string; nodes: {at: number; zh: string; sub?: string}[]}
  /** 证据画面：作者做过的真东西（录屏 / 成片片段 / 图），上面一行原话 */
  | ({type: 'proof'; media: string; title?: {at: number; zh: string}; source?: string} & Framed)
  /** 一串点名的画面：说到哪个名字就换到哪段（比如“暗金物证、红黑舞台……”），左下角挂名字。
   *  每段可带 fit / pan；skip = 视频从第几秒放（默认 1.5，画风图鉴片头偏暗） */
  | {type: 'reel'; title?: {at: number; zh: string}; items: ({at: number; media: string; zh: string; skip?: number} & Omit<Framed, 'tall'>)[]; source?: string; tall?: boolean}
  /** 金属卡关键词（2026-12-02 作者：不用 3D 图标、只放关键词）：每句一张卡按口播擦出；neg = “没有 / 不会 / 不用”，红线划掉 + 红叉；
   *  accent = 这一屏要记住的那个，变金；near = “距离 X 不远了”：小金属卡沿刻度尺逼近 X。icon 是旧片表留下的，不再画 */
  | {type: 'icon'; items: {at: number; zh: string; icon?: string; neg?: boolean; accent?: boolean}[]; near?: {at: number; target: string; /** 走到 X 用几秒，默认 1.5 */ dur?: number}}
  | {type: 'cta'; typeAt: number; text: string; sendAt: number; big: {at: number; zh: string; sub?: string}}
);

export type Sheet = {
  slug: string;
  title: string;
  account: string;
  theme?: 'dark' | 'light';
  voice: {src: string; gain: number};
  /** volume：[秒, 音量] 关键帧 */
  music?: {src: string; trim?: number; volume: [number, number][]};
  /** 成片秒数 */
  end: number;
  scenes: Scene[];
};
