// 片表内核（2026-11-13，第 1 期）：一条片 = 一张 JSON 片表，不写 React、不写秒、不填坐标。
// 这个文件不 import 任何东西：浏览器里渲染器用它，命令行里 koubo 也直接用 node 跑它（校验、出时间表）。
//
// 片表长这样（films/<片子>/film.json）：
//   {"schema": "koubo.sheet/1", "music": {"file": "music.wav", "bpm": 104},
//    "captions": {"keep": ["Codex"], "highlight": ["机关枪"]},
//    "blocks": [ {"type": "talk", "shape": "card"},
//                {"type": "scene", "scene": "showdown", "from": "2", "left": "还没用Codex", "right": "用上Codex", "cues": {"charge": "3:大砍刀", "reveal": "3:机关枪"}},
//                {"type": "proof", "from": "6", "items": [{"at": "6", "clip": "proof/q01.mp4", "tag": "设计图"}]} ],
//    "fx": [ {"layout": "flipSwap", "line": 24, "toLine": 25, "from": "不及格", "to": "80分"} ]}
//
// 时间一律写“锚点”，程序换成秒并对到音乐半拍上：
//   "5"        第 5 行字幕开始          "5$"      第 5 行结束
//   "3:大砍刀"  第 3 行里说到“大砍刀”     "大砍刀"   全片只出现一次的词（出现多次会报错，让你写行号）
//   后面可加 +0.3 / -0.25（秒），再加 ! = 对整拍（重点动作），~ = 不对拍
// 画面上的字必须取自字幕原话（可以省字，不能添字）：程序查，不靠自觉。

export type Cap = {from: number; to: number; text: string};
export type Finding = {level: 'error' | 'warn'; id: string; where: string; msg: string; fix?: string};

// ── 锚点 ──
export type Anchor = string | number;
const chars = (s: string) => Array.from(s);
const norm = (s: string) => s.replace(/[\s，。！？、；：,.!?;:…—“”"']/g, '');

export const makeTimeline = (caps: Cap[], bpm: number) => {
  const beat = 60 / (bpm > 0 ? bpm : 104);
  const snap = (sec: number, div: number, maxShift = 0.15) => {
    const unit = beat / div;
    const s = Math.round(sec / unit) * unit;
    return Math.abs(s - sec) <= maxShift + 1e-6 ? +s.toFixed(4) : +sec.toFixed(4);
  };
  const wordIn = (n: number, word: string): number | null => {
    const l = caps[n - 1];
    if (!l) return null;
    const cs = chars(l.text);
    const i = cs.findIndex((_, k) => cs.slice(k).join('').startsWith(word));
    return i < 0 ? null : l.from + (i / cs.length) * (l.to - l.from);
  };
  /** 锚点 → 秒。出错返回 {error}，不抛 */
  const at = (a: Anchor): {t: number; line: number} | {error: string} => {
    if (typeof a === 'number') return {error: `时间要写锚点（如 "5" 或 "3:大砍刀"），不要直接写秒 ${a}`};
    const m = /^(.*?)([+-]\d+(?:\.\d+)?)?([!~])?$/.exec(String(a).trim());
    if (!m || !m[1]) return {error: `锚点看不懂：“${a}”`};
    const [, body, off, flag] = m;
    let raw: number;
    let line: number;
    const lm = /^(\d+)(\$)?$/.exec(body) ?? /^(\d+):(.+)$/.exec(body);
    if (lm && lm[2] !== undefined && lm[2] !== '$') {
      line = Number(lm[1]);
      if (!caps[line - 1]) return {error: `“${a}”：没有第 ${line} 行字幕（一共 ${caps.length} 行）`};
      const w = wordIn(line, lm[2]);
      if (w === null) return {error: `“${a}”：第 ${line} 行没有“${lm[2]}”，这一行是：${caps[line - 1].text}`};
      raw = w;
    } else if (lm) {
      line = Number(lm[1]);
      if (!caps[line - 1]) return {error: `“${a}”：没有第 ${line} 行字幕（一共 ${caps.length} 行）`};
      raw = lm[2] === '$' ? caps[line - 1].to : caps[line - 1].from;
    } else {
      const hits = caps.map((_, i) => i + 1).filter((n) => wordIn(n, body) !== null);
      if (!hits.length) return {error: `“${a}”：字幕里找不到“${body}”`};
      if (hits.length > 1) return {error: `“${a}”：“${body}”在第 ${hits.join('、')} 行都出现了，写成 "${hits[0]}:${body}" 这样带行号`};
      line = hits[0];
      raw = wordIn(line, body) as number;
    }
    const t = raw + (off ? Number(off) : 0);
    return {t: Math.max(0, flag === '~' ? +t.toFixed(4) : snap(t, flag === '!' ? 1 : 2)), line};
  };
  return {at, beat, snap, wordIn};
};
export type Timeline = ReturnType<typeof makeTimeline>;

/** 画面上的字是不是取自原话：按顺序都能在原话里找到（可以省字，不能添字、不能换序） */
export const fromSpeech = (text: string, speech: string) => {
  const a = chars(norm(text).toLowerCase());
  const b = chars(norm(speech).toLowerCase());
  let i = 0;
  for (const c of b) if (i < a.length && c === a[i]) i++;
  return i === a.length;
};

// ── 契约：每种镜头、每种字幕动效能填什么 ──
type Field =
  | {k: 'anchor'; need?: boolean; doc: string}
  | {k: 'text'; need?: boolean; max: number; free?: boolean; /** 不只查这一段原话，全片原话里有就行（盘点母图格子上的名字，后面才讲到） */ wide?: boolean; doc: string}
  | {k: 'enum'; need?: boolean; of: string[]; doc: string}
  | {k: 'asset'; need?: boolean; doc: string}
  | {k: 'icon'; need?: boolean; doc: string}
  | {k: 'num'; need?: boolean; doc: string}
  | {k: 'texts'; need?: boolean; min: number; max: number; each: number; doc: string}
  | {k: 'items'; need?: boolean; min: number; max: number; fields: Record<string, Field>; doc: string}
  | {k: 'obj'; need?: boolean; fields: Record<string, Field>; doc: string};

const A = (doc: string, need = false): Field => ({k: 'anchor', need, doc});
const T = (doc: string, max: number, need = true): Field => ({k: 'text', need, max, doc});
/** 不查原话的小字（单位、“7–9”这种写法）：只限字数 */
const FREE = (doc: string, max: number): Field => ({k: 'text', need: false, max, free: true, doc});
const N = (doc: string, need = false): Field => ({k: 'num', need, doc});
const TONE3 = (doc: string): Field => ({k: 'enum', of: ['accent', 'red', 'teal'], doc});
/** 一个数（数字卡、上下对比用）：value 会滚，show 直接显示（“7–9”），两个写一个 */
const NUM_FIELDS = (labelDoc: string): Record<string, Field> => ({label: T(labelDoc, 8), value: N('数字（会滚上来）；数要是口播里说的'), show: FREE('不是一个数时直接显示的字，如 "7–9"', 6), unit: FREE('单位，≤ 4 个字（字幕里替代过的写法也行，如 W）', 4), decimals: N('小数位')});
/** 2026-12-01 接进片表的 7 种整屏内容镜头：人物都缩成右上小圆，内容占 y 270–1250（竖版留白），字幕动效只能放字幕位 */
export const KIT2_BLOCKS = ['rundown', 'rank', 'comment', 'stats', 'timeline', 'heads', 'versus'];
const IMG = /\.(png|jpe?g|webp)$/i;

export const TALK_SHAPES = ['card', 'full', 'push'];
export const BLOCKS: Record<string, {name: string; when: string; minSec: number; fields: Record<string, Field>}> = {
  talk: {
    name: '讲话',
    when: '人对着镜头讲，画面只有人：card 上半屏大卡片（下面能放字幕动效）、full 全屏、push 推近（重点一句）。拍屏/录屏保留完整原画：film.json 顶层写 media: {preserveSource: true}，全片仅用 talk/full；不跟脸、不漂移、不裁切、不调色，字幕照常',
    minSec: 0.8,
    fields: {shape: {k: 'enum', need: true, of: TALK_SHAPES, doc: '人物框形状'}},
  },
  proof: {
    name: '放真画面',
    when: '讲到“我做了什么 / 它能做什么”，放真实的成片片段、截图：中间一条带，人缩成右上圆头像，左上章节签写这一样的名字；layout face = 人物全屏不缩，画面放在脸上面或下面空出来的地方，不挡脸（开头用）',
    minSec: 2,
    fields: {
      layout: {k: 'enum', of: ['band', 'face'], doc: 'band（默认）= 中间一条带、人缩成右上圆头像；face = 人物全屏不缩、画面避开脸（脸上面或下面空出来的那块）'},
      items: {
        k: 'items', need: true, min: 1, max: 8, doc: '一样东西一条，跟着口播出',
        fields: {at: A('说到这一样的时刻', true), clip: {k: 'asset', need: true, doc: '视频或图片，相对 public/projects/<片子>/'}, tag: T('章节签，≤ 6 个字', 6), skip: {k: 'num', doc: '视频从第几秒开始播'}, pos: {k: 'text', max: 12, free: true, need: false, doc: '图片取哪一块，如 "50% 30%"'}},
      },
    },
  },
  list: {
    name: '并列几样',
    when: '并列 2–4 样东西（三种服务、几个原因）：左边一列词签带图标，人缩成右上圆头像',
    minSec: 2,
    fields: {items: {k: 'items', need: true, min: 2, max: 4, doc: '每样一条', fields: {at: A('说到这一样的时刻', true), text: T('名字，≤ 6 个字', 6), icon: {k: 'icon', doc: '图标 vi-xxx'}}}},
  },
  slots: {
    name: '清单卡',
    when: '“三大关键”“三个坑”这种要逐条讲的清单：一张竖卡，讲到哪条翻哪条',
    minSec: 3,
    fields: {title: T('卡片标题，≤ 6 个字', 6), items: {k: 'items', need: true, min: 2, max: 4, doc: '每条一行', fields: {at: A('讲到这一条的时刻', true), text: T('这一条，≤ 7 个字', 7)}}},
  },
  scene: {
    name: '比喻场景',
    when: '口播里是比喻、对比、故事：演出来。场景只能从库里选',
    minSec: 3.5,
    fields: {
      scene: {k: 'enum', need: true, of: ['showdown'], doc: 'showdown = 对决：旧办法打不过新办法（拿砍刀的冲过去，被端机关枪的打倒）'},
      left: T('左边是谁（用旧办法的）', 8),
      right: T('右边是谁（用新办法的）', 8),
      cues: {k: 'obj', need: true, doc: '哪个词做哪个动作', fields: {charge: A('左边亮出家伙', true), reveal: A('右边登场', true), fire: A('开打（不写 = 登场后 0.3 秒）'), stick: A('收尾那一下（不写自动）'), lit: A('右边名牌点亮（不写自动）')}},
      leftAt: A('左边名牌先当小签挂出来的时刻（不写 = 场景出现时）'),
    },
  },
  crowd: {
    name: '很多人',
    when: '“竞争 / 口碑 / 会员 / 别人都……”：人缩成中间的圆头像，周围一大群人',
    minSec: 2.5,
    fields: {
      beam: T('人群和中间之间那道光上的词', 4, false),
      tint: {k: 'obj', doc: '人群染色', fields: {at: A('染色的时刻', true), color: {k: 'enum', need: true, of: ['gold', 'red'], doc: 'gold = 别人都有了 / 好；red = 坏'}}},
      stat: {k: 'obj', doc: '左侧挂一个词', fields: {at: A('出现的时刻', true), label: T('词，≤ 4 个字', 4)}},
    },
  },
  // ── 2026-12-01 竖版不露脸参考片 8 个新模板接片表（CK97 / CK14b / CK38b / CK08b / CK98 / CK83b / CK06c；盖章 CK05b 在顶层 stamps）──
  rundown: {
    name: '盘点母图',
    when: '“这期 / 这个月盘点 N 个”“第 X 个”（CK97）：截图飞成网格，点到哪格亮哪格，enter 在镜头最后 0.45 秒把那格放大成主图——下一个镜头接名次名牌（rank，同一张图）就是无缝的；同一片里再写一个 rundown = 回到网格（items 不写就沿用上一个），片尾用 marks 在格子上盖词',
    minSec: 2.5,
    fields: {
      title: T('网格上方的标题，≤ 7 个字（不写沿用上一个）', 7, false),
      items: {k: 'items', min: 2, max: 9, doc: '格子（第一个 rundown 必填，后面的不写就沿用）', fields: {clip: {k: 'asset', need: true, doc: '图片（jpg / png），相对 public/projects/<片子>/'}, label: {k: 'text', max: 4, wide: true, doc: '格子下沿的名字，≤ 4 个字（全片原话里有就行）'}}},
      spots: {k: 'items', min: 1, max: 9, doc: '聚光：说到哪个亮哪个', fields: {at: A('说到它的时刻', true), item: N('第几格（1 起）', true)}},
      marks: {k: 'items', min: 1, max: 9, doc: '盖词（片尾总结用）', fields: {at: A('说到的时刻', true), item: N('第几格（1 起）', true), text: T('盖的词，≤ 4 个字', 4), tone: TONE3('颜色')}},
      enter: N('镜头最后放大进入第几格（1 起）'),
    },
  },
  rank: {
    name: '名次名牌',
    when: '“第 X 名是…一周涨了…”“第 X 个工具 / 门店 / 案例”出场（CK14b）：主图在上，下面名次弹出、名字写出来、数字滚到位、短签刷出。接在 rundown 的 enter 后面、clip 用同一张图时无缝',
    minSec: 2.5,
    fields: {
      rank: N('名次（1 起）', true),
      name: T('名字，≤ 8 个字', 8),
      clip: {k: 'asset', need: true, doc: '主图（jpg / png）'},
      stat: {k: 'obj', doc: '一行数字（数要是口播里说的）', fields: {label: T('数字前的小字，≤ 6 个字', 6, false), value: N('数字', true), unit: FREE('单位，≤ 3 个字', 3), decimals: N('小数位')}},
      tag: T('最后刷出的短签，≤ 10 个字', 10, false),
    },
  },
  comment: {
    name: '评论区',
    when: '片尾真实互动“评论区扣 / 打 X”（CK38b）：评论框里逐字打出关键词、点发送，评论出现后面板头换成大字。产品和 CTA 没定前不用来领资料',
    minSec: 2.5,
    fields: {
      keyword: T('评论区要扣的词，≤ 8 个字', 8),
      big: {k: 'text', max: 14, free: true, doc: '面板头的大字，{k} 换成关键词（不写 = 按原话自动拼“评论区扣 {k}”）'},
      at: A('开始打字的时刻（不写 = 镜头开始后 0.5 秒）'),
    },
  },
  stats: {
    name: '数字卡叠',
    when: '一口气说 2–4 个数（CK08b）：说到一个数落下一张卡（小标题 + 数字滚上来），前面的缩成一行，左边细线串起来，最后一张变亮',
    minSec: 2.5,
    fields: {items: {k: 'items', need: true, min: 2, max: 4, doc: '每个数一张卡', fields: {at: A('说到这个数的时刻', true), ...NUM_FIELDS('卡上的小标题，≤ 8 个字'), tone: TONE3('颜色（red 坏数）')}}},
  },
  timeline: {
    name: '时间线',
    when: '一段有起伏的经过（CK98）：先摆 2–3 个空箭头格，讲到哪段落哪格（日期 / 阶段签 + 一句话），up 好事金、down 坏事红、turn 转折青',
    minSec: 3.5,
    fields: {
      title: T('标题，≤ 8 个字', 8, false),
      items: {k: 'items', need: true, min: 2, max: 3, doc: '每段一格', fields: {at: A('讲到这一段的时刻', true), date: T('日期或阶段签，≤ 6 个字', 6), text: T('一句话，≤ 9 个字', 9), tone: {k: 'enum', of: ['up', 'down', 'turn'], doc: 'up 好事 / down 坏事 / turn 转折（默认）'}}},
    },
  },
  heads: {
    name: '编号标题',
    when: '“三个变化”“开店三个坑”且每条有一张图（CK83b）：开头一句大字缩走，“01 …”在上、图在下，下一条接在下面，讲过的缩成空心灰编号，图跟着换',
    minSec: 3.5,
    fields: {
      intro: T('开头一句大字，≤ 10 个字（不写就直接从第一条开始）', 10, false),
      items: {k: 'items', need: true, min: 2, max: 4, doc: '每条一行', fields: {at: A('讲到这一条的时刻', true), title: T('这一条，≤ 9 个字', 9), clip: {k: 'asset', need: true, doc: '这一条的图（jpg / png）'}}},
    },
  },
  versus: {
    name: '上下对比',
    when: '两个数一比就有结论（CK06c）：上卡出数，VS 弹出，下卡数字滚上来、数完变亮，下面可压一句结论',
    minSec: 3,
    fields: {
      top: {k: 'obj', need: true, doc: '先说的那个数', fields: NUM_FIELDS('小标题，≤ 8 个字')},
      bottom: {k: 'obj', need: true, doc: '后说的那个数', fields: {at: A('说到它的时刻', true), ...NUM_FIELDS('小标题，≤ 8 个字'), tone: TONE3('颜色')}},
      verdict: {k: 'obj', doc: '结论条', fields: {text: T('结论，≤ 10 个字', 10), at: A('出现的时刻（不写 = 下面那个数数完）')}},
    },
  },
};
/** 盖章（CK05b）：片表顶层 stamps，叠在当时那个镜头上，位置程序定 */
const STAMP_FIELDS: Record<string, Field> = {at: A('盖下去的时刻', true), text: T('章上的字，≤ 5 个字', 5), tone: {k: 'enum', of: ['red', 'accent', 'ink'], doc: '颜色（默认 red）'}};
/** 能盖章的镜头：比喻场景、很多人、并列几样、清单卡上的画面自己在动，不盖 */
export const STAMP_HOSTS = ['talk', 'proof', ...KIT2_BLOCKS];

const FXK = (when: string, fields: Record<string, Field>) => ({when, fields});
export const ACT_KINDS = ['droop', 'lieDown', 'shock', 'flash', 'bounce', 'idea', 'shake', 'squash', 'zipper', 'tear', 'queue', 'repeat3', 'beat', 'wave', 'sway'];
export const FX: Record<string, {when: string; fields: Record<string, Field>}> = {
  punct: FXK('疑问、反问、惊叹：标点放大', {lead: T('前半句', 8), key: T('后半句（重点）', 8), mark: {k: 'enum', need: true, of: ['？', '！'], doc: '标点'}}),
  flipSwap: FXK('A 变成 B、不是 A 是 B：逐字翻过去', {from: T('原来的词', 6), to: T('变成的词', 6)}),
  echo: FXK('数量、情绪最重的那个词：带残影落下', {lead: T('铺垫的小字', 8, false), key: T('最重的词', 7)}),
  gather: FXK('分别说了几样，最后归成一个', {words: {k: 'texts', need: true, min: 2, max: 4, each: 4, doc: '几个要素'}, key: T('归成的那个词', 7)}),
  stackCollapse: FXK('铺垫一句 + 主张一句：铺垫变淡，主张收拢砸下', {lead: T('铺垫', 12), key: T('主张', 8)}),
  block: FXK('一句话里最要命的两三个字：压色块', {text: T('前面的话', 8), key: T('压色块的字', 5), gapEm: {k: 'num', doc: '可选光学字距，字高为单位；默认0.34，负值可补偿字形空白'}}),
  typeGrow: FXK('说出数字 / 结论之前的铺垫：打字机 + 关键词长出来', {lead: T('铺垫', 10), key: T('数字 / 结论', 6)}),
  leadKey: FXK('先抛问题再亮出题眼', {lead: T('铺垫', 10), key: T('题眼', 6)}),
  keyUnder: FXK('一个大词 + 一句补充', {key: T('大词', 5), sub: T('补充', 10)}),
  cta: FXK('收尾号召：一个个落下', {words: {k: 'texts', need: true, min: 2, max: 4, each: 6, doc: '几个动作'}}),
  act: FXK('情绪词自己演出来（全片 1–2 次）', {text: T('情绪词', 6), kind: {k: 'enum', need: true, of: ACT_KINDS, doc: 'droop 泄气 / lieDown 躺平 / shock 震 / flash 亮 / bounce 跳 / idea 有想法 / shake 抖 / squash 撞扁 / zipper 拉链 / tear 撕开 / queue 跑进来 / repeat3 说三遍 / beat 敲锣 / wave 丝滑 / sway 摇摆'}}),
  // ── 2026-11-14 字幕排版系统：其余版式也开放（夹拼音、人名条要原话以外的字，不开放）──
  insert: FXK('一句话中间插一个重点：两半被挤开，重点弹出来', {left: T('前半', 5), mid: T('插进来的重点', 5), right: T('后半', 5)}),
  stagger2: FXK('前后两半错开排，中间压结论', {top: T('上半句', 8), bottom: T('下半句', 8), key: T('压在中间的结论', 6, false), keyPosition: {k: 'enum', of: ['stage', 'between'], doc: 'stage默认画布居中；between按前后句中心的中点定位，收紧长短句与关键词的距离'}}),
  zipperInsert: FXK('开场钩子：大字被劈开，小字插进中缝', {key: T('大字', 4), mid: T('插进去的小字', 6)}),
  keyThenLine: FXK('开场钩子：先亮一个关键词，再给整句', {key: T('关键词', 5), sentence: T('整句', 12)}),
  maskOver: FXK('主张：大字发光闪入，小字压中线', {key: T('大字', 5), sub: T('小字', 10)}),
  fadeBase: FXK('大字下半截淡出，小字升起压上', {key: T('大字', 5), sub: T('小字', 10)}),
  keyCaption: FXK('大字 + 下面一条深色底条打字', {key: T('大字', 5), sub: T('底条里的小字', 10)}),
  tilt3d: FXK('金句：透视倾斜 + 倒影', {key: T('大字', 5), sub: T('小字', 10)}),
  underlay: FXK('数字 / 重点做成半透明大字垫底，小字压在上面', {big: T('垫底大字', 4), top: T('压上面的小字', 8)}),
  laserOver: FXK('整句出来，中间压一个重点，激光扫过', {sentence: T('整句', 10), key: T('重点', 5)}),
  spinRecolor: FXK('逐字旋入，再把重点几个字扫成强调色', {sentence: T('整句', 10), from: {k: 'num', need: true, doc: '从第几个字开始变色（0 起）'}, to: {k: 'num', need: true, doc: '变到第几个字（不含）'}}),
  settle: FXK('大字先满宽出来，说完缩回去和铺垫组成两行', {key: T('大字', 6), lead: T('铺垫', 6), next: T('接着压上来的词', 6, false)}),
  converge: FXK('两个词从两边汇到中间，变成一个关键词', {left: T('左边的词', 4), right: T('右边的词', 4), key: T('汇成的关键词', 5)}),
  list: FXK('一个总词 + 右边一条条清单（跟着口播一条条出）', {key: T('总词', 4), items: {k: 'texts', need: true, min: 2, max: 4, each: 6, doc: '清单'}}),
  cascadeSum: FXK('几条分点阶梯排开，最后收成一个总结词', {items: {k: 'texts', need: true, min: 2, max: 4, each: 6, doc: '分点'}, sum: T('总结词', 5)}),
  vertical: FXK('大字 + 竖排旁注', {key: T('大字', 3), note: T('竖排的小字', 6)}),
  splitFly: FXK('首尾两个字从两边飞进来，中间小字缓入', {first: T('第一个字', 1), mid: T('中间', 6), last: T('最后一个字', 1)}),
  underlayPair: FXK('大字垫底，左右两个小词压上（收尾）', {big: T('垫底大字', 4), left: T('左边小词', 3), right: T('右边小词', 3)}),
};

// ── 标重点（2026-11-14 字幕排版系统）：模型只说“这一行的重点是哪几个字、这句是什么作用”，版式、拆字、位置、节奏都由程序定 ──
// 候选版式经过体检板（2026-11-14，21 种 × 大卡片 / 全屏 / 推近）筛过：settle 太小、laserOver 和原句叠在一起很乱、tilt3d 字太碎，不进自动候选（手写 fx 还能用）
export const ROLES: Record<string, {name: string; pri: number; layouts: string[]}> = {
  hook: {name: '开头钩子', pri: 10, layouts: ['keyThenLine', 'zipperInsert', 'stackCollapse']},
  question: {name: '问句', pri: 9, layouts: ['punct', 'leadKey']},
  contrast: {name: '对比 / 转折（不是 A 是 B、从 A 到 B、以前 / 现在）', pri: 9, layouts: ['flipSwap', 'block', 'insert', 'stagger2']},
  number: {name: '数字 / 价格 / 时长', pri: 8, layouts: ['typeGrow', 'echo', 'underlay', 'fadeBase']},
  emotion: {name: '情绪词', pri: 8, layouts: ['act', 'echo']},
  cta: {name: '号召（点赞 / 关注 / 评论）', pri: 8, layouts: ['cta', 'spinRecolor', 'keyUnder']},
  claim: {name: '主张 / 结论', pri: 6, layouts: ['stackCollapse', 'keyUnder', 'maskOver', 'leadKey', 'keyCaption', 'block']},
  quote: {name: '金句', pri: 5, layouts: ['keyCaption', 'spinRecolor', 'maskOver']},
  term: {name: '产品名 / 专有名词', pri: 4, layouts: ['block', 'keyUnder', 'fadeBase']},
  plain: {name: '普通的一句', pri: 3, layouts: ['keyUnder', 'leadKey', 'block']},
};
/** 靠半透明 / 底纹 / 小字压大字出效果的版式：压在人身上看不清（体检板），只在深色底上用（大卡片下面） */
export const DARK_ONLY = ['keyThenLine', 'stagger2', 'underlay', 'fadeBase', 'tilt3d', 'laserOver', 'keyUnder'];
/** 重点词落下后至少停这么久再收（重点词在句尾时，提前一点落下，不然刚出来就没了） */
export const KEY_HOLD = 0.6;
/** 重手法：带大动作和音效，两处之间至少 HEAVY_GAP 秒 */
export const HEAVY = ['punct', 'flipSwap', 'zipperInsert', 'keyThenLine', 'gather', 'cascadeSum', 'list', 'converge', 'splitFly', 'laserOver', 'spinRecolor', 'underlay', 'underlayPair', 'vertical', 'stagger2', 'tilt3d', 'cta', 'act'];
export const TYPESET = {perSec: 5, gap: 3, heavyGap: 9, sameLayout: 30, maxMarkShare: 0.66};
/** 动效收走的动画要多久（CaptionFX 默认出场 0.35 秒）：顶替字幕的排版句要在下一行开口前连出场一起收干净 */
export const FX_EXIT = 0.35;
/** 情绪词 → 演法（act 的 kind） */
export const EMOTION_KINDS: [RegExp, string][] = [
  [/躺平|摆烂|没电|累趴/, 'lieDown'],
  [/崩溃|泄气|失望|难受|完蛋|完了|越来越差|没戏|后悔/, 'droop'],
  [/震惊|吓|炸|爆|离谱|不敢想|想都不敢想/, 'shock'],
  [/绝了|厉害|牛|漂亮|惊艳|闪/, 'flash'],
  [/开心|哈哈|爽|嗨|好玩/, 'bounce'],
  [/原来|发现|想到|灵感|明白/, 'idea'],
  [/害怕|慌|紧张|抖|冷/, 'shake'],
  [/排队|跑/, 'queue'],
  [/丝滑|顺|轻轻松松|得心应手/, 'wave'],
];
export const emotionKind = (word: string) => EMOTION_KINDS.find(([re]) => re.test(word))?.[1] ?? 'flash';
export type Mark = {line: number; key: string; role?: string; from?: string; layout?: string; kind?: string; gapEm?: number; keyPosition?: 'stage' | 'between'};

/** 按版式把一行原话拆成它要的几段（重点词前面的当铺垫、后面的当补充）；拆不出来返回 null */
export const fillLayout = (layout: string, text: string, key: string, extra: {from?: string; kind?: string; question?: boolean} = {}): Record<string, unknown> | null => {
  // 去标点，但英文词之间的空格留着（Claude Code 不能变成 ClaudeCode）
  const tidy = (s: string) => s.replace(/[，。！？、；：,.!?;:…—“”"']/g, '').replace(/\s+/g, ' ').replace(/ (?=[^A-Za-z0-9])|(?<=[^A-Za-z0-9]) /g, '').trim();
  const t = tidy(text);
  const k = tidy(key);
  const i = t.indexOf(k);
  if (i < 0 || !k) return null;
  // 重点词前面太长（超过 10 个字）就没有版式放得下：从后往前在自然断点（个 / 是 / 在 / 了 / 把 / 给……后面）截 3–8 个字当铺垫
  // （第 4 期；Claude 手做 3632：“我最近正在筹备一个免费的线上公开课”只排“免费的 / 线上公开课”）。这一行字幕被排版句顶替，截掉的前半句不出现
  const cutLead = (s: string) => {
    const cs = chars(s);
    if (cs.length <= 10) return s;
    for (let j = Math.max(1, cs.length - 8); j <= cs.length - 3; j++) if (/[个是在了把给让和与跟对从到用就都还也又再要会能想]/.test(cs[j - 1]) && !/[A-Za-z0-9 ]/.test(cs[j])) return cs.slice(j).join('').trim();
    return '';
  };
  const pre = cutLead(t.slice(0, i).trim());
  // 重点词后面只剩“的 / 了 / 呢”这类虚字时不要它（“Codex的”→“Codex”），补充小字也去掉开头的“的”
  const post = t.slice(i + k.length).trim().replace(/^[的了呢吧啊吗呀]+|[的了呢吧啊吗呀]+$/g, '');
  const n = (s: string) => chars(s).length;
  const ok = (s: string, a: number, b: number) => n(s) >= a && n(s) <= b;
  // 补充小字取重点词前面那段时，去掉句尾的“的 / 了”：大字在上、小字在下时“短板 / 补齐自己的”读着别扭，“补齐自己”就顺
  const preSide = pre.replace(/[的了呢吧啊吗呀]+$/g, '');
  const side = ok(post, 2, 10) ? post : ok(preSide, 2, 10) ? preSide : null;
  const res = pickLayout();
  // 重点词后面还有话，版式里却没有：这一行字幕会少字（2026-11-16 新原片结尾“和怎么用AI去做我们的产品”排成“和怎么 / 用AI去做？”，
  // “我们的产品”没了）。前面截掉的铺垫是有意的（cutLead），后面的不能丢：放不下就不用这个版式
  if (res && post && !['cta', 'act'].includes(layout)) {
    const all = tidy(Object.values(res).filter((v) => typeof v === 'string').join(''));
    if (!all.includes(post)) return null;
  }
  return res;
  function pickLayout(): Record<string, unknown> | null {
  switch (layout) {
    case 'leadKey':
      return ok(pre, 2, 10) && ok(k, 1, 6) ? {lead: pre, key: k} : null;
    case 'keyUnder':
      // 参考 v1-3“字幕 / 不仅可以这么排”：小字压在大字下沿，比大字宽才像一条托底；比大字窄就被大字吞掉，像叠字（11-14 验收“竞争恶劣 / 情况下”）
      return ok(k, 1, 5) && side && n(side) > n(k) ? {key: k, sub: side} : null;
    case 'maskOver':
    case 'fadeBase':
    case 'keyCaption':
    case 'tilt3d':
      return ok(k, 1, 5) && side ? {key: k, sub: side} : null;
    case 'block':
      return ok(pre, 1, 8) && ok(k, 1, 5) ? {text: pre, key: k} : null;
    case 'typeGrow':
      // 铺垫和重点并排一行：铺垫太长整行放不下（体检：9 个字的铺垫 + 3 个字的重点冲到按钮区）
      return ok(pre, 2, 7) && ok(k, 1, 5) && n(pre) + n(k) <= 10 ? {lead: pre, key: k} : null;
    case 'echo':
      return ok(k, 1, 7) ? (ok(pre, 2, 8) ? {lead: pre, key: k} : {key: k}) : null;
    case 'stackCollapse': {
      const kk = ok(k + post, 1, 8) ? k + post : k;
      return ok(pre, 2, 12) && ok(kk, 1, 8) ? {lead: pre, key: kk} : null;
    }
    case 'punct': {
      if (!extra.question) return null;
      const kk = ok(k + post, 1, 8) ? k + post : k;
      return ok(pre, 1, 8) && ok(kk, 1, 8) ? {lead: pre, key: kk, mark: '？'} : null;
    }
    case 'flipSwap': {
      const f = extra.from ? norm(extra.from) : '';
      return f && ok(f, 1, 6) && ok(k, 1, 6) && t.includes(f) ? {from: f, to: k} : null;
    }
    case 'insert':
      return ok(pre, 1, 5) && ok(k, 1, 5) && ok(post, 1, 5) ? {left: pre, mid: k, right: post} : null;
    case 'stagger2':
      return ok(pre, 2, 8) && ok(post, 2, 8) && ok(k, 1, 6) ? {top: pre, bottom: post, key: k} : null;
    case 'zipperInsert':
      return ok(k, 2, 4) && side && n(side) <= 6 ? {key: k, mid: side} : null;
    case 'keyThenLine':
      return ok(k, 1, 5) && ok(t, n(k) + 2, 12) ? {key: k, sentence: t} : null;
    case 'underlay':
      return ok(k, 1, 4) && side && n(side) <= 8 ? {big: k, top: side} : null;
    case 'laserOver':
      return ok(t, n(k) + 2, 10) && ok(k, 1, 5) ? {sentence: t, key: k} : null;
    case 'spinRecolor':
      return ok(t, n(k) + 1, 10) ? {sentence: t, from: n(pre), to: n(pre) + n(k)} : null;
    case 'settle':
      return ok(k, 2, 6) && ok(pre, 2, 6) ? {key: k, lead: pre, ...(ok(post, 1, 6) ? {next: post} : {})} : null;
    case 'cta': {
      const ws = t.match(/点赞|关注|收藏|评论|转发|私信|留言|分享/g) ?? [];
      return ws.length >= 2 ? {words: [...new Set(ws)].slice(0, 4)} : null;
    }
    case 'act':
      return ok(k, 1, 6) ? {text: k, kind: extra.kind && ACT_KINDS.includes(extra.kind) ? extra.kind : emotionKind(k)} : null;
    default:
      return null;
  }
  }
};

/** 重点词的长度：汉字一个算一个，英文 / 数字按词算（每 3 个字母算一个字），“Claude Code”算 4 个、“666”算 1 个 */
export const keyLen = (s: string) => {
  const t = norm(s);
  const latin = t.match(/[A-Za-z0-9]+/g) ?? [];
  return chars(t.replace(/[A-Za-z0-9]+/g, '')).length + latin.reduce((a, w) => a + Math.ceil(w.length / 3), 0);
};

/**
 * 把模型写的重点词对回这一行的原字（2026-11-14 真模型测评：豆包、DeepSeek 都会为了“干净”删掉中间的“的 / 自己的”，
 * 写出“免费公开课”“补齐短板”“所有内容”，原句是“免费的线上公开课”“补齐自己的短板”“所有的内容”）。
 * 连着的原字（忽略空格标点、大小写）→ 原样取这一行里的那一段；不连着但按顺序都在、中间最多多出 3 个字 → 换成原句里那一段，fixed = true；
 * 对不上返回 null。返回的 key 一定是这一行原文里的一段，字幕组件能直接找到它。
 */
export const resolveKey = (text: string, key: string): {key: string; fixed: boolean} | null => {
  const raw = chars(text);
  const idx: number[] = [];
  let n = '';
  raw.forEach((c, i) => {
    if (norm(c)) {
      idx.push(i);
      n += c.toLowerCase();
    }
  });
  const k = chars(norm(key).toLowerCase());
  if (!k.length) return null;
  const nc = chars(n);
  const span = (a: number, b: number) => raw.slice(idx[a], idx[b] + 1).join('').trim();
  const at = n.indexOf(k.join(''));
  if (at >= 0) {
    const a = chars(n.slice(0, at)).length;
    return {key: span(a, a + k.length - 1), fixed: false};
  }
  let best: [number, number] | null = null;
  for (let s = 0; s < nc.length; s++) {
    if (nc[s] !== k[0]) continue;
    let j = 1;
    let e = s;
    for (let p = s + 1; p < nc.length && j < k.length; p++) if (nc[p] === k[j]) {
      j++;
      e = p;
    }
    if (j === k.length && (!best || e - s < best[1] - best[0])) best = [s, e];
  }
  if (!best || best[1] - best[0] + 1 - k.length > 3) return null;
  return {key: span(best[0], best[1]), fixed: true};
};

/** 没写 role 时按这一行的字猜 */
export const guessRole = (text: string, key: string, line: number, keep: string[] = []) => {
  const t = norm(text);
  // “怎么用 / 怎么去……”是讲做法不是问（和 koubo 导演的 RE.question 同一条，2026-11-16）
  if (/[？?]$/.test(text.trim()) || /什么|怎么(?!去|用|做|把|让|来|在|跟|和|开始)|为什么|为啥|是不是|能不能|多少|哪个|吗$|呢$/.test(t)) return 'question';
  if (/\d|[一二两三四五六七八九十百千万]+(个|倍|年|天|块|万|折|次|分)/.test(key)) return 'number';
  if (/点赞|关注|收藏|评论|私信/.test(t)) return 'cta';
  if (EMOTION_KINDS.some(([re]) => re.test(key))) return 'emotion';
  if (/不是.+是|从.+到|变成|以前|现在|而是/.test(t)) return 'contrast';
  if (keep.some((w) => norm(w) === norm(key))) return 'term';
  if (line <= 2) return 'hook';
  if (/^(就是|才是|其实|所以|一定要|直接|真的)/.test(t) || /就是|才是|一定要/.test(t)) return 'claim';
  return 'plain';
};
/** 字幕动效通用的时间字段 */
const FX_TIME: Record<string, Field> = {
  line: {k: 'num', need: true, doc: '它属于第几行字幕'},
  toLine: {k: 'num', doc: '跨到第几行（铺垫在一行、重点在下一行时）'},
  at: A('出现的时刻（不写 = 这一行开始）'),
  t2: A('重点词落下的时刻（不写 = 说到重点词时）'),
  until: A('收走的时刻（不写 = 最后一行说完前 0.35 秒）'),
  replace: {k: 'enum', of: ['yes', 'no', 'auto'], doc: '是否顶替这几行普通字幕（默认 auto：放在字幕位才顶替）'},
};

// ── 校验 + 解析成“计划”（全是秒） ──
export type Sheet = {
  schema?: string;
  title?: string;
  assets?: string;
  /** film.json 的呈现设置；独立于粗剪生成的 media.json */
  media?: {preserveSource?: boolean};
  /** 明暗主题（2026-11-23）：不写 = dark（暖黑舞台）；light = 作者 VI 亮色版（奶油舞台、墨黑字、红重点） */
  theme?: 'dark' | 'light';
  music?: {file?: string; bpm?: number; lift?: {from: Anchor; to: Anchor}[]};
  /** fxText（2026-12-02 作者定“竖版也是放关键词，不是一句话”）：不写 = key——字幕动效只放关键词，字幕照常出（不顶替）；line = 旧做法（整句排版句顶替字幕） */
  captions?: {keep?: string[]; highlight?: string[]; marks?: Mark[]; fxText?: 'key' | 'line'};
  blocks: Record<string, unknown>[];
  fx?: Record<string, unknown>[];
  big?: {at: Anchor};
  /** 盖章（2026-12-01，CK05b）：[{at: 锚点, text: ≤5 个字原话, tone?: red / accent / ink}] */
  stamps?: Record<string, unknown>[];
};
export type PlanBlock = {type: string; i: number; t0: number; t1: number; l0: number; l1: number; p: Record<string, any>};
/** auto = 由标重点自动排出来的；merge = 顶替了这一行字幕，可以连字幕那块地方一起用 */
export type PlanFx = {layout: string; i: number; at: number; t2: number; until: number; lines: number[]; replace: 'yes' | 'no' | 'auto'; p: Record<string, any>; auto?: boolean; role?: string; merge?: boolean};
/** 句内强调：line 从 0 起；at = 说到重点词的时刻 */
export type PlanMark = {line: number; key: string; at: number; role: string};
/** 推镜（2026-11-23 作者：重点内容人物要突然拉近、突然缩小、带音效）：讲话镜头里在重点词说出口那一帧推近，说完拉回 */
export type PlanPunch = {at: number; until: number; zoom: number; mode: 'snap' | 'ease'; out: 'snap' | 'ease'; line: number; turn?: boolean};
export const PUNCH = {
  /** 跳切推近的倍数（10-18 作者定 CK48 跳切 ×1.28，11-23 定约 1.3） */
  zoom: 1.3,
  /** 缓推（情绪句）的倍数 */
  ease: 1.14,
  /** 讲话部分平均每多少秒一下 */
  every: 8,
  /** 两下之间至少隔多少秒 */
  minGap: 3.5,
  /** 推近最多停多久就拉回 */
  maxHold: 3.2,
  /** 讲话超过这么久一下都没有就补一下 / 检查报 */
  maxQuiet: 12,
};
/** 能推镜的讲话形状：人物全屏、自然全屏、大卡片（卡片框里放大）；推近形状本来就是特写，圆头像时人太小 */
export const PUNCH_SHAPES = ['full', 'full-nat', 'card'];
/** 重点词作用 → 推镜优先级（钩子、对比、数字最该推） */
const PUNCH_PRI: Record<string, number> = {hook: 10, contrast: 9, number: 8, emotion: 8, cta: 7, claim: 6, quote: 6, question: 5, term: 2, plain: 1};
const STRONG = /^(真的|记住|所以|一定要)|一定要|最重要|关键是|千万|必须/;
const TURN = /^(但是|其实|结果|可是|不过|然而|可问题是|问题是)/;

/**
 * 推镜点：讲话镜头里，按重点词的分量挑句子，在重点词说出口那一帧推近（贴最近的半拍，差不超过 0.12 秒），这一句说完拉回；
 * 讲话平均每 PUNCH.every 秒一下，两下隔 PUNCH.minGap 秒以上，超过 PUNCH.maxQuiet 秒没有的补一下；开头钩子优先。
 * 情绪句用缓推，别的跳切；下一句是转折（但是 / 其实……）时标 turn，拉回配下坠音。
 */
export const planPunches = (caps: Cap[], blocks: PlanBlock[], marks: PlanMark[], tl: {snap: (sec: number, div: number, maxShift?: number) => number}, dur: number): PlanPunch[] => {
  const hostAt = (t: number) => [...blocks].reverse().find((b) => b.t0 <= t + 0.05);
  const ok = (t: number) => {
    const h = hostAt(t);
    return !!h && h.type === 'talk' && PUNCH_SHAPES.includes(h.p.shape) && t < h.t1 - 0.6;
  };
  type C = {line: number; at: number; pri: number; role: string};
  const cands: C[] = [];
  const marked = new Set<number>();
  for (const m of marks) {
    marked.add(m.line);
    if (ok(m.at)) cands.push({line: m.line, at: m.at, role: m.role, pri: (PUNCH_PRI[m.role] ?? 1) + (caps[m.line].from < 4 ? 6 : 0)});
  }
  caps.forEach((c, i) => {
    if (marked.has(i) || !STRONG.test(norm(c.text))) return;
    const at = c.from + 0.12;
    if (ok(at)) cands.push({line: i, at, role: 'claim', pri: 6 + (c.from < 4 ? 6 : 0)});
  });
  const talkSec = blocks.filter((b) => b.type === 'talk' && PUNCH_SHAPES.includes(b.p.shape)).reduce((s, b) => s + (b.t1 - b.t0), 0);
  const target = Math.max(1, Math.round(talkSec / PUNCH.every));
  const picked: C[] = [];
  const free = (x: C) => !picked.some((p) => Math.abs(p.at - x.at) < PUNCH.minGap || Math.abs(p.line - x.line) < 1);
  for (const x of [...cands].sort((a, b) => b.pri - a.pri || a.at - b.at)) {
    if (picked.length >= target) break;
    if (free(x)) picked.push(x);
  }
  // 讲话里太久没有：在空档中间找一句补（没标重点的长句也行，推在开口后一点）
  for (const b of blocks.filter((b2) => b2.type === 'talk' && PUNCH_SHAPES.includes(b2.p.shape))) {
    for (let guard = 0; guard < 6; guard++) {
      const ts = [b.t0, ...picked.map((p) => p.at).filter((t) => t >= b.t0 && t < b.t1).sort((x, y) => x - y), b.t1];
      let gap: [number, number] | null = null;
      for (let k = 1; k < ts.length; k++) if (ts[k] - ts[k - 1] > PUNCH.maxQuiet) gap = [ts[k - 1], ts[k]];
      if (!gap) break;
      const mid = (gap[0] + gap[1]) / 2;
      const pool: C[] = [
        ...cands.filter((x) => x.at > gap![0] + 2 && x.at < gap![1] - 2),
        ...caps.map((c, i) => ({line: i, at: c.from + 0.15, role: 'plain', pri: 0, len: c.to - c.from})).filter((x) => x.len >= 1.2 && x.at > gap![0] + 2 && x.at < gap![1] - 2 && ok(x.at)),
      ].filter(free);
      if (!pool.length) break;
      picked.push(pool.sort((a, b2) => b2.pri - a.pri || Math.abs(a.at - mid) - Math.abs(b2.at - mid))[0]);
    }
  }
  const out: PlanPunch[] = [];
  for (const x of picked.sort((a, b) => a.at - b.at)) {
    const c = caps[x.line];
    const h = hostAt(x.at)!;
    const at = tl.snap(x.at, 2, 0.12);
    let until = Math.min(c.to + 0.08, at + PUNCH.maxHold, h.t1 - 0.06, dur);
    if (until - at < 0.7) until = Math.min(h.t1 - 0.06, at + 0.9);
    if (until - at < 0.5) continue;
    const mode = x.role === 'emotion' ? 'ease' : 'snap';
    const turn = TURN.test(norm(caps[x.line + 1]?.text ?? ''));
    out.push({at, until, zoom: mode === 'snap' ? PUNCH.zoom : PUNCH.ease, mode, out: 'snap', line: x.line, ...(turn ? {turn} : {})});
  }
  for (let k = 0; k + 1 < out.length; k++) out[k].until = Math.min(out[k].until, out[k + 1].at - 0.12);
  return out.filter((p) => p.until - p.at >= 0.5);
};
/** 盖章：host = 盖在第几个镜头上（PlanBlock.i），until = 那个镜头结束 */
export type PlanStamp = {at: number; until: number; text: string; tone: 'red' | 'accent' | 'ink'; host: number};
export type Plan = {dur: number; bpm: number; blocks: PlanBlock[]; fx: PlanFx[]; marks: PlanMark[]; lift: [number, number][]; big: number | null; keep: string[]; highlight: string[]; music: string | null; assets: string | null; preserveSource: boolean; punches: PlanPunch[]; theme: 'dark' | 'light'; stamps: PlanStamp[]; /** key = 字幕动效只放关键词、不顶替字幕（默认）；line = 整句排版句 */ fxText: 'key' | 'line'};

export type Env = {dur: number; /** 近景（脸高占画面 24% 以上）：全屏时字幕动效只能放字幕位 */ closeUp?: boolean; assetExists?: (rel: string) => boolean; iconExists?: (id: string) => boolean; nearest?: (rel: string) => string[]};

export const checkSheet = (sheet: Sheet, caps: Cap[], env: Env): {findings: Finding[]; plan: Plan | null} => {
  const F: Finding[] = [];
  const err = (id: string, where: string, msg: string, fix?: string) => F.push({level: 'error', id, where, msg, ...(fix ? {fix} : {})});
  const warn = (id: string, where: string, msg: string, fix?: string) => F.push({level: 'warn', id, where, msg, ...(fix ? {fix} : {})});
  if (!sheet || !Array.isArray(sheet.blocks) || !sheet.blocks.length) {
    err('S01', '片表', '片表里没有 blocks（镜头）', '至少写一个 {"type": "talk", "shape": "card"}');
    return {findings: F, plan: null};
  }
  if (sheet.media !== undefined) {
    if (!sheet.media || typeof sheet.media !== 'object' || Array.isArray(sheet.media)) err('S28', 'media', '要写成 {preserveSource: true} 或 {preserveSource: false}');
    else {
      for (const key of Object.keys(sheet.media)) if (key !== 'preserveSource') err('S28', `media.${key}`, '不认识的媒体呈现字段', '可填：preserveSource（布尔值）');
      if (sheet.media.preserveSource !== undefined && typeof sheet.media.preserveSource !== 'boolean') err('S28', 'media.preserveSource', '必须是布尔值 true 或 false，不能写字符串');
    }
  }
  if (sheet.theme !== undefined && sheet.theme !== 'dark' && sheet.theme !== 'light') err('S30', 'theme', `没有“${String(sheet.theme)}”这种主题`, '可填：dark（暖黑舞台，默认）/ light（奶油亮色舞台）');
  const preserveSource = sheet.media?.preserveSource === true;
  if (preserveSource) sheet.blocks.forEach((b, i) => {
    if (b.type !== 'talk' || b.shape !== 'full') err('S29', `第 ${i + 1} 个镜头`, '完整原画模式只支持 talk/full', '保留原画时使用 {type: "talk", shape: "full"}；需要换框时关闭 media.preserveSource');
  });
  const bpm = Number(sheet.music?.bpm) || 104;
  const tl = makeTimeline(caps, bpm);
  const dur = env.dur;
  const speech = (l0: number, l1: number) => caps.slice(Math.max(0, l0 - 2), Math.min(caps.length, l1 + 1)).map((c) => c.text).join('');
  const allSpeech = caps.map((c) => c.text).join('');
  const lineAt = (t: number) => {
    let n = 1;
    caps.forEach((c, i) => {
      if (c.from <= t + 0.05) n = i + 1;
    });
    return n;
  };

  /** 按契约查一组字段；返回解析后的值（锚点 → 秒） */
  const read = (obj: Record<string, any>, fields: Record<string, Field>, where: string, span: () => string, known: string[] = []): Record<string, any> => {
    const out: Record<string, any> = {};
    for (const key of Object.keys(obj)) if (!(key in fields) && !known.includes(key)) warn('S02', where, `不认识的字段 "${key}"，会被忽略`, `能填的：${Object.keys(fields).join('、')}`);
    for (const [key, f] of Object.entries(fields)) {
      const v = obj[key];
      const w = `${where} 的 ${key}`;
      if (v === undefined || v === null || v === '') {
        if (f.need) err('S03', w, `必填，没写（${f.doc}）`);
        continue;
      }
      if (f.k === 'anchor') {
        const r = tl.at(v);
        if ('error' in r) err('S04', w, r.error);
        else out[key] = r.t;
      } else if (f.k === 'text') {
        if (typeof v !== 'string') err('S05', w, '要写成文字');
        else {
          if (chars(v).length > f.max) err('S06', w, `“${v}”有 ${chars(v).length} 个字，最多 ${f.max} 个`, '缩短，或换一种镜头');
          if (!f.free && !fromSpeech(v, f.wide ? allSpeech : span())) err('S07', w, `“${v}”不是原话里的字（可以省字，不能添字）。${f.wide ? '全片原话里都找不到' : `这一段原话是：${span()}`}`, '改成原话里有的字');
          out[key] = v;
        }
      } else if (f.k === 'enum') {
        if (!f.of.includes(v)) err('S08', w, `“${v}”不在可选项里`, `可选：${f.of.join(' / ')}`);
        else out[key] = v;
      } else if (f.k === 'asset') {
        if (typeof v !== 'string') err('S05', w, '要写成文件路径');
        else {
          if (env.assetExists && !env.assetExists(v)) err('S09', w, `素材不存在：${v}`, env.nearest ? `最像的：${env.nearest(v).join('、') || '（这个目录是空的）'}` : undefined);
          out[key] = v;
        }
      } else if (f.k === 'icon') {
        if (env.iconExists && !env.iconExists(v)) err('S10', w, `图标库里没有 ${v}`, env.nearest ? `最像的：${env.nearest(v).join('、')}` : undefined);
        out[key] = v;
      } else if (f.k === 'num') {
        if (typeof v !== 'number' || !Number.isFinite(v)) err('S05', w, '要写成数字');
        else out[key] = v;
      } else if (f.k === 'texts') {
        if (!Array.isArray(v) || v.length < f.min || v.length > f.max) err('S11', w, `要 ${f.min}–${f.max} 个`);
        else {
          for (const x of v) {
            if (typeof x !== 'string') err('S05', w, '每一项要写成文字');
            else if (chars(x).length > f.each) err('S06', w, `“${x}”有 ${chars(x).length} 个字，最多 ${f.each} 个`);
            else if (!fromSpeech(x, span())) err('S07', w, `“${x}”不是原话里的字。这一段原话是：${span()}`, '改成原话里有的字');
          }
          out[key] = v;
        }
      } else if (f.k === 'items') {
        if (!Array.isArray(v) || v.length < f.min || v.length > f.max) err('S11', w, `要 ${f.min}–${f.max} 条，现在 ${Array.isArray(v) ? v.length : 0} 条`);
        else out[key] = v.map((it: Record<string, any>, n: number) => read(it ?? {}, f.fields, `${w} 第 ${n + 1} 条`, span));
      } else if (f.k === 'obj') {
        if (typeof v !== 'object') err('S05', w, '要写成 {…}');
        else out[key] = read(v, f.fields, w, span);
      }
    }
    return out;
  };

  // 镜头：按顺序首尾相接，第一个从 0 开始
  const starts: number[] = [];
  sheet.blocks.forEach((b, i) => {
    const where = `第 ${i + 1} 个镜头`;
    if (i === 0) return starts.push(0);
    if (b.from === undefined) {
      err('S03', `${where} 的 from`, '除了第一个镜头，每个镜头都要写 from（从哪句开始）');
      return starts.push(NaN);
    }
    const r = tl.at(b.from as Anchor);
    if ('error' in r) {
      err('S04', `${where} 的 from`, r.error);
      return starts.push(NaN);
    }
    starts.push(r.t);
  });
  const blocks: PlanBlock[] = [];
  sheet.blocks.forEach((b, i) => {
    const where = `第 ${i + 1} 个镜头`;
    const type = String(b.type ?? '');
    const c = BLOCKS[type];
    if (!c) {
      err('S12', where, `没有“${type}”这种镜头`, `可选：${Object.entries(BLOCKS).map(([k, v]) => `${k}（${v.name}）`).join('、')}`);
      return;
    }
    const t0 = starts[i];
    const t1 = i + 1 < starts.length ? starts[i + 1] : dur;
    const w2 = `${where}（${c.name}）`;
    if (!Number.isFinite(t0) || !Number.isFinite(t1)) {
      // 这个镜头或下一个镜头的 from 有错，起止算不出来：先把它里面填的东西查了，一轮报全
      read(b as Record<string, any>, c.fields, w2, () => caps.map((x) => x.text).join(''), ['type', 'from']);
      return;
    }
    if (t1 <= t0) err('S13', w2, `开始 ${t0.toFixed(2)} 秒不早于下一个镜头的开始 ${t1.toFixed(2)} 秒：镜头要按时间先后排`);
    else if (t1 - t0 < c.minSec) err('S14', w2, `只有 ${(t1 - t0).toFixed(1)} 秒，这种镜头至少要 ${c.minSec} 秒，观众看不清`, '和前后的镜头合并，或换成讲话');
    const l0 = lineAt(t0);
    const l1 = lineAt(t1 - 0.1);
    const p = read(b as Record<string, any>, c.fields, w2, () => speech(l0, l1), ['type', 'from']);
    // 镜头里的时刻要落在镜头里
    const inside = (t: unknown, what: string) => {
      if (typeof t === 'number' && (t < t0 - 0.3 || t > t1 + 0.05)) err('S15', `${w2} 的 ${what}`, `时刻 ${t.toFixed(2)} 秒不在这个镜头里（${t0.toFixed(2)}–${t1.toFixed(2)} 秒）`);
    };
    (p.items ?? []).forEach((it: any, n: number) => inside(it.at, `items 第 ${n + 1} 条`));
    if (p.cues) for (const [k, v] of Object.entries(p.cues)) inside(v, `cues.${k}`);
    if (p.items && p.items.some((it: any, n: number) => n && it.at <= p.items[n - 1].at)) err('S13', w2, 'items 要按时间先后排');
    // ── 2026-12-01 新镜头的专门检查 ──
    const img = (clip: unknown, what: string) => typeof clip === 'string' && !IMG.test(clip) && err('S32', `${w2} 的 ${what}`, `“${clip}”不是图片：这种镜头只放图（jpg / png）`, '换成截图；视频请用放真画面（proof）');
    const oneNum = (x: any, what: string) => x && x.value === undefined && !x.show && err('S31', `${w2} 的 ${what}`, '要写 value（数字，会滚）或 show（直接显示的字，如 "7–9"）', '两个写一个');
    if (type === 'rundown') {
      const prev = [...blocks].reverse().find((x) => x.type === 'rundown');
      if (!p.items && !prev) err('S03', `${w2} 的 items`, '第一个盘点母图要写 items（格子，2–9 个）');
      const count = p.items?.length ?? prev?.p.n ?? 0;
      p.n = count;
      p.title = p.title ?? prev?.p.title;
      (p.items ?? []).forEach((it: any, k: number) => img(it.clip, `items 第 ${k + 1} 条`));
      const okItem = (x: unknown, what: string) => typeof x === 'number' && (x < 1 || x > count || !Number.isInteger(x)) && err('S08', `${w2} 的 ${what}`, `item 要写 1–${count} 之间的整数（一共 ${count} 格）`);
      (p.spots ?? []).forEach((s: any, k: number) => (okItem(s.item, `spots 第 ${k + 1} 条`), inside(s.at, `spots 第 ${k + 1} 条`)));
      (p.marks ?? []).forEach((s: any, k: number) => (okItem(s.item, `marks 第 ${k + 1} 条`), inside(s.at, `marks 第 ${k + 1} 条`)));
      okItem(p.enter, 'enter');
    }
    if (type === 'rank') img(p.clip, 'clip');
    if (type === 'heads') (p.items ?? []).forEach((it: any, k: number) => img(it.clip, `items 第 ${k + 1} 条`));
    if (type === 'heads' && p.intro && p.items?.[0] && p.items[0].at - t0 < 0.9) warn('X16', w2, `开头大字只留了 ${(p.items[0].at - t0).toFixed(1)} 秒就被第一条顶掉，看不清`, '第一条往后放，或去掉 intro');
    if (type === 'stats') (p.items ?? []).forEach((it: any, k: number) => oneNum(it, `items 第 ${k + 1} 条`));
    if (type === 'versus') {
      oneNum(p.top, 'top');
      oneNum(p.bottom, 'bottom');
      inside(p.bottom?.at, 'bottom.at');
      if (typeof p.bottom?.at === 'number' && p.bottom.at < t0 + 0.6) err('S15', `${w2} 的 bottom.at`, '下面那个数离镜头开始不到 0.6 秒，上面那张还没看清', '镜头往前挪，或 bottom.at 往后');
      inside(p.verdict?.at, 'verdict.at');
    }
    if (type === 'comment') {
      const sp = speech(l0, l1);
      inside(p.at, 'at');
      if (!/评论/.test(sp)) err('S34', w2, '这几句里没说到“评论”，评论区镜头只给真的在说评论区的句子', '换成讲话，或把镜头挪到说“评论区”的那几句');
      const verb = sp.match(/评论区[：:\s]*(扣|打|留言|回复|发)/)?.[1] ?? '';
      if (p.keyword && p.big !== undefined) {
        if (!String(p.big).includes('{k}') && !String(p.big).includes(p.keyword)) err('S07', `${w2} 的 big`, '大字里要有 {k}（换成关键词）');
        else if (!fromSpeech(String(p.big).replace('{k}', p.keyword), sp)) err('S07', `${w2} 的 big`, `“${String(p.big).replace('{k}', p.keyword)}”不是原话里的字。这一段原话是：${sp}`, '改成原话里有的字，或不写（程序按原话拼）');
      }
      if (p.keyword && p.big === undefined) p.big = `评论区${verb} {k}`;
    }
    blocks.push({type, i, t0, t1, l0, l1, p});
  });
  blocks.forEach((b, k) => {
    if (k && b.type !== 'talk' && blocks[k - 1].type === b.type && b.type !== 'proof') warn('S16', `第 ${b.i + 1} 个镜头`, `连着两个“${BLOCKS[b.type].name}”，画面会单调`, '中间隔一个别的镜头，或换一种');
    if (k && b.type === 'talk' && blocks[k - 1].type === 'talk' && b.p.shape === blocks[k - 1].p.shape) warn('S16', `第 ${b.i + 1} 个镜头`, `和上一个讲话镜头是同一个形状（${b.p.shape}），等于没换`, '换一个形状，或合并成一个');
    if (b.type === 'rundown' && b.p.enter && blocks[k + 1]?.type !== 'rank') warn('X14', `第 ${b.i + 1} 个镜头（盘点母图）`, '最后放大进入了一格，下一个镜头却不是名次名牌：放大出来的图会直接没了', '下一个镜头写 rank（clip 用同一张图），或去掉 enter');
  });

  // 字幕动效：先排手写的（fx），再按标重点（captions.marks）自动补
  // 2026-12-02 作者定：竖版也只放关键词，不是一句话（captions.fxText 不写 = key；要旧的整句排版句写 line）
  const keyMode = (sheet.captions?.fxText ?? 'key') === 'key';
  const fxs: PlanFx[] = [];
  /** auto：自动排的。自动排的出了错不报，直接不要这一处（换下一个候选版式） */
  const addFx = (x: Record<string, unknown>, i: number, auto?: {role: string}): PlanFx | null => {
    const n0 = F.length;
    const where = auto ? `第 ${x.line} 行的标重点（自动排 ${x.layout}）` : `第 ${i + 1} 处字幕动效`;
    const layout = String(x.layout ?? '');
    const c = FX[layout];
    if (!c) {
      err('S17', where, `没有“${layout}”这种版式`, `可选：${Object.entries(FX).map(([k, v]) => `${k}（${v.when.split('：')[0]}）`).join('、')}`);
      return null;
    }
    const line = Number(x.line);
    const toLine = Number(x.toLine ?? x.line);
    if (!caps[line - 1] || !caps[toLine - 1] || toLine < line) {
      err('S18', where, `line / toLine 不对（一共 ${caps.length} 行字幕）`);
      return null;
    }
    const w2 = auto ? where : `${where}（${layout}，第 ${line}${toLine > line ? `–${toLine}` : ''} 行）`;
    const span = () => caps.slice(line - 1, toLine).map((c2) => c2.text).join('');
    const p = read(x as Record<string, any>, {...c.fields, ...FX_TIME}, w2, span, ['layout']);
    const at = p.at ?? caps[line - 1].from;
    const key = p.key ?? p.to ?? p.mid ?? p.big ?? p.text;
    let t2 = p.t2;
    if (t2 === undefined) {
      const head = typeof key === 'string' ? chars(norm(key)).slice(0, 2).join('') : '';
      for (let n = line; n <= toLine && t2 === undefined && head; n++) {
        const w = tl.wordIn(n, head);
        if (w !== null && w >= at - 0.05) t2 = tl.snap(w, 2);
      }
      if (t2 === undefined) t2 = at + 0.35;
    }
    // 这一处落在哪个镜头里：推近、近景全屏时人把画面占满了，字幕动效只能放字幕位（顶替这几行字幕）
    const host = [...blocks].reverse().find((b) => b.t0 <= at + 0.05);
    // 2026-12-01 新的整屏内容镜头（盘点母图、数字卡……）：内容占满 y 270–1250，字幕动效只能放字幕位
    // 只放关键词（默认）：字幕照常出，关键词放字幕上面那一条，不占字幕位
    const capSlot = !keyMode && !!host && ((host.type === 'talk' && (host.p.shape === 'push' || (host.p.shape === 'full' && (preserveSource || !!env.closeUp)))) || KIT2_BLOCKS.includes(host.type));
    // 不写 until：这几行说完前 0.35 秒收；句子太短（不到 1.8 秒）就多留一会儿，最多留到下一行说完前。占字幕位的不能多留，会盖住下一行字幕
    const lineEnd = caps[toLine - 1].to - 0.35;
    // 自动排的“排版句”顶替这一行字幕：跟着这一行走，最多留到下一行开口前（它连字幕那块地方一起用，不能和下一行字幕叠）
    const nextFrom = caps[toLine]?.from ?? dur;
    let until = auto ? Math.min(nextFrom - 0.08 - FX_EXIT, Math.max(caps[toLine - 1].to - 0.05, at + 1.3)) : p.until ?? (capSlot ? lineEnd : Math.max(lineEnd, Math.min(at + 1.8, (caps[toLine]?.to ?? dur) - 0.35)));
    // 不能拖进下一个镜头：人物框一换，它占的那块空位就不空了（例外：大卡片后面接放真画面 / 并列几样 / 清单卡，卡片下面那一条一直空着）
    const nextB = host ? blocks[blocks.indexOf(host) + 1] : undefined;
    const carry = !!host && host.type === 'talk' && host.p.shape === 'card' && !!nextB && ['proof', 'list', 'slots'].includes(nextB.type);
    // 收走还要 FX_EXIT 秒的出场动画：要在镜头换之前连出场一起收干净（11-14 验收：第 1 行的排版句淡出时压到了对决场景）
    if (host && nextB && !carry && until > host.t1 - 0.1 - FX_EXIT) {
      if (p.until !== undefined && until > host.t1 + 0.1) err('S23', w2, `要留到 ${until.toFixed(2)} 秒，但它所在的镜头 ${host.t1.toFixed(2)} 秒就换了，人物框一换它会压到人`, 'until 提前到镜头结束前，或把镜头的分界往后挪');
      else until = host.t1 - 0.1 - FX_EXIT;
    }
    const nextLine = caps[toLine];
    if (capSlot && nextLine && until > nextLine.from + 0.1) err('S22', w2, `这一处在“${host!.p.shape === 'push' ? '推近' : '全屏'}”镜头里，占的是字幕位，却要留到 ${until.toFixed(2)} 秒，会盖住下一行字幕“${nextLine.text}”`, '把 until 提前到这一行说完，或把这一段人物换成大卡片（shape: card，字幕动效放卡片下面，不占字幕位）');
    if (!(until > at + 0.5)) err('S19', w2, `显示不到半秒（${at.toFixed(2)}–${until.toFixed(2)}），看不清`, capSlot ? '这一句太短，而它所在的镜头是全屏 / 推近（动效占字幕位，留不长）：把这一段人物换成大卡片（shape: card），或换一句长一点的' : '把 until 往后放，或选长一点的句子');
    if (auto && F.slice(n0).some((e) => e.level === 'error')) {
      F.splice(n0);
      return null;
    }
    // 顶替字幕、又在下一行开口前收走：可以连字幕那块地方一起用（空位更高，字能更大）
    const merge = !keyMode && (auto || p.replace === 'yes') && until <= nextFrom + 0.01;
    const f: PlanFx = {layout, i, at, t2: Math.max(at + 0.1, Math.min(t2, until - (auto ? KEY_HOLD : 0.2))), until, lines: Array.from({length: toLine - line + 1}, (_, k) => line - 1 + k), replace: keyMode ? 'no' : auto ? 'yes' : p.replace ?? 'auto', p, ...(auto ? {auto: true, role: auto.role} : {}), ...(merge ? {merge} : {})};
    fxs.push(f);
    return f;
  };
  (sheet.fx ?? []).forEach((x, i) => addFx(x, i));

  // 标重点：查重点词是不是这一行里连着的原字
  const marks: PlanMark[] = [];
  const seenLine = new Set<number>();
  (sheet.captions?.marks ?? []).forEach((m, k) => {
    const w = `captions.marks 第 ${k + 1} 条`;
    const line = Number(m?.line);
    const c = caps[line - 1];
    if (!c) return err('S24', w, `没有第 ${m?.line} 行字幕（一共 ${caps.length} 行）`);
    if (typeof m.key !== 'string' || !norm(m.key)) return err('S24', w, 'key（重点词）没写');
    const rk = resolveKey(c.text, m.key);
    if (!rk) return err('S24', w, `第 ${line} 行没有“${m.key}”，这一行是：${c.text}`, '重点词要从这一行里原样挑连着的几个字，中间的字不能删（“免费的线上公开课”可以标“公开课”，不能写“免费公开课”）');
    if (rk.fixed) warn('S27', w, `“${m.key}”不是第 ${line} 行连着的原字，已按原句改成“${rk.key}”`, '下次直接抄原句里连着的那几个字');
    if (keyLen(rk.key) > 8) return err('S24', w, `重点词“${rk.key}”有 ${keyLen(rk.key)} 个字，太长了重点就不重了（最多 8 个）`, '挑最要紧的 2–5 个字');
    if (m.role !== undefined && !ROLES[m.role]) return err('S25', w, `没有“${m.role}”这种作用`, `可选：${Object.entries(ROLES).map(([a, b]) => `${a}（${b.name}）`).join('、')}`);
    if (m.layout !== undefined && !FX[m.layout]) return err('S17', w, `没有“${m.layout}”这种版式`, `可选：${Object.keys(FX).join('、')}`);
    if (m.gapEm !== undefined && (!Number.isFinite(m.gapEm) || m.gapEm < -1 || m.gapEm > 2)) return err('S08', w, 'gapEm须为-1到2之间的数值');
    if (m.keyPosition !== undefined && !['stage', 'between'].includes(m.keyPosition)) return err('S08', w, 'keyPosition须为stage或between');
    if (m.kind !== undefined && !ACT_KINDS.includes(m.kind)) return err('S08', w, `kind “${m.kind}”不在可选项里`, `可选：${ACT_KINDS.join(' / ')}`);
    if (seenLine.has(line)) return warn('S26', w, `第 ${line} 行标了两次，只用第一次`);
    seenLine.add(line);
    marks.push({line: line - 1, key: rk.key, at: tl.wordIn(line, rk.key) ?? tl.wordIn(line, norm(rk.key)) ?? c.from, role: m.role ?? guessRole(c.text, rk.key, line, sheet.captions?.keep)});
  });

  // 自动排版：按作用的分量从重到轻挑句子，在节奏限制里选版式、从原句拆字
  const talkSec = blocks.filter((b) => b.type === 'talk').reduce((s, b) => s + (b.t1 - b.t0), 0);
  const target = Math.max(1, Math.round(talkSec / TYPESET.perSec));
  const hostAt = (t: number) => [...blocks].reverse().find((b) => b.t0 <= t + 0.05);
  const isHeavy = (l: string) => HEAVY.includes(l);
  const byMarkOf = new Map<number, Mark>();
  (sheet.captions?.marks ?? []).forEach((m) => !byMarkOf.has(Number(m?.line) - 1) && byMarkOf.set(Number(m?.line) - 1, m));
  // 大卡片（card）下面那块就是留给字幕动效的，空着就是“画面空”（第 4 期）；全屏 / 推近时人已经铺满。
  // 名额（讲话时长 ÷ 5）先给大卡片里的句子：分量 +3（开头钩子 +4 仍最先）
  const cands = marks
    .filter((m) => hostAt(caps[m.line].from)?.type === 'talk' && !fxs.some((f) => f.lines.includes(m.line)))
    .map((m) => ({m, pri: ROLES[m.role].pri + (caps[m.line].from < 3 ? 4 : 0) + (hostAt(caps[m.line].from)?.p.shape === 'card' ? 3 : 0)}))
    .sort((a, b) => b.pri - a.pri || caps[a.m.line].from - caps[b.m.line].from);
  for (const {m} of cands) {
    if (fxs.length >= target) break;
    const c = caps[m.line];
    const at = c.from;
    // 节奏：两处排版句开头隔 3 秒以上；大卡片里只要上一处收走 0.8 秒后就能出下一处（卡片下面那块就是给字幕动效的，
    // 开头钩子只有 0.9 秒时，3 秒规则会让卡片下面空 4–6 秒；Claude 手做版大卡片里几乎每句都排）——第 4 期
    const cardHere = hostAt(at)?.p.shape === 'card';
    const tooClose = (f: PlanFx) => (cardHere ? (f.at <= at ? at < f.until + 0.8 : f.at < c.to + 0.8) : Math.abs(f.at - at) < TYPESET.gap);
    if (fxs.some((f) => tooClose(f) || (at < f.until + 0.3 && f.at < c.to + 0.3))) continue;
    const raw = byMarkOf.get(m.line);
    const order = raw?.layout ? [raw.layout] : ROLES[m.role].layouts;
    // 亮色主题：大卡片下面是奶油底，不是深色底——只在深色底上成立的版式不自动排（逐个过体检板后再放开）
    const dark = sheet.theme !== 'light' && hostAt(at)?.p.shape === 'card';
    for (const layout of order) {
      // 只放关键词：本来就是整句的版式（激光压整句、先词后整句、整句旋入、大字归位成整句）不自动选
      if (keyMode && !raw?.layout && ['laserOver', 'keyThenLine', 'spinRecolor', 'settle'].includes(layout)) continue;
      if (!raw?.layout) {
        if (!dark && DARK_ONLY.includes(layout)) continue;
        if (fxs.some((f) => f.layout === layout && Math.abs(f.at - at) < TYPESET.sameLayout)) continue;
        if (isHeavy(layout) && fxs.some((f) => isHeavy(f.layout) && Math.abs(f.at - at) < TYPESET.heavyGap)) continue;
        if (layout === 'act' && fxs.filter((f) => f.layout === 'act').length >= 2) continue;
      }
      const p = fillLayout(layout, c.text, m.key, {from: raw?.from, kind: raw?.kind, question: m.role === 'question'});
      if (p && addFx({layout, line: m.line + 1, ...p, ...(layout === 'block' && raw?.gapEm !== undefined ? {gapEm: raw.gapEm} : {}), ...(layout === 'stagger2' && raw?.keyPosition !== undefined ? {keyPosition: raw.keyPosition} : {})}, -1, {role: m.role})) break;
    }
  }
  fxs.sort((a, b) => a.at - b.at);
  fxs.forEach((f, k) => {
    if (k && f.at < fxs[k - 1].until - 0.05) err('S20', `第 ${f.i + 1} 处字幕动效`, `和上一处在时间上重叠（上一处 ${fxs[k - 1].until.toFixed(2)} 秒才收走）`, '错开，上一处收走了再出');
  });
  // 亮色片：手动指定的“只在深色底成立”的版式落在奶油舞台上（人物全屏 / 推近时压在人身上，不算）
  if (sheet.theme === 'light')
    fxs
      .filter((f) => DARK_ONLY.includes(f.layout) && !(hostAt(f.at)?.type === 'talk' && ['full', 'push'].includes(hostAt(f.at)!.p.shape)))
      .forEach((f) => warn('X13', `第 ${f.lines[0] + 1} 行的字幕动效`, `版式 ${f.layout} 是按深色底设计的（半透明、小字压大字），亮色片里落在奶油舞台上可能发灰`, '换一种版式，或先渲一帧看清楚再用'));
  const used = fxs.map((f) => f.layout);
  // 同一种版式 30 秒内又用一次才算重复（长片版式不够用，隔远了可以再用）
  const dup = [...new Set(fxs.filter((f, k) => fxs.some((g, j) => j < k && g.layout === f.layout && f.at - g.at < 30 && f.layout !== 'act')).map((f) => f.layout))];
  if (dup.length) warn('X02', '字幕动效', `同一种版式 30 秒内用了两次：${dup.join('、')}`, '换一种版式，或隔远一点');
  if (used.filter((n) => n === 'act').length > 2) warn('X05', '字幕动效', 'act（情绪词表演）用了 2 次以上', '全片 1–2 次');
  const need = Math.ceil(dur / 8);
  // 放真画面、场景那些段落本身就在动，不强求字幕动效；按“讲话”的时长算下限
  // 像“必标”的句子却没标（2026-11-14 真模型测评：豆包两次漏了对比句、问句）：带数字、对比句式、问句，又没有手写字幕动效盖着
  if (sheet.captions?.marks) {
    const covered = new Set([...marks.map((m) => m.line), ...fxs.flatMap((f) => f.lines)]);
    const MUST: [RegExp, string][] = [
      [/\d|[一二两三四五六七八九十百千万几上]+(?:个月|倍|年|天|块|万|折|次|家|步|条|分|人)/, '带数字'],
      [/从.{1,8}到|不是.{1,8}是|变成|^.{1,6}对于.{1,6}$|以前.*现在|而是/, '像对比句'],
      [/[？?]\s*$|多少|怎么(?!去|用|做|把|让|来|在|跟|和|开始)|为什么|为啥|是不是|值不值|吗\s*$/, '像问句'],
    ];
    const miss = caps
      .map((c, i) => ({i, why: covered.has(i) ? null : MUST.find(([re]) => re.test(norm(c.text)) && !/^一[个下点些种样直起定次条天步家]/.test(norm(c.text).match(re)?.[0] ?? ''))?.[1]}))
      .filter((x) => x.why && hostAt(caps[x.i].from)?.type === 'talk');
    if (miss.length) warn('X07', '标重点', `这几行像是必标的句子，没标重点：${miss.slice(0, 6).map((x) => `第 ${x.i + 1} 行（${x.why}）“${caps[x.i].text}”`).join('；')}`, '数字、对比、问句、开头第一句一般都要标；确实不重要就不用管');
  }
  if (marks.length > Math.max(3, caps.length * TYPESET.maxMarkShare)) warn('X06', '标重点', `${caps.length} 行字幕标了 ${marks.length} 行重点，超过三分之二：处处是重点就没有重点`, '只标真正要观众记住的那几句');
  const needTalk = Math.max(1, Math.ceil(talkSec / 8));
  if (fxs.length < Math.min(need, needTalk)) warn('X01', '字幕动效', `只有 ${fxs.length} 处；这条片 ${Math.round(dur)} 秒、其中讲话 ${Math.round(talkSec)} 秒，建议至少 ${Math.min(need, needTalk)} 处`, '给钩子、数字、转折、结论、号召各配一处');
  if (!preserveSource && !blocks.some((b) => b.type !== 'talk')) warn('S21', '镜头', '全片只有讲话，没有任何内容镜头', '至少加一处：放真画面 / 并列几样 / 清单卡 / 比喻场景');

  // 推镜节奏（2026-11-23）：讲话里重点词出口那一帧跳切推近、说完拉回，每 6–10 秒一下
  const punches = preserveSource ? [] : planPunches(caps, blocks, marks, tl, dur);
  {
    const talks = blocks.filter((b) => b.type === 'talk');
    // 开头人物要全屏（11-23 作者：开头都是人物缩在大卡片里，要人物全屏、字幕在胸口）
    if (!preserveSource && talks[0] && talks[0].t0 < 0.3 && talks[0].p.shape === 'card') warn('X12', '开头', '开头是大卡片（人物缩在上半屏）', '开头钩子人物全屏：第一段讲话 shape 用 full');
    // 讲话里太久没推拉
    const quiet: string[] = [];
    for (const b of talks) {
      if (!PUNCH_SHAPES.includes(b.p.shape)) continue;
      const ts = [b.t0, ...punches.filter((p) => p.at >= b.t0 && p.at < b.t1).map((p) => p.at), b.t1];
      for (let k = 1; k < ts.length; k++) if (ts[k] - ts[k - 1] > PUNCH.maxQuiet) quiet.push(`${ts[k - 1].toFixed(0)}–${ts[k].toFixed(0)} 秒`);
    }
    if (quiet.length && !preserveSource) warn('X10', '推镜', `讲话里 ${quiet.slice(0, 4).join('、')} 一直没有推近 / 拉远`, '在这几段里标一句重点（数字、对比、结论），程序会在重点词那一帧推近');
    const cardSec = talks.filter((b) => b.p.shape === 'card').reduce((s, b) => s + (b.t1 - b.t0), 0);
    if (talkSec > 20 && cardSec > talkSec / 3) warn('X11', '镜头', `大卡片占了讲话的 ${Math.round((cardSec / talkSec) * 100)}%（人物缩在上半屏太久，画面闷）`, '讲话默认人物全屏，大卡片只给要排大字的那几句，不超过三分之一');
  }

  // 音乐加强段、全片唯一的大音效
  const lift: [number, number][] = [];
  (sheet.music?.lift ?? []).forEach((l, i) => {
    const a = tl.at(l.from);
    const b = tl.at(l.to);
    if ('error' in a) err('S04', `music.lift 第 ${i + 1} 段的 from`, a.error);
    else if ('error' in b) err('S04', `music.lift 第 ${i + 1} 段的 to`, b.error);
    else lift.push([a.t, b.t]);
  });
  let big: number | null = null;
  if (sheet.big?.at !== undefined) {
    const r = tl.at(sheet.big.at);
    if ('error' in r) err('S04', 'big.at', r.error);
    else big = r.t;
  }
  if (sheet.music?.file && env.assetExists && !env.assetExists(sheet.music.file)) err('S09', 'music.file', `配乐文件不存在：${sheet.music.file}`, '还没配乐就先不写 music.file');
  // 盖章（2026-12-01，CK05b）：叠在当时那个镜头上，位置渲染器按镜头定
  const stamps: PlanStamp[] = [];
  (sheet.stamps ?? []).forEach((s, k) => {
    const w = `stamps 第 ${k + 1} 个`;
    const r = s && (typeof s.at === 'string' || typeof s.at === 'number') ? tl.at(s.at) : null;
    const line = r && !('error' in r) ? r.line : 1;
    const p = read((s ?? {}) as Record<string, any>, STAMP_FIELDS, w, () => speech(line, line));
    if (typeof p.at !== 'number') return;
    const host = [...blocks].reverse().find((b) => b.t0 <= p.at + 0.05);
    if (!host) return;
    if (!STAMP_HOSTS.includes(host.type)) return err('S33', w, `盖在“${BLOCKS[host.type].name}”上：这种镜头画面自己在动，没地方盖章`, `能盖的：${STAMP_HOSTS.map((t) => BLOCKS[t].name).join('、')}`);
    if (host.t1 - p.at < 0.8) return err('S33', w, `盖下去 ${(host.t1 - p.at).toFixed(1)} 秒后镜头就换了，章看不清`, '早一点盖，或换一句');
    stamps.push({at: p.at, until: host.t1, text: p.text, tone: p.tone ?? 'red', host: host.i});
  });
  if (stamps.length > 2) warn('X15', '盖章', `盖了 ${stamps.length} 个章，一条片子 1–2 个就够，多了没分量`, '只留最狠的那一两个判断');
  const plan: Plan = {dur, bpm, blocks, fx: fxs, marks, lift, big, keep: sheet.captions?.keep ?? [], highlight: sheet.captions?.highlight ?? [], music: sheet.music?.file ?? null, assets: sheet.assets ?? null, preserveSource, punches, theme: sheet.theme === 'light' ? 'light' : 'dark', stamps, fxText: keyMode ? 'key' : 'line'};
  return {findings: F, plan: F.some((f) => f.level === 'error') ? null : plan};
};

/** 给人和模型看的说明：有哪些镜头、哪些字幕动效、各填什么（koubo sheet --help 和以后的决策卡都从这里出） */
export const describeContracts = () => {
  const field = (k: string, f: Field): string => `${k}${f.need ? '' : '?'}：${f.doc}${f.k === 'enum' ? `（${f.of.join(' / ')}）` : ''}${f.k === 'items' || f.k === 'obj' ? ` {${Object.entries(f.fields).map(([a, b]) => field(a, b)).join('；')}}` : ''}`;
  return {
    blocks: Object.entries(BLOCKS).map(([k, v]) => ({type: k, name: v.name, when: v.when, minSec: v.minSec, fields: Object.entries(v.fields).map(([a, b]) => field(a, b))})),
    fx: Object.entries(FX).map(([k, v]) => ({layout: k, when: v.when, heavy: HEAVY.includes(k), fields: Object.entries(v.fields).map(([a, b]) => field(a, b))})),
    roles: Object.entries(ROLES).map(([k, v]) => ({role: k, name: v.name, layouts: v.layouts})),
    marks: 'captions.marks：[{line: 第几行, key: 这一行的重点词（连着的原字，2–5 个字最好）, role?: 作用（不写程序猜）, from?: 对比句里原来的词, layout?: 指定版式, kind?: 情绪词演法}]。标了重点的句子说到重点词时变色轻弹；分量重的句子程序自动给重点词配字幕动效（选版式、定位置）——2026-12-02 起只放重点词，不放整句，字幕照常出（captions.fxText: line 才是旧的整句排版句），手写 fx 优先。',
    stamps: `stamps：[{${Object.entries(STAMP_FIELDS).map(([a, b]) => field(a, b)).join('；')}}]。下判断、贴标签、吐槽时（“一看就是 AI 做的”“全是不好的口碑”），在当时那个镜头上砸一个歪章（CK05b），位置程序定；能盖在：${STAMP_HOSTS.map((t) => BLOCKS[t].name).join('、')}；一条片子 1–2 个。`,
  };
};
