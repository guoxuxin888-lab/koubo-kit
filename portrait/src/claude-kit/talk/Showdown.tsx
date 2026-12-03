// CK89 对决场景 · 砍刀对机关枪（竖版 1080×1920，2026-11-12 原创）。
// 作者 2026-11-12 看《还没用Codex就是大砍刀对机关枪》v1 的意见：“大砍刀 / 机关枪”两块词签不形象——
// “能不能就有个人拿机关枪、一个人拿砍刀，被击毙了；以后动画要有画面感，而不是简单的分逻辑的呈现文字分类”。
// 所以这里把比喻演出来：左边戴斗笠的人举着大砍刀冲过去，右边系头巾的人端着机关枪亮出来、一梭子打过去，
// 冲的人中弹往后倒，斗笠飞了，砍刀转着飞出去插在地上。全是代码画的人偶（关节可动），没有血，卡通剪影。
//
// 场合：口播里出现“旧办法打不过新办法”的比喻——大刀对机枪、冷兵器对热兵器、手工对机器、降维打击。
//   左边的人 = 还在用旧办法的（头顶名牌写他是谁），右边的人 = 用上新办法的。两块名牌写的是“谁”，武器不写字（画面自己说）。
// 版式：人物框缩成上面一条矮卡片（SHOWDOWN.cardBox，脸还看得清），场景在卡片下面到字幕带上沿（y 700–1290）；
//   地面线 y 1180，名牌在脚下（y 1196–1284）；右边的人站在 x 900，让开右侧平台按钮。
//   分两层放：<Showdown layer="under"> 垫在人物框下面（场景收走时人物放大盖过来），<Showdown layer="over"> 盖在人物框上面——
//   只有砍刀和飞掉的斗笠在上层，砍刀转着飞起来时会压到人物卡片的下沿（出框，有纵深）。不分层就用默认的 layer="all"。
// 时间（都卡在口播的字上）：at 场景出现、左边的人走进来 → charge 说到“大砍刀”亮刀 → reveal 说到“机关枪”右边的人端枪进来（拉栓）
//   → fire 开火（默认 9 发，每 0.1 秒一发，前 4 发打中）→ 第 4 发后倒地（0.5 秒）→ stickAt 砍刀插地 → until 场景收走（人物放大盖过来）。
// 音效（showdownSfx）：刀光 blade、拉栓 gun-cock、每发一声 gunshot（和火光逐发对上）、倒地 land + 低频、插地 knock。
// 字：名牌得意黑 64。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, W} from '../core/tokens';
import {E, clamp01, mix, rgba, useSec} from '../core/time';
import type {SfxHit} from '../core/sfx';
import {useKitTheme} from '../core/kitTheme';

export type ShowdownSpec = {
  /** 场景出现：地面线画出来，左边的人走进来 */
  at: number;
  /** 亮刀（说到“大砍刀”） */
  charge: number;
  /** 右边的人端着机关枪进来（说到“机关枪”） */
  reveal: number;
  /** 开火 */
  fire: number;
  /** 场景收走（之后 0.3 秒淡掉，人物放大盖过来） */
  until: number;
  /** 打几发（默认 9）、每发间隔（默认 0.1 秒） */
  shots?: number;
  shotEvery?: number;
  /** 砍刀插到地上的时间（默认倒地开始后 0.95 秒），可以对到音乐的拍子上 */
  stickAt?: number;
  /** 左边名牌：labelAt 可以比 at 早（先当一块小签挂在 labelFrom，场景出现时滑到他脚下） */
  left?: {label: string; labelAt?: number; labelFrom?: {x: number; y: number}};
  /** 右边名牌：litAt 点亮（默认左边的人落地后 0.15 秒） */
  right?: {label: string; litAt?: number};
};

/** 场景占的位置；cardBox 是这段时间人物框（CK88 card）该缩成的矮卡片 */
export const SHOWDOWN = {top: 700, ground: 1180, plateY: 1240, bottom: 1290, cardBox: {x: 70, y: 170, w: 940, h: 500}} as const;
const GY = SHOWDOWN.ground;
const FIG = 1.05; // 人偶比例（1 = 310 px 高）
const X0 = 170; // 左边的人站定的位置
const X1 = 465; // 冲到这里中弹（往后倒下去头不能出画面左边）
const GX = 900; // 右边的人
const GS = 0.7; // 枪的比例
const FLY = 0.09; // 子弹飞过去的时间
const OUT = 0.3;

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

type Plan = {every: number; shots: number; hits: number; dashAt: number; firstHit: number; fallAt: number; landAt: number; stickAt: number; burstEnd: number};
const planOf = (s: ShowdownSpec): Plan => {
  const every = s.shotEvery ?? 0.1;
  const shots = s.shots ?? 9;
  const hits = Math.min(4, shots);
  const firstHit = s.fire + FLY;
  const fallAt = firstHit + every * (hits - 1);
  return {every, shots, hits, dashAt: Math.max(s.charge + 0.35, s.fire - 0.4), firstHit, fallAt, landAt: fallAt + 0.5, stickAt: s.stickAt ?? fallAt + 0.95, burstEnd: s.fire + every * shots};
};

// ── 人偶：髋在原点，角度从“正下方”量起，正 = 朝前（f = 1 朝右，−1 朝左） ──
type V = {x: number; y: number};
type Limb = {o: V; j: V; e: V};
type Pose = {lean: number; armF: [number, number]; armB: [number, number]; legF: [number, number]; legB: [number, number]; head?: number};
const BONE = {torso: 100, neck: 40, upper: 56, fore: 52, thigh: 72, shin: 70, head: 30};
const seg = (o: V, ang: number, len: number, f: number): V => ({x: o.x + Math.sin(ang) * len * f, y: o.y + Math.cos(ang) * len});
const mix2 = (a: [number, number], b: [number, number], k: number): [number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const lerpPose = (a: Pose, b: Pose, k: number): Pose => ({lean: mix(a.lean, b.lean, k), armF: mix2(a.armF, b.armF, k), armB: mix2(a.armB, b.armB, k), legF: mix2(a.legF, b.legF, k), legB: mix2(a.legB, b.legB, k), head: mix(a.head ?? 0, b.head ?? 0, k)});

const rig = (p: Pose, f: number, S: number) => {
  const hip: V = {x: 0, y: 0};
  const neck = seg(hip, Math.PI - p.lean, BONE.torso * S, f);
  const head = seg(neck, Math.PI - p.lean - (p.head ?? 0), BONE.neck * S, f);
  const sh = seg(neck, -p.lean, 10 * S, f);
  const limb = (o: V, a: [number, number], l1: number, l2: number): Limb => {
    const j = seg(o, a[0], l1 * S, f);
    return {o, j, e: seg(j, a[1], l2 * S, f)};
  };
  const legF = limb(hip, p.legF, BONE.thigh, BONE.shin);
  const legB = limb(hip, p.legB, BONE.thigh, BONE.shin);
  return {hip, neck, head, sh, armF: limb(sh, p.armF, BONE.upper, BONE.fore), armB: limb(sh, p.armB, BONE.upper, BONE.fore), legF, legB, foot: Math.max(legF.e.y, legB.e.y) + 15 * S};
};
/** 两节手臂够到一个点（肘往下垂） */
const reach = (o: V, tgt: V, l1: number, l2: number): Limb => {
  const dx = tgt.x - o.x;
  const dy = tgt.y - o.y;
  const d = Math.min(l1 + l2 - 0.5, Math.max(Math.abs(l1 - l2) + 0.5, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const cand = [1, -1].map((s) => ({x: o.x + Math.cos(base + s * a) * l1, y: o.y + Math.sin(base + s * a) * l1}));
  const j = cand[0].y > cand[1].y ? cand[0] : cand[1];
  return {o, j, e: {x: o.x + Math.cos(base) * d, y: o.y + Math.sin(base) * d}};
};
/** 人偶坐标 → 画面坐标：脚踩在 (x, GY)，绕脚转 rot 度 */
const toWorld = (p: V, x: number, foot: number, rot: number, lift = 0): V => {
  const r = (rot * Math.PI) / 180;
  const py = p.y - foot;
  return {x: x + p.x * Math.cos(r) - py * Math.sin(r), y: GY - lift + p.x * Math.sin(r) + py * Math.cos(r)};
};

const LimbLine: React.FC<{l: Limb; w: number; col: string}> = ({l, w, col}) => (
  <polyline points={`${l.o.x},${l.o.y} ${l.j.x},${l.j.y} ${l.e.x},${l.e.y}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);
const Foot: React.FC<{l: Limb; f: number; S: number; col: string}> = ({l, f, S, col}) => <line x1={l.e.x} y1={l.e.y + 6 * S} x2={l.e.x + f * 24 * S} y2={l.e.y + 6 * S} stroke={col} strokeWidth={18 * S} strokeLinecap="round" />;

// ── 左边：斗笠 + 大砍刀 ──
const SW = '#C7B69E';
const SW_B = '#8D8070';
const IDLE: Pose = {lean: 0.04, armF: [0.25, 0.5], armB: [-0.25, 0.1], legF: [0.14, 0.04], legB: [-0.14, -0.22]};
const READY: Pose = {lean: 0.2, armF: [2.1, 2.9], armB: [-0.7, 0.5], legF: [0.5, 0.05], legB: [-0.45, -0.75]};
const STAGGER: Pose = {lean: -0.32, armF: [2.2, 2.9], armB: [-1.1, -1.6], legF: [0.35, -0.1], legB: [-0.2, -0.5], head: -0.25};
const LIMP: Pose = {lean: -0.08, armF: [0.9, 1.5], armB: [2.5, 2.8], legF: [0.85, 0.15], legB: [0.3, 0.05], head: -0.15};
const stride = (ph: number, amp: number, bend: number): [number, number] => {
  const a = amp * Math.sin(ph);
  return [a, a - bend * clamp01(0.5 + 0.5 * Math.cos(ph))];
};
const walk = (ph: number, amp: number, bend: number, base: Pose): Pose => ({...base, legF: stride(ph, amp, bend), legB: stride(ph + Math.PI, amp, bend)});

const swordAt = (s: ShowdownSpec, p: Plan, t: number) => {
  const S = FIG;
  const enterK = E.out(clamp01((t - s.at) / 0.6));
  const dk = clamp01((t - p.dashAt) / (p.firstHit - p.dashAt));
  let x = mix(-110, X0, enterK) + (X1 - X0) * dk ** 1.4;
  let kick = 0;
  for (let i = 0; i < p.hits; i++) {
    const h = p.firstHit + i * p.every;
    if (t >= h) {
      x -= 8 * E.out(clamp01((t - h) / 0.14));
      kick = Math.max(kick, 1 - clamp01((t - h) / 0.09));
    }
  }
  const fq = (t - p.fallAt) / (p.landAt - p.fallAt);
  if (fq > 0) x -= 14 * E.out(clamp01(fq));
  // 姿势
  let pose: Pose;
  let blade = 0.95; // 刀拖在身侧，刀尖朝前下
  if (t < s.charge) {
    const settle = clamp01((t - s.at - 0.5) / 0.2);
    pose = lerpPose(walk((x + 110) / 30, 0.5, 0.7, {...IDLE, armB: [-0.5 * Math.sin((x + 110) / 30), 0.15]}), IDLE, settle);
    pose.lean += 0.012 * Math.sin(t * 2.6) * settle;
  } else if (t < p.dashAt) {
    const k = E.out(clamp01((t - s.charge) / 0.3));
    pose = lerpPose(IDLE, READY, k);
    blade = mix(0.95, 3.95, k) + 0.06 * Math.sin((t - s.charge) * 15) * k;
    pose.lean += 0.03 * Math.sin((t - s.charge) * 9) * k;
  } else if (t < p.firstHit) {
    const ph = (t - p.dashAt) * 21;
    pose = lerpPose(READY, walk(ph, 0.85, 1.25, {...READY, lean: 0.34, armB: [-0.9 * Math.sin(ph), 0.4]}), clamp01((t - p.dashAt) / 0.1));
    blade = 3.95 + 0.05 * Math.sin(ph);
  } else if (fq <= 0) {
    pose = lerpPose(READY, STAGGER, E.out(clamp01((t - p.firstHit) / 0.12)));
    pose.lean -= 0.1 * kick;
    blade = mix(3.95, 4.2, E.out(clamp01((t - p.firstHit) / 0.2)));
  } else {
    pose = lerpPose(STAGGER, LIMP, clamp01(fq / 0.7));
    blade = 4.2;
  }
  const tau = t - p.landAt;
  const rot = fq <= 0 ? 0 : fq < 1 ? -90 * fq * fq : -90 + 6 * Math.exp(-9 * tau) * Math.abs(Math.sin(15 * tau));
  const lift = fq <= 0 ? 0 : 22 * clamp01(fq);
  return {x, pose, blade, rot, lift, kick, r: rig(pose, 1, S)};
};

const Machete: React.FC<{glint?: number; light?: boolean}> = ({glint = 0, light = false}) => (
  <g>
    <circle cx={-31} cy={0} r={9} fill="none" stroke={C.khaki} strokeWidth={5} />
    <rect x={-22} y={-6} width={44} height={12} rx={5} fill="#7A5433" />
    <rect x={20} y={-14} width={9} height={28} rx={3} fill={C.khaki} />
    <path d="M29 -8 L150 -27 Q178 -23 184 -2 L170 15 L29 9 Z" fill="#E9E4DA" stroke={light ? '#6E675C' : undefined} strokeWidth={light ? 3 : undefined} />
    <path d="M29 -8 L150 -27 Q178 -23 184 -2" fill="none" stroke="#FFFFFF" strokeWidth={3.5} />
    <path d="M42 4 L158 9" stroke="#A9A295" strokeWidth={3} strokeLinecap="round" />
    {glint > 0 ? (
      <g transform={`translate(160,-22) rotate(${glint * 90}) scale(${0.4 + 1.3 * glint})`} opacity={Math.min(1, glint * 2)}>
        <path d="M0 -34 L6 -6 L34 0 L6 6 L0 34 L-6 6 L-34 0 L-6 -6 Z" fill="#FFFFFF" />
      </g>
    ) : null}
  </g>
);
const Hat: React.FC<{S: number}> = ({S}) => (
  <g transform={`scale(${S})`}>
    <path d="M-66 -8 L0 -52 L66 -8 Q0 6 -66 -8 Z" fill={C.khaki} />
    <path d="M-66 -8 Q0 6 66 -8" fill="none" stroke="#7D6A4A" strokeWidth={4} />
    <path d="M-30 -30 L0 -52 L30 -30" fill="none" stroke={rgba('#FFFFFF', 0.35)} strokeWidth={3} />
  </g>
);

// ── 右边：头巾 + 机关枪 ──
const GN = C.cream;
const GN_B = '#B5AA9A';
const VEST = '#2F5A56';
const GUN = '#8A8378';
const GUN_D = '#5E5850';
const MUZZLE = {x: 272, y: -10};
const PORT = {x: 50, y: -26};
const Gun: React.FC<{heat: number}> = ({heat}) => (
  <g>
    <path d="M-80 -16 L-12 -21 L-12 6 L-60 17 L-80 12 Z" fill={GUN_D} />
    <rect x={-12} y={-24} width={114} height={30} rx={5} fill={GUN} />
    <rect x={18} y={-33} width={56} height={11} rx={3} fill={GUN_D} />
    <path d="M8 6 L25 6 L18 35 L1 35 Z" fill={GUN_D} />
    <rect x={38} y={8} width={46} height={38} rx={5} fill={GUN_D} />
    <path d="M62 10 Q30 -4 44 -24" fill="none" stroke={C.yellow} strokeWidth={7} strokeDasharray="5 4" />
    <rect x={100} y={-20} width={128} height={19} rx={7} fill={GUN} />
    {heat > 0 ? <rect x={100} y={-20} width={128} height={19} rx={7} fill={C.red} opacity={0.55 * heat} /> : null}
    {[114, 132, 150, 168, 186, 204, 218].map((x) => (
      <circle key={x} cx={x} cy={-10.5} r={3.6} fill={C.stage} />
    ))}
    <rect x={226} y={-14.5} width={32} height={8} fill={GUN_D} />
    <rect x={256} y={-18} width={16} height={15} rx={3} fill={GUN} />
    <path d="M112 -20 Q135 -42 158 -20" fill="none" stroke={GUN_D} strokeWidth={5} />
    <path d="M198 -2 L172 22 M198 -2 L186 27" stroke={GUN_D} strokeWidth={5} strokeLinecap="round" />
    <path d="M-8 -22.5 L100 -22.5 M104 -18.5 L224 -18.5" stroke={rgba('#FFFFFF', 0.5)} strokeWidth={2} />
  </g>
);

const gunnerAt = (s: ShowdownSpec, p: Plan, t: number) => {
  const S = FIG;
  const inK = E.out(clamp01((t - s.reveal) / 0.28));
  const aimK = E.out(clamp01((t - s.reveal - 0.12) / 0.2));
  const firing = t >= s.fire && t < p.burstEnd;
  const shot = firing ? Math.floor((t - s.fire) / p.every) : -1;
  const ph = firing ? ((t - s.fire) / p.every) % 1 : 1;
  const kick = firing ? (1 - ph) ** 2 : 0;
  const relax = clamp01((t - p.burstEnd) / 0.5);
  const x = mix(W + 160, GX, inK) + 7 * kick;
  const ang = mix(-34, 0, aimK) + (firing ? 2.4 * kick * (rnd(shot) - 0.3) : 0) - 7 * E.inOut(relax);
  const pose: Pose = {lean: -0.13 - 0.05 * kick + 0.05 * E.inOut(relax), armF: [0, 0], armB: [0, 0], legF: [0.52, 0.12], legB: [-0.44, -0.06], head: 0.12};
  const r = rig(pose, -1, S);
  // 枪：枪托抵在腰侧，朝左；局部坐标 → 人偶坐标
  const A = {x: r.hip.x + 4 * S, y: r.hip.y - 44 * S};
  const th = (ang * Math.PI) / 180;
  const gp = (lx: number, ly: number): V => ({x: A.x - GS * S * (lx * Math.cos(th) + ly * Math.sin(th)), y: A.y + GS * S * (-lx * Math.sin(th) + ly * Math.cos(th))});
  const armF = reach(r.sh, gp(150, 2), BONE.upper * S, BONE.fore * S);
  const armB = reach(r.sh, gp(12, 16), BONE.upper * S, BONE.fore * S);
  return {x, ang, kick, shot, firing, relax, r: {...r, armF, armB}, A, gp};
};

// ── 名牌 ──
const Plate: React.FC<{cx: number; cy: number; text: string; tone: string; k: number; lit?: number; dim?: number; tilt?: number}> = ({cx, cy, text, tone, k, lit = 0, dim = 0, tilt = 0}) => (
  <div style={{position: 'absolute', left: cx - 300, width: 600, top: cy - 44, display: 'flex', justifyContent: 'center', opacity: k * (1 - 0.4 * dim), filter: `${k < 1 ? `blur(${(1 - k) * 14}px) ` : ''}${dim > 0 ? `grayscale(${0.8 * dim}) brightness(${1 - 0.3 * dim})` : ''}` || undefined, transform: `scale(${mix(1.08, 1, k)}) rotate(${tilt}deg)`}}>
    <div
      style={{
        position: 'relative',
        height: 88,
        padding: '0 30px',
        display: 'flex',
        alignItems: 'center',
        borderRadius: 18,
        background: `linear-gradient(135deg, ${rgba(tone, 0.72)}, ${rgba('#0E0D0B', 0.78)})`,
        border: `1.5px solid ${rgba('#FFFFFF', 0.28)}`,
        boxShadow: `inset 0 1.5px 0 ${rgba('#FFFFFF', 0.35)}, 0 12px 28px rgba(0,0,0,0.45)${lit > 0 ? `, 0 0 ${40 * lit}px ${rgba(C.yellow, 0.55 * lit)}` : ''}`,
        overflow: 'hidden',
      }}
    >
      {lit > 0 ? <div style={{position: 'absolute', inset: 0, background: `linear-gradient(135deg, ${C.yellow}, #E8A91E)`, opacity: lit}} /> : null}
      <div style={{position: 'relative', fontFamily: F.smiley, fontSize: 64, lineHeight: 1, whiteSpace: 'nowrap', letterSpacing: '0.03em', color: lit > 0.5 ? C.ink : C.cream, textShadow: lit > 0.5 ? undefined : '0 2px 8px rgba(0,0,0,0.4)'}}>{text}</div>
    </div>
  </div>
);
const PLATE_L = 270;
const PLATE_R = 758;

export const Showdown: React.FC<{spec: ShowdownSpec; /** all 一层画完；under / over 分两层（见文件头） */ layer?: 'all' | 'under' | 'over'}> = ({spec: s, layer = 'all'}) => {
  const t = useSec();
  const lt = useKitTheme().light;
  const p = planOf(s);
  const labelAt = s.left?.labelAt ?? s.at;
  if (t < Math.min(s.at, labelAt) || t >= s.until + OUT) return null;
  const outK = t >= s.until ? 1 - E.in(clamp01((t - s.until) / OUT)) : 1;
  const sceneK = E.out(clamp01((t - s.at) / 0.3)) * outK;
  const S = FIG;
  const sw = swordAt(s, p, t);
  const gn = gunnerAt(s, p, t);
  const shake = gn.firing ? {x: (rnd(Math.floor(t * 30)) - 0.5) * 7, y: (rnd(Math.floor(t * 30) + 7) - 0.5) * 4} : {x: 0, y: 0};

  // 砍刀：在手里 → 倒地那一下脱手，转着飞到两人中间，刀尖插进地里晃两下
  const gripLocal = sw.r.armF.e;
  const TIP = 184 * S;
  const at0 = swordAt(s, p, p.fallAt);
  const m0 = toWorld(at0.r.armF.e, at0.x, at0.r.foot, at0.rot, at0.lift);
  const a0 = (Math.atan2(Math.cos(at0.blade), Math.sin(at0.blade)) * 180) / Math.PI;
  const TL = p.stickAt - p.fallAt;
  const stick = {x: 580, y: GY + 16};
  const g = 1000;
  let machete: {tr: string; flying: boolean};
  if (t < p.fallAt) {
    const hd = toWorld(gripLocal, sw.x, sw.r.foot, sw.rot, sw.lift);
    machete = {tr: `translate(${hd.x},${hd.y}) rotate(${(Math.atan2(Math.cos(sw.blade), Math.sin(sw.blade)) * 180) / Math.PI}) scale(${S})`, flying: false};
  } else if (t < p.stickAt) {
    const q = t - p.fallAt;
    const yEnd = stick.y - TIP;
    const vy = (yEnd - m0.y - 0.5 * g * TL * TL) / TL;
    const hx = mix(m0.x, stick.x, q / TL);
    const hy = m0.y + vy * q + 0.5 * g * q * q;
    machete = {tr: `translate(${hx},${hy}) rotate(${mix(a0, 90 + 360, q / TL)}) scale(${S})`, flying: true};
  } else {
    const q = t - p.stickAt;
    const wob = 10 * Math.exp(-5 * q) * Math.sin(24 * q);
    machete = {tr: `translate(${stick.x},${stick.y}) rotate(${90 + wob}) translate(${-TIP},0) scale(${S})`, flying: false};
  }
  const glint = t >= s.charge && t < s.charge + 0.4 ? Math.sin(Math.PI * clamp01((t - s.charge - 0.08) / 0.3)) : 0;

  // 斗笠：第一发打中时飞掉
  const hatLocal = seg(sw.r.head, Math.PI - sw.pose.lean, 12 * S, 1);
  const h0s = swordAt(s, p, p.firstHit);
  const h0 = toWorld(seg(h0s.r.head, Math.PI - h0s.pose.lean, 12 * S, 1), h0s.x, h0s.r.foot, 0);
  let hat: string;
  if (t < p.firstHit) {
    const hw = toWorld(hatLocal, sw.x, sw.r.foot, sw.rot, sw.lift);
    hat = `translate(${hw.x},${hw.y}) rotate(${(-sw.pose.lean * 180) / Math.PI})`;
  } else {
    const HL = 0.75;
    const q = Math.min(HL, t - p.firstHit);
    const yEnd = GY - 6;
    const vy = (yEnd - h0.y - 0.5 * 1700 * HL * HL) / HL;
    const rest = t - p.firstHit - HL;
    hat = `translate(${h0.x - 150 * (q / HL)},${h0.y + vy * q + 0.5 * 1700 * q * q}) rotate(${-360 * (q / HL) + (rest > 0 ? 7 * Math.exp(-6 * rest) * Math.sin(20 * rest) : 0)})`;
  }

  // 枪口、抛壳口的画面坐标
  const gw = (lx: number, ly: number) => toWorld(gn.gp(lx, ly), gn.x, gn.r.foot, 0);
  const muzzle = gw(MUZZLE.x, MUZZLE.y);
  const port = gw(PORT.x, PORT.y);
  const chestY = GY - 205 * S;
  const tintHit = sw.kick;

  // 人偶：后手后腿（暗一档）→ 前腿 → 躯干；衣服另画
  const figure = (r: ReturnType<typeof rig>, f: number, col: string, colB: string) => (
    <>
      <LimbLine l={r.armB} w={22 * S} col={colB} />
      <LimbLine l={r.legB} w={29 * S} col={colB} />
      <Foot l={r.legB} f={f} S={S} col={colB} />
      <LimbLine l={r.legF} w={30 * S} col={col} />
      <Foot l={r.legF} f={f} S={S} col={col} />
      <line x1={r.hip.x} y1={r.hip.y} x2={r.neck.x} y2={r.neck.y} stroke={col} strokeWidth={54 * S} strokeLinecap="round" />
    </>
  );
  /** 躯干上的一点：k = 0 髋、1 脖子 */
  const onTorso = (r: ReturnType<typeof rig>, k: number): V => ({x: mix(r.hip.x, r.neck.x, k), y: mix(r.hip.y, r.neck.y, k)});
  const swTr = `translate(${sw.x},${GY - sw.lift}) rotate(${sw.rot}) translate(0,${-sw.r.foot})`;
  const gnTr = `translate(${gn.x},${GY}) translate(0,${-gn.r.foot})`;
  // 亮色：奶油底上人偶换深色（左边深卡其、右边墨黑），中弹闪白换成闪墨
  const flash = lt ? C.ink : '#FFFFFF';
  const swCol = tintHit > 0 ? flash : lt ? '#8C7656' : SW;
  const swColB = tintHit > 0 ? flash : lt ? '#5C4E3C' : SW_B;
  const gnCol = lt ? C.ink : GN;
  const gnColB = lt ? '#4A4540' : GN_B;
  /** 场景里的淡线、地光、尘土：暗底用奶油，亮底用墨 */
  const haze = (a: number) => (lt ? rgba(C.ink, a * 0.6) : rgba(C.cream, a));
  // 左边的人：长衫下摆 + 腰带
  const tunic = (() => {
    const a = onTorso(sw.r, 0.12);
    const b = seg(sw.r.hip, -sw.pose.lean * 0.4, 46 * S, 1);
    const w1 = onTorso(sw.r, 0.16);
    const nx = Math.cos(sw.pose.lean);
    const ny = Math.sin(sw.pose.lean);
    return (
      <>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={swCol} strokeWidth={66 * S} strokeLinecap="butt" />
        <line x1={w1.x - nx * 29 * S} y1={w1.y - ny * 29 * S} x2={w1.x + nx * 29 * S} y2={w1.y + ny * 29 * S} stroke={tintHit > 0 ? flash : '#8A6B3D'} strokeWidth={13 * S} />
      </>
    );
  })();
  // 右边的人：深色背心 + 斜挎弹带 + 头巾（两条飘带，开火时抖得快）
  const vest = (() => {
    const a = onTorso(gn.r, 0.2);
    const b = onTorso(gn.r, 0.86);
    const c = onTorso(gn.r, 0.12);
    const d = onTorso(gn.r, 0.92);
    return (
      <>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={VEST} strokeWidth={56 * S} strokeLinecap="butt" />
        <line x1={c.x + 24 * S} y1={c.y} x2={d.x - 24 * S} y2={d.y} stroke={C.yellow} strokeWidth={9 * S} strokeDasharray={`${6 * S} ${4 * S}`} />
      </>
    );
  })();
  const headband = (() => {
    const hd = gn.r.head;
    const back = {x: hd.x + 28 * S, y: hd.y - 6 * S};
    const sp = gn.firing ? 30 : 7;
    const tail = (off: number, len: number) => {
      const pts = Array.from({length: 7}, (_, i) => `${back.x + (i / 6) * len * S},${back.y + off * S + Math.sin(t * sp - i * 0.9 + off) * (2 + i * 1.6) * S + i * 2.2 * S}`);
      return <polyline points={pts.join(' ')} fill="none" stroke={C.red} strokeWidth={9 * S} strokeLinecap="round" strokeLinejoin="round" />;
    };
    return (
      <>
        {tail(-2, 70)}
        {tail(8, 54)}
        <line x1={hd.x - 29 * S} y1={hd.y - 10 * S} x2={back.x} y2={back.y} stroke={C.red} strokeWidth={13 * S} strokeLinecap="round" />
      </>
    );
  })();

  // 名牌
  const lk = E.out(clamp01((t - labelAt) / 0.15));
  const from = s.left?.labelFrom ?? {x: PLATE_L, y: SHOWDOWN.plateY};
  const mv = E.inOut(clamp01((t - s.at) / 0.45));
  const lpos = {x: mix(from.x, PLATE_L, mv), y: mix(from.y, SHOWDOWN.plateY, mv)};
  const ldim = clamp01((t - p.landAt) / 0.3);
  const rk = E.out(clamp01((t - s.reveal - 0.1) / 0.15));
  const litAt = s.right?.litAt ?? p.landAt + 0.15;
  const rlit = E.out(clamp01((t - litAt) / 0.15));
  const under = layer !== 'over';
  const over = layer !== 'under';
  const lineK = E.out(clamp01((t - s.at) / 0.35));
  const hatFlying = t >= p.firstHit;
  const hand = toWorld(gripLocal, sw.x, sw.r.foot, sw.rot, sw.lift);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{opacity: sceneK}}>
        <svg width={W} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
          <defs>
            <linearGradient id={`sd-floor-${layer}`} x1="0" y1={GY} x2="0" y2={GY + 120} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={lt ? C.ink : C.cream} stopOpacity={lt ? 0.06 : 0.1} />
              <stop offset="1" stopColor={lt ? C.ink : C.cream} stopOpacity={0} />
            </linearGradient>
            <radialGradient id={`sd-flash-${layer}`}>
              <stop offset="0" stopColor={C.yellow} stopOpacity={0.55} />
              <stop offset="1" stopColor={C.yellow} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={`sd-spot-${layer}`}>
              <stop offset="0" stopColor={lt ? C.ink : C.cream} stopOpacity={lt ? 0.09 : 0.16} />
              <stop offset="1" stopColor={lt ? C.ink : C.cream} stopOpacity={0} />
            </radialGradient>
            <radialGradient id={`sd-sun-${layer}`}>
              <stop offset="0" stopColor={C.red} stopOpacity={0.3} />
              <stop offset="0.6" stopColor={C.red} stopOpacity={0.1} />
              <stop offset="1" stopColor={C.red} stopOpacity={0} />
            </radialGradient>
            <clipPath id={`sd-sky-${layer}`}>
              <rect x={0} y={0} width={W} height={GY} />
            </clipPath>
          </defs>
          <g transform={`translate(${shake.x},${shake.y})`}>
            {under ? (
              <>
                {/* 远处：落日 + 两道沙丘；地面一条线从中间往两边画开，线下一层淡光；两人脚下各一块地光 */}
                <g clipPath={`url(#sd-sky-${layer})`}>
                  <circle cx={600} cy={GY + 6} r={260} fill={`url(#sd-sun-${layer})`} />
                  <circle cx={600} cy={GY + 6} r={104} fill={rgba(C.red, 0.5)} />
                  <path d={`M0 ${GY} L0 ${GY - 46} Q170 ${GY - 96} 350 ${GY - 52} T700 ${GY - 64} T${W} ${GY - 40} L${W} ${GY} Z`} fill={haze(0.05)} />
                  <path d={`M0 ${GY} L0 ${GY - 18} Q260 ${GY - 54} 520 ${GY - 22} T${W} ${GY - 30} L${W} ${GY} Z`} fill={haze(0.05)} />
                </g>
                <rect x={0} y={GY} width={W} height={120} fill={`url(#sd-floor-${layer})`} />
                <ellipse cx={sw.x} cy={GY + 4} rx={170} ry={28} fill={`url(#sd-spot-${layer})`} />
                {t >= s.reveal ? <ellipse cx={gn.x} cy={GY + 4} rx={180} ry={28} fill={`url(#sd-spot-${layer})`} /> : null}
                <line x1={540 - 540 * lineK} y1={GY} x2={540 + 540 * lineK} y2={GY} stroke={haze(0.45)} strokeWidth={3} />

                {/* 冲的时候身后的速度线 */}
                {t >= p.dashAt && t < p.firstHit
                  ? [0, 1, 2].map((i) => {
                      const k = clamp01((t - p.dashAt) / 0.15);
                      return <line key={i} x1={sw.x - 70 - i * 26} y1={GY - 90 * S - i * 70 * S} x2={sw.x - 70 - i * 26 - 130 * k} y2={GY - 90 * S - i * 70 * S} stroke={haze(0.5)} strokeWidth={6} strokeLinecap="round" />;
                    })
                  : null}

                {/* 左边的人 */}
                <g transform={swTr}>
                  {figure(sw.r, 1, swCol, swColB)}
                  {tunic}
                  <circle cx={sw.r.head.x} cy={sw.r.head.y} r={BONE.head * S} fill={swCol} />
                  <LimbLine l={sw.r.armF} w={23 * S} col={swCol} />
                </g>

                {/* 落地：一团尘 + 头顶转圈的小星星 */}
                {t >= p.landAt
                  ? [0, 1, 2, 3, 4, 5].map((i) => {
                      const q = clamp01((t - p.landAt) / 0.6);
                      return <circle key={i} cx={sw.x - 170 * S + (i - 2.5) * 70 + (i - 2.5) * 30 * q} cy={GY - 10 - 50 * q * (0.5 + rnd(i))} r={14 + 28 * q} fill={haze(0.3 * (1 - q))} />;
                    })
                  : null}
                {t >= p.landAt + 0.1
                  ? [0, 1, 2].map((i) => {
                      const a = (t - p.landAt) * 5 + (i * Math.PI * 2) / 3;
                      const k = E.out(clamp01((t - p.landAt - 0.1) / 0.2));
                      const hw = toWorld(sw.r.head, sw.x, sw.r.foot, sw.rot, sw.lift);
                      return (
                        <g key={i} transform={`translate(${hw.x + Math.cos(a) * 52},${hw.y - 70 + Math.sin(a) * 15}) scale(${0.4 * k * (0.8 + 0.2 * Math.sin(a))})`}>
                          <path d="M0 -34 L8 -8 L34 0 L8 8 L0 34 L-8 8 L-34 0 L-8 -8 Z" fill={lt ? '#E8A91E' : C.yellow} />
                        </g>
                      );
                    })
                  : null}

                {/* 右边的人 + 枪 */}
                {t >= s.reveal ? (
                  <g transform={gnTr}>
                    {figure(gn.r, -1, gnCol, gnColB)}
                    {vest}
                    <g transform={`translate(${gn.A.x},${gn.A.y}) scale(${-GS * S},${GS * S}) rotate(${-gn.ang})`}>
                      <Gun heat={t >= p.burstEnd ? 1 - clamp01((t - p.burstEnd) / 1.2) : gn.firing ? clamp01((t - s.fire) / (p.burstEnd - s.fire)) : 0} />
                    </g>
                    <circle cx={gn.r.head.x} cy={gn.r.head.y} r={BONE.head * S} fill={gnCol} />
                    {headband}
                    <LimbLine l={gn.r.armB} w={22 * S} col={gnCol} />
                    <LimbLine l={gn.r.armF} w={23 * S} col={gnCol} />
                  </g>
                ) : null}

                {/* 每一发：枪口火光、弹道、弹壳、打中的火星 */}
                {Array.from({length: p.shots}, (_, k) => {
                  const t0 = s.fire + k * p.every;
                  if (t < t0) return null;
                  const q = t - t0;
                  const hit = k < p.hits;
                  const life = hit ? FLY : 0.2;
                  const end = hit ? {x: X1 + 24 - k * 8, y: chestY + (rnd(k * 3.3) - 0.5) * 100} : {x: -140, y: muzzle.y - 30 + (rnd(k * 5.1) - 0.5) * 80};
                  const pk = clamp01(q / life);
                  const head = {x: mix(muzzle.x, end.x, pk), y: mix(muzzle.y, end.y, pk)};
                  const len = Math.hypot(end.x - muzzle.x, end.y - muzzle.y);
                  const tk = Math.max(0, pk - 150 / len);
                  const tail = {x: mix(muzzle.x, end.x, tk), y: mix(muzzle.y, end.y, tk)};
                  const sq = q - FLY;
                  const land = 0.55 + rnd(k * 2.1) * 0.15;
                  const cq = Math.min(q, land);
                  return (
                    <g key={k}>
                      {q < 0.065 ? (
                        <g transform={`translate(${muzzle.x},${muzzle.y})`}>
                          <circle r={210} fill={`url(#sd-flash-${layer})`} />
                          <g transform={`rotate(${rnd(k) * 60 - 30}) scale(${1.1 + rnd(k + 2) * 0.6})`}>
                            <path d="M0 0 L-26 -40 L-34 -12 L-92 -6 L-36 6 L-30 34 L0 0 Z" fill={C.yellow} />
                            <path d="M0 0 L-16 -18 L-22 -5 L-56 -3 L-22 5 L-16 16 Z" fill="#FFFFFF" />
                          </g>
                        </g>
                      ) : null}
                      {q < life ? (
                        <>
                          <line x1={tail.x} y1={tail.y} x2={head.x} y2={head.y} stroke={lt ? rgba('#E8A91E', 0.55) : rgba(C.yellow, 0.4)} strokeWidth={16} strokeLinecap="round" />
                          <line x1={tail.x} y1={tail.y} x2={head.x} y2={head.y} stroke={lt ? C.red : '#FFF6D0'} strokeWidth={6} strokeLinecap="round" />
                        </>
                      ) : null}
                      {hit && sq >= 0 && sq < 0.16
                        ? [0, 1, 2, 3, 4, 5, 6].map((i) => {
                            const a = (i / 7) * Math.PI * 2 + rnd(k + i);
                            const r0 = 10 + 80 * (sq / 0.16);
                            return <line key={i} x1={end.x + Math.cos(a) * r0} y1={end.y + Math.sin(a) * r0} x2={end.x + Math.cos(a) * (r0 + 30)} y2={end.y + Math.sin(a) * (r0 + 30)} stroke={i % 2 ? C.yellow : lt ? C.red : '#FFFFFF'} strokeWidth={7} strokeLinecap="round" opacity={1 - sq / 0.16} />;
                          })
                        : null}
                      {q < land + 0.5 ? (
                        <g transform={`translate(${port.x + (40 + rnd(k * 1.7) * 60) * cq},${Math.min(GY - 5, port.y - (330 + rnd(k * 4.2) * 150) * cq + 0.5 * 1900 * cq ** 2)}) rotate(${cq * 900})`} opacity={1 - clamp01((q - land) / 0.5)}>
                          <rect x={-9} y={-4} width={18} height={8} rx={2} fill={C.yellow} />
                        </g>
                      ) : null}
                    </g>
                  );
                })}

                {/* 打完：枪口冒烟 */}
                {t >= p.burstEnd
                  ? [0, 1, 2, 3, 4].map((i) => {
                      const age = t - p.burstEnd - i * 0.16;
                      if (age < 0) return null;
                      const q = (age % 1.3) / 1.3;
                      const fade = 1 - clamp01((t - p.burstEnd - 1.6) / 0.8);
                      return <circle key={i} cx={muzzle.x - 8 + Math.sin(q * 5 + i) * 10} cy={muzzle.y - 6 - 120 * q} r={9 + 24 * q} fill={haze(0.28 * (1 - q) * fade)} />;
                    })
                  : null}
              </>
            ) : null}

            {over ? (
              <>
                {/* 上层：砍刀（握着时补一只拳头盖住刀柄）和飞掉的斗笠——会压到人物卡片的下沿 */}
                <g transform={machete.tr}>
                  <Machete glint={glint} light={lt} />
                </g>
                {t < p.fallAt ? <circle cx={hand.x} cy={hand.y} r={13 * S} fill={swCol} /> : null}
                {layer === 'all' || hatFlying ? (
                  <g transform={hat}>
                    <Hat S={S} />
                  </g>
                ) : null}
              </>
            ) : null}
            {/* 斗笠戴在头上时跟着人在下层（分层时） */}
            {layer === 'under' && !hatFlying ? (
              <g transform={hat}>
                <Hat S={S} />
              </g>
            ) : null}
          </g>
        </svg>
      </AbsoluteFill>
      {/* 名牌写的是“谁”，武器不写字 */}
      {under && s.left && t >= labelAt ? <Plate cx={lpos.x} cy={lpos.y} text={s.left.label} tone={C.red} k={lk * (t >= s.until ? outK : 1)} dim={ldim} tilt={-4 * ldim} /> : null}
      {under && s.right && t >= s.reveal + 0.1 ? <Plate cx={PLATE_R} cy={SHOWDOWN.plateY} text={s.right.label} tone={C.teal} k={rk * outK} lit={rlit} /> : null}
    </AbsoluteFill>
  );
};

/** 声音都挂在动作上：刀光、拉栓、逐发枪声（第一发最响，后面轮换轻重）、倒地、插地；名牌点亮一声叮 */
export const showdownSfx = (s: ShowdownSpec, fps: number): SfxHit[] => {
  const p = planOf(s);
  const f = (x: number) => Math.round(x * fps);
  return [
    {at: f(s.at), name: 'whoosh-soft', volume: 0.18},
    {at: f(s.charge + 0.1), name: 'blade', volume: 0.3},
    {at: f(s.reveal), name: 'whoosh-fast', volume: 0.2},
    {at: f(s.reveal + 0.16), name: 'gun-cock', volume: 0.3},
    ...Array.from({length: p.shots}, (_, k): SfxHit => ({at: f(s.fire + k * p.every), name: 'gunshot', volume: k === 0 ? 0.32 : [0.22, 0.26, 0.2][k % 3]})),
    {at: f(p.landAt), name: 'land', volume: 0.34},
    {at: f(p.landAt), name: 'subdrop', volume: 0.16},
    {at: f(p.stickAt), name: 'knock', volume: 0.3},
    ...(s.right ? [{at: f(s.right.litAt ?? p.landAt + 0.15), name: 'ding' as const, volume: 0.24}] : []),
  ];
};

/** 关键时刻（片子里要把别的动作对上去时用）：倒地开始、落地、砍刀插地、最后一发 */
export const showdownTimes = (s: ShowdownSpec) => {
  const p = planOf(s);
  return {dashAt: p.dashAt, firstHit: p.firstHit, fallAt: p.fallAt, landAt: p.landAt, stickAt: p.stickAt, burstEnd: p.burstEnd};
};
