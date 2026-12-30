// Le Volcan Noir en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; lave sous sa croûte, cendres, château de Morgor, forge de Brasier.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, cinder, lampMap, lava, matter, skyEnv } from './matieres.js';
import { OWN, PICK, boulder, campfire, craft, fbm, geometry, hash, range, shop, smooth, tone, vnoise, yard, zones } from './atelier.js';
import { rarer, thin } from './sobre.js';

const { sin, cos, PI, floor, min, max, abs, hypot } = Math;
const STONE = '#4a4249', IRON = '#26242a', BONE = '#b8a890', WOOD = '#4a3428';

/** Pointe de basalte : un rocher étiré, plus étroit en haut. */
function crag(seed) { const g = boulder(seed, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y > -0.1 ? 1 - 0.8 * max(0, min(1, (y + 0.1) / 1.1)) : 1; P.setXYZ(i, P.getX(i) * k + max(0, y) * 0.12, y, P.getZ(i) * k); } g.computeVertexNormals(); return g; }
/** Cristal à six pans, pointe taillée. */
export const shard = (p, x, z, h, r, lean, turn, c) => p.as(L.glace, () => { const g = new THREE.CylinderGeometry(r * 0.75, r, h * 0.78, 6, 1).toNonIndexed(), t = new THREE.ConeGeometry(r * 0.75, h * 0.28, 6, 1).translate(0, h * 0.53, 0).toNonIndexed(); for (const [q, k] of [[g, 1], [t, 1.7]]) { q.computeVertexNormals(); p.put(q.translate(0, h * 0.39, 0), tone(c, k), [x, -0.03, z], [1, 1, 1], [lean * 0.4 * cos(turn), turn, -lean]); } });
/** Arbre calciné. */
const snag = (p, v) => p.as(L.ecorce, () => { const c = '#3a302c', s = v ? -1 : 1; p.tube(c, [[0, -0.05, 0], [0.04 * s, 0.45, 0.02], [-0.03 * s, 0.95, 0], [0.06 * s, 1.5, -0.03], [0.02 * s, 1.85, 0]], 0.13, 0.022); for (const i of range(4)) p.tube(c, [[0, 0.1, 0], [cos(i * 1.6 + v) * 0.16, 0.02, sin(i * 1.6 + v) * 0.16], [cos(i * 1.6 + v) * 0.3, -0.05, sin(i * 1.6 + v) * 0.3]], 0.06, 0.02);
  for (const [y, a, l] of [[0.7, 0.3, 0.55], [0.95, 2.9, 0.6], [1.15, 1.2, 0.42], [1.35, 5.6, 0.4], [1.5, 3.6, 0.3]]) { const dx = cos(a) * s, dz = sin(a), q = (k, up) => [dx * l * k, y + up, dz * l * k]; p.tube(c, [[0, y, 0], q(0.5, 0.1), q(0.8, 0.27), q(1, 0.5)], 0.042, 0.01).tube(c, [q(0.55, 0.12), q(0.9, 0.12), q(1.2, 0.22)], 0.02, 0.006); } }, 1);
/** Tente de toile sombre, pans rabattus sur l'entrée. */
const tent = (p) => { const w = 0.56, h = 1.02, z0 = -0.5, z1 = 0.44, C = '#6c3226';
  for (const s of [-1, 1]) p.as(L.chaume, () => { const P = [], I = [], a = 8, b = 8; for (const i of range(a + 1)) for (const j of range(b + 1)) { const t = i / a, u = j / b; P.push(s * (w * t - sin(t * PI) * 0.05), h * (1 - t) - sin(u * PI) * 0.05 * (1 - t * 0.6), z0 + (z1 - z0) * u); if (i < a && j < b) { const k = i * (b + 1) + j; I.push(k, k + 1, k + b + 1, k + 1, k + b + 2, k + b + 1); } } p.put(geometry(P, I), tone(C, s > 0 ? 0.9 : 1.1), [0, 0, 0]); p.put(geometry([0, h - 0.02, z1 - 0.03, s * w, 0, z1 - 0.03, s * 0.2, 0, z1 + 0.05, s * 0.07, 0.5, z1 + 0.03], [0, 1, 2, 0, 2, 3]), tone(C, 0.8), [0, 0, 0]); p.put(geometry([0, h - 0.02, z0 + 0.02, s * w, 0, z0 + 0.02, 0, 0, z0 + 0.02], [0, 1, 2]), tone(C, 0.6), [0, 0, 0]); }, 2);
  p.as(L.uni, () => p.box('#0c0807', 0, 0.3, z1 - 0.12, 0.42, 0.6, 0.02)).as(L.ecorce, () => { for (const z of [z0, z1]) for (const s of [-1, 1]) p.cyl(WOOD, s * -0.03, h * 0.53, z, 0.02, 0.026, 1.26, [0, 0, s * 0.5]); p.cyl(WOOD, 0, h - 0.01, (z0 + z1) / 2, 0.02, 0.02, 1.06, [PI / 2, 0, 0]); }, 1).as(L.enduit, () => { for (const s of [-1, 1]) for (const z of [z0 + 0.1, 0, z1 - 0.1]) p.ball(STONE, s * (w + 0.02), 0.03, z, 0.07, 0.05, 0.06); }); };
/** La forge : foyer de grosses pierres, hotte, braises, soufflet. Deux cases de large. */
function* forge(p) {
  const rock = (x, y, z, w, h, d, i) => p.box(tone('#443c3e', 0.72 + hash(x * 5, y * 7 + z, i) * 0.5), x, y, z, w, h, d, [0, (hash(x, y, i) - 0.5) * 0.04, 0], 0.14);
  p.as(L.roche, () => { for (const j of range(3)) { const n = 5; for (const i of range(n)) { const x = -0.98 + (i + 0.5 + (j % 2) * 0.3 - 0.15) * 0.392; if (j < 2 && abs(x) < 0.45) continue; rock(x, 0.13 + j * 0.24, -0.1, 0.385, 0.232, 0.22, 1); } for (const s of [-1, 1]) for (const i of range(3)) rock(s * 0.88, 0.13 + j * 0.24, -0.33 - i * 0.26, 0.24, 0.232, 0.255, 2); } p.box('#3c3334', 0, 0.36, -0.6, 1.7, 0.7, 0.66); for (const i of range(5)) rock(-0.8 + i * 0.4, 0.76, -0.45, 0.39, 0.1, 0.98, 3); }); yield;
  p.as(L.roche, () => { for (const j of range(5)) { const w = 1.12 - j * 0.15; for (const i of range(3)) rock(-w / 2 + (i + 0.5) * w / 3, 0.92 + j * 0.19, -0.66 + (i % 2) * 0.01, w / 3 - 0.008, 0.185, 0.5 - j * 0.045, 4); } rock(0, 1.88, -0.68, 0.56, 0.1, 0.42, 5); }).as(L.uni, () => p.box('#0a0605', 0, 1.935, -0.68, 0.3, 0.01, 0.22).box('#0c0706', 0, 0.3, -0.18, 0.9, 0.46, 0.1)); yield;
  for (const i of range(16)) p.ball(i % 3 ? '#ff5a12' : '#ffb040', (hash(i, 1) - 0.5) * 0.76, 0.1 + hash(i, 2) * 0.12, 0.02 + hash(i, 3) * 0.1, 0.075, 0.055, 0.06, undefined, true); for (const [x, h] of [[-0.22, 0.24], [0.02, 0.33], [0.24, 0.22]]) p.cyl('#ff7a1c', x, 0.12 + h / 2, 0.03, 0.004, 0.085, h * 1.2, undefined, true).cyl('#ffd070', x + 0.01, 0.1 + h / 3, 0.06, 0.003, 0.045, h * 0.6, undefined, true);
  for (const s of [-0.72, 0.72]) { p.as(L.roche, () => { for (const i of range(7)) p.ball('#1e1a1c', s + (hash(i, 4) - 0.5) * 0.26, 0.83, -0.35 + (hash(i, 5) - 0.5) * 0.24, 0.06, 0.05, 0.06); }); for (const i of range(4)) p.ball('#ff6a18', s + (hash(i, 6) - 0.5) * 0.2, 0.85, -0.33 + (hash(i, 7) - 0.5) * 0.18, 0.045, 0.035, 0.045, undefined, true); }
  p.as(L.bois, () => p.box('#6a4830', 1.06, 0.42, -0.38, 0.1, 0.5, 0.34, [0, 0, 0.2], 0.3)).as(L.uni, () => p.cyl(IRON, -0.4, 0.92, -0.2, 0.012, 0.012, 0.5, [0.2, 0, 1.3]));
}
/** Tas de cendre molle d'une case : on peut y creuser. */
export function ashHeap() { const n = 12, P = [], I = []; for (const j of range(n + 1)) for (const i of range(n + 1)) { const x = (i / n - 0.5) * 1.5, z = (j / n - 0.5) * 1.5, r = (abs(x / 0.75) ** 3 + abs(z / 0.75) ** 3) ** (1 / 3) + vnoise(x * 5, z * 5, 6) * 0.12, e = 1 - smooth(0.6, 1, r); P.push(x, 0.105 * e + fbm(x * 5, z * 5, 9) * 0.06 * e - 0.03, z); if (i < n && j < n) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } const p = shop(); p.as(L.neige, () => { p.put(geometry(P, I), '#645b57', [0, 0, 0]); }); return p.geos().solid; }
/** Bloc de pierre de 1 × 1 × 1, à teinter. */
export function brick() { const p = shop(); p.lite = true; p.as(L.enduit, () => p.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.09)); return p.geos().solid; }
export const MINE = {
  campfire,
  crates: (p) => PROPS.crates(p),
  lava_rock: (p) => { const g = boulder(4, true); p.as(L.roche, () => p.put(g.deleteAttribute('mat'), '#4c4244', [0, 0.22, -0.5], [0.44, 0.36, 0.38]).put(boulder(2, false).deleteAttribute('mat'), '#443a3c', [0.3, 0.1, -0.28], [0.18, 0.15, 0.17])); },
  fire_crystals: (p) => { shard(p, 0, -0.52, 0.88, 0.13, 0.04, 0.3, '#d8401c'); shard(p, -0.2, -0.42, 0.52, 0.095, -0.36, 0.9, '#d8602a'); shard(p, 0.21, -0.42, 0.64, 0.1, 0.32, 0.2, '#c83020'); shard(p, 0.05, -0.27, 0.3, 0.07, 0.12, 1.2, '#d8602a'); for (const [x, z] of [[-0.1, -0.3], [0.15, -0.6], [-0.05, -0.62]]) p.ball('#ff5a1c', x, 0.02, z, 0.06, 0.03, 0.05, undefined, true); },
  cauldron: (p) => { for (const i of range(6)) p.ball(i % 2 ? '#ff5a12' : '#ffa030', cos(i * 1.05) * 0.16, 0.04, -0.5 + sin(i * 1.05) * 0.15, 0.06, 0.035, 0.05, undefined, true); p.as(L.uni, () => { p.lathe(IRON, [[0, 0.12], [0.2, 0.14], [0.35, 0.28], [0.37, 0.42], [0.31, 0.56], [0.34, 0.61], [0.33, 0.63], [0.28, 0.58], [0.3, 0.5], [0, 0.5]], -0.5); for (const i of range(3)) p.cyl(IRON, cos(i * 2.1 + 0.5) * 0.24, 0.1, -0.5 + sin(i * 2.1 + 0.5) * 0.22, 0.03, 0.02, 0.24); for (const s of [-1, 1]) p.ring(IRON, s * 0.37, 0.48, -0.5, 0.05, 0.012, [0, PI / 2, 0]); p.cyl('#3c6a28', 0, 0.545, -0.5, 0.29, 0.29, 0.02).ball('#6a9a40', 0.08, 0.56, -0.44, 0.05, 0.03, 0.05).ball('#6a9a40', -0.1, 0.56, -0.54, 0.035, 0.022, 0.035); }); },
};
for (const k of ['skull', 'ribs', 'bones']) MINE[k] = (p) => { const put = p.put; p.put = function (g, c, ...o) { return put.call(this, g, /3a2a2a/.test(c) ? '#140e0d' : tone(BONE, 0.85 + hash(this.solid.length, 3) * 0.25), ...o); }; p.as(L.enduit, () => PROPS[k](p)); p.put = put; };

/** Le château de Morgor : remparts de blocs noirs, tours à toit pointu, porte de fer entre deux tours. */
function* castle(add, many, mats, block, wall, door) {
  const x0 = min(...wall.map((c) => c[0])), x1 = max(...wall.map((c) => c[0])) + 1, y0 = min(...wall.map((c) => c[1])), f = max(...wall.map((c) => c[1])) + 1 - 0.08, dx = door[0] + 0.5, stones = [], p = shop();
  const stone = (x, y, z, w, h, d, ry = 0, k = 1) => stones.push([x, y, z, w, h, d, ry, 0, 0, tone('#4c434a', k * (0.62 + hash(x * 3 + y, z + y * 5, 4) * 0.62)).lerp(new THREE.Color('#5a3a34'), hash(x, z + y, 5) * 0.35)]);
  const run = function* (a, z, len, b0, b1, side, skip) { const rows = Math.round((b1 - b0) / 0.33), u = (b1 - b0) / rows; for (const j of range(rows)) { let t = -hash(j, a, 5) * 0.6; while (t < len) { const w = 0.55 + hash(t, j + a, 6) * 0.42, s = max(0, t), e = min(len, t + w); t += w; if (e - s < 0.08) continue; const c = (s + e) / 2, y = b0 + (j + 0.5) * u, o = hash(c, y, 7) * 0.035; if (skip?.(a + c, y)) continue; if (side) stone(a + side * o, y, z + c, 0.16, u - 0.012, e - s - 0.014); else stone(a + c, y, z + o, e - s - 0.014, u - 0.012, 0.16); } } yield; };
  const core = (a, b, c, d, t) => p.as(L.roche, () => p.box('#2a2428', (a + c) / 2, t / 2 - 0.1, (b + d) / 2, c - a, t + 0.18, d - b, undefined, 0.01));
  const crown = (a, c, z, t) => { const n = Math.round((c - a) / 0.62); for (const i of range(n)) { const x = a + (i + 0.5) * (c - a) / n; stone(x, t + 0.04, z + 0.05, (c - a) / n - 0.012, 0.16, 0.3, 0, 1.15); if (i % 2 === 0) stone(x, t + 0.27, z + 0.05, (c - a) / n * 0.86, 0.32, 0.26, 0, 1.1); } };
  const roof = (a, b, c, d, t) => { const m = Math.round((c - a) / 0.95), r = Math.round((d - b) / 0.85); for (const i of range(m)) for (const j of range(r)) stone(a + (i + 0.5) * (c - a) / m, t + hash(i, j, 8) * 0.02, b + (j + 0.5) * (d - b) / r, (c - a) / m - 0.014, 0.08, (d - b) / r - 0.014, 0, 0.8); };
  const T = 1.95, T2 = 2.75, T3 = 3.7, m2 = y0 + 3.2, m3 = y0 + 2.1;
  core(x0 + 0.12, y0 + 0.1, dx - 0.55, f - 0.05, T); core(dx + 0.55, y0 + 0.1, x1 - 0.12, f - 0.05, T); core(dx - 0.6, y0 + 0.1, dx + 0.6, f - 0.6, T); core(x0 + 2.4, y0 + 0.15, x1 - 2.4, m2 - 0.05, T2); core(dx - 2.1, y0 + 0.2, dx + 2.1, m3 - 0.05, T3); yield;
  yield* run(x0 + 0.05, f - 0.06, x1 - x0 - 0.1, 0, T, 0, (x, y) => abs(x - dx) < 0.62 && y < 1.3); yield* run(x0 + 2.35, m2, x1 - x0 - 4.7, T, T2, 0); yield* run(dx - 2.15, m3, 4.3, T2, T3, 0);
  for (const [x, s] of [[x0 + 0.08, -1], [x1 - 0.08, 1]]) { yield* run(x, y0 + 0.1, f - y0 - 0.1, 0, T, s); yield* run(x - s * 2.3, y0 + 0.1, m2 - y0 - 0.1, T, T2, s); } for (const s of [-1, 1]) yield* run(dx + s * 2.12, y0 + 0.2, m3 - y0 - 0.2, T2, T3, s);
  roof(x0 + 0.1, m2, x1 - 0.1, f - 0.1, T); roof(x0 + 0.1, y0, x0 + 2.4, m2, T); roof(x1 - 2.4, y0, x1 - 0.1, m2, T); roof(x0 + 2.4, m3, x1 - 2.4, m2, T2); roof(x0 + 2.4, y0, dx - 2.1, m3, T2); roof(dx + 2.1, y0, x1 - 2.4, m3, T2); roof(dx - 2.1, y0, dx + 2.1, m3, T3); yield;
  crown(x0 + 0.05, x1 - 0.05, f - 0.08, T); crown(x0 + 2.35, x1 - 2.35, m2, T2); crown(dx - 2.15, dx + 2.15, m3, T3);
  // tours rondes : anneaux de blocs, couronne, toit d'ardoise et flèche de fer
  for (const [x, z, r, h, k] of [[dx - 1.75, f - 0.35, 0.72, 2.75, 1.5], [dx + 1.75, f - 0.35, 0.72, 2.75, 1.5], [x0 + 0.72, f - 0.5, 0.7, 2.45, 1.25], [x1 - 0.72, f - 0.5, 0.7, 2.45, 1.25], [dx - 2.1, m3 - 0.3, 0.55, 4.35, 1.4], [dx + 2.1, m3 - 0.3, 0.55, 4.35, 1.4]]) {
    const rows = Math.round(h / 0.33), n = Math.round(r * 2 * PI / 0.55); p.as(L.roche, () => p.cyl('#2a2428', x, h / 2, z, r - 0.04, r - 0.02, h)); for (const j of range(rows)) for (const i of range(n)) { const a = ((i + (j % 2) * 0.5) / n) * 2 * PI; if (cos(a) < -0.35) continue; stone(x + sin(a) * r, (j + 0.5) * h / rows, z + cos(a) * r, (2 * PI * r) / n - 0.012, h / rows - 0.012, 0.13, a); }
    for (const i of range(n)) { const a = (i / n) * 2 * PI; stone(x + sin(a) * (r + 0.08), h + 0.05, z + cos(a) * (r + 0.08), (2 * PI * (r + 0.1)) / n - 0.01, 0.18, 0.2, a, 1.2); } yield;
    const R = 6; for (const j of range(R)) { const a = 1 - j / R, b = 1 - (j + 1) / R, g = new THREE.CylinderGeometry((r + 0.16) * b + 0.012, (r + 0.16) * a + 0.03, k / R + 0.03, 14, 1, true).toNonIndexed(); g.computeVertexNormals(); p.as(L.tuile, () => p.put(g, tone('#3c3440', 0.8 + (j % 2) * 0.3), [x, h + 0.14 + (j + 0.5) * k / R, z])); }
    p.as(L.uni, () => p.cyl(IRON, x, h + k + 0.28, z, 0.006, 0.03, 0.42).ball(IRON, x, h + k + 0.1, z, 0.05));
    for (const y of [h * 0.52, h * 0.8]) p.as(L.uni, () => p.box('#140c0c', x, y, z + r + 0.03, 0.17, 0.42, 0.1)).box('#e0380c', x, y, z + r + 0.085, 0.085, 0.32, 0.01, undefined, 0, true); yield;
  }
  // meurtrières rougeoyantes, bannières
  for (const x of [x0 + 2.5, x0 + 4, x1 - 4, x1 - 2.5]) { p.as(L.uni, () => p.box('#140c0c', x, 1.2, f + 0.03, 0.18, 0.5, 0.08)).box('#e0380c', x, 1.2, f + 0.075, 0.08, 0.38, 0.01, undefined, 0, true); }
  for (const x of [dx - 3.05, dx + 3.05]) p.as(L.uni, () => { const P = [], I = []; for (const j of range(9)) for (const i of range(4)) { const u = i / 3, v = j / 8; P.push(x + (u - 0.5) * 0.66, 1.82 - v * 1.3 - (j === 8 ? (1 - abs(u * 2 - 1)) * 0.2 : 0), f + 0.09 + sin(u * PI * 2 + v * 4) * 0.022); if (j < 8 && i < 3) { const k = j * 4 + i; I.push(k, k + 4, k + 1, k + 1, k + 4, k + 5); } } p.put(geometry(P, I), '#7c1a16', [0, 0, 0]); const z = f + 0.125; p.ball('#1a1012', x, 1.28, z, 0.13, 0.15, 0.015).cyl(IRON, x, 1.84, f + 0.1, 0.025, 0.025, 0.8, [0, 0, PI / 2]); for (const s of [-1, 1]) p.tube('#1a1012', [[x + s * 0.08, 1.38, z], [x + s * 0.2, 1.46, z], [x + s * 0.2, 1.6, z]], 0.035, 0.006); }).ball('#ff5a1c', x - 0.05, 1.3, f + 0.145, 0.026, 0.018, 0.01, undefined, true).ball('#ff5a1c', x + 0.05, 1.3, f + 0.145, 0.026, 0.018, 0.01, undefined, true); yield;
  // la porte : arche, battants cloutés, cornes
  p.as(L.enduit, () => { for (const s of [-1, 1]) for (const j of range(4)) p.box(tone('#6a5a5e', 0.85 + hash(j, s) * 0.3), dx + s * 0.58, 0.13 + j * 0.25, f + 0.04, 0.24, 0.24, 0.3, undefined, 0.12); for (const i of range(7)) { const a = ((i + 0.5) / 7) * PI; p.box(tone('#6a5a5e', 0.85 + hash(i, 9) * 0.3), dx + cos(a) * 0.58, 0.98 + sin(a) * 0.42, f + 0.05, 0.25, 0.23, 0.3, [0, 0, a - PI / 2 + PI / 2], 0.12); } }).as(L.bois, () => { for (const i of range(6)) p.box(tone('#5c3c2a', 0.75 + hash(i, 3) * 0.5), dx - 0.42 + i * 0.168, 0.62, f - 0.1, 0.16, 1.26, 0.08, undefined, 0.1); }, 1).as(L.uni, () => { for (const y of [0.24, 0.64, 1.02]) { p.box(IRON, dx, y, f - 0.05, 0.98, 0.07, 0.025); for (const i of range(6)) p.ball('#4a464e', dx - 0.42 + i * 0.168, y, f - 0.03, 0.022); } p.box(IRON, dx, 0.62, f - 0.052, 0.03, 1.24, 0.02); for (const s of [-1, 1]) p.ring('#8a6a3a', dx + s * 0.1, 0.52, f - 0.03, 0.05, 0.012); });
  p.as(L.enduit, () => { for (const s of [-1, 1]) p.tube(BONE, [[dx + s * 0.18, 1.52, f + 0.16], [dx + s * 0.5, 1.56, f + 0.26], [dx + s * 0.72, 1.78, f + 0.24], [dx + s * 0.66, 2.1, f + 0.16]], 0.085, 0.012); p.ball(tone(BONE, 0.9), dx, 1.5, f + 0.16, 0.2, 0.2, 0.13).ball(tone(BONE, 0.8), dx, 1.34, f + 0.19, 0.12, 0.1, 0.1); }).ball('#ff4a10', dx - 0.08, 1.52, f + 0.28, 0.045, 0.035, 0.02, undefined, true).ball('#ff4a10', dx + 0.08, 1.52, f + 0.28, 0.045, 0.035, 0.02, undefined, true); yield;
  const { solid, glow } = yield* p.weave(); add(solid, mats.solid); add(glow, mats.glow, { cast: false, recv: false }); yield; yield* many(block, mats.solid, stones, { cast: false });
}

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.42, 0.15, 0.08], under: [0.16, 0.06, 0.04], low: [1.0, 0.46, 0.3], high: [0.2, 0.17, 0.32], cloud: [0.5, 0.3, 0.28] }), top = view.decor.top; yield;
  const mats = { solid: matter({ ash: true }), soil: cinder(), pond: lava(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root);

  // la lave refroidie par la glace reste de la lave ici : une dalle vient se poser dessus
  const hot = (n) => /^(lava|cooled_lava|lava_bridge)$/.test(n ?? ''), shoe = Float32Array.from(top, (t, i) => (hot(set.def(data[i]).name) ? 0 : min(1.5, t)));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.35);
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b), v = hot(n) ? 1 : 0; return [n === 'basalt' ? 1 : 0, v, v, shoe[b * W + a]]; }, [1, 2, 8, 3]); yield;
  const level = (x, z) => { const d = max(-x, x - W, -z, z - H), flat = fbm(x * 0.7, z * 0.7, 8) * 0.05 + smooth(0.08, 0.3, at(1, x, z)) * (1 - smooth(0.3, 0.45, at(1, x, z))) * 0.05 - 0.45 * smooth(0.4, 0.62, at(1, x, z) + vnoise(x * 2.3, z * 2.3, 5) * 0.1); if (d <= 0) return flat; const way = z > H ? abs(20.5 - x) : 9; return flat + smooth(0, 1.6, d) * smooth(0.5, 2, way) * (z > H ? 0.35 : 1.1) * (0.75 + abs(fbm(x * 0.6, z * 0.6, 14)) * 1.9 + abs(vnoise(x * 1.7, z * 1.7, 15)) * 0.5); };
  { const e = 8, q = 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 5 === 4) yield; } const g = geometry(p, idx); yield; add(g, mats.soil, { cast: false }); }
  { const p = [], idx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n ||= hot(name(x + a, y + b)); if (!n) continue; const k = p.length / 3; p.push(x, -0.13, y, x + 1, -0.13, y, x + 1, -0.13, y + 1, x, -0.13, y + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.pond, { cast: false, recv: false }); }
  yield;

  const block = brick();
  { const wall = find(/^castle_(wall|door)$/), [door] = find(/^castle_door$/); if (door) yield* castle(add, many, mats, block, wall, door); }
  // le pont de lave : trois grosses dalles par case, bordures
  { const l = []; for (const [x, y] of find(/^lava_bridge$/)) { for (const j of range(3)) l.push([x + 0.5 + (hash(x, y + j) - 0.5) * 0.03, -0.09, y + (j + 0.5) / 3, 0.98, 0.18, 0.322, 0, 0, 0, tone('#6a5c60', 0.85 + hash(j, y, 3) * 0.4)]); for (const s of [-1, 1]) l.push([x + 0.5 + s * 0.5, 0.0, y + 0.5, 0.14, 0.26, 0.97, 0, 0, 0, tone('#584a50', 0.9 + hash(s, y) * 0.3)]); } if (l.length) yield* many(block, mats.solid, l); }

  // ce qui change en cours de partie : cendre à creuser, rocher à faire sauter, lave refroidie
  const cell = ([x, y]) => y * W + x, soft = find(/^ash_soft$/), weak = find(/^cracked_rock$/), melt = find(/^(lava|cooled_lava)$/);
  yield* many(ashHeap(), mats.solid, soft.map((c) => [c[0] + 0.5, 0.01, c[1] + 0.5, 1, 1, 1, floor(hash(...c) * 4) * PI / 2, 0, 0, undefined, cell(c)]));
  if (weak.length) { const p = shop(), on = (a, b) => [sin(a) * cos(b) * 0.54, 0.34 + sin(b) * 0.53, cos(a) * cos(b) * 0.5]; p.as(L.roche, () => p.put(boulder(7, true).deleteAttribute('mat'), '#806e66', [0, 0.32, 0], [0.56, 0.56, 0.52])).as(L.uni, () => { for (const l of [[[-0.5, 1.2], [-0.2, 0.75], [0.15, 0.55], [0.05, 0.1], [0.3, -0.35]], [[0.15, 0.55], [0.55, 0.45], [0.8, 0.1]], [[-0.2, 0.75], [-0.6, 0.4], [-0.55, 0]]]) p.tube('#0c0808', l.map((q) => on(...q)), 0.026, 0.012); }); yield* many(p.geos().solid, mats.solid, weak.map((c) => [c[0] + 0.5, 0, c[1] + 0.5, 1, 1, 1, 0, 0, 0, undefined, cell(c)])); }
  yield* many(block, mats.solid, melt.map((c) => [c[0] + 0.5, -0.09, c[1] + 0.5, 0.97, 0.18, 0.97, 0, 0, 0, tone('#5e5456', 0.8 + hash(...c) * 0.4), cell(c)]), { cast: false });
  const none = new THREE.Matrix4().makeScale(0, 0, 0), show = (i, on) => { for (const [m, k, at0] of tagged[i] ?? []) { m.setMatrixAt(k, on ? at0 : none); m.instanceMatrix.needsUpdate = true; } };
  for (const c of melt) show(cell(c), name(...c) === 'cooled_lava'); yield;

  // forge, enclume, tentes, arbres morts
  { const [fo] = find(/^forge$/), [an] = find(/^anvil$/); if (fo) { const p = shop(); yield* forge(p); const { solid, glow } = yield* p.weave(); for (const [g, m] of [[solid, mats.solid], [glow, mats.glow]]) add(g, m, { cast: m === mats.solid }).position.set(fo[0] + 1, 0, fo[1] + 1); }
    if (an) { const p = shop(); p.as(L.ecorce, () => p.cyl('#5a4232', 0, 0.14, -0.5, 0.27, 0.31, 0.32), 1).as(L.bois, () => p.cyl('#8a6844', 0, 0.305, -0.5, 0.255, 0.255, 0.015)).as(L.uni, () => { p.box('#3a3a42', 0, 0.35, -0.5, 0.36, 0.09, 0.26, undefined, 0.2).box('#3a3a42', 0, 0.44, -0.5, 0.18, 0.14, 0.17, undefined, 0.2).box('#565660', 0.05, 0.56, -0.5, 0.52, 0.13, 0.24, undefined, 0.15).cyl('#565660', -0.34, 0.575, -0.5, 0.09, 0.012, 0.28, [0, 0, -PI / 2]).cyl('#8a6844', 0.1, 0.66, -0.42, 0.016, 0.016, 0.36, [0, 0.5, PI / 2]).box('#46464e', 0.24, 0.67, -0.49, 0.09, 0.09, 0.15, [0, 0.5, 0], 0.2); }); add(p.geos().solid, mats.solid).position.set(an[0] + 0.5, 0, an[1] + 1); } yield; }
  { const p = shop(); tent(p); yield; yield* many(p.geos().solid, mats.solid, find(/^tent$/).map(([x, y]) => [x + 0.5, 0, y + 0.52, 1, 1, 1, (hash(x, y, 3) - 0.5) * 0.4])); }
  { const l = find(/^dead_tree$/); for (const v of [0, 1]) { const p = shop(); snag(p, v); yield; yield* many(p.geos().solid, mats.solid, l.filter((c) => (hash(...c, 9) > 0.5 ? 1 : 0) === v).map(([x, y]) => [x + 0.5, 0, y + 0.55, 1, 0.95 + hash(x, y) * 0.15, 1, hash(x, y, 2) * 6.28])); } }

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0.01, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (/^(ash_stones|ember_cracks)$/.test(kind)) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid: a, glow } = yield* p.weave(); if (a) yield* many(a, mats.solid, list.map(place), { cell: 10 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false }); }

  // roches : pointes serrées sur le pourtour, plus basses quand il y a un passage juste derrière
  { const big = [[], [], []], small = []; for (const [x, y] of find(/^volcanic_rock$/)) { const r = hash(x, y, 12), s = hash(x, y, 13), up = y > 0 ? name(x, y - 1) : null, k = y === H - 1 ? 0.62 : up && !/^(volcanic_rock|lava|castle_wall)$/.test(up) ? 0.8 : 1.15 + r * 0.6, c = tone('#ffffff', 0.62 + hash(x, y, 18) * 0.4).lerp(new THREE.Color('#8a5a4c'), 0.25);
      big[floor(r * 3)].push([x + 0.5 + (s - 0.5) * 0.12, k * 0.3, y + 0.52, 0.66 + s * 0.12, k * 0.9, 0.64, r * 6.28, 0, (s - 0.5) * 0.16, c]); for (const i of range(2)) { const a = hash(x + i, y, 14) * 6.28, d = 0.4 + hash(i, x + y, 15) * 0.14, q = 0.2 + hash(x, y + i, 16) * 0.14; big[(floor(r * 3) + 1 + i) % 3].push([x + 0.5 + cos(a) * d, k * 0.12, y + 0.55 + sin(a) * d, q, k * 0.42, q, a, 0, 0, c]); } }
    for (const o of kinds.ash_stones ?? []) { if (hash(o.x, o.y, 77) > 0.55) continue; const [x, , z] = place(o); for (const [a, b, r] of [[-0.17, -0.42, 0.11], [0.14, -0.54, 0.14], [0.2, -0.28, 0.07]]) small.push([x + a, r * 0.22, z + b, r, r * 0.7, r * 0.9, hash(x, z) * 6]); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const k of range(3)) { const a = x + hash(x * 5 + k, y, 41), b = y + hash(x, y * 5 + k, 42), m = at(1, a, b); if (m > 0.2 && m < 0.42 && hash(a, b, 43) > rarer(0.45)) { const r = 0.06 + hash(a, b, 44) ** 2 * 0.13; small.push([a, r * 0.2, b, r, r * 0.7, r * 0.9, hash(a, b) * 6]); } }
    const dark = (g) => { const c = g.attributes.color, k = new THREE.Color('#554b4e'); for (let i = 0; i < c.count; i++) c.setXYZ(i, k.r, k.g, k.b); return g; };
    for (const [i, l] of big.entries()) { yield; yield* many(dark(crag(i + 2)), mats.solid, l); } yield; yield* many(dark(boulder(3, false)), mats.solid, small); }

  // lueurs : la lave, les feux, les cristaux, la porte ; les fissures du sol rougeoient au même endroit
  const lamps = []; for (const [k, r, f] of [['campfire', 3, 0.5], ['fire_crystals', 1.7, 0.3], ['cauldron', 1.3, 0.25], ['ember_cracks', 1.1, 0.3]]) for (const o of kinds[k] ?? []) { if (k === 'ember_cracks' && hash(o.x, o.y, 78) > 0.6) continue; const [x, , z] = place(o); lamps.push([x, z - 0.4, r, f]); } for (const [x, y] of find(/^forge$/)) lamps.push([x + 0.5, y + 1.2, 2.4, 0.35]);
  const glare = yield* lampMap(W, H, lamps, (x, z) => at(2, x, z) * 0.24); yield;

  const stamp = data.slice();
  /** Suit la carte : cendre creusée, rocher brisé, lave refroidie. Renvoie false pour tout autre changement. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; const is = set.def(now[i]).name; if (!tagged[i] || !/^(ash|ash_soft|cracked_rock|lava|cooled_lava)$/.test(is)) return false; stamp[i] = now[i]; show(i, is !== 'ash' && is !== 'lava'); } return true; };
  const lighten = () => {};
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); glare.dispose(); env.dispose(); }, thick = [];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#7a4438');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
