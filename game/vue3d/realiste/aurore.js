// Bourg-Lanterne en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; une ville au crépuscule, éclairée par ses lampes.
import * as THREE from '../three.js';
import { FURNITURE } from '../furniture.js';
import { PROPS } from '../props.js';
import { G, L, blades, lampMap, leafImage, leaves, matter, pond, skyEnv, street } from './matieres.js';
import { OWN, PICK, boulder, craft, fbm, flower, foliage, hash, house, paint, range, shop, smooth, tuft, vnoise, weld, yard, zones } from './atelier.js';

const { sin, cos, PI, floor, min, max, abs } = Math;
const geometry = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
const tone = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
const ROOF = { roof_brown: '#5d4a3a', roof_green: '#3c6249', roof_blue: '#3c5682', roof_red: '#a03426' }, PLASTER = ['#e6d6b8', '#dcc3a0', '#d9cfc0', '#e2c8a8', '#cfd0c4'];
const IRON = '#25242c', FRUIT = [['#c8661c', '#d98a2a'], ['#a81e22', '#c23a2c'], ['#5e8a2c', '#7ea23a']];

const MINE = {
  // réverbère : pied de pierre, fût de fonte, lanterne à quatre vitres
  lamp: (p) => { p.as(L.roche, () => p.cyl('#8d8792', 0, 0.05, -0.5, 0.15, 0.19, 0.12)).as(L.uni, () => { p.cyl(IRON, 0, 0.17, -0.5, 0.07, 0.11, 0.16).cyl(IRON, 0, 0.72, -0.5, 0.032, 0.045, 1.05).cyl(IRON, 0, 0.5, -0.5, 0.06, 0.06, 0.04).cyl(IRON, 0, 1.18, -0.5, 0.07, 0.04, 0.07).cyl(IRON, 0, 1.27, -0.5, 0.11, 0.07, 0.04); for (const s of [-1, 1]) p.tube(IRON, [[0, 1.08, -0.5], [s * 0.13, 1.1, -0.5], [s * 0.15, 1.18, -0.5]], 0.014, 0.01); for (const i of range(4)) p.cyl(IRON, cos(i * PI / 2 + 0.78) * 0.125, 1.42, -0.5 + sin(i * PI / 2 + 0.78) * 0.125, 0.011, 0.009, 0.28, undefined); p.cyl(IRON, 0, 1.62, -0.5, 0.03, 0.18, 0.13).ball(IRON, 0, 1.71, -0.5, 0.03); }).cyl('#ffc46a', 0, 1.42, -0.5, 0.115, 0.085, 0.25, undefined, true).ball('#fff2cc', 0, 1.41, -0.44, 0.075, 0.1, 0.075, undefined, true); },
  stall: function* (p) {
    p.as(L.bois, () => { p.box('#6d4c30', 0, 0.44, -0.4, 0.98, 0.05, 0.62, undefined, 0.2); for (const x of [-0.42, 0.42]) for (const z of [-0.65, -0.14]) p.box('#5a3f28', x, 0.21, z, 0.07, 0.42, 0.07); for (const i of range(3)) p.box(tone('#7d5a3a', 0.8 + i * 0.14), 0, 0.11 + i * 0.125, -0.11, 0.9, 0.11, 0.03, undefined, 0.2); for (const x of [-0.47, 0.47]) p.cyl('#54402c', x, 0.68, -0.8, 0.028, 0.032, 1.36).cyl('#54402c', x, 0.5, -0.12, 0.024, 0.028, 1.0); }); yield;
    for (const [i, c] of FRUIT.entries()) { const x = -0.31 + i * 0.31; p.as(L.bois, () => { p.box('#8a6844', x, 0.5, -0.36, 0.28, 0.02, 0.42); for (const s of [-1, 1]) p.box('#94704a', x + s * 0.14, 0.53, -0.36, 0.02, 0.1, 0.44).box('#94704a', x, 0.53, -0.36 + s * 0.21, 0.28, 0.1, 0.02); }); p.as(L.uni, () => { for (const k of range(16)) p.ball(tone(c[k % 2], 0.8 + hash(k, i) * 0.4), x - 0.09 + (k % 4) * 0.06 + (hash(k, i, 2) - 0.5) * 0.02, 0.565 + hash(k, i, 3) * 0.035, -0.5 + floor(k / 4) * 0.095, 0.042); }); yield; }
    // auvent de toile rayée, un peu détendu, avec son lambrequin
    p.as(L.uni, () => { const n = 8; for (const i of range(n)) { const c = i % 2 ? '#d8cbb0' : '#8e1f22', x = -0.525 + (i + 0.5) * 1.05 / n, P = [], I = [], w = 1.05 / n / 2; for (const j of range(6)) { const t = j / 5, y = 1.36 - t * 0.36 - sin(t * PI) * 0.045, z = -0.84 + t * 0.78; P.push(x - w, y, z, x + w, y, z); if (j < 5) I.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3); } p.put(geometry(P, I), c, [0, 0, 0]); p.put(geometry([x - w, 1.0, -0.06, x + w, 1.0, -0.06, x - w, 0.92, -0.05, x + w, 0.92, -0.05, x, 0.87, -0.05], [0, 2, 1, 1, 2, 3, 2, 4, 3]), tone(c, 0.9), [0, 0, 0]); } });
  },
  crate: (p) => FURNITURE.crate(p),
  flowerbed: (p) => { p.as(L.roche, () => { for (const z of [-0.94, -0.06]) for (const i of range(2)) p.box(tone('#8d8690', 0.9 + hash(i, z) * 0.25), -0.25 + i * 0.5, 0.11, z, 0.49, 0.24, 0.12, undefined, 0.2); for (const x of [-0.45, 0.45]) p.box('#857e88', x, 0.1, -0.5, 0.1, 0.22, 0.8, undefined, 0.2); }).as(L.terre, () => p.box('#4a3424', 0, 0.12, -0.5, 0.86, 0.16, 0.8, undefined, 0.2)).as(L.feuillage, () => { for (const i of range(14)) p.ball(tone('#4c6a2c', 0.8 + hash(i, 3) * 0.5), -0.36 + (i % 5) * 0.18, 0.24, -0.8 + floor(i / 5) * 0.28 + hash(i, 1) * 0.08, 0.12, 0.09, 0.12); }); },
  // bassin de deux cases : margelle, vasque, eau
  fountain: function* (p) {
    p.as(L.roche, () => { p.lathe('#a59fa6', [[0.72, 0], [0.76, 0.03], [0.7, 0.1], [0.7, 0.34], [0.77, 0.38], [0.77, 0.45], [0.63, 0.45], [0.6, 0.38], [0.6, 0.1]], -0.5, 1.22, 0.72); }); yield;
    p.as(L.roche, () => { p.lathe('#b0a9ae', [[0.2, 0.2], [0.17, 0.42], [0.09, 0.5], [0.075, 0.75], [0.11, 0.8], [0.33, 0.9], [0.36, 0.96], [0.31, 0.95], [0, 0.9]], -0.5, 1, 1).lathe('#b0a9ae', [[0.05, 0.9], [0.07, 1.05], [0.03, 1.1], [0.08, 1.16], [0.04, 1.27], [0, 1.3]], -0.5); }); yield;
    p.as(L.verre, () => { p.put(new THREE.CylinderGeometry(0.62, 0.62, 0.02, 28), '#24507c', [0, 0.35, -0.5], [1.22, 1, 0.72]).cyl('#3a6a94', 0, 0.94, -0.5, 0.3, 0.3, 0.015); for (const i of range(9)) { const a = i * 0.698, c = cos(a), s = sin(a); p.tube('#a9c6de', [[c * 0.33, 0.95, -0.5 + s * 0.3], [c * 0.43, 0.88, -0.5 + s * 0.36], [c * 0.48, 0.36, -0.5 + s * 0.4]], 0.013, 0.02); } });
  },
  bench: (p) => { p.as(L.bois, () => { for (const i of range(3)) p.box(tone('#7a5a3c', 0.85 + i * 0.12), 0, 0.32, -0.55 + i * 0.12, 1.3, 0.035, 0.1, undefined, 0.2); for (const i of range(2)) p.box(tone('#7a5a3c', 0.9 + i * 0.15), 0, 0.5 + i * 0.13, -0.66 - i * 0.02, 1.3, 0.1, 0.03, [-0.15, 0, 0], 0.2); }).as(L.uni, () => { for (const x of [-0.52, 0.52]) p.tube(IRON, [[x, 0, -0.26], [x, 0.28, -0.28], [x, 0.3, -0.58], [x, 0.7, -0.7]], 0.022).tube(IRON, [[x, 0.29, -0.56], [x, 0, -0.66]], 0.022); }); },
  statue: (p) => { p.as(L.roche, () => p.box('#8f8994', 0, 0.09, -0.5, 0.8, 0.18, 0.74, undefined, 0.12).box('#9b95a0', 0, 0.27, -0.5, 0.64, 0.2, 0.58, undefined, 0.1)); const put = p.put; p.put = function (g, c, ...o) { return put.call(this, g, /ffd35a/i.test(c) ? '#a8843a' : /a8a4bc|c4c0d4/.test(c) ? '#8f8994' : '#9d9799', ...o); }; p.as(L.enduit, () => PROPS.statue(p)); p.put = put; },
};

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.42, 0.34, 0.40], under: [0.12, 0.11, 0.14], low: [1.15, 0.72, 0.62], high: [0.26, 0.25, 0.5], cloud: [1.9, 1.15, 1.05] }), top = view.decor.top; yield;
  const leaf0 = yield* leafImage(); yield;
  const mats = { solid: matter({ town: true }), soil: street(), blades: blades({ town: true }), leaves: leaves(leaf0, { town: true }), pond: pond({ shallow: [0.030, 0.062, 0.125], deep: [0.014, 0.040, 0.088], town: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root);

  const wet = (n) => n === 'canal' || n === 'bridge', shoe = Float32Array.from(top, (t) => min(1.7, t));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.4);
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b); return [n === 'cobble' || /^(house_door|door_)/.test(n) ? 1 : 0, wet(n) ? 1 : 0, /^(plaza|stall|fountain)$/.test(n) ? 1 : 0, shoe[b * W + a]]; }, [1, 2, 1, 4]); yield;
  // le sol tombe à pic dans le canal : la pente est cachée par les pierres du quai
  const sunk = (x, z) => [[0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]].every(([a, b]) => wet(name(floor(x + a), floor(z + b))));
  const level = (x, z) => (sunk(x, z) ? -0.75 : -0.02 * at(0, x, z) + fbm(x * 0.8, z * 0.8, 8) * 0.018 * (1 - at(2, x, z)));
  { const e = 7, q = mobile ? 3 : 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } add(geometry(p, idx), mats.soil, { cast: false }); }
  yield;
  { const p = [], idx = []; for (const [a, b] of find(/^(canal|bridge)$/)) { const k = p.length / 3; p.push(a, -0.2, b, a + 1, -0.2, b, a + 1, -0.2, b + 1, a, -0.2, b + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.pond, { cast: false }); }
  yield;

  // pierres de taille : remparts, beffroi, quais
  const block = (() => { const p = shop(); p.lite = true; p.as(L.enduit, () => p.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.07)); return p.geos().solid; })(), stones = [], coping = [];
  const stone = (x, y, z, w, h, d, k = 1, warm = 0) => stones.push([x, y, z, w, h, d, 0, 0, 0, new THREE.Color('#8f8792').lerp(new THREE.Color('#a08a70'), warm + hash(x, y + z, 3) * 0.35).multiplyScalar(k * (0.72 + hash(x + y * 3, z, 4) * 0.42))]);
  /** Un pan de mur, du point (x0, z0) sur `len`, tourné vers le sud (`side` 0) ou de côté (±1). */
  const course = function* (x0, z0, len, y0, y1, side, skip, big = 1) { const h = 0.27 * big, rows = Math.round((y1 - y0) / h), u = (y1 - y0) / rows; for (const j of range(rows)) { let t = -(hash(j, x0, 5) * 0.4); while (t < len) { const w = (0.36 + hash(t, j + x0, 6) * 0.28) * big, a = max(0, t), b = min(len, t + w); t += w; if (b - a < 0.06) continue; const c = (a + b) / 2, y = y0 + (j + 0.5) * u; if (skip?.(x0 + c, y)) continue; const out = 0.02 + hash(c, y, 7) * 0.025; if (side) stone(x0 + side * out, y, z0 + c, 0.12, u - 0.012, b - a - 0.014); else stone(x0 + c, y, z0 + out, b - a - 0.014, u - 0.012, 0.12); } } yield; };
  const solid = shop(); solid.lite = true; const core = (x0, z0, x1, z1, h, c = '#4c4750') => solid.as(L.roche, () => solid.box(c, (x0 + x1) / 2, h / 2 - 0.1, (z0 + z1) / 2, x1 - x0, h + 0.2, z1 - z0, undefined, 0.02));
  const TALL = 1.15; // comme dans le jeu : la caméra doit voir par-dessus le mur du sud
  for (const y of [0, H - 1]) { let x = 0; while (x < W) { while (x < W && name(x, y) !== 'wall') x++; const x0 = x; while (x < W && name(x, y) === 'wall') x++; if (x === x0) break; const h = y ? TALL : 1.75; core(x0 + 0.05, y + 0.08, x - 0.05, y + 0.92, h); yield* course(x0, y + 0.9, x - x0, 0, h, 0); for (const i of range((x - x0) * 2)) coping.push([x0 + 0.25 + i * 0.5, h + 0.03, y + 0.5, 0.49, 0.1, 1.04, 0, 0, 0, tone('#a59ca2', 0.8 + hash(i, y) * 0.3)]); if (!y) for (const i of range(x - x0)) stone(x0 + i + 0.5, h + 0.22, y + 0.12, 0.56, 0.32, 0.24, 1.1); } }
  for (const x of [0, W - 1]) { const s = x ? -1 : 1, face = x ? x + 0.1 : x + 0.9; core(x + 0.08, 0.5, x + 0.92, H - 0.5, TALL); yield* course(face, 1, H - 2, 0, TALL, s); for (const i of range((H - 2) * 2)) coping.push([x + 0.5, TALL + 0.03, 1.25 + i * 0.5, 1.04, 0.1, 0.49, 0, 0, 0, tone('#a59ca2', 0.8 + hash(i, x) * 0.3)]); for (const i of range(H - 2)) stone(x ? x + 0.88 : 0.12, TALL + 0.22, 1.5 + i, 0.24, 0.32, 0.56, 1.1); }
  // quais : margelle et trois rangs de pierres sous l'eau
  for (const [x, y] of find(/^(canal|bridge)$/)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = name(x + a, y + b); if (!n || wet(n) || n === 'wall') continue; if (b && name(x, y) === 'bridge') continue; for (const i of [0, 1]) { const u = 0.25 + i * 0.5, cx = a ? x + (a > 0 ? 0.86 : 0.14) : x + u, cz = b ? y + (b > 0 ? 0.86 : 0.14) : y + u, k = 0.82 + hash(cx, cz, 8) * 0.34; coping.push([cx, 0.0, cz, a ? 0.36 : 0.49, 0.13, a ? 0.49 : 0.36, 0, 0, 0, tone('#a39a9c', k)]); for (const j of [0, 1, 2]) stone(cx - a * 0.03 * -1, -0.16 - j * 0.2, cz + b * 0.03, a ? 0.26 : 0.48, 0.19, a ? 0.48 : 0.26, 0.62 - j * 0.1); } }
  yield;

  // le beffroi
  const lamps = [], pick = find(/^(tower_|roof_red|door_red)/), [red] = find(/^door_red$/), tiles = [];
  if (red) {
    const x0 = min(...pick.map((c) => c[0])), x1 = max(...pick.map((c) => c[0])) + 1, y0 = min(...pick.map((c) => c[1])), y1 = max(...pick.map((c) => c[1])) + 1, dx = red[0] + 0.5, front = y1 - 0.2, h = 3.3, cx = (x0 + x1) / 2, cz = (y0 + front) / 2;
    core(x0 + 0.12, y0 + 0.1, x1 - 0.12, front - 0.06, h, '#57505a'); yield;
    yield* course(x0 + 0.1, front - 0.06, x1 - x0 - 0.2, 0, h, 0, (x, y) => abs(x - dx) < 0.62 && y < 1.25, 1.12); for (const [x, s] of [[x0 + 0.1, -1], [x1 - 0.1, 1]]) yield* course(x, y0 + 0.1, front - y0 - 0.1, 0, h, s, null, 1.12);
    for (const j of range(12)) for (const x of [x0 + 0.16, x1 - 0.16]) stone(x, 0.14 + j * 0.27, front - 0.02, j % 2 ? 0.46 : 0.32, 0.255, 0.24, 1.32, 0.2);
    for (const i of range(9)) coping.push([x0 + (i + 0.5) * (x1 - x0) / 9, 1.72, front + 0.02, (x1 - x0) / 9 - 0.01, 0.12, 0.2, 0, 0, 0, tone('#aba2a4', 0.9 + hash(i, 1) * 0.25)], [x0 + (i + 0.5) * (x1 - x0) / 9, h + 0.03, front + 0.03, (x1 - x0) / 9 - 0.01, 0.17, 0.34, 0, 0, 0, tone('#aba2a4', 0.9 + hash(i, 2) * 0.25)]);
    const p = shop(); p.as(L.uni, () => p.box('#0c0a0c', dx, 0.55, front - 0.05, 0.96, 1.2, 0.1)).as(L.bois, () => { for (const i of range(6)) p.box(tone('#96201c', 0.75 + hash(i, 5) * 0.4), dx - 0.35 + i * 0.14, 0.52, front + 0.02, 0.134, 1.06 + sin((i + 0.5) / 6 * PI) * 0.14, 0.06, undefined, 0.15); }, 1).as(L.uni, () => { for (const y of [0.26, 0.84]) p.box(IRON, dx, y, front + 0.056, 0.78, 0.05, 0.015); p.ring('#b08a3a', dx + 0.24, 0.55, front + 0.07, 0.05, 0.013); });
    for (const i of range(9)) { const a = PI * i / 8; p.as(L.roche, () => p.box(tone('#b3a8a6', 0.85 + hash(i, 6) * 0.3), dx - cos(a) * 0.55, 0.78 + sin(a) * 0.52, front + 0.03, 0.2, 0.22, 0.22, [0, 0, PI / 2 - a], 0.15)); } for (const s of [-1, 1]) for (const j of range(3)) p.as(L.roche, () => p.box(tone('#b3a8a6', 0.85 + hash(j, s + 6) * 0.3), dx + s * 0.55, 0.13 + j * 0.25, front + 0.03, 0.22, 0.24, 0.22, undefined, 0.15)); p.as(L.roche, () => p.box('#8e868c', dx, 0.02, y1 - 0.02, 1.2, 0.08, 0.36, undefined, 0.2)); yield;
    // l'horloge, éclairée de l'intérieur
    { const y = 2.45, z = front + 0.05, x = dx; p.as(L.roche, () => p.ring('#b3a8a6', x, y, z, 0.6, 0.085)).as(L.uni, () => p.ring('#a27a30', x, y, z + 0.03, 0.52, 0.03)); p.cyl('#f4c987', x, y, z, 0.52, 0.52, 0.04, [PI / 2, 0, 0], true); p.as(L.uni, () => { for (const i of range(12)) { const a = i * PI / 6; p.box('#2a1c14', x + sin(a) * 0.43, y + cos(a) * 0.43, z + 0.03, i % 3 ? 0.025 : 0.045, i % 3 ? 0.07 : 0.11, 0.02, [0, 0, -a]); } p.box('#2a1c14', x + 0.1, y + 0.1, z + 0.045, 0.045, 0.3, 0.015, [0, 0, -0.8]).box('#2a1c14', x - 0.06, y + 0.17, z + 0.05, 0.03, 0.4, 0.015, [0, 0, 0.3]).ball('#a27a30', x, y, z + 0.05, 0.04); }); }
    for (const x of [cx + 0.55, cx + 1.3]) { p.box('#e08a34', x, 2.4, front + 0.04, 0.22, 0.62, 0.02, undefined, 0, true); p.as(L.roche, () => { for (const s of [-1, 1]) p.box('#b3a8a6', x + s * 0.16, 2.4, front + 0.05, 0.09, 0.72, 0.12, undefined, 0.15); p.box('#b3a8a6', x, 2.8, front + 0.05, 0.42, 0.1, 0.14, undefined, 0.15).box('#b3a8a6', x, 2.03, front + 0.05, 0.42, 0.08, 0.16, undefined, 0.15); }).as(L.uni, () => p.box(IRON, x, 2.4, front + 0.06, 0.02, 0.62, 0.02).box(IRON, x, 2.4, front + 0.06, 0.22, 0.02, 0.02)); }
    // toit rouge en pavillon
    const half = [(x1 - x0) / 2 + 0.14, (front - y0) / 2 + 0.2], rise = 2.0, rows = 13; p.as(L.bois, () => p.put(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(PI / 4), '#3a2620', [cx, h + 0.1 + rise / 2, cz], [half[0] * 1.38, rise, half[1] * 1.38])); p.as(L.uni, () => p.cyl('#a27a30', cx, h + rise + 0.45, cz, 0.012, 0.04, 0.8).ball('#b8903e', cx, h + rise + 0.3, cz, 0.1).box('#a27a30', cx + 0.17, h + rise + 0.72, cz, 0.3, 0.14, 0.02));
    for (const [ux, len, dep] of [[0, half[0], half[1]], [1, half[1], half[0]], [-1, half[1], half[0]]]) { const ang = Math.atan2(rise, dep); for (const j of range(rows)) { const t = (j + 0.4) / rows, w = len * (1 - t), m = Math.ceil(w * 2 / 0.17); for (const i of range(m)) { const u = -w + (i + 0.5) * (2 * w / m), o = dep * (1 - t) + 0.05, y = h + 0.13 + rise * t, c = tone('#8e2c20', 0.5 + hash(i + j * 40, ux + 2, 2) * 0.75).lerp(new THREE.Color('#5c3a2c'), hash(i + j * 40, ux, 9) * 0.4); tiles.push(ux ? [cx + ux * o, y, cz + u, 1, 1, 1, ux * PI / 2, 0, 0, c, null, ang] : [cx + u, y, cz + o, 1, 1, 1, 0, 0, 0, c, null, ang]); } } yield; }
    const g = paint(new THREE.CylinderGeometry(0.075, 0.095, 0.3, 6, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateX(0.07), '#ffffff', L.tuile, 2);
    for (const ux of [0, 1, -1]) { const l = tiles.filter((t) => Math.sign(t[6]) === ux); if (!l.length) continue; const s = g.clone().rotateX(l[0][11]); yield* many(s, mats.solid, l.map((t) => t.slice(0, 10)), { cast: false }); } g.dispose();
    const { solid: a, glow } = yield* p.weave(); add(a, mats.solid); add(glow, mats.glow, { cast: false }); lamps.push([dx, front + 0.7, 2.2, 0.22]);
  }

  // les maisons : deux rangs de toit, un rang de façade
  { let seed = 0; const made = {}; for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) { const wall = (a) => /^(house_wall|house_door|door_blue)$/.test(name(a, y)); if (!wall(x) || wall(x - 1)) continue; let x1 = x; while (wall(x1)) x1++;
    const w = x1 - x, cx = (x + x1) / 2, d = range(w).find((i) => /door/.test(name(x + i, y))), dx = d === undefined ? null : x + d + 0.5 - cx, blue = d !== undefined && name(x + d, y) === 'door_blue', p = shop(), pos = [cx, 0, y + 1, 1, 1, 1], key = `${w} ${d} ${blue} ${name(x, y - 1)}`; seed++;
    const windows = range(w).map((i) => x + i + 0.5 - cx).filter((v) => dx === null || abs(v - dx) > 0.7).map((v) => v * 0.94);
    const same = mobile && made[key]; if (same) { same.at.push(pos); for (const v of same.lit) lamps.push([cx + v, y + 1.15, 1.25, 0.32]); continue; } // sur téléphone, un seul modèle pour les maisons pareilles
    yield* house(p, w, 2.85, { roof: ROOF[name(x, y - 1)] ?? ROOF.roof_brown, wall: PLASTER[seed % 5], door: dx === null ? null : dx / w, windows, lit: true, paint: blue ? '#2c5aa8' : ['#6b4527', '#5c3a24', '#4c5a3c'][seed % 3], seed: seed + 20 });
    const lit = windows.filter((v, i) => hash(i, seed + 20, 12) > 0.2); for (const v of lit) lamps.push([cx + v, y + 1.15, 1.25, 0.32]);
    made[mobile ? key : seed] = { ...(yield* p.weave()), at: [pos], lit }; }
    for (const { solid: a, glow, at: l } of Object.values(made)) { yield* many(a, mats.solid, l); if (glow) yield* many(glow, mats.glow, l, { cast: false }); } }
  yield;

  // passerelles de bois
  for (const [x, y] of find(/^bridge$/)) { if (name(x, y - 1) === 'bridge') continue; let y1 = y; while (name(x, y1) === 'bridge') y1++; const p = solid, l = y1 - y + 0.4, m = Math.round(l / 0.17), wood = (k) => tone('#7c5c3e', k); p.as(L.bois, () => { for (const s of [0.1, 0.9]) p.box('#4e3826', x + s, -0.1, (y + y1) / 2, 0.12, 0.16, l + 0.1, undefined, 0.2); }, 2).as(L.bois, () => { for (const i of range(m)) p.box(wood(0.8 + hash(i, x) * 0.4), x + 0.5 + (hash(i, x, 2) - 0.5) * 0.03, 0.015, y - 0.2 + (i + 0.5) * (l / m), 1.0, 0.05, l / m - 0.015, undefined, 0.2); }, 0).as(L.bois, () => { for (const s of [-1, 1]) { for (const z of [y - 0.1, (y + y1) / 2, y1 + 0.1]) p.box('#553e2a', x + 0.5 + s * 0.53, 0.2, z, 0.09, 0.62, 0.09, undefined, 0.2); p.box('#664a32', x + 0.5 + s * 0.53, 0.5, (y + y1) / 2, 0.07, 0.06, l, undefined, 0.2); } }, 2); yield; }

  // objets du décor et de la carte
  const kinds = {}; for (const o of world.decor) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  const fountain = find(/^fountain$/), spots = { ...Object.fromEntries(['lamp', 'stall', 'crate', 'flowerbed'].map((k) => [k, find(new RegExp(`^${k}$`)).map(([x, y]) => [x + 0.5, 0, y + 1, 1, 1, 1])])), fountain: fountain.length ? [[fountain.reduce((s, c) => s + c[0] + 0.5, 0) / fountain.length, 0, fountain[0][1] + 1, 1, 1, 1]] : [] };
  for (const [x, , z] of spots.lamp) lamps.push([x, z - 0.4, 3.4, 0.62]);
  for (const [kind, list] of Object.entries(kinds)) if (!/^(flowers|flowers_blue|tuft|pebbles|moss_rock|topiary|apple_tree)$/.test(kind)) spots[kind] = list.map(place);
  for (const [kind, l] of Object.entries(spots)) { if (!l.length) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid: a, glow } = yield* p.weave(); if (a) yield* many(a, mats.solid, l, { cell: 10 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 14 }); }
  // un halo autour de chaque lanterne, tourné vers la caméra
  { const P = [0, 0, 0], C = [1, 1, 1], I = [], N = 20; for (const [k, r, v] of [[1, 0.16, 0.5], [2, 0.45, 0.13], [3, 1, 0]]) for (const i of range(N)) { const a = (i / N) * 2 * PI; P.push(cos(a) * r, sin(a) * r, 0); C.push(v, v, v); const j = (i + 1) % N, o = 1 + (k - 1) * N; if (k === 1) I.push(0, o + i, o + j); else I.push(o - N + i, o + i, o - N + j, o + i, o + j, o - N + j); } const g = geometry(P, I); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); for (const m of yield* many(g, mats.halo, spots.lamp.map(([x, , z]) => [x, 1.46, z - 0.2, 1.05, 1.05, 1, 0, -0.75, 0, new THREE.Color('#8a5220')]), { cast: false })) m.receiveShadow = false; }

  // cailloux, arbres taillés, arbres
  const n = mobile ? 54 : 78, balls = [foliage(n, 1), (yield, foliage(n, 2)), (yield, foliage(n, 3))], bl = [[], [], []], hearts = [], trunks = [], apples = [];
  const green = (x, z, k) => new THREE.Color().setHSL(0.25 + hash(x, z, 51) * 0.05, 0.13, 0.6 + hash(x, z, 52) * 0.2, THREE.SRGBColorSpace).multiplyScalar(1.3 * k);
  const leaf = (x, y, z, rx, ry, k = 1, tint, tag) => { bl[floor(hash(x, z, 53) * 3)].push([x, y, z, rx * 1.06, ry * 1.06, rx * 1.06, hash(x, z, 54) * 6.28, 0, 0, tint ?? green(x, z, k), tag]); hearts.push([x, y, z, rx * 0.66, ry * 0.66, rx * 0.66, 0, 0, 0, undefined, tag]); };
  const tree = (x, y, v, far) => { const r = hash(x, y, 61), cx = x + 0.5 + (hash(x, y, 62) - 0.5) * 0.12, cz = y + 0.55, k = 0.92 + r * 0.25, t = green(x, y, 1); trunks.push([cx, 0, cz, 1, v, 1, r * 6.28]); leaf(cx, 1.12 * k * v, cz, 0.6 * k, 0.55 * k * v, 1, t); leaf(cx + 0.2, 1.55 * k * v, cz - 0.08, 0.44 * k, 0.42 * k * v, 1, t); leaf(cx - 0.24, 1.42 * k * v, cz + 0.12, 0.4 * k, 0.36 * k * v, 1, t); if (!far && !mobile) leaf(cx + 0.27, 0.98 * k * v, cz + 0.2, 0.34 * k, 0.3 * k * v, 1, t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (set.hasCrown(data[y * W + x])) tree(x, y, 0.9); else if (name(x, y) === 'bush') { const t = green(x, y, 1.05), tag = y * W + x || W * H; leaf(x + 0.5, 0.27, y + 0.5, 0.46, 0.38, 1, t, tag); leaf(x + 0.3, 0.2, y + 0.68, 0.3, 0.26, 1, t, tag); } } yield;
  const gate = find(/^cobble$/).filter(([, y]) => y === H - 1).map(([x]) => x);
  for (let y = -4; y < H + 7; y++) for (let x = -4; x < W + 4; x++) if ((x < -0.5 || y < -0.5 || x >= W || y >= H + 1) && !(y >= H && gate.some((e) => abs(e - x) < 2)) && hash(x, y, 66) > 0.3) tree(x + (hash(x, y, 67) - 0.5) * 0.5, y + (hash(x, y, 68) - 0.5) * 0.4, y >= H ? 0.5 : 1, true);
  for (const o of kinds.apple_tree ?? []) { const [x, , z] = place(o), t = green(x, z, 1.05); trunks.push([x, 0, z - 0.5, 1.2, 1, 1.2, hash(x, z) * 6.28]); for (const [a, b, c, r, q] of [[0, 1.3, -0.5, 0.58, 0.48], [-0.32, 1.15, -0.35, 0.38, 0.33], [0.36, 1.2, -0.45, 0.37, 0.33], [0.05, 1.62, -0.45, 0.38, 0.28]]) leaf(x + a, b, z + c, r, q, 1, t); for (const [a, b, c] of [[-0.36, 1.12, 0.06], [0.05, 1.3, 0.12], [0.42, 1.18, -0.04], [-0.12, 1.66, -0.06], [0.28, 1.58, -0.08], [0.18, 1.04, 0.08]]) apples.push([x + a, b, z + c, 0.062, 0.058, 0.062, a * 9]); }
  if (kinds.topiary) { const p = shop(); p.as(L.tuile, () => p.lathe('#9a5a3a', [[0, 0], [0.17, 0], [0.24, 0.26], [0.27, 0.27], [0.27, 0.33], [0.22, 0.33], [0.2, 0.28], [0, 0.28]], -0.5)).as(L.ecorce, () => p.cyl('#5a4430', 0, 0.45, -0.5, 0.03, 0.035, 0.4)); const l = kinds.topiary.map(place); yield* many(p.geos().solid, mats.solid, l); for (const [x, , z] of l) { const t = green(x, z, 0.92); leaf(x, 0.66, z - 0.5, 0.31, 0.29, 1, t); leaf(x + 0.001, 1.06, z - 0.5, 0.22, 0.21, 1, t); leaf(x - 0.001, 1.36, z - 0.5, 0.13, 0.15, 1, t); } }
  { const p = shop(); p.lite = true; p.as(L.ecorce, () => { p.cyl('#66503a', 0, 0.5, 0, 0.07, 0.12, 1.1).cyl('#604a34', 0, 0.03, 0, 0.11, 0.22, 0.18); }, 1); yield* many(p.geos().solid, mats.solid, trunks); }
  for (const [i, g] of balls.entries()) yield* many(g, mats.leaves, bl[i]); yield* many(paint(weld(new THREE.IcosahedronGeometry(1, 1)), '#1a260f', L.feuillage), mats.solid, hearts, { cast: false });
  { const p = shop(); p.lite = true; p.as(L.uni, () => p.ball('#a8231c', 0, 0, 0, 1)); yield* many(p.geos().solid, mats.solid, apples, { cast: false }); }
  { const g = boulder(2, false), l = []; for (const o of kinds.pebbles ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.1], [0.12, -0.55, 0.13], [0.2, -0.32, 0.07]]) l.push([x + a, r * 0.25, z + b, r, r * 0.7, r * 0.9, hash(x, z) * 6]); } yield* many(g, mats.solid, l); }
  yield* many(block, mats.solid, stones, { cast: false }); yield* many(block, mats.solid, coping, { cast: false }); add((yield* solid.weave()).solid, mats.solid); yield;

  // fleurs : les parterres, et quelques touffes seulement dans l'herbe
  const PAL = ['#d9d2dc', '#7a68c4', '#d9a83a', '#c25a86'], fw = PAL.map(() => []);
  for (const [x, , z] of spots.flowerbed) for (const i of range(13)) { const a = x - 0.36 + (i % 5) * 0.18 + (hash(i, x) - 0.5) * 0.06, b = z - 0.8 + floor(i / 5) * 0.27 + (hash(i, x, 2) - 0.5) * 0.08; fw[(i + floor(x)) % 4].push([a, 0.18, b, 0.36, 0.22 + hash(i, x, 3) * 0.08, 0.36, i, 0.3, 0]); }
  for (const o of [...(kinds.flowers ?? []), ...(kinds.flowers_blue ?? [])]) { if (hash(o.x, o.y, 77) > 0.16) continue; const [x, , z] = place(o); for (const i of range(8)) { const a = x + sin(i * 2.4) * (0.1 + i * 0.045), b = z - 0.5 + cos(i * 2.4) * (0.08 + i * 0.045); fw[floor(hash(o.x, o.y, i < 5 ? 1 : i) * 4)].push([a, 0, b, 0.28, 0.25 + hash(a, b) * 0.1, 0.28, i, 0.25, 0]); } }
  for (const [i, l] of fw.entries()) yield* many(flower(PAL[i], i + 1), mats.solid, l, { cast: false });

  // pelouse tondue, plus haute au pied des murs
  const lawn = [], per = mobile ? 26 : 44; for (let y = -2; y < H + 2; y++, yield) for (let x = -2; x < W + 2; x++) { const out = x < 0 || y < 0 || x >= W || y >= H; if (!out && !/^(floor|lamp|obstacle|bush|cobble)$/.test(name(x, y))) continue; for (const k of range(out ? per >> 2 : per)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82), hard = max(at(0, a, b), at(2, a, b)) + vnoise(a * 5, b * 5, 83) * 0.05; if (hard > 0.42 || at(1, a, b) > 0.4) continue; const s = 0.085 + hash(a, b, 84) * 0.05 + max(0, fbm(a * 0.7, b * 0.7, 85)) * 0.07; lawn.push([a, level(a, b) - 0.01, b, 0.95, s, 0.95, hash(a, b, 86) * 6.28, 0, 0, new THREE.Color().setRGB(0.88 + hash(a, b, 87) * 0.26, 0.9 + hash(a, b, 88) * 0.2, 0.9)]); } }
  const lone = []; for (const o of kinds.tuft ?? []) { if (hash(o.x, o.y, 78) > 0.5) continue; const [x, , z] = place(o); for (const k of range(5)) lone.push([x + (hash(k, o.x) - 0.5) * 0.3, 0, z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, 0.9, 0.26 + hash(k, o.x + o.y) * 0.1, 0.9, k]); }
  for (let i = lawn.length - 1; i > 0; i--) { const j = floor(hash(i, 3, 89) * (i + 1)), o = lawn[i]; lawn[i] = lawn[j]; lawn[j] = o; if (i % 8000 === 0) yield; } yield;
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, lawn, { cast: false, cell: 6 }); yield* many(tuft(11), mats.blades, lone, { cast: false });
  const lampTex = yield* lampMap(W, H, lamps); yield;

  const stamp = data.slice(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Suit la carte : buisson coupé ou repoussé. Renvoie false si la ville est à refaire. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; const was = set.def(stamp[i]).name, is = set.def(now[i]).name; if (!tagged[i] || (is !== 'bush' && was !== 'bush')) return false; stamp[i] = now[i]; data = now; for (const [m, k, at0] of tagged[i]) { m.setMatrixAt(k, is === 'bush' ? at0 : none); m.instanceMatrix.needsUpdate = true; } } return true; };
  const lighten = () => { for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); lampTex.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#8f7fb4');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = lampTex; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.95; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
