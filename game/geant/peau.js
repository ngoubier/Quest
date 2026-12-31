// LA PEAU DU GÉANT : relit sculpture.js, calculée une fois pour toutes par tools/build-geant.mjs (le téléphone n'a plus qu'à la déplier).
// La sculpture est faite dans une grille de petits cubes : au plus un point par cube, et un carré autour de chaque arête qui traverse la peau.
export const GRID = { cell: 0.7, from: [-39, -1, -74], size: [112, 138, 198] };
const NX = GRID.size[0] + 1, NY = GRID.size[1] + 1, STEP = [1, NX, NX * NY], { abs, floor, hypot } = Math;
export const cube = (i, j, k) => i + NX * (j + NY * k);

/** Octets, l'un après l'autre : n (4) ; cube de chaque point (écart avec le précédent, 7 bits par octet) ; place dans le cube (x, y, z) ;
 *  normale (2) ; ombre (2) ; matière + 8 × arêtes (3 arêtes, chacune : rien, à l'endroit, à l'envers). */
export function carve(text) {
  const b = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), n = new DataView(b.buffer).getUint32(0, true), id = new Uint32Array(n), at = new Map();
  let o = 4;
  for (let i = 0, v = 0; i < n; i++) {
    let s = 0, d = 0, q;
    do { q = b[o++]; d |= (q & 127) << s; s += 7; } while (q > 127);
    id[i] = v += d;
    at.set(v, i);
  }
  const plane = (k) => b.subarray(o + k * n, o + (k + 1) * n), inside = [plane(0), plane(1), plane(2)], nu = plane(3), nv = plane(4), near = plane(5), far = plane(6), kind = plane(7);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), kd = new Uint8Array(n * 3), I = [];
  for (let i = 0; i < n; i++) {
    const c = [id[i] % NX, floor(id[i] / NX) % NY, floor(id[i] / STEP[2])];
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = GRID.from[k] + (c[k] + inside[k][i] / 255) * GRID.cell;
    let x = nu[i] / 127.5 - 1, y = nv[i] / 127.5 - 1;
    const z = 1 - abs(x) - abs(y);
    if (z < 0) [x, y] = [(1 - abs(y)) * (x < 0 ? -1 : 1), (1 - abs(x)) * (y < 0 ? -1 : 1)];
    const l = hypot(x, y, z);
    nor.set([x / l, y / l, z / l], i * 3);
    kd.set([kind[i] % 8, near[i], far[i]], i * 3);
    for (let k = 0, e = floor(kind[i] / 8); k < 3; k++, e = floor(e / 3)) {
      if (e % 3 === 0) continue;
      const u = STEP[(k + 1) % 3], v = STEP[(k + 2) % 3], B = at.get(id[i] - u), C = at.get(id[i] - u - v), D = at.get(id[i] - v);
      if (B == null || C == null || D == null) continue;
      if (e % 3 === 2) I.push(i, C, B, i, D, C);
      else I.push(i, B, C, i, C, D);
    }
  }
  return { n, pos, nor, kd, index: new Uint32Array(I) };
}
