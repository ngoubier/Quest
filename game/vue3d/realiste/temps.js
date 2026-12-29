// Le Labyrinthe des Mille Portes en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; de vieux murs bas envahis d'herbe, et un jardin à la française.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, blades, leafImage, leaves, matter, skyEnv, street } from './matieres.js';
import { OWN, PICK, boulder, clipped, craft, fbm, flower, foliage, hash, paint, range, shop, statue, tuft, vnoise, weld, yard, zones } from './atelier.js';

const { sin, cos, PI, floor, min, max, abs, hypot } = Math;
const geometry = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
const tone = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const MARBLE = '#a59c90', BRONZE = '#94672c', PATINA = '#5b7a68', IRON = '#4d4a55', TALL = 0.45; // murs bas, comme dans le jeu : on voit toujours où l'on est

/** Dalle de 1 × 1 × 1 aux bords usés, sans dessous : cinq fois moins de facettes qu'un bloc arrondi, il y en a des milliers. */
const flagstone = (layer) => { const P = [], c = 0.05, e = 0.42, ring = (r, y) => [[-r, y, -r], [-r, y, r], [r, y, r], [r, y, -r]], A = ring(0.5, -0.5), B = ring(0.5, e - 0.12), C = ring(0.5 - c, 0.5), quad = (a, b, d, f) => P.push(...a, ...b, ...d, ...a, ...d, ...f); quad(...C); for (const i of range(4)) { const j = (i + 1) % 4; quad(B[i], B[j], C[j], C[i]); quad(A[i], A[j], B[j], B[i]); } const g = geometry(P, range(P.length / 3)); g.computeVertexNormals(); return paint(g, '#ffffff', layer); };

/** Roue dentée à plat, de rayon `r`, centrée en (x, z). */
const gear = (p, c, x, y, z, r, h, n, turn = 0) => { p.ring(c, x, y, z, r * 0.82, r * 0.13, [PI / 2, 0, 0]).cyl(c, x, y, z, r * 0.24, r * 0.26, h * 1.5).cyl(tone(c, 0.35), x, y + h * 0.76, z, r * 0.1, r * 0.1, 0.01); for (const i of range(5)) { const a = turn + i * PI * 0.4; p.box(c, x + sin(a) * r * 0.5, y, z + cos(a) * r * 0.5, r * 0.13, h * 0.8, r * 0.66, [0, a, 0], 0.2); } for (const i of range(n)) { const a = turn + (i / n) * 2 * PI; p.box(c, x + sin(a) * r * 0.99, y, z + cos(a) * r * 0.99, r * 2.6 / n, h, r * 0.2, [0, a, 0], 0.15); } };
const shaft = (p, x, z, y0, y1, r0, r1, c = MARBLE) => { const N = 48, g = new THREE.CylinderGeometry(r1, r0, y1 - y0, N, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 - 0.1 * abs(sin(a * 6)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); p.put(g, c, [x, (y0 + y1) / 2, z]); };

const MINE = {
  column: (p) => { p.as(L.enduit, () => { p.box(tone(MARBLE, 0.9), 0, 0.07, -0.5, 0.64, 0.15, 0.64, undefined, 0.12).ring(MARBLE, 0, 0.18, -0.5, 0.235, 0.05, [PI / 2, 0, 0]); shaft(p, 0, -0.5, 0.18, 1.3, 0.225, 0.19); p.ring(MARBLE, 0, 1.28, -0.5, 0.19, 0.025, [PI / 2, 0, 0]).box(MARBLE, 0, 1.44, -0.5, 0.56, 0.08, 0.56, undefined, 0.2); for (const s of [-1, 1]) p.cyl(MARBLE, s * 0.23, 1.35, -0.5, 0.085, 0.085, 0.44, [PI / 2, 0, 0]); }).as(L.uni, () => p.ball('#a87a30', 0, 1.6, -0.5, 0.13).ring('#7c5a26', 0, 1.6, -0.5, 0.135, 0.012, [PI / 2, 0, 0])); },
  column_broken: (p) => p.as(L.enduit, () => { p.box(tone(MARBLE, 0.85), -0.12, 0.07, -0.55, 0.6, 0.15, 0.58, undefined, 0.12); shaft(p, -0.12, -0.55, 0.14, 0.62, 0.22, 0.21); p.put(boulder(5, false).deleteAttribute('mat'), MARBLE, [-0.13, 0.6, -0.56], [0.2, 0.13, 0.2]); const g = shop(); shaft(g, 0, 0, -0.18, 0.18, 0.18, 0.18); p.put(g.solid[0], tone(MARBLE, 0.92), [0.28, 0.15, -0.26], [1, 1, 1], [0.3, 0.4, PI / 2]); for (const [x, z, r] of [[0.1, -0.12, 0.07], [0.42, -0.5, 0.05]]) p.ball(MARBLE, x, 0.03, z, r, r * 0.7, r); }),
  sundial: (p) => { p.as(L.roche, () => p.lathe('#b5aca4', [[0, 0], [0.44, 0], [0.44, 0.08], [0.34, 0.12], [0.2, 0.17], [0.13, 0.3], [0.13, 0.42], [0.2, 0.5], [0.35, 0.54], [0.36, 0.61], [0, 0.61]], -0.5)).as(L.uni, () => { p.cyl('#a98036', 0, 0.615, -0.5, 0.29, 0.29, 0.025).ring('#6f4e20', 0, 0.63, -0.5, 0.27, 0.012, [PI / 2, 0, 0]); for (const i of range(12)) { const a = i * PI / 6; p.box('#35240f', sin(a) * 0.215, 0.632, -0.5 + cos(a) * 0.215, i % 3 ? 0.014 : 0.026, 0.01, i % 3 ? 0.045 : 0.07, [0, a, 0]); } const g = geometry([-0.008, 0, 0.17, 0.008, 0, 0.17, -0.008, 0, -0.17, 0.008, 0, -0.17, 0, 0.27, -0.17], [0, 1, 4, 0, 4, 2, 1, 3, 4, 2, 4, 3]).toNonIndexed(); g.computeVertexNormals(); p.put(g, '#7c5422', [0, 0.63, -0.5], [1.6, 1, 1], [0, 0.5, 0]); }); },
  bench: (p) => p.as(L.enduit, () => { p.box(MARBLE, 0, 0.33, -0.48, 1.34, 0.09, 0.42, undefined, 0.2); for (const x of [-0.46, 0.46]) p.box(tone(MARBLE, 0.88), x, 0.15, -0.48, 0.16, 0.3, 0.32, undefined, 0.15).box(tone(MARBLE, 0.94), x, 0.04, -0.48, 0.24, 0.08, 0.38, undefined, 0.15); }),
  gears: (p) => p.as(L.uni, () => { gear(p, BRONZE, -0.14, 0.045, -0.5, 0.27, 0.06, 12); gear(p, IRON, 0.24, 0.04, -0.34, 0.16, 0.05, 9, 0.2); }),
  statue,
};

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.5, 0.44, 0.42], under: [0.16, 0.14, 0.13], low: [1.1, 0.96, 1.0], high: [0.34, 0.38, 0.78] }), top = view.decor.top; yield;
  const leaf0 = yield* leafImage(); yield;
  const mats = { solid: matter({ town: true }), soil: street({ maze: true }), blades: blades(), leaves: leaves(leaf0) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root);

  // les dalles qui s'effondrent et les murs fissurés peuvent disparaître pendant la partie : le sol (ou le trou) est déjà prêt dessous
  const def = adv.mapDef, fragile = new Set(Object.entries(def.objects ?? {}).filter(([, o]) => o.type === 'crumble').map(([c]) => c)), falls = []; def.rows.forEach((r, y) => [...r].forEach((c, x) => fragile.has(c) && falls.push([x, y])));
  const isFall = new Set(falls.map(([x, y]) => y * W + x)), hole = (x, y) => name(x, y) === 'pit' || isFall.has(y * W + x) && x >= 0 && x < W;
  const south = find(/^hedge$/)[0]?.[1] ?? H, EDGE = 2, wall = (x, y) => { const n = name(x, y); return n ? n === 'maze_wall' : y < south && x >= -EDGE && x < W + EDGE && y >= -EDGE; }; // le mur continue un peu hors de la carte
  const shoe = Float32Array.from(top, (t, i) => (set.def(data[i]).name === 'cracked_wall' ? 0.15 : min(1.7, t)));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.4);
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b); return [n === 'path' ? 1 : 0, 0, /^(maze_|cracked|pit)/.test(n) ? 1 : 0, shoe[b * W + a]]; }, [2, 1, 1, 4]); yield;
  const level = (x, z) => -0.015 * at(0, x, z) + fbm(x * 0.8, z * 0.8, 8) * 0.018 * (1 - at(2, x, z));
  { const e = 7, q = mobile ? 3 : 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz && !hole(floor(x + 0.5 / q), floor(z + 0.5 / q))) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } add(geometry(p, idx), mats.soil, { cast: false }); }
  yield;

  const cut = (layer) => { const p = shop(); p.lite = true; p.as(layer, () => p.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.07)); return p.geos().solid; }, block = cut(L.enduit), slabs = [], flags = [flagstone(L.enduit), flagstone(L.roche)], stones = [], solid = shop(); solid.lite = true;
  const grey = (x, z, k = 1) => new THREE.Color('#5f5870').lerp(new THREE.Color('#7c6e6c'), hash(x, z, 3) * 0.7).multiplyScalar(k * (0.66 + hash(x * 3, z, 4) * 0.5) * (1 + fbm(x * 0.35, z * 0.35, 5) * 0.35));
  const stone = (x, y, z, w, h, d, c, o) => { const s = [x, y, z, w, h, d, 0, 0, 0, c ?? grey(x, z)]; if (o !== undefined) s.push(o); stones.push(s); };

  // à quelle distance du couloir le plus proche : le milieu des grands massifs est en ruine, l'herbe y pousse
  const X0 = -EDGE, NX = W + EDGE * 2, NY = south + EDGE, dist = new Uint8Array(NX * NY).fill(9), cell = (x, y) => (y + EDGE) * NX + x - X0, far = (x, y) => (wall(x, y) ? dist[cell(x, y)] : 0);
  { let edge = []; for (let y = -EDGE; y < south; y++) for (let x = X0; x < W + EDGE; x++) if (!wall(x, y) || y === south - 1) edge.push([x, y, wall(x, y) ? 1 : 0]); for (const [x, y, d] of edge) dist[cell(x, y)] = d; while (edge.length) { const next = []; for (const [x, y, d] of edge) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const u = x + a, v = y + b; if (u < X0 || v < -EDGE || u >= W + EDGE || v >= south || dist[cell(u, v)] <= d + 1) continue; dist[cell(u, v)] = d + 1; next.push([u, v, d + 1]); } edge = next; } } yield;
  // grandes horloges et roues de bronze prises dans la pierre
  const wheels = []; for (let y = 0; y < south; y++) for (let x = 0; x < W; x++) if (far(x, y) >= 3 && wheels.length < 8 && hash(x, y, 31) > 0.6 && wheels.every((w) => hypot(w[0] - x, (w[1] - y) * 1.3) > 7.5)) wheels.push([x + 0.5, y + 0.5, 1.35 + hash(x, y, 32) * 0.35]);
  const inWheel = (x, z, m = 0) => wheels.some(([a, b, r]) => hypot(a - x, b - z) < r + m), wild = (x, y) => far(x, y) >= 2 && !inWheel(x + 0.5, y + 0.5, 0.9) && fbm(x * 0.33 + 3, y * 0.42, 33) > 0.1;

  // le cœur des murs, puis les pierres de face et les dalles du dessus
  solid.as(L.roche, () => { for (let y = -EDGE; y < south; y++) for (let x = X0; x < W + EDGE; x++) { if (!wall(x, y)) continue; const open = !wall(x, y + 1), x0 = x; while (wall(x + 1, y) && !wall(x + 1, y + 1) === open && x + 1 < W + EDGE) x++; const a = wall(x0 - 1, y) ? 0 : 0.07, b = wall(x + 1, y) ? 0 : 0.07; solid.box('#3a3440', (x0 + a + x + 1 - b) / 2, TALL / 2 - 0.12, y + 0.5 - (open ? 0.035 : 0), x + 1 - b - x0 - a, TALL + 0.02, open ? 0.93 : 1, undefined, 0.01); } }); yield;
  for (let y = -EDGE; y < south; y++, yield) for (let x = X0; x < W + EDGE; x++) if (wall(x, y)) for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
    const pit = hole(x + a, y + b); if (wall(x + a, y + b) || b < 0 && !pit) continue;
    for (let j = 0; j < (pit ? 8 : 2); j++) { const k = pit ? max(0.08, 0.9 - j * 0.15) : 0.98, y0 = 0.29 - j * 0.2, half = 0.36 + hash(x * 3 + a, y * 3 + j, 6) * 0.28; for (const [u, w] of [[half / 2, half], [(1 + half) / 2, 1 - half]]) stone(a ? x + 0.5 + a * 0.45 : x + u, y0, b ? y + 0.5 + b * 0.45 : y + u, a ? 0.13 : w - 0.014, 0.188, b ? 0.13 : w - 0.014, grey(x + u, y + j + a, k)); }
  }
  solid.as(L.uni, () => { for (const [x, y] of [...find(/^pit$/), ...falls]) solid.box('#060508', x + 0.5, -1.25, y + 0.5, 1.1, 0.1, 1.1); });
  { // le bord des trous, côté couloir
    for (const [x, y] of [...find(/^pit$/), ...falls]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (hole(x + a, y + b) || wall(x + a, y + b)) continue; for (const j of range(6)) for (const u of [0.25, 0.75]) stone(a ? x + 0.5 + a * 0.46 : x + u, -0.085 - j * 0.2, b ? y + 0.5 + b * 0.46 : y + u, a ? 0.12 : 0.486, 0.188, b ? 0.12 : 0.486, tone('#a58f74', (0.8 + hash(x + u, y + j) * 0.2) * max(0.04, 0.8 - j * 0.17))); } }
  yield;
  { const S = 2, nx = NX * S, nz = NY * S, used = new Uint8Array(nx * nz), ok = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz || used[j * nx + i]) return false; const x = floor(i / S) + X0, y = floor(j / S) - EDGE; return wall(x, y) && !wild(x, y) && !inWheel((i + 0.5) / S + X0, (j + 0.5) / S - EDGE, 0.1); }, SIZES = [[3, 2], [2, 2], [2, 1], [2, 1], [1, 2], [3, 1], [1, 1]];
    for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { if (!ok(i, j)) continue; let [w, d] = SIZES[floor(hash(i, j, 21) * 7)]; const fits = () => range(w).every((a) => range(d).every((b) => ok(i + a, j + b))); while (!fits()) (w > 1 ? w-- : d--); for (const a of range(w)) for (const b of range(d)) used[(j + b) * nx + i + a] = 1; const x = (i + w / 2) / S + X0, z = (j + d / 2) / S - EDGE; slabs.push([x, TALL - 0.03 + hash(i, j, 22) * 0.035, z, w / S - 0.022, 0.13, d / S - 0.022, 0, (hash(i, j, 23) - 0.5) * 0.025, (hash(i, j, 24) - 0.5) * 0.025, grey(x, z, 1.12)]); } if (j % 8 === 7) yield; } }
  const wildCells = []; for (let y = -EDGE; y < south; y++) for (let x = X0; x < W + EDGE; x++) if (wall(x, y) && wild(x, y)) { wildCells.push([x, y]); for (const i of range(2)) if (hash(x, y, 34 + i) > 0.55) { const r = 0.2 + hash(x, y, 36 + i) * 0.35; stones.push([x + hash(x, y, 38 + i), TALL - 0.06, y + hash(x, y, 40 + i), r, 0.13, r * 0.8, hash(x, y, 42) * 6, 0.1 * (hash(x, y, 43) - 0.5), 0.12, grey(x + i, y, 1)]); } }
  solid.as(L.herbe, () => { for (const [x, y] of wildCells) solid.box(tone('#4c5a2c', 0.85 + hash(x, y, 44) * 0.3), x + 0.5, TALL / 2 - 0.07, y + 0.5, 1, TALL, 1, undefined, 0.01); }); yield;
  for (const [i, [x, z, r]] of wheels.entries()) {
    const p = solid, y = TALL + 0.02, n = Math.round(r * 11); for (const k of range(n)) { const a = (k / n) * 2 * PI; p.as(L.enduit, () => p.box(grey(x + k, z, 1.35), x + sin(a) * r, y - 0.02, z + cos(a) * r, (2 * PI * r) / n - 0.02, 0.15, 0.24, [0, a, 0], 0.12)); } yield;
    if (i % 2) { p.as(L.enduit, () => p.cyl('#8b7f7c', x, y - 0.05, z, r - 0.1, r - 0.1, 0.1)).as(L.uni, () => { p.ring(BRONZE, x, y + 0.005, z, r * 0.82, 0.02, [PI / 2, 0, 0]); for (const k of range(12)) { const a = k * PI / 6, m = k % 3 ? 1 : 2; for (const q of range(m)) p.box(BRONZE, x + sin(a) * r * 0.68 + cos(a) * (q - (m - 1) / 2) * 0.09, y + 0.01, z - cos(a) * r * 0.68 + sin(a) * (q - (m - 1) / 2) * 0.09, 0.045, 0.03, 0.24, [0, -a, 0]); } p.box('#3a2a20', x + 0.17, y + 0.03, z - 0.17, 0.09, 0.03, r * 0.42, [0, -PI / 4, 0]).box('#3a2a20', x - r * 0.12, y + 0.05, z - r * 0.26, 0.06, 0.03, r * 0.66, [0, 0.42, 0]).cyl(BRONZE, x, y + 0.05, z, 0.09, 0.11, 0.07); }); }
    else p.as(L.uni, () => { p.cyl('#1d181c', x, y - 0.1, z, r - 0.08, r - 0.08, 0.06); gear(p, new THREE.Color(BRONZE).lerp(new THREE.Color(PATINA), 0.35 + hash(x, z) * 0.35), x - r * 0.12, y, z + r * 0.1, r * 0.66, 0.1, 18, x); gear(p, tone(IRON, 1.1), x + r * 0.5, y - 0.03, z - r * 0.48, r * 0.27, 0.08, 10, z); }); yield;
  }

  // murs fissurés : pierres brisées, prêtes à tomber, autour d'une grande lézarde noire
  { const p = shop(); p.lite = true; p.as(L.uni, () => p.box('#0d0a10', 0.5, 0.19, 0.5, 0.94, 0.42, 0.94, undefined, 0.02)); const bits = [[0.17, 0.2, 0.3, 0.36], [0.2, 0.62, 0.32, 0.36], [0.24, 0.9, 0.36, 0.16], [0.74, 0.15, 0.44, 0.24], [0.8, 0.5, 0.34, 0.36], [0.7, 0.85, 0.42, 0.24], [0.47, 0.36, 0.14, 0.2], [0.5, 0.64, 0.1, 0.16]];
    p.as(L.enduit, () => { for (const [i, [x, z, w, d]] of bits.entries()) p.box(tone('#83757c', 0.75 + hash(i, 5) * 0.35), x, TALL - 0.03 + (hash(i, 6) - 0.5) * 0.05, z, w, 0.12, d, [(hash(i, 7) - 0.5) * 0.3, (hash(i, 8) - 0.5) * 0.4, (hash(i, 9) - 0.5) * 0.3], 0.15); for (const s of [0, 1, 2, 3]) for (const [i, [u, y, w, h]] of [[0.17, 0.29, 0.3, 0.18], [0.76, 0.3, 0.42, 0.18], [0.23, 0.09, 0.42, 0.18], [0.8, 0.1, 0.34, 0.18], [0.5, 0.17, 0.09, 0.12]].entries()) { const a = s * PI / 2, q = u - 0.5; p.box(tone('#7a6d78', 0.7 + hash(i, s) * 0.4), 0.5 + cos(a) * q + sin(a) * 0.46, y, 0.5 - sin(a) * q + cos(a) * 0.46, w, h, 0.1, [0, a + (hash(i, s, 2) - 0.5) * 0.16, (hash(i, s, 3) - 0.5) * 0.25], 0.12); } });
    yield* many(p.geos().solid, mats.solid, find(/^cracked_wall$/).map(([x, y]) => [x, 0, y, 1, 1, 1, 0, 0, 0, undefined, y * W + x])); }
  yield* many(block, mats.solid, falls.map(([x, y]) => [x + 0.5, -0.07, y + 0.5, 0.97, 0.12, 0.97, 0, 0, 0, tone('#c0a482', 0.85 + hash(x, y) * 0.2), y * W + x]));

  // les deux portes : montants de pierre et sabliers de bronze, seuil gravé
  for (const [x, y] of find(/^maze_gate$/)) { const p = solid; for (const s of [-1, 1]) { const u = x + 0.5 + s * 0.86, z = y + 0.55; p.as(L.enduit, () => { p.box('#6f667c', u, 0.55, z, 0.52, 0.3, 0.62, undefined, 0.1); for (const j of range(3)) p.box(tone('#786e84', 0.85 + hash(j, u) * 0.3), u, 0.83 + j * 0.25, z, 0.42, 0.24, 0.5, undefined, 0.1); p.box('#8d8288', u, 1.52, z, 0.56, 0.1, 0.64, undefined, 0.15); }); p.as(L.uni, () => { p.cyl(BRONZE, u, 1.6, z, 0.15, 0.17, 0.05).cyl(BRONZE, u, 2.02, z, 0.17, 0.15, 0.05); for (const i of range(3)) p.cyl(BRONZE, u + sin(i * 2.09) * 0.13, 1.81, z + cos(i * 2.09) * 0.13, 0.013, 0.013, 0.4); p.cyl('#d8b070', u, 1.68, z, 0.03, 0.1, 0.1); }).as(L.verre, () => p.cyl('#7a62a8', u, 1.91, z, 0.12, 0.02, 0.18).cyl('#7a62a8', u, 1.73, z, 0.02, 0.12, 0.18)); yield; }
    p.as(L.enduit, () => p.box('#6c6278', x + 0.5, 0.0, y + 0.5, 0.98, 0.06, 0.96, undefined, 0.1)).as(L.uni, () => p.ring('#8a4ad8', x + 0.5, 0.035, y + 0.5, 0.26, 0.022, [PI / 2, 0, 0]).box('#8a4ad8', x + 0.5, 0.035, y + 0.42, 0.035, 0.02, 0.17).box('#8a4ad8', x + 0.56, 0.035, y + 0.5, 0.13, 0.02, 0.035)); }
  yield;

  // objets du décor
  const kinds = {}; for (const o of world.decor) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1], spots = {};
  for (const [kind, list] of Object.entries(kinds)) if (!/^(flowers|flowers_blue|tuft|pebbles|topiary|apple_tree)$/.test(kind)) spots[kind] = list.filter((o) => kind !== 'gears' || name(o.x, o.y) !== 'floor' || hash(o.x, o.y, 76) > 0.5).map(place);
  for (const [kind, l] of Object.entries(spots)) { if (!l.length) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid: a } = yield* p.weave(); if (a) yield* many(a, mats.solid, l, { cell: 10 }); }

  // haies taillées, arbres, topiaires, lierre
  const n = mobile ? 54 : 78, balls = [foliage(n, 1), (yield, foliage(n, 2)), (yield, foliage(n, 3))], bl = [[], [], []], hearts = [], trunks = [], apples = [];
  const green = (x, z, k) => new THREE.Color().setHSL(0.25 + hash(x, z, 51) * 0.05, 0.13, 0.6 + hash(x, z, 52) * 0.2, THREE.SRGBColorSpace).multiplyScalar(1.3 * k);
  const leaf = (x, y, z, rx, ry, k = 1, tint) => { bl[floor(hash(x, z, 53) * 3)].push([x, y, z, rx * 1.06, ry * 1.06, rx * 1.06, hash(x, z, 54) * 6.28, 0, 0, tint ?? green(x, z, k)]); hearts.push([x, y, z, rx * 0.66, ry * 0.66, rx * 0.66]); };
  { const l = find(/^hedge$/).map(([x, y]) => [x + 0.5, 0, y + 0.5, 1.02, 1, 1.02, 0, 0, 0, green(x, y, 0.8)]); for (const s of [0, 1]) yield* many(clipped(mobile ? 90 : 150, s + 1), mats.leaves, l.filter((o, i) => i % 2 === s)); solid.as(L.feuillage, () => { for (const [x, , z] of l) solid.box('#1a260f', x, 0.21, z, 0.94, 0.44, 0.94, undefined, 0.05); }); }
  { const ivy = [], hang = [], dark = (x, z) => green(x, z, 0.55); for (let y = 0; y < south; y++) for (let x = 0; x < W; x++) { if (far(x, y) !== 1) continue; const h = hash(x, y, 56); if (h < 0.91) continue; ivy.push([x + 0.5, TALL + 0.03, y + 0.55, 0.6, 0.06, 0.5, h * 60, 0, 0, dark(x, y)]); if (!wall(x, y + 1) && name(x, y + 1) !== 'cracked_wall') hang.push([x + 0.5, 0.28, y + 1.0, 0.4, 0.2, 0.04, 0, 0, 0, dark(x, y)]); } yield* many(balls[0], mats.leaves, ivy, { cast: false }); yield* many(balls[1], mats.leaves, hang, { cast: false }); }
  const tree = (x, y, v) => { const r = hash(x, y, 61), cx = x + 0.5 + (hash(x, y, 62) - 0.5) * 0.12, cz = y + 0.55, k = 0.92 + r * 0.25, t = green(x, y, 1); trunks.push([cx, 0, cz, 1, v, 1, r * 6.28]); leaf(cx, 1.12 * k * v, cz, 0.6 * k, 0.55 * k * v, 1, t); leaf(cx + 0.2, 1.55 * k * v, cz - 0.08, 0.44 * k, 0.42 * k * v, 1, t); leaf(cx - 0.24, 1.42 * k * v, cz + 0.12, 0.4 * k, 0.36 * k * v, 1, t); };
  const exit = find(/^path$/).filter(([, y]) => y === H - 1).map(([x]) => x);
  for (let y = -7; y < H + 7; y++) for (let x = -7; x < W + 7; x++) { const e = y < south ? EDGE + 0.5 : 0.5; if ((x < -e || x >= W + e - 0.5 || y < -EDGE - 0.5 || y >= H + 1) && !(y >= H && exit.some((q) => abs(q - x) < 2)) && hash(x, y, 66) > 0.35) tree(x + (hash(x, y, 67) - 0.5) * 0.5, y + (hash(x, y, 68) - 0.5) * 0.4, y >= H ? 0.5 : 1); } yield;
  for (const o of kinds.apple_tree ?? []) { const [x, , z] = place(o), t = green(x, z, 1.05); trunks.push([x, 0, z - 0.5, 1.2, 1, 1.2, hash(x, z) * 6.28]); for (const [a, b, c, r, q] of [[0, 1.3, -0.5, 0.58, 0.48], [-0.32, 1.15, -0.35, 0.38, 0.33], [0.36, 1.2, -0.45, 0.37, 0.33], [0.05, 1.62, -0.45, 0.38, 0.28]]) leaf(x + a, b, z + c, r, q, 1, t); for (const [a, b, c] of [[-0.36, 1.12, 0.06], [0.05, 1.3, 0.12], [0.42, 1.18, -0.04], [-0.12, 1.66, -0.06], [0.28, 1.58, -0.08], [0.18, 1.04, 0.08]]) apples.push([x + a, b, z + c, 0.062, 0.058, 0.062, a * 9]); }
  if (kinds.topiary) { const p = shop(); p.as(L.tuile, () => p.lathe('#9a5a3a', [[0, 0], [0.17, 0], [0.24, 0.26], [0.27, 0.27], [0.27, 0.33], [0.22, 0.33], [0.2, 0.28], [0, 0.28]], -0.5)).as(L.ecorce, () => p.cyl('#5a4430', 0, 0.45, -0.5, 0.03, 0.035, 0.4)); const l = kinds.topiary.map(place); yield* many(p.geos().solid, mats.solid, l); for (const [x, , z] of l) { const t = green(x, z, 0.92); leaf(x, 0.66, z - 0.5, 0.31, 0.29, 1, t); leaf(x + 0.001, 1.06, z - 0.5, 0.22, 0.21, 1, t); leaf(x - 0.001, 1.36, z - 0.5, 0.13, 0.15, 1, t); } }
  { const p = shop(); p.lite = true; p.as(L.ecorce, () => { p.cyl('#66503a', 0, 0.5, 0, 0.07, 0.12, 1.1).cyl('#604a34', 0, 0.03, 0, 0.11, 0.22, 0.18); }, 1); yield* many(p.geos().solid, mats.solid, trunks); }
  for (const [i, g] of balls.entries()) yield* many(g, mats.leaves, bl[i]); yield* many(paint(weld(new THREE.IcosahedronGeometry(1, 1)), '#1a260f', L.feuillage), mats.solid, hearts, { cast: false });
  { const p = shop(); p.lite = true; p.as(L.uni, () => p.ball('#a8231c', 0, 0, 0, 1)); yield* many(p.geos().solid, mats.solid, apples, { cast: false }); }
  { const g = boulder(2, false), l = []; for (const o of kinds.pebbles ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.1], [0.12, -0.55, 0.13], [0.2, -0.32, 0.07]]) l.push([x + a, r * 0.25, z + b, r, r * 0.7, r * 0.9, hash(x, z) * 6]); } yield* many(g, mats.solid, l); }
  yield* many(block, mats.solid, stones, { cast: false }); for (const [k, g] of flags.entries()) yield* many(g, mats.solid, slabs.filter((s) => (hash(s[0], s[2], 11) > 0.75 ? 1 : 0) === k), { cast: false }); add((yield* solid.weave()).solid, mats.solid); yield;

  // quelques fleurs seulement
  const PAL = ['#e4dce0', '#7a68c4', '#d9a83a', '#c25a86'], fw = PAL.map(() => []);
  for (const o of [...(kinds.flowers ?? []), ...(kinds.flowers_blue ?? [])]) { if (hash(o.x, o.y, 77) > 0.16) continue; const [x, , z] = place(o); for (const i of range(8)) { const a = x + sin(i * 2.4) * (0.1 + i * 0.045), b = z - 0.5 + cos(i * 2.4) * (0.08 + i * 0.045); fw[floor(hash(o.x, o.y, i < 5 ? 1 : i) * 4)].push([a, 0, b, 0.28, 0.25 + hash(a, b) * 0.1, 0.28, i, 0.25, 0]); } }
  for (const [i, l] of fw.entries()) yield* many(flower(PAL[i], i + 1), mats.solid, l, { cast: false });

  // pelouse tondue ; herbes folles sur les murs en ruine et entre les dalles
  const lawn = [], per = mobile ? 26 : 44, blade = (a, y, b, s) => lawn.push([a, y, b, 0.95, s, 0.95, hash(a, b, 86) * 6.28, 0, 0, new THREE.Color().setRGB(0.88 + hash(a, b, 87) * 0.26, 0.9 + hash(a, b, 88) * 0.2, 0.9)]);
  for (let y = south; y < H + 2; y++, yield) for (let x = -2; x < W + 2; x++) { const out = x < 0 || x >= W || y >= H; if (!out && !/^(floor|path)$/.test(name(x, y))) continue; for (const k of range(out ? per >> 2 : per)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82), hard = max(at(0, a, b), at(2, a, b)) + vnoise(a * 5, b * 5, 83) * 0.05; if (hard > 0.42) continue; blade(a, level(a, b) - 0.01, b, 0.08 + hash(a, b, 84) * 0.05 + max(0, fbm(a * 0.7, b * 0.7, 85)) * 0.06); } }
  for (const [x, y] of wildCells) for (const k of range(per >> 1)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82); blade(a, TALL - 0.1, b, 0.16 + hash(a, b, 84) * 0.16); } yield;
  for (let y = 0; y < south; y++) for (let x = 0; x < W; x++) if (wall(x, y) && hash(x, y, 90) > 0.72 && !inWheel(x + 0.5, y + 0.5, 0.6)) for (const k of range(3)) blade(x + hash(x, y, 91) * 0.2 + k * 0.03, TALL - 0.02, y + 0.5 + k * 0.02, 0.12 + hash(x + k, y, 92) * 0.1);
  for (const o of kinds.tuft ?? []) { const [x, , z] = place(o); if (hash(o.x, o.y, 78) > 0.5) for (const k of range(5)) blade(x + (hash(k, o.x) - 0.5) * 0.3, 0, z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, 0.26 + hash(k, o.x + o.y) * 0.1); }
  for (let i = lawn.length - 1; i > 0; i--) { const j = floor(hash(i, 3, 89) * (i + 1)), o = lawn[i]; lawn[i] = lawn[j]; lawn[j] = o; if (i % 8000 === 0) yield; } yield;
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, lawn, { cast: false, cell: 6 });
  const dark = new THREE.DataTexture(new Uint8Array(4), 1, 1); dark.needsUpdate = true; // pas de réverbères ici

  const stamp = data.slice(), none = new THREE.Matrix4().makeScale(0, 0, 0), show = (i, on) => { for (const [m, k, at0] of tagged[i] ?? []) { m.setMatrixAt(k, on ? at0 : none); m.instanceMatrix.needsUpdate = true; } };
  for (const i of isFall) if (set.def(stamp[i]).name === 'pit') show(i, false);
  /** Suit la carte : mur fissuré ouvert à la bombe, dalle tombée. Renvoie false si le lieu est à refaire. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; const is = set.def(now[i]).name; if (!tagged[i] || !/^(cracked_wall|maze_floor|pit)$/.test(is)) return false; stamp[i] = now[i]; data = now; show(i, isFall.has(i) ? is !== 'pit' : is === 'cracked_wall'); } return true; };
  const lighten = () => { for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); dark.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#cdbfe0');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = dark; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.92; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
