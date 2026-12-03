// CK38 输入框 / 语音条（2026-10-18 拆《Agent + Remotion》参考片 0:04–0:08、1:43–1:46、2:35–2:40）
// 一个输入框从右侧斜着滑进来，逐字打出一句话 → 发送键变色、按下 → 整条收成一个点 → 点放大成圆形转场，露出下一场。
// voice 模式：输入框换成语音条，波形跟着 levels 跳；chipAt：打出的 “#xxx” 变成一枚标签按钮。
// 用在：AI 账号开场“我只跟 AI 说了一句…”、片尾抛问题、章节转场。时间单位：秒（相对所在 Sequence）。
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, F, H, W} from '../core/tokens';
import {clamp01, E, mix, prog, rgba, useSec} from '../core/time';
import {Icon} from '../core/materials';

export type PromptBarProps = {
  /** 打出来的那句话 */
  text: string;
  mode?: 'text' | 'voice';
  theme?: 'light' | 'dark';
  /** 输入框上方的小字（英文小标），不传不显示 */
  kicker?: string;
  /** 进场时刻 */
  enterAt?: number;
  /** 开始打字（默认进场后 0.35s） */
  typeAt?: number;
  /** 每秒几个字 */
  cps?: number;
  /** 发送键按下 */
  sendAt?: number;
  /** 打出的文字变成一枚标签（适合 #draw 这种指令） */
  chipAt?: number;
  /** 收成一个点 */
  collapseAt?: number;
  /** 点放大成圆形转场，露出 next */
  burstAt?: number;
  /** 圆形转场里露出的下一场 */
  next?: React.ReactNode;
  /** 圆形转场的颜色（next 没给时就是一块纯色） */
  burstColor?: string;
  /** 语音条：每秒 30 个 0–1 的音量值（用真实人声 RMS 驱动）；不给就用模拟波形，调用方要挂 AIBadge kind="sim" */
  levels?: number[];
  /** 输入框中心点与宽度 */
  x?: number;
  y?: number;
  w?: number;
  /** 不画底色（叠在别的画面上用） */
  transparent?: boolean;
};

const BAR_H = 96;

export const PromptBar: React.FC<PromptBarProps> = ({
  text,
  mode = 'text',
  theme = 'light',
  kicker,
  enterAt = 0,
  typeAt,
  cps = 9,
  sendAt,
  chipAt,
  collapseAt,
  burstAt,
  next,
  burstColor,
  levels,
  x = W / 2,
  y = H / 2,
  w = 1040,
  transparent = false,
}) => {
  const t = useSec();
  const light = theme === 'light';
  const typeStart = typeAt ?? enterAt + 0.35;
  const chars = Array.from(text);
  const typed = Math.max(0, Math.min(chars.length, Math.floor((t - typeStart) * cps)));
  const typing = t >= typeStart && typed < chars.length;

  // 进场：从右侧斜着滑进来、略放大，落位后再轻轻推一点（参考 0:04 画面先大后稳）
  const pin = prog(t, enterAt, 0.9, E.out);
  const tx = mix(560, 0, pin);
  const ry = mix(-24, 0, pin);
  const sc = mix(1.18, 1, pin);

  // 发送：按钮先变色，再按下回弹
  const sendOn = sendAt != null ? prog(t, sendAt - 0.25, 0.3) : chars.length > 0 && typed >= chars.length ? 1 : 0;
  const press = sendAt != null ? Math.sin(Math.PI * clamp01((t - sendAt) / 0.18)) : 0;

  // 收起：宽度收成圆，再缩成一个点
  const col = collapseAt != null ? prog(t, collapseAt, 0.7, E.inOut) : 0;
  const dot = collapseAt != null ? prog(t, collapseAt + 0.32, 0.5, E.inOut) : 0;
  const barW = mix(w, BAR_H, col);
  const barScale = mix(1, 0.26, dot);
  const contentA = 1 - clamp01(col * 2.2);

  // 圆形转场
  const burst = burstAt != null ? prog(t, burstAt, 1.1, E.in) : 0;
  const R = Math.hypot(W, H);
  const rad = mix((BAR_H * 0.26) / 2, R, burst);

  const accent = light ? C.teal : C.yellow;
  const barBg = light ? 'linear-gradient(180deg,#FFFFFF 0%,#F6F4F0 100%)' : 'linear-gradient(180deg, rgba(48,44,40,0.96), rgba(22,20,18,0.98))';
  const ink = light ? '#1E1C1A' : C.cream;
  const chip = chipAt != null ? prog(t, chipAt, 0.5, E.back) : 0;

  // 语音条波形
  const bars = 46;
  const wave = Array.from({length: bars}, (_, i) => {
    if (levels && levels.length) {
      const f = Math.floor(t * 30) - (bars - 1 - i);
      return clamp01(levels[Math.max(0, Math.min(levels.length - 1, f))] ?? 0);
    }
    const n = Math.sin(t * 11 + i * 0.9) * 0.5 + Math.sin(t * 5.3 + i * 2.1) * 0.35 + Math.sin(i * 0.37) * 0.25;
    return clamp01(0.2 + 0.55 * Math.abs(n));
  });

  return (
    <AbsoluteFill style={{background: transparent ? undefined : light ? 'radial-gradient(ellipse at 50% 45%, #FBFAF8 0%, #ECEAE6 100%)' : C.stage, perspective: 1600}}>
      {burst < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            transform: `translate(-50%,-50%) translateX(${tx}px) rotateY(${ry}deg) scale(${sc * barScale})`,
            opacity: pin,
          }}
        >
          {kicker ? (
            <div style={{position: 'absolute', left: 26, top: -42, fontFamily: F.mono, fontSize: 18, letterSpacing: '0.24em', color: light ? 'rgba(30,28,26,0.42)' : rgba(C.cream, 0.5), opacity: contentA, whiteSpace: 'nowrap'}}>
              {kicker}
            </div>
          ) : null}
          <div
            style={{
              width: barW,
              height: BAR_H,
              borderRadius: BAR_H / 2,
              background: col > 0.6 ? (light ? C.teal : C.yellow) : barBg,
              boxShadow: light ? '0 26px 60px rgba(40,34,28,0.16), 0 4px 10px rgba(40,34,28,0.08), inset 0 1px 0 #fff' : '0 26px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
              border: light ? '1px solid rgba(30,28,26,0.06)' : `1px solid ${C.line}`,
              display: 'flex',
              alignItems: 'center',
              padding: '0 18px 0 38px',
              boxSizing: 'border-box',
              overflow: 'hidden',
              gap: 18,
            }}
          >
            {mode === 'voice' ? (
              <>
                <div style={{opacity: contentA, flex: 'none'}}>
                  <Icon name="mic" size={34} color={light ? 'rgba(30,28,26,0.55)' : rgba(C.cream, 0.7)} />
                </div>
                <div style={{flex: 1, height: 54, display: 'flex', alignItems: 'center', gap: 4, opacity: contentA}}>
                  {wave.map((v, i) => (
                    <div key={i} style={{flex: 1, height: `${10 + v * 90}%`, borderRadius: 3, background: light ? 'rgba(30,28,26,0.62)' : rgba(C.cream, 0.82)}} />
                  ))}
                </div>
              </>
            ) : (
              <div style={{flex: 1, fontFamily: F.body, fontWeight: 600, fontSize: 38, color: ink, whiteSpace: 'nowrap', overflow: 'hidden', opacity: contentA}}>
                {chip > 0.01 ? (
                  <span
                    // 标签：平的浅色胶囊，不加投影和外圈（投影会被输入框裁掉，看起来像半截圆角框）
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      height: 58,
                      padding: '0 24px 0 18px',
                      boxSizing: 'border-box',
                      borderRadius: 29,
                      verticalAlign: 'middle',
                      background: rgba(accent, light ? 0.12 : 0.18),
                      color: light ? '#1E1C1A' : C.cream,
                      transform: `scale(${mix(0.85, 1, chip)})`,
                      transformOrigin: 'left center',
                    }}
                  >
                    <Icon name="pen" size={30} color={accent} stroke={2.6} />
                    {chars.join('').replace(/^#/, '')}
                  </span>
                ) : (
                  <>
                    {chars.slice(0, typed).join('')}
                    {t >= typeStart && (typing || Math.floor(t * 2.2) % 2 === 0) ? (
                      <span style={{display: 'inline-block', width: 3, height: 42, marginLeft: 3, verticalAlign: -8, background: accent}} />
                    ) : null}
                  </>
                )}
              </div>
            )}
            <div
              style={{
                width: 60,
                height: 60,
                flex: 'none',
                borderRadius: 30,
                background: sendOn > 0.5 ? (light ? '#1E1C1A' : C.yellow) : light ? 'rgba(30,28,26,0.22)' : rgba(C.cream, 0.24),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${1 - 0.14 * press})`,
                opacity: contentA,
                boxShadow: sendOn > 0.5 ? `0 0 0 ${8 * press}px ${rgba(accent, 0.25)}` : undefined,
              }}
            >
              <Icon name="up" size={30} color={sendOn > 0.5 && !light ? C.ink : '#fff'} stroke={2.8} />
            </div>
          </div>
        </div>
      ) : null}
      {burst > 0 ? (
        <AbsoluteFill style={{clipPath: `circle(${rad}px at ${x}px ${y}px)`, background: next ? undefined : burstColor ?? (light ? C.teal : C.yellow)}}>
          {next}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
