// Les tuiles qui sont des meubles ou des plantes, en vrai volume (table, lit, étal, champignons rouges…).
// Une forme par case : x de -0,5 à 0,5, z de -1 (fond) à 0 (devant) ; les cases voisines se rejoignent.
// WIDE : une seule forme pour toute une rangée (nombre de cases prévu ; étirée si la rangée est plus longue).
import * as THREE from './three.js';
import { tint } from './kit.js';

const { sin, cos, PI } = Math;
const WOOD = '#8a5a34';
const PALE = '#c08a4a';
const DARK = '#5a3820';
const range = (n) => Array.from({ length: n }, (_, i) => i);
const upright = [PI / 2, 0, 0];

const shroom = (p, x, z, s) => {
  p.cyl('#fbf0dc', x, 0.16 * s, z, 0.09 * s, 0.13 * s, 0.32 * s).ball('#f8e8d0', x, 0.31 * s, z, 0.27 * s, 0.06 * s, 0.26 * s).ball('#e5283a', x, 0.36 * s, z, 0.32 * s, 0.24 * s, 0.31 * s);
  for (const [a, r, y] of [[0, 0, 0.6], [0.5, 0.2, 0.52], [2, 0.22, 0.5], [3.4, 0.2, 0.52], [4.9, 0.22, 0.5]]) p.ball('#ffffff', x + sin(a) * r * s, y * s, z + cos(a) * r * s, 0.055 * s, 0.035 * s, 0.055 * s);
};
/** Meuble à étagères ouvert devant : montants, trois planches, et ce qu'on pose dessus. */
const shelves = (p, c, fill) => {
  p.box(tint(c, -0.35), 0, 0.6, -0.78, 1, 1.2, 0.3).box(c, 0, 1.21, -0.55, 1, 0.07, 0.74);
  for (const x of [-0.47, 0.47]) p.box(tint(c, -0.12), x, 0.6, -0.55, 0.06, 1.2, 0.72);
  for (const y of [0.05, 0.43, 0.81]) { p.box(c, 0, y, -0.52, 1, 0.06, 0.68); fill(y + 0.03); }
};
const flame = (p, x, z, y = 0.1, s = 1) => p.ball('#ff6a1a', x, y + 0.14 * s, z, 0.17 * s, 0.2 * s, 0.1 * s, undefined, true).cyl('#ff8a2a', x, y + 0.36 * s, z, 0.01, 0.11 * s, 0.24 * s, undefined, true).ball('#ffd84a', x, y + 0.11 * s, z + 0.05 * s, 0.1 * s, 0.13 * s, 0.08 * s, undefined, true);

export const FURNITURE = {
  red_mushroom: (p) => { shroom(p, -0.14, -0.6, 1); shroom(p, 0.25, -0.27, 0.68); },
  shelf: (p) => shelves(p, WOOD, (y) => {
    const n = Math.round(y / 0.38);
    range(3).forEach((i) => {
      const c = ['#e8b070', '#4a90e0', '#e8404a', '#f4ecd8', '#5ab04a', '#e8b070', '#8ac8f0', '#f4ecd8', '#e8904a'][(n * 3 + i) % 9];
      const x = -0.28 + i * 0.28;
      if ((n + i) % 2) p.cyl(c, x, y + 0.1, -0.32, 0.075, 0.085, 0.2).cyl(tint(c, 0.4), x, y + 0.23, -0.32, 0.035, 0.045, 0.08);
      else p.ball(c, x, y + 0.1, -0.32, 0.11, 0.1, 0.1).cyl(tint(c, -0.25), x, y + 0.2, -0.32, 0.055, 0.055, 0.04);
    });
  }),
  bookshelf: (p) => shelves(p, '#7a4a28', (y) => {
    const n = Math.round(y / 0.38);
    range(6).forEach((i) => { const h = 0.24 + ((i * 7 + n * 3) % 4) * 0.025; p.box(['#d84a4a', '#3a7ad8', '#f0c040', '#3a9a5a', '#8a4ac8', '#e8803a'][(i + n * 2) % 6], -0.36 + i * 0.143, y + h / 2, -0.36, 0.12, h, 0.3, undefined, 0.12); });
  }),
  counter: (p) => { p.box(WOOD, 0, 0.28, -0.5, 1, 0.56, 0.74).box('#d09a58', 0, 0.61, -0.5, 1, 0.1, 0.92); for (const x of [-0.25, 0.25]) p.box('#a06a3a', x, 0.29, -0.12, 0.4, 0.38, 0.04, undefined, 0.2); },
  table: (p) => { p.box('#d09a58', 0, 0.46, -0.5, 1, 0.09, 0.82).box(WOOD, 0, 0.38, -0.5, 0.94, 0.09, 0.66); for (const x of [-0.4, 0.4]) for (const z of [-0.8, -0.2]) p.box(DARK, x, 0.18, z, 0.1, 0.36, 0.1); p.cyl('#ffffff', 0, 0.55, -0.55, 0.1, 0.07, 0.09).cyl('#7a4a28', 0, 0.597, -0.55, 0.08, 0.08, 0.01); },
  bed: (p) => { p.box(WOOD, 0, 0.16, -0.48, 0.86, 0.2, 0.96).box(WOOD, 0, 0.32, -0.95, 0.88, 0.62, 0.09, undefined, 0.2).box(WOOD, 0, 0.2, -0.03, 0.88, 0.38, 0.08, undefined, 0.2).box('#ffffff', 0, 0.3, -0.5, 0.76, 0.14, 0.84, undefined, 0.3).box('#ffffff', 0, 0.42, -0.76, 0.58, 0.15, 0.25, undefined, 0.5).box('#c83a5c', 0, 0.35, -0.33, 0.82, 0.17, 0.56, undefined, 0.35).box('#f08aa4', 0, 0.38, -0.59, 0.83, 0.13, 0.1, undefined, 0.4); },
  stall: (p) => {
    p.box(WOOD, 0, 0.24, -0.4, 0.94, 0.46, 0.5).box('#d09a58', 0, 0.49, -0.38, 1, 0.06, 0.66);
    [['#ff9a2a', -0.3], ['#e8303a', 0], ['#5ac03a', 0.3]].forEach(([c, x]) => { for (const [a, b, h] of [[-0.07, -0.02, 0], [0.07, -0.02, 0], [0, 0.09, 0], [0, 0.01, 0.1]]) p.ball(c, x + a, 0.58 + h, -0.26 + b, 0.075); });
    for (const x of [-0.45, 0.45]) p.cyl(DARK, x, 0.62, -0.88, 0.035, 0.035, 1.24);
    for (const i of range(6)) p.box(i % 2 ? '#fff4e4' : '#f03a40', -0.417 + i * 0.1667, 1.2, -0.72, 0.168, 0.05, 0.56, [0.45, 0, 0]);
  },
  crate: (p) => { const c = '#c08a4a'; p.box(c, 0, 0.36, -0.5, 0.82, 0.7, 0.8); for (const x of [-0.39, 0.39]) { p.box(WOOD, x, 0.36, -0.1, 0.12, 0.72, 0.08).box(WOOD, x, 0.7, -0.5, 0.12, 0.08, 0.88); } for (const y of [0.06, 0.66]) p.box(WOOD, 0, y, -0.1, 0.84, 0.12, 0.08); for (const z of [-0.88, -0.12]) p.box(WOOD, 0, 0.7, z, 0.84, 0.08, 0.12); p.box(WOOD, 0, 0.36, -0.09, 0.1, 0.72, 0.05, [0, 0, 0.8]); },
  flowerbed: (p) => { p.box(WOOD, 0, 0.12, -0.5, 1, 0.24, 0.94).box('#5a3a26', 0, 0.235, -0.5, 0.9, 0.03, 0.8); range(9).forEach((i) => { const x = -0.34 + (i % 3) * 0.34 + (i > 2 && i < 6 ? 0.08 : 0); const z = -0.78 + Math.floor(i / 3) * 0.27; const c = ['#ff6b9a', '#ffe05a', '#ffffff', '#a98bff'][(i * 3) % 4]; p.ball('#4a9c3c', x, 0.29, z, 0.13, 0.09, 0.11); for (const k of range(5)) p.ball(c, x + sin(k * 1.257) * 0.06, 0.42, z + cos(k * 1.257) * 0.06, 0.045, 0.03, 0.045); p.ball(c === '#ffe05a' ? '#e87a2a' : '#ffd84a', x, 0.44, z, 0.035); }); },
  hedge: (p) => { p.box('#2f7a38', 0, 0.2, -0.5, 1, 0.4, 0.96, undefined, 0.2); range(9).forEach((i) => p.ball(['#3f9a44', '#57b04c', '#378c3e'][(i * 2) % 3], -0.34 + (i % 3) * 0.34, 0.34 + (i % 2) * 0.05, -0.84 + Math.floor(i / 3) * 0.33, 0.22, 0.15, 0.2)); },
  anvil: (p) => p.cyl('#6a4a30', 0, 0.12, -0.5, 0.3, 0.33, 0.24).box('#4a5064', 0, 0.3, -0.5, 0.4, 0.12, 0.3, undefined, 0.2).box('#4a5064', 0, 0.4, -0.5, 0.24, 0.14, 0.2).box('#7a8298', 0.05, 0.53, -0.5, 0.6, 0.16, 0.3, undefined, 0.2).cyl('#7a8298', -0.36, 0.54, -0.5, 0.11, 0.01, 0.3, [0, 0, -PI / 2]),
  // d'un seul tenant
  fountain: (p) => {
    p.cyl('#b8b2c4', 0, 0.17, -0.5, 0.5, 0.52, 0.34).cyl('#d4cedc', 0, 0.35, -0.5, 0.53, 0.53, 0.07).cyl('#3a90e0', 0, 0.36, -0.5, 0.43, 0.43, 0.07).cyl('#c4bece', 0, 0.6, -0.5, 0.07, 0.12, 0.6).cyl('#d4cedc', 0, 0.84, -0.5, 0.25, 0.08, 0.1).cyl('#4aa8f0', 0, 0.88, -0.5, 0.21, 0.21, 0.03).ball('#d8f4ff', 0, 1.0, -0.5, 0.07, 0.13, 0.07);
    for (const i of range(6)) p.tube('#c4ecff', [[sin(i * 1.047) * 0.2, 0.9, -0.5 + cos(i * 1.047) * 0.2], [sin(i * 1.047) * 0.3, 0.82, -0.5 + cos(i * 1.047) * 0.3], [sin(i * 1.047) * 0.33, 0.4, -0.5 + cos(i * 1.047) * 0.33]], 0.022, 0.03);
  },
  fireplace: (p) => {
    const c = '#9a94a4';
    for (const x of [-0.8, 0.8]) p.box(c, x, 0.55, -0.55, 0.4, 1.1, 0.8);
    p.box(c, 0, 0.95, -0.55, 1.4, 0.36, 0.8).box('#241814', 0, 0.42, -0.8, 1.24, 0.84, 0.26).box('#8a5a34', 0, 1.17, -0.5, 2, 0.1, 0.94, undefined, 0.2).box('#6a6474', 0, 0.03, -0.36, 1.3, 0.06, 0.7);
    for (const [x, y] of [[-0.8, 0.3], [-0.72, 0.66], [0.8, 0.42], [0.72, 0.8], [-0.3, 0.98], [0.32, 0.92]]) p.box('#b4aebc', x, y, -0.14, 0.24, 0.16, 0.04, undefined, 0.3);
    for (const a of [-0.25, 0.25]) p.cyl('#6a4326', 0, 0.12, -0.36, 0.08, 0.08, 0.8, [0, a, PI / 2]);
    flame(p, -0.2, -0.32, 0.14, 0.9); flame(p, 0.2, -0.32, 0.14, 0.9); flame(p, 0, -0.28, 0.16, 1.3);
    p.cyl('#f0c040', -0.6, 1.3, -0.5, 0.05, 0.08, 0.18).cyl('#4a90e0', 0.6, 1.3, -0.5, 0.08, 0.06, 0.18);
  },
  forge: (p) => {
    p.box('#54464c', 0, 0.36, -0.5, 1.96, 0.72, 0.94).box('#6a5a62', 0, 0.74, -0.5, 2, 0.1, 0.98, undefined, 0.2).box('#1a1012', 0, 0.36, -0.05, 1.1, 0.46, 0.08).box('#54464c', 0, 0.95, -0.74, 1.1, 0.5, 0.46).cyl('#40343a', 0, 1.35, -0.74, 0.2, 0.36, 0.4);
    p.box('#ff7a1a', 0, 0.24, 0, 0.96, 0.18, 0.05, undefined, undefined, true); for (const x of [-0.28, 0, 0.28]) flame(p, x, -0.01, 0.2, 0.6);
    for (const x of [-0.75, 0.75]) p.ball('#ff9a3a', x, 0.8, -0.35, 0.13, 0.05, 0.12, undefined, true).ball('#3a2e34', x + 0.1, 0.82, -0.45, 0.12, 0.07, 0.1);
  },
  boat: (p) => { // trois cases sur deux
    const oval = (c, y, h, top, low, sx, sz) => p.put(new THREE.CylinderGeometry(top, low, h, 24), c, [0, y, -1], [sx, 1, sz]);
    oval('#8a4a2c', 0.18, 0.76, 1, 0.72, 1.45, 0.86); oval('#f4e4c4', 0.42, 0.1, 1.02, 0.99, 1.45, 0.86); oval('#a8603a', 0.58, 0.07, 1.04, 1.04, 1.45, 0.86); oval('#d09a58', 0.6, 0.06, 0.9, 0.9, 1.45, 0.84);
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) p.box('#a06a3a', x, 0.632, -1, 0.02, 0.01, 1.2);
    p.cyl(DARK, 0.1, 1.5, -1, 0.05, 0.07, 2).cyl(DARK, 0.1, 2.2, -1, 0.035, 0.035, 1.3, [0, 0, PI / 2]).box('#fff6e4', 0.1, 1.62, -0.94, 1.2, 1, 0.05, [-0.1, 0, 0], 0.3).box('#f04a4a', 0.1, 1.62, -0.91, 1.21, 0.24, 0.05, [-0.1, 0, 0], 0.3).box('#f04a4a', 0.28, 2.5, -1, 0.34, 0.18, 0.02);
    p.box(WOOD, -0.6, 0.66, -1, 0.3, 0.16, 0.8).cyl('#c08a4a', 0.75, 0.72, -1.2, 0.14, 0.14, 0.28);
  },
};
export const WIDE = { fountain: 1.25, fireplace: 2, forge: 2, boat: 3 };
