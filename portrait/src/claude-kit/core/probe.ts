// 版面探针（2026-11-12，第 0 期）：检查工具渲帧时打开，把这一帧“人物框在哪、脸在哪、画面上每块字在哪”打到浏览器日志里，
// 由 koubo check 收走去算压脸、出界、字太小——不靠人看图。平时渲染不开，零开销。
// 打开方式：渲染时 inputProps 传 {kouboProbe: true}（koubo check 自动传）。输出一行：KOUBO_PROBE {json}
import {useEffect, useRef} from 'react';
import {getInputProps, useCurrentFrame} from 'remotion';

export type ProbeRect = {x: number; y: number; w: number; h: number};
/** map：原片像素 → 屏幕像素（屏幕 = o + 原片 × s）；from = 原片从第几秒播。检查工具用它把 media.json 里真实的脸框换算到屏幕上 */
export type ProbeStage = {box: ProbeRect & {r: number}; face: ProbeRect | null; shape: string; map: {ox: number; oy: number; s: number; from: number}; /** StageShift 实际开启完整原画时才上报；不按人物跟脸要求检查源画内的小窗 */ preserveSource?: boolean};

const on = (): boolean => {
  try {
    return !!(getInputProps() as {kouboProbe?: boolean}).kouboProbe;
  } catch {
    return false;
  }
};
export const PROBE_ON = on();

const r1 = (n: number) => Math.round(n * 10) / 10;

/** 这块字实际有多透明（一路乘上去）、有没有被隐藏 */
const visibleAlpha = (el: Element): number => {
  // 字的颜色自带的透明度（rgba(…, 0.1) 这种装饰字）
  const col = getComputedStyle(el).color.match(/rgba?\(([^)]+)\)/);
  const parts = col ? col[1].split(/[,/ ]+/).filter(Boolean) : [];
  let a = parts.length >= 4 ? Number(parts[3]) : 1;
  for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
    a *= Number(cs.opacity);
    if (a < 0.05) return 0;
  }
  return a;
};

// 渲染时 Remotion 把整个画面挪到屏幕外很远的地方（y ≈ −1000000），量出来的坐标要减掉画面左上角才是画面内坐标
const collectTexts = (ox: number, oy: number, k: number) => {
  const out: {s: string; x: number; y: number; w: number; h: number; fs: number; a: number; u: number}[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Map<Element, {s: string; rects: DOMRect[]}>();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const s = (n.textContent ?? '').trim();
    const el = n.parentElement;
    if (!s || !el || el.closest('[data-koubo-ignore]')) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    const cur = seen.get(el) ?? {s: '', rects: []};
    cur.s += s;
    cur.rects.push(...rects);
    seen.set(el, cur);
  }
  for (const [el, v] of seen) {
    const a = visibleAlpha(el);
    if (a < 0.3) continue;
    const x0 = Math.min(...v.rects.map((r) => r.left));
    const y0 = Math.min(...v.rects.map((r) => r.top));
    const x1 = Math.max(...v.rects.map((r) => r.right));
    const y1 = Math.max(...v.rects.map((r) => r.bottom));
    // 实际字号 = 这一行在画面上的高度（已含 transform 缩放）；一块里多行时取单行高
    const line = Math.min(...v.rects.map((r) => r.height));
    out.push({s: v.s.slice(0, 24), x: r1((x0 - ox) * k), y: r1((y0 - oy) * k), w: r1((x1 - x0) * k), h: r1((y1 - y0) * k), fs: r1(line * k), a: r1(a), u: el.closest('[data-koubo-under]') ? 1 : 0});
  }
  return out;
};

/** 人物框组件里调用：每帧渲完上报一次。返回的 ref 挂在铺满画面的最外层元素上（用它定画面左上角）；canvasW = 画面宽 */
export const useLayoutProbe = (stage: () => ProbeStage | null, canvasW: number) => {
  const frame = useCurrentFrame();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!PROBE_ON || !root.current) return;
    // 这一帧的字都排完了（字体已由 useBrandFonts 的 delayRender 保证加载）
    const o = root.current.getBoundingClientRect();
    const k = o.width > 0 ? canvasW / o.width : 1;
    console.log('KOUBO_PROBE ' + JSON.stringify({f: frame, stage: stage(), texts: collectTexts(o.left, o.top, k)}));
  });
  return root;
};
