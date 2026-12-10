/* Signed distance field for the letter cut-out.
   Felzenszwalb & Huttenlocher's exact squared Euclidean distance transform,
   run once for the inside and once for the outside of a binary mask. */

const INF = 1e20;

/** 1D squared distance transform of f (length n) into d. */
function edt1d(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dq = q - v[k];
    d[q] = dq * dq + f[v[k]];
  }
}

/** Squared distance from every cell to the nearest cell where `target` is true. */
function edt2d(target: (i: number) => boolean, w: number, h: number): Float64Array {
  const grid = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) grid[i] = target(i) ? 0 : INF;
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
  return grid;
}

/** 0…1 field: 0.5 on the letter's edge, rising inside, falling outside so that
 *  the farthest outside cell is exactly 0. A shader threshold moving from 0 to
 *  0.5 therefore shrinks the visible area from the whole facet onto the letter. */
export function signedField(inside: Uint8Array, w: number, h: number): Float32Array {
  const toInside = edt2d((i) => inside[i] === 1, w, h);
  const toOutside = edt2d((i) => inside[i] === 0, w, h);
  let maxOut = 1;
  let maxIn = 1;
  for (let i = 0; i < w * h; i++) {
    if (inside[i]) maxIn = Math.max(maxIn, Math.sqrt(toOutside[i]));
    else maxOut = Math.max(maxOut, Math.sqrt(toInside[i]));
  }
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    out[i] = inside[i] ? 0.5 + (0.5 * Math.sqrt(toOutside[i])) / maxIn : 0.5 - (0.5 * Math.sqrt(toInside[i])) / maxOut;
  }
  return out;
}
