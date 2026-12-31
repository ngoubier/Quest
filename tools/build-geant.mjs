// Sculpte le géant endormi (game/geant/) une fois pour toutes, et range le résultat dans game/geant/sculpture.js.
// À relancer si la forme du géant change (game/geant/corps.js) : node tools/build-geant.mjs
import { writeFileSync } from 'node:fs';
import { dist, normal, stuff } from '../game/geant/corps.js';
import { GRID, cube } from '../game/geant/peau.js';

const { cell, from: O, size: [nx, ny, nz] } = GRID, B = 8, { min, max, abs, round } = Math;
const F = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)).fill(9), half = (B * cell) / 2, live = [];
const body = (i, j, k) => dist(O[0] + i * cell, O[1] + j * cell, O[2] + k * cell, false);
// les blocs de 8 cubes loin de la peau ne sont pas calculés
for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
  if (abs(dist(O[0] + i * cell + half, O[1] + j * cell + half, O[2] + k * cell + half, false)) > (half * 1.75 + cell * 2) * 1.5) continue;
  live.push([i, j, k]);
  for (let c = k; c <= min(nz, k + B); c++) for (let b = j; b <= min(ny, j + B); b++) for (let a = i; a <= min(nx, i + B); a++) { const q = cube(a, b, c); if (F[q] === 9) F[q] = body(a, b, c); }
}
// un point par cube que la peau traverse, au milieu des coupures (« surface nets »)
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], V = [], g = new Array(8);
for (const [i0, j0, k0] of live) for (let k = k0; k < min(nz, k0 + B); k++) for (let j = j0; j < min(ny, j0 + B); j++) for (let i = i0; i < min(nx, i0 + B); i++) {
  let m = 0;
  for (let c = 0; c < 8; c++) if ((g[c] = F[cube(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) < 0) m |= 1 << c;
  if (m === 0 || m === 255) continue;
  const p = [0, 0, 0]; let n = 0;
  for (const [a, b] of EDGES) { if (g[a] < 0 === g[b] < 0) continue; const t = g[a] / (g[a] - g[b]); for (let q = 0; q < 3; q++) p[q] += ((a >> q) & 1) + (((b >> q) & 1) - ((a >> q) & 1)) * t; n++; }
  V.push({ id: cube(i, j, k), c: [i, j, k], p: p.map((v) => v / n) });
}
V.sort((a, b) => a.id - b.id);

const byte = (v) => max(0, min(255, round(v))), ids = [], planes = Array.from({ length: 8 }, () => new Uint8Array(V.length)), q = [0, 0, 0]; let last = 0;
V.forEach(({ id, c, p }, i) => {
  let d = id - last; last = id; do { ids.push((d & 127) | (d > 127 ? 128 : 0)); d >>>= 7; } while (d);
  const [x, y, z] = p.map((v, k) => O[k] + (c[k] + v) * cell); normal(x, y, z, q, false, 0.3);
  const s = abs(q[0]) + abs(q[1]) + abs(q[2]); let [u, v] = [q[0] / s, q[1] / s]; if (q[2] < 0) [u, v] = [(1 - abs(v)) * (u < 0 ? -1 : 1), (1 - abs(u)) * (v < 0 ? -1 : 1)];
  const open = (r) => 255 * max(0, min(1, dist(x + q[0] * r, y + q[1] * r, z + q[2] * r, false) / r)), f = F[id] < 0;
  const ways = [1, nx + 1, (nx + 1) * (ny + 1)].map((n) => (f === F[id + n] < 0 ? 0 : f ? 1 : 2));
  [p[0] * 255, p[1] * 255, p[2] * 255, (u + 1) * 127.5, (v + 1) * 127.5, open(1.6), open(6), stuff(x, y, z, false) + 8 * (ways[0] + 3 * ways[1] + 9 * ways[2])].forEach((n, k) => (planes[k][i] = byte(n)));
});
const out = Buffer.concat([Buffer.from(new Uint32Array([V.length]).buffer), Buffer.from(ids), ...planes]);
writeFileSync(new URL('../game/geant/sculpture.js', import.meta.url), `// La peau du géant, sculptée par tools/build-geant.mjs : ne pas modifier à la main. Relue par peau.js.\nexport default '${out.toString('base64')}';\n`);
console.log(V.length, 'points,', (out.length / 1e6).toFixed(2), 'Mo');
