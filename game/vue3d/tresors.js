// Les trésors cachés et leurs cachettes, en vrai volume (liste : data/treasures.js ; dessins 2D : art/tresors.js).
// Ajoutés à OBJECTS par objects.js. Unité : la case ; y = 0 au sol, z vers la caméra.
import * as THREE from './three.js';
import { tint } from './kit.js';

const { sin, cos, PI } = Math;
const GOLD = '#f2c02e';
const WOOD = '#8a5a2c';
const STEEL = '#c8d0de';
const upright = [PI / 2, 0, 0];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const around = (n, put, turn = 0) => { for (const i of range(n)) { const a = turn + (i / n) * PI * 2; put(sin(a), cos(a), i, a); } };
const model = (build, opt) => [(k) => void build(k.part('a')), opt];

// « Creuse ici » : un peu de sol remué, à plat (surtout pas une boule : on la prend pour une pierre), et une croix tracée dedans.
const wob = (a, k) => 1 + 0.07 * sin(a * 3 + k) + 0.05 * sin(a * 5 + k * 2.3) + 0.03 * sin(a * 9 + k);
const blob = (rx, rz, k, n = 40) => range(n).map((i) => { const a = (i / n) * PI * 2; return [cos(a) * rx * wob(a, k), sin(a) * rz * wob(a, k)]; });
/** Une forme vue d'en haut (contour [x, z]) posée à plat : dessus à `y`, bord jusqu'à `base`. */
const flat = (p, color, pts, y, base = 0) => {
  const P = [], I = [], n = pts.length, cx = pts.reduce((t, q) => t + q[0], 0) / n, cz = pts.reduce((t, q) => t + q[1], 0) / n;
  P.push(cx, y, cz);
  for (const [x, z] of pts) P.push(x, y, z);
  for (const i of range(n)) I.push(0, 1 + ((i + 1) % n), 1 + i);
  const o = P.length / 3;
  for (const [x, z] of pts) P.push(x, y, z, x + (x - cx) * 0.05, base, z + (z - cz) * 0.05);
  for (const i of range(n)) { const a = o + i * 2, b = o + ((i + 1) % n) * 2; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  p.put(g, color, [0, 0, 0]);
};
/** Un trait de la croix (side : -1 ou 1), un peu irrégulier. */
const stroke = (p, color, side, len, w, y, base) => {
  const edge = [], m = 10, c = cos(side * 0.74), q = sin(side * 0.74);
  for (const s of [1, -1]) for (const i of range(m + 1)) { const u = s * ((i / m) * 2 - 1); edge.push([u * len, s * w * (1 - 0.18 * u * u + 0.07 * sin(u * 7 + side))]); }
  flat(p, color, edge.map(([x, z]) => [x * c - z * q, x * q + z * c]), y, base);
};
const mound = (mid, light, dark, hole = tint(dark, -0.45)) => model((p) => {
  flat(p, mid, blob(0.47, 0.44, 1), 0.045);
  flat(p, light, blob(0.43, 0.4, 2), 0.052, 0.045);
  for (const s of [-1, 1]) stroke(p, tint(light, 0.25), s, 0.42, 0.12, 0.066, 0.05);
  for (const s of [-1, 1]) stroke(p, hole, s, 0.37, 0.07, 0.07 + s * 0.001, 0.066);
});
const bush = (mid, light, dark) => model((p) => {
  p.ball(dark, 0, 0.26, 0, 0.42, 0.28, 0.36);
  for (const [x, y, z, r, c] of [[-0.22, 0.38, 0.08, 0.24, mid], [0.22, 0.36, 0.1, 0.25, mid], [0, 0.54, -0.04, 0.27, mid], [-0.08, 0.32, 0.26, 0.2, light], [0.16, 0.56, 0.1, 0.15, light], [-0.26, 0.52, 0.02, 0.14, light]]) p.ball(c, x, y, z, r, r * 0.9, r);
  for (const [x, y, z] of [[-0.3, 0.44, 0.26], [0.06, 0.46, 0.38], [0.33, 0.46, 0.27], [-0.06, 0.72, 0.18], [0.2, 0.7, 0.17], [-0.16, 0.24, 0.43], [0.24, 0.26, 0.38]]) p.ball(GOLD, x, y, z, 0.055, 0.055, 0.055, undefined, true);
});

export const HIDDEN_MODELS = {
  hide_mound: mound('#8a5a2c', '#a8743c', '#6a4420'),
  hide_mound_snow: mound('#c4d6ea', '#dce8f6', '#8aa4c0', '#35506e'),
  hide_mound_sand: mound('#cda263', '#e0bd84', '#a67c42'),
  hide_mound_ash: mound('#746a72', '#968c94', '#4a4048'),
  hide_leaves: bush('#38963a', '#62c050', '#1f6428'),
  hide_leaves_dry: bush('#b08a42', '#d4ae62', '#7a5824'),
  hide_leaves_weed: bush('#239070', '#4ec6a0', '#125c4c'),
  hide_rock: model((p) => {
    p.ball('#7e7988', 0, 0.3, 0, 0.44, 0.38, 0.38).ball('#918c9c', -0.16, 0.42, 0.06, 0.27, 0.27, 0.27).ball('#6c6776', 0.24, 0.22, 0.12, 0.23, 0.22, 0.24).ball('#a39eae', -0.08, 0.6, -0.02, 0.17, 0.1, 0.15);
    for (const [x, y, z, h, a] of [[0.02, 0.6, 0.24, 0.17, 0.35], [0.0, 0.46, 0.335, 0.17, -0.35], [0.05, 0.32, 0.385, 0.17, 0.4], [-0.02, 0.19, 0.38, 0.15, -0.3], [0.13, 0.42, 0.34, 0.18, 1.1], [-0.13, 0.36, 0.35, 0.16, -1.1]]) p.box('#1c1824', x, y, z, 0.045, h, 0.05, [-0.25, 0, a], 0.2);
  }),
  hide_ice: model((p) => {
    p.box('#a8641e', 0, 0.3, 0.3, 0.46, 0.32, 0.1, undefined, 0.2).box(GOLD, 0, 0.32, 0.34, 0.1, 0.12, 0.08).box('#6a3c10', 0, 0.37, 0.34, 0.48, 0.03, 0.06);
    p.box('#9adcf8', 0, 0.42, -0.08, 0.84, 0.84, 0.66, undefined, 0.12).box('#c4ecff', 0, 0.84, -0.06, 0.62, 0.06, 0.46, undefined, 0.4);
    for (const [x, w] of [[-0.35, 0.14], [0.35, 0.14]]) p.box('#9adcf8', x, 0.4, 0.3, w, 0.78, 0.14, undefined, 0.2);
    p.box('#9adcf8', 0, 0.66, 0.3, 0.6, 0.28, 0.14, undefined, 0.2).box('#c4ecff', 0, 0.09, 0.32, 0.84, 0.16, 0.14, undefined, 0.3);
    for (const [x, y, a] of [[-0.22, 0.7, 0.5], [-0.12, 0.66, 0.5], [0.3, 0.52, 0.5]]) p.box('#ffffff', x, y, 0.38, 0.03, 0.17, 0.02, [0, 0, -a]);
  }),

  puzzle_table: model((p) => {
    // table ronde, trois formes à jouer, et le hibou perché derrière
    p.cyl('#6e421c', 0, 0.05, 0, 0.26, 0.3, 0.1).cyl(WOOD, 0, 0.24, 0, 0.11, 0.15, 0.36).cyl('#6e421c', 0, 0.44, 0, 0.45, 0.42, 0.07).cyl('#c88a48', 0, 0.49, 0, 0.46, 0.46, 0.05);
    p.box('#2f7de1', -0.24, 0.55, 0.16, 0.15, 0.07, 0.15, [0, 0.3, 0], 0.2).cyl('#e23b57', 0.25, 0.55, 0.14, 0.09, 0.09, 0.07).cyl(GOLD, 0.01, 0.56, 0.27, 0.005, 0.1, 0.1);
    p.ball('#8a5a34', 0, 0.76, -0.08, 0.21, 0.27, 0.18).ball('#e8d0a4', 0, 0.71, 0.04, 0.14, 0.19, 0.09).ball('#8a5a34', 0, 1.08, -0.06, 0.2, 0.17, 0.17);
    for (const s of [-1, 1]) p.ball('#fff6e0', s * 0.085, 1.09, 0.07, 0.085, 0.085, 0.05).ball('#2a1a10', s * 0.08, 1.09, 0.115, 0.038, 0.04, 0.02).cyl('#6e421c', s * 0.13, 1.24, -0.06, 0.004, 0.05, 0.14, [0, 0, -s * 0.35]).ball('#6e421c', s * 0.21, 0.76, -0.08, 0.06, 0.2, 0.13).ball(GOLD, s * 0.08, 0.53, 0.05, 0.05, 0.025, 0.06);
    p.cyl('#f2a02e', 0, 1.02, 0.13, 0.035, 0.004, 0.09, [-0.5, 0, 0]);
  }),
  ench_boots: model((p) => {
    p.cyl('#a8602c', -0.08, 0.5, 0, 0.17, 0.15, 0.56).cyl(GOLD, -0.08, 0.77, 0, 0.19, 0.18, 0.08).ball('#a8602c', -0.06, 0.2, 0, 0.18, 0.15, 0.15).ball('#b87038', 0.15, 0.16, 0, 0.21, 0.13, 0.15).box('#5e3418', 0.05, 0.04, 0, 0.6, 0.08, 0.28, undefined, 0.4).cyl(GOLD, -0.08, 0.34, 0, 0.165, 0.165, 0.05);
    for (const [y, l, a] of [[0.62, 0.22, 0.6], [0.52, 0.18, 0.35], [0.43, 0.13, 0.1]]) p.ball('#c4ecff', -0.3, y, 0.1, l, 0.055, 0.035, [0, 0, -a], true);
  }),
  ench_magnet: model((p) => {
    p.tube('#e8303a', [[-0.24, 0.34, 0], [-0.25, 0.55, 0], [-0.17, 0.74, 0], [0, 0.82, 0], [0.17, 0.74, 0], [0.25, 0.55, 0], [0.24, 0.34, 0]], 0.095, 0.095);
    for (const s of [-1, 1]) p.cyl(STEEL, s * 0.24, 0.24, 0, 0.1, 0.1, 0.2).ball('#fff3b0', s * 0.24, 0.05, 0.04, 0.03, 0.045, 0.03, undefined, true);
    p.ball('#ffb0b8', -0.16, 0.68, 0.085, 0.03, 0.09, 0.02, [0, 0, -0.6]);
  }),
  ench_lens: model((p) => {
    p.cyl('#a8ecff', -0.08, 0.56, 0, 0.24, 0.24, 0.03, upright).ring(GOLD, -0.08, 0.56, 0, 0.25, 0.05).tube(WOOD, [[0.12, 0.36, 0], [0.34, 0.12, 0]], 0.055, 0.07).ball(GOLD, 0.11, 0.37, 0, 0.07);
    p.tube('#ffffff', [[-0.22, 0.58, 0.03], [-0.1, 0.71, 0.03]], 0.022, 0.018, true);
  }),
  ench_purse: model((p) => {
    p.ball('#a050e0', 0, 0.3, 0, 0.35, 0.29, 0.24).ball('#8a3ac8', 0, 0.52, 0, 0.23, 0.12, 0.16).ring(GOLD, 0, 0.6, 0, 0.2, 0.04, upright).ball(GOLD, -0.05, 0.71, 0, 0.05).ball(GOLD, 0.05, 0.71, 0, 0.05);
    p.cyl(GOLD, 0, 0.3, 0.22, 0.13, 0.13, 0.05, upright).cyl('#fff3b0', 0, 0.3, 0.245, 0.085, 0.085, 0.02, upright);
  }),
  ench_gem: model((p) => {
    p.cyl('#8adcf8', 0, 0.62, 0, 0.2, 0.36, 0.16).cyl('#a070f0', 0, 0.3, 0, 0.36, 0.01, 0.48);
    p.ball('#ffffff', -0.12, 0.68, 0.2, 0.06, 0.03, 0.03, undefined, true).ball('#ff8ad0', 0, 0.36, 0.17, 0.05, 0.08, 0.03, undefined, true);
  }),

  tr_gland: model((p) => { p.ball(GOLD, 0, 0.28, 0, 0.21, 0.28, 0.21).ball('#fff3b0', -0.08, 0.34, 0.17, 0.04, 0.09, 0.03).ball(WOOD, 0, 0.5, 0, 0.27, 0.15, 0.27).cyl('#5e3a18', 0.02, 0.69, 0, 0.025, 0.035, 0.14, [0, 0, -0.25]); around(9, (s, c) => p.ball('#a8743c', s * 0.24, 0.48, c * 0.24, 0.055)); }),
  tr_cloche: model((p) => p.lathe(GOLD, [[0.33, 0.14], [0.31, 0.2], [0.23, 0.32], [0.2, 0.5], [0.14, 0.62], [0.001, 0.66]]).lathe('#c8860a', [[0.001, 0.15], [0.3, 0.13], [0.34, 0.16], [0.33, 0.2]]).ball('#5a3a10', 0, 0.09, 0, 0.08).ring('#c8860a', 0, 0.72, 0, 0.07, 0.025)),
  tr_trefle: model((p) => { p.tube('#2a8a34', [[0.1, 0.02, 0], [0.04, 0.22, 0], [0, 0.45, 0]], 0.03, 0.03); around(4, (s, c, i, a) => { for (const q of [-1, 1]) p.ball('#46b84a', s * 0.2 + c * q * 0.075, 0.5 + c * 0.2 - s * q * 0.075, 0, 0.12, 0.12, 0.05); p.ball('#8ae080', s * 0.13, 0.5 + c * 0.13, 0.045, 0.045, 0.045, 0.02, [0, 0, a]); }, PI / 4); }),
  tr_flocon: model((p) => { for (const i of range(3)) p.box('#8adcf8', 0, 0.45, 0, 0.055, 0.8, 0.06, [0, 0, (i * PI) / 3], 0.4); around(6, (s, c, i, a) => { for (const q of [-1, 1]) p.box('#c8f2ff', s * 0.27 + c * q * 0.055, 0.45 + c * 0.27 - s * q * 0.055, 0, 0.04, 0.16, 0.05, [0, 0, -a - q * 0.8], 0.4); }); p.ball('#ffffff', 0, 0.45, 0, 0.1, 0.1, 0.07); }),
  tr_boule: model((p) => { p.cyl('#e8303a', 0, 0.1, 0, 0.24, 0.3, 0.2).ring(GOLD, 0, 0.2, 0, 0.24, 0.025, upright).ball('#bcecff', 0, 0.47, -0.05, 0.3, 0.3, 0.24).ball('#ffffff', 0, 0.27, 0.06, 0.22, 0.06, 0.18); for (const [y, r] of [[0.36, 0.13], [0.47, 0.1], [0.57, 0.065]]) p.cyl('#2f8a3a', 0.02, y, 0.18, 0.004, r, 0.14); for (const [x, y] of [[-0.17, 0.5], [0.18, 0.55], [-0.1, 0.64], [0.12, 0.36], [-0.2, 0.36]]) p.ball('#ffffff', x, y, 0.19, 0.025, 0.025, 0.025, undefined, true); }),
  tr_moufle: model((p) => p.ball('#e8303a', 0.03, 0.5, 0, 0.23, 0.28, 0.12).ball('#e8303a', -0.21, 0.42, 0, 0.09, 0.16, 0.09, [0, 0, 0.6]).box('#ffffff', 0.03, 0.16, 0, 0.42, 0.19, 0.26, undefined, 0.45).ball('#ffffff', 0.03, 0.54, 0.1, 0.09, 0.09, 0.035)),
  tr_plume: model((p) => { p.tube('#c89a5c', [[-0.26, 0.04, 0], [-0.05, 0.35, 0], [0.22, 0.82, 0]], 0.02, 0.012); for (const [t, w] of [[0.3, 0.1], [0.45, 0.13], [0.6, 0.14], [0.75, 0.13], [0.9, 0.09]]) p.ball(t % 0.3 < 0.1 ? '#a8743c' : '#f0dcb8', -0.22 + t * 0.44, 0.08 + t * 0.72, 0, 0.13, w * 0.75, 0.03, [0, 0, 1.05]); p.ball('#6e421c', 0.2, 0.78, 0.01, 0.1, 0.05, 0.03, [0, 0, 1.05]); }),
  tr_flute: model((p) => { const r = [0, 0, -0.75]; p.cyl('#b87838', 0, 0.4, 0, 0.065, 0.065, 0.86, r); for (const [t, c] of [[-0.4, '#6e421c'], [0.4, '#6e421c'], [-0.3, '#e8303a']]) p.cyl(c, t * 0.68, 0.4 + t * 0.73, 0, 0.078, 0.078, 0.06, r); for (const i of range(5)) { const t = -0.12 + i * 0.1; p.ball('#2a1808', t * 0.68, 0.4 + t * 0.73, 0.062, 0.022, 0.022, 0.012); } }),
  tr_jade: model((p) => { p.cyl('#d8fce8', 0, 0.2, 0, 0.1, 0.15, 0.4).ball('#1f9a6a', 0, 0.42, 0, 0.32, 0.06, 0.3).ball('#34c088', 0, 0.45, 0, 0.35, 0.24, 0.33); for (const [x, y, z] of [[0, 0.66, 0.12], [-0.2, 0.55, 0.19], [0.2, 0.54, 0.2]]) p.ball('#c8ffe4', x, y, z, 0.055, 0.04, 0.04, undefined, true); }),
  tr_lampion: model((p) => { p.ball('#3a8ae8', 0, 0.45, 0, 0.29, 0.27, 0.29).cyl('#2a2030', 0, 0.71, 0, 0.12, 0.12, 0.06).cyl('#2a2030', 0, 0.19, 0, 0.12, 0.12, 0.06).cyl(GOLD, 0, 0.08, 0, 0.035, 0.05, 0.16).ring('#2a2030', 0, 0.79, 0, 0.06, 0.018); for (const y of [0.33, 0.45, 0.57]) p.ring('#8ac4ff', 0, y, 0, y === 0.45 ? 0.288 : 0.258, 0.013, upright); p.ball('#fff0a0', 0, 0.45, 0.25, 0.09, 0.11, 0.05, undefined, true); }),
  tr_masque: model((p) => { p.ball('#a860e0', 0, 0.44, 0, 0.36, 0.22, 0.1).ball('#8a44c4', 0, 0.32, 0.02, 0.15, 0.2, 0.1); for (const s of [-1, 1]) p.ball('#2a1440', s * 0.16, 0.46, 0.085, 0.09, 0.055, 0.03, [0, 0, s * 0.25]).ball(GOLD, s * 0.16, 0.46, 0.07, 0.115, 0.08, 0.03, [0, 0, s * 0.25]).tube('#e8303a', [[s * 0.28, 0.55, 0], [s * 0.35, 0.72, 0], [s * 0.26, 0.88, 0]], 0.05, 0.015).ball(GOLD, s * 0.26, 0.89, 0, 0.04); p.ball(GOLD, 0, 0.62, 0.05, 0.06); }),
  tr_musique: model((p) => { p.box('#a8642c', 0, 0.2, 0, 0.62, 0.34, 0.46, undefined, 0.15).box('#c88a48', 0, 0.4, 0, 0.66, 0.07, 0.5, undefined, 0.3).box('#a8642c', 0, 0.6, -0.24, 0.64, 0.42, 0.05, [-0.2, 0, 0], 0.3).cyl('#ffffff', 0, 0.5, 0, 0.07, 0.11, 0.16).ball('#f2c49b', 0, 0.63, 0, 0.055).ball('#5a3418', 0, 0.68, -0.01, 0.05, 0.04, 0.05).cyl(GOLD, 0.37, 0.22, 0, 0.02, 0.02, 0.12, [0, 0, PI / 2]).ball('#e8303a', 0.44, 0.28, 0, 0.04); for (const x of [-0.18, 0, 0.18]) p.ball(GOLD, x, 0.2, 0.235, 0.045, 0.045, 0.02); }),
  tr_toupie: model((p) => p.cyl('#5e3a18', 0, 0.09, 0, 0.05, 0.01, 0.16).lathe('#3a8ae8', [[0.03, 0.13], [0.2, 0.24], [0.34, 0.4], [0.34, 0.44]]).lathe('#e8303a', [[0.34, 0.44], [0.32, 0.5], [0.16, 0.6], [0.001, 0.62]]).ring(GOLD, 0, 0.44, 0, 0.335, 0.03, upright).cyl(WOOD, 0, 0.72, 0, 0.035, 0.035, 0.24).ball('#e8303a', 0, 0.85, 0, 0.055)),
  gold_watch: model((p) => p.cyl(GOLD, 0, 0.4, 0, 0.32, 0.32, 0.12, upright).cyl('#fffbe8', 0, 0.4, 0.05, 0.25, 0.25, 0.05, upright).cyl(GOLD, 0, 0.77, 0, 0.05, 0.05, 0.1).ring(GOLD, 0, 0.88, 0, 0.08, 0.025).box('#3a2412', 0, 0.48, 0.085, 0.03, 0.17, 0.01).box('#3a2412', 0.06, 0.4, 0.085, 0.13, 0.03, 0.01).ball('#e8303a', 0, 0.4, 0.085, 0.03, 0.03, 0.015)),
  tr_de: model((p) => { p.box('#dce0ea', 0, 0.32, 0, 0.52, 0.52, 0.52, undefined, 0.35); for (const [x, y] of [[-0.13, 0.19], [0.13, 0.45], [0, 0.32], [-0.13, 0.45], [0.13, 0.19]]) p.ball('#2a2630', x, y, 0.255, 0.045, 0.045, 0.02); for (const [x, z] of [[-0.13, -0.1], [0.13, 0.12]]) p.ball('#2a2630', x, 0.575, z, 0.045, 0.02, 0.045); for (const [y, z] of [[0.2, 0.12], [0.32, 0], [0.44, -0.12]]) p.ball('#2a2630', 0.255, y, z, 0.02, 0.045, 0.045); }),
  tr_scarabee: model((p) => { p.ball('#2a6ad8', 0, 0.36, 0, 0.27, 0.32, 0.14).ball('#1f4fa0', 0, 0.68, 0, 0.17, 0.11, 0.12).box('#123470', 0, 0.36, 0.135, 0.025, 0.5, 0.03); for (const s of [-1, 1]) { p.ball('#7ac0ff', s * 0.11, 0.46, 0.12, 0.045, 0.1, 0.02); for (const [y, a] of [[0.54, 0.5], [0.36, 0], [0.18, -0.5]]) p.tube(GOLD, [[s * 0.22, y, 0], [s * 0.34, y + a * 0.12, 0], [s * 0.4, y + a * 0.34, 0]], 0.028, 0.018); } p.ball(GOLD, 0, 0.82, 0, 0.075, 0.075, 0.05, undefined, true); }),
  tr_lampe: model((p) => p.cyl(GOLD, 0, 0.04, 0, 0.13, 0.2, 0.08).cyl(GOLD, 0, 0.13, 0, 0.06, 0.09, 0.12).ball(GOLD, 0, 0.32, 0, 0.29, 0.17, 0.2).tube(GOLD, [[-0.2, 0.32, 0], [-0.36, 0.4, 0], [-0.44, 0.52, 0]], 0.08, 0.04).ring('#c8860a', 0.32, 0.36, 0, 0.11, 0.028).ball('#c8860a', 0, 0.47, 0, 0.13, 0.07, 0.13).ball('#e8303a', 0, 0.56, 0, 0.045).ball('#ffb03a', -0.45, 0.6, 0, 0.045, 0.08, 0.045, undefined, true)),
  tr_pyramide: model((p) => { for (const i of range(5)) p.box(i % 2 ? '#f8d868' : GOLD, 0, 0.07 + i * 0.13, 0, 0.76 - i * 0.15, 0.13, 0.76 - i * 0.15, undefined, 0.12); p.ball('#fff6c0', 0, 0.72, 0, 0.06, 0.08, 0.06, undefined, true).box('#5a3a10', 0, 0.12, 0.38, 0.14, 0.2, 0.03, undefined, 0.2); }),
  tr_coquillage: model((p) => { for (const i of range(7)) { const a = (i - 3) * 0.34; p.ball(i % 2 ? '#ffd4e2' : '#f79ab6', sin(a) * 0.2, 0.18 + cos(a) * 0.24, 0, 0.075, 0.26, 0.08, [0, 0, -a]); } p.box('#e87a9a', 0, 0.09, 0, 0.26, 0.1, 0.1, undefined, 0.4).ball('#ffffff', 0, 0.2, 0.12, 0.09, 0.09, 0.09); }),
  tr_ancre: model((p) => { p.cyl(STEEL, 0, 0.42, 0, 0.04, 0.045, 0.64).ring(STEEL, 0, 0.81, 0, 0.075, 0.028).cyl(STEEL, 0, 0.64, 0, 0.035, 0.035, 0.36, [0, 0, PI / 2]).tube(STEEL, [[-0.33, 0.32, 0], [-0.22, 0.14, 0], [0, 0.07, 0], [0.22, 0.14, 0], [0.33, 0.32, 0]], 0.045, 0.045); for (const s of [-1, 1]) p.ball(STEEL, s * 0.18, 0.64, 0, 0.05).cyl('#eef2fa', s * 0.34, 0.38, 0, 0.004, 0.09, 0.17, [0, 0, -s * 0.5]); }),
  tr_etoile: model((p) => { around(5, (s, c, i, a) => { p.ball('#ff9a3a', s * 0.2, 0.42 + c * 0.2, 0, 0.115, 0.23, 0.09, [0, 0, -a]); for (const t of [0.14, 0.24, 0.33]) p.ball('#ffd8a0', s * t, 0.42 + c * t, 0.085 - t * 0.09, 0.025); }); p.ball('#ff9a3a', 0, 0.42, 0, 0.17, 0.17, 0.11); }),
  tr_oeuf: model((p) => { p.ball('#e8503a', 0, 0.38, 0, 0.27, 0.36, 0.27); for (const [y, n, r] of [[0.2, 7, 0.24], [0.36, 8, 0.265], [0.52, 7, 0.24], [0.66, 4, 0.15]]) around(n, (s, c) => p.ball('#ffb060', s * r, y, c * r, 0.06, 0.07, 0.035, [0, 0, 0]), y * 5); p.cyl('#5a4048', 0, 0.05, 0, 0.24, 0.29, 0.1); }),
  tr_harpe: model((p) => { p.tube(GOLD, [[-0.2, 0.05, 0], [-0.27, 0.45, 0], [-0.2, 0.84, 0]], 0.045, 0.035).tube(GOLD, [[-0.2, 0.84, 0], [-0.02, 0.76, 0], [0.12, 0.86, 0], [0.27, 0.78, 0]], 0.04, 0.03).tube('#c8860a', [[-0.2, 0.06, 0], [0.06, 0.32, 0], [0.27, 0.78, 0]], 0.055, 0.035).ball('#7ad85a', -0.2, 0.9, 0, 0.07, 0.05, 0.05).ball('#ff9ac8', 0.29, 0.83, 0, 0.055); for (const i of range(5)) { const x = -0.13 + i * 0.075, a = 0.14 + i * 0.105; p.cyl('#ffffff', x, (a + 0.79) / 2, 0, 0.008, 0.008, 0.79 - a, undefined, true); } }),
  tr_miroir: model((p) => { p.cyl(GOLD, 0, 0.2, 0, 0.035, 0.05, 0.36).ball('#c89aff', 0, 0.03, 0, 0.06).ring(GOLD, 0, 0.6, 0, 0.25, 0.045).cyl('#bfeaff', 0, 0.6, 0, 0.24, 0.24, 0.03, upright).tube('#ffffff', [[-0.13, 0.6, 0.03], [0.02, 0.75, 0.03]], 0.018, 0.014, true).tube('#ffffff', [[-0.06, 0.52, 0.03], [0.13, 0.71, 0.03]], 0.012, 0.01, true); around(8, (s, c) => p.ball('#ffffff', s * 0.25, 0.6 + c * 0.25, 0.035, 0.022, 0.022, 0.016)); }),
  tr_lune: model((p) => { const at = (a, r) => [cos(a) * r - 0.02, 0.44 + sin(a) * r, 0], pts = range(9).map((i) => at(0.95 + i * 0.55, 0.27)); for (const [i, q] of pts.entries()) p.ball(GOLD, ...q, 0.045 + sin((i / 8) * PI) * 0.075, undefined, 0.05); p.tube('#fff3b0', pts.slice(2, 7).map(([x, y]) => [x, y, 0.05]), 0.016, 0.012, true).ball('#bfeaff', 0.13, 0.46, 0, 0.075, 0.095, 0.05, undefined, true).cyl(GOLD, 0.1, 0.62, 0, 0.01, 0.01, 0.2); }),
  tr_rubis: model((p) => p.cyl('#ff5a68', 0, 0.6, 0, 0.2, 0.33, 0.14).cyl('#e8202e', 0, 0.32, 0, 0.33, 0.01, 0.42).ball('#ffd0d4', -0.1, 0.66, 0.1, 0.06, 0.025, 0.05, undefined, true).ball('#ff8a30', 0, 0.38, 0.17, 0.05, 0.1, 0.03, undefined, true)),
  tr_casque: model((p) => p.ball(STEEL, 0, 0.44, 0, 0.3, 0.32, 0.3).cyl(STEEL, 0, 0.2, 0, 0.3, 0.3, 0.32).box('#2a2630', 0, 0.42, 0.28, 0.42, 0.08, 0.07).box(GOLD, 0, 0.34, 0.3, 0.05, 0.42, 0.04).cyl(tint(STEEL, -0.2), 0, 0.05, 0, 0.32, 0.33, 0.07).tube('#e8303a', [[0, 0.74, 0.1], [0, 0.95, -0.06], [0, 0.72, -0.34]], 0.08, 0.04)),
};
