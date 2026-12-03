// 人物调色（竖版，2026-10-18 作者：加滤镜，让皮肤粉白一些）。
// 只作用在人物视频层（Presenter 里），字幕、花字、卡片不受影响。
//   pinkWhite：整幅只轻轻提亮；皮肤单独调（提亮 + 去黄 + 粉调 + 柔光）。
//     皮肤区域按颜色算：肤色是“红 > 绿 > 蓝、红蓝差大”，树叶、白衣服、天空都不在里面，所以背景不会被染粉。
//   strength 0–1 控制力度；none = 原片。
// 用 SVG 滤镜在浏览器里逐帧算，预览和渲染结果一致。
import React from 'react';
import {mix} from './time';

export type GradeKind = 'none' | 'pinkWhite';

const f = (x: number) => x.toFixed(4);

export const GradeFilter: React.FC<{id: string; kind: GradeKind; strength?: number}> = ({id, kind, strength = 1}) => {
  if (kind === 'none') return null;
  const k = Math.max(0, Math.min(1, strength));
  const m = (a: number, b: number) => f(mix(a, b, k));
  // 皮肤调色矩阵：R 提、G 略压（去黄偏粉）、B 提（去黄），再加亮度底
  const skin = [
    [m(1, 1.06), 0, 0, 0, m(0, 0.05)],
    [0, m(1, 0.97), m(0, 0.02), 0, m(0, 0.035)],
    [m(0, 0.02), 0, m(1, 1.05), 0, m(0, 0.06)],
    [0, 0, 0, 1, 0],
  ];
  // 肤色遮罩：alpha = 2.4R − 1.3G − 1.1B − 0.04（乘力度），再柔化边缘
  const mask = [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [f(2.4 * k), f(-1.3 * k), f(-1.1 * k), 0, f(-0.04 * k)],
  ];
  const mat = (rows: (number | string)[][]) => rows.map((r) => r.join(' ')).join('  ');
  return (
    <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
      <defs>
        <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          {/* 整幅：中间调轻提一点 */}
          <feComponentTransfer in="SourceGraphic" result="base">
            <feFuncR type="gamma" amplitude="1" exponent={m(1, 0.95)} offset="0" />
            <feFuncG type="gamma" amplitude="1" exponent={m(1, 0.95)} offset="0" />
            <feFuncB type="gamma" amplitude="1" exponent={m(1, 0.95)} offset="0" />
          </feComponentTransfer>
          {/* 皮肤：粉白 */}
          <feColorMatrix in="base" type="matrix" values={mat(skin)} result="tone" />
          <feColorMatrix in="tone" type="saturate" values={m(1, 0.93)} result="sat" />
          <feComponentTransfer in="sat" result="lift">
            <feFuncR type="gamma" amplitude="1" exponent={m(1, 0.86)} offset="0" />
            <feFuncG type="gamma" amplitude="1" exponent={m(1, 0.86)} offset="0" />
            <feFuncB type="gamma" amplitude="1" exponent={m(1, 0.86)} offset="0" />
          </feComponentTransfer>
          <feGaussianBlur in="lift" stdDeviation={5} result="blur" />
          <feComponentTransfer in="blur" result="glow">
            <feFuncA type="linear" slope={m(0, 0.3)} />
          </feComponentTransfer>
          <feBlend in="glow" in2="lift" mode="screen" result="skinLook" />
          {/* 肤色遮罩 */}
          <feColorMatrix in="SourceGraphic" type="matrix" values={mat(mask)} result="maskRaw" />
          <feGaussianBlur in="maskRaw" stdDeviation={2.5} result="mask" />
          <feComposite in="skinLook" in2="mask" operator="in" result="skinOnly" />
          <feMerge>
            <feMergeNode in="base" />
            <feMergeNode in="skinOnly" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
};
