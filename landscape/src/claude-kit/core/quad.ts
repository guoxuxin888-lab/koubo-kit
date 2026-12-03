// 把一个 w×h 的矩形精确贴到任意四边形（屏幕透视）上：返回 CSS matrix3d。
// 用法：<div style={{position:'absolute', left:0, top:0, width:w, height:h, transformOrigin:'0 0', transform: quadMatrix(w, h, quad)}} />
export type QPt = [number, number];
export type Quad = {tl: QPt; tr: QPt; bl: QPt; br: QPt};

const solve = (A: number[][], b: number[]) => {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
};

export const quadMatrix = (w: number, h: number, q: Quad) => {
  const src: QPt[] = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ];
  const dst: QPt[] = [q.tl, q.tr, q.bl, q.br];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(v);
  }
  const [a, bb, c, d, e, f, g, hh] = solve(A, b);
  // 2D 投影矩阵 → CSS matrix3d（列主序）
  return `matrix3d(${a}, ${d}, 0, ${g}, ${bb}, ${e}, 0, ${hh}, 0, 0, 1, 0, ${c}, ${f}, 0, 1)`;
};

export const mixQuad = (a: Quad, b: Quad, p: number): Quad => {
  const m = (x: QPt, y: QPt): QPt => [x[0] + (y[0] - x[0]) * p, x[1] + (y[1] - x[1]) * p];
  return {tl: m(a.tl, b.tl), tr: m(a.tr, b.tr), bl: m(a.bl, b.bl), br: m(a.br, b.br)};
};
