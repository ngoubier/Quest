// LA TOUR DE MALOMBRE en vrai volume : les corbeaux, la Porte bavarde, la petite lumière, le bouclier d'ombres, la Grande Lanterne.
// Mêmes règles que marais.js ; les objets (TOUR_OBJECTS) sont ajoutés à SYLVE_OBJECTS. Malombre l'elfe est dans sylve.js.
import { tint } from './kit.js';
import { MODELS, TWO, beastAnim } from './models.js';

const { sin, cos, PI, sqrt } = Math;

// ------------------------------------------------------------------ corbeau, sur son perchoir
MODELS.corbeau = [(k) => {
  const C = '#3a3a5c', D = '#24243e', G = '#5c5c8c';
  k.part('perch', 0, 0, 0).cyl('#6a5a72', 0, 0.02, 0, 0.2, 0.24, 0.06).cyl('#7a6a82', 0, 0.26, 0, 0.032, 0.045, 0.5).tube('#7a6a82', [[-0.26, 0.5, 0], [0, 0.53, 0], [0.26, 0.5, 0]], 0.036, 0.036).ball('#c8a850', -0.27, 0.5, 0, 0.05).ball('#c8a850', 0.27, 0.5, 0, 0.05);
  const b = k.part('body', 0, 0.74, 0);
  b.ball(C, 0, 0.76, -0.02, 0.19, 0.23, 0.21, [0.45, 0, 0]).ball(G, 0, 0.74, 0.1, 0.13, 0.16, 0.12);
  for (const s of [-1, 0, 1]) b.ball(D, s * 0.06, 0.58, -0.28, 0.05, 0.022, 0.19, [-0.5, s * 0.25, 0]);
  for (const s of TWO) { b.ball(D, s * 0.18, 0.76, -0.06, 0.055, 0.19, 0.2, [0.5, 0, s * 0.12]); for (let i = 0; i < 3; i++) b.ball(tint(D, 0.12), s * (0.2 - i * 0.012), 0.72 - i * 0.075, -0.12 - i * 0.06, 0.035, 0.03, 0.12, [0.55, 0, 0]); b.tube('#c89a4a', [[s * 0.07, 0.6, 0.03], [s * 0.075, 0.54, 0.06]], 0.02, 0.018).ball('#c89a4a', s * 0.075, 0.545, 0.05, 0.04, 0.022, 0.045); }
  const h = k.part('head', 0, 0.98, 0.06);
  h.ball(C, 0, 1.03, 0.08, 0.17, 0.165, 0.17).cyl('#e0b050', 0, 1.0, 0.33, 0.006, 0.062, 0.24, [PI / 2 + 0.12, 0, 0]).ball('#c8963a', 0, 0.975, 0.26, 0.05, 0.026, 0.07);
  for (const s of [-1, 0, 1]) h.tube(D, [[s * 0.03, 1.16, 0.02], [s * 0.06, 1.25, -0.03], [s * 0.08, 1.28, -0.12]], 0.03, 0.008);
  h.eyes(1.07, 0.2, 0.085, 0.052, { white: '#fff6d0', look: 0.62 });
}, (j, s) => {
  const t = s.t + (j.body.userData.off ??= Math.random() * 9);
  j.head.rotation.y = sin(t * 0.7) > 0.6 ? 0.5 : sin(t * 0.7) < -0.6 ? -0.5 : 0;
  j.head.rotation.z = sin(t * 0.9) > 0.8 ? 0.3 : 0;
  j.body.scale.setScalar(1 + sin(t * 2) * 0.012);
}, { size: 1.05 }];

// ------------------------------------------------------------------ la Porte bavarde : deux planches, un gros nez, des moustaches de fer
MODELS.porte = [(k) => {
  const W = '#8a5a3c', D = '#5e3a28', I = '#6a6a8c';
  const b = k.part('body', 0, 0, 0);
  b.box(D, 0, 0.72, -0.06, 1.02, 1.44, 0.14, undefined, 0.12);
  for (let i = 0; i < 5; i++) b.box(tint(W, (i % 2) * 0.08 - 0.03), -0.38 + i * 0.19, 0.72, 0.03, 0.18, 1.36, 0.1, undefined, 0.2);
  for (const y of [0.2, 1.24]) { b.box(I, 0, y, 0.09, 0.98, 0.1, 0.04, undefined, 0.2); for (const x of [-0.4, -0.2, 0.2, 0.4]) b.ball(tint(I, 0.25), x, y, 0.12, 0.032); }
  const h = k.part('head', 0, 0.8, 0.1);
  h.ball(tint(W, 0.12), 0, 0.72, 0.17, 0.105, 0.12, 0.11).ball('#3a1c16', 0, 0.45, 0.075, 0.2, 0.075, 0.04).ball('#c8606a', 0, 0.425, 0.1, 0.11, 0.035, 0.03);
  h.eyes(0.96, 0.1, 0.17, 0.095, { white: '#fff6dc', look: 0.6 }).brows('#4a2c1e', 1.13, 0.13, 0.17, 0.15, 0.25);
  for (const s of TWO) h.tube(I, [[s * 0.05, 0.6, 0.19], [s * 0.2, 0.56, 0.18], [s * 0.34, 0.62, 0.14], [s * 0.38, 0.72, 0.12]], 0.045, 0.014);
  h.ring('#d8b050', 0, 0.6, 0.24, 0.07, 0.018);
}, (j, s) => { j.head.position.y = j.head.userData.rest.y + sin(s.t * 1.6) * 0.012; j.head.rotation.z = sin(s.t * 1.1) * 0.03; }, { size: 0.98, fixed: true }];

// ------------------------------------------------------------------ Lueur, la petite lumière
const glowing = (p, y, r) => { p.ball('#fff2b0', 0, y, 0, r, r, r, undefined, true).ball('#ffd35a', 0, y - r * 0.06, -r * 0.12, r * 1.06, r * 1.02, r * 0.98, undefined, true); for (const [x, q] of [[-0.35, 0.95], [0, 1.25], [0.35, 0.95]]) p.tube('#ffe27a', [[x * r, y + r * 0.8, 0], [x * r * 1.4, y + r * q * 1.15, 0], [x * r * 2, y + r * q * 1.4, 0]], r * 0.13, r * 0.04, true); };
MODELS.lueur = [(k) => {
  const b = k.part('body', 0, 0.55, 0);
  glowing(b, 0.55, 0.24);
  b.ball('#fff6cc', 0, 0.54, 0.07, 0.215, 0.2, 0.19, undefined, true);
  b.eyes(0.58, 0.225, 0.085, 0.05, { look: 0.62 }).ball('#e88a4a', 0, 0.475, 0.245, 0.045, 0.02, 0.02);
  for (const s of TWO) b.ball('#ffb08a', s * 0.14, 0.5, 0.215, 0.036, 0.024, 0.02).ball('#ffe27a', s * 0.25, 0.5, 0.03, 0.055, 0.04, 0.04);
}, (j, s) => { j.body.position.y = j.body.userData.rest.y + sin(s.t * 2.4) * 0.07; j.body.rotation.z = sin(s.t * 1.7) * 0.08; }, { size: 0.95 }];

// ------------------------------------------------------------------ les ombres qui tournent autour de Malombre
MODELS.malombre_shield = [(k) => {
  const o = k.part('orbit', 0, 0, 0).ball('#4a3a8a', 0, 1.15, 0, 1.02, 1.32, 0.98);
  for (let i = 0; i < 6; i++) { const y = 0.25 + i * 0.36, r = 1.03 * sqrt(Math.max(0.05, 1 - ((y - 1.15) / 1.36) ** 2)), P = []; for (let q = 0; q < 7; q++) { const a = i * 1.7 + q * 0.4; P.push([sin(a) * r, y + sin(q * 0.8) * 0.08, cos(a) * r]); } o.tube(i % 2 ? '#6affd8' : '#2a1c5c', P, 0.05, 0.008, i % 2 > 0); }
}, (j, s) => { j.orbit.rotation.y = s.t * 1.8; j.orbit.scale.setScalar(1 + sin(s.t * 3) * 0.02); }, { glass: true, size: 1 }];

// ------------------------------------------------------------------ objets
const obj = (build, opt) => [(k) => void build(k.part('a')), opt];
const umbra = (turn) => (p) => { p.ball('#2c1c5c', 0, 0.4, 0, 0.19).ball('#6affd8', 0, 0.42, 0.05, 0.1, 0.1, 0.16, undefined, true); for (let i = 0; i < 5; i++) { const a = i * 1.257 + turn; p.tube('#5a3aa8', [[cos(a) * 0.12, 0.4 + sin(a) * 0.12, 0], [cos(a + 0.5) * 0.25, 0.4 + sin(a + 0.5) * 0.25, 0], [cos(a + 1.1) * 0.33, 0.4 + sin(a + 1.1) * 0.33, 0]], 0.06, 0.01); } };
/** La Grande Lanterne : un pied de pierre, une cage dorée grande comme une cabane, et la lumière dedans. */
const beacon = (lit) => (p) => {
  p.lite = true;
  const S = '#7a7296', G = lit ? '#e8c050' : '#8a8294';
  p.cyl(S, 0, 0.12, 0, 0.72, 0.8, 0.26).cyl(tint(S, 0.1), 0, 0.34, 0, 0.5, 0.62, 0.2).cyl(S, 0, 0.55, 0, 0.3, 0.4, 0.24).cyl(G, 0, 0.72, 0, 0.62, 0.42, 0.14);
  const n = 6; for (let i = 0; i < n; i++) { const a = (i + 0.5) * PI * 2 / n; p.tube(G, [[sin(a) * 0.56, 0.78, cos(a) * 0.56], [sin(a) * 0.68, 1.3, cos(a) * 0.68], [sin(a) * 0.54, 1.9, cos(a) * 0.54]], 0.042, 0.042); }
  p.ball(lit ? '#fff0b0' : '#5e5a74', 0, 1.34, 0, 0.44, 0.52, 0.44, undefined, lit);
  if (lit) for (let i = 0; i < 8; i++) { const a = i * PI / 4; p.ball('#ffd35a', sin(a) * 0.46, 1.34 + (i % 2 ? 0.24 : -0.2), cos(a) * 0.46, 0.07, 0.07, 0.07, undefined, true); }
  p.cyl(G, 0, 1.94, 0, 0.62, 0.6, 0.1).lathe(lit ? '#4a6ac0' : '#4a4668', [[0.68, 1.98], [0.42, 2.2], [0.2, 2.5], [0.03, 2.72]]).ball(G, 0, 2.78, 0, 0.1).ring(G, 0, 2.95, 0, 0.12, 0.035);
};
export const TOUR_OBJECTS = {
  little_light: obj((p) => glowing(p, 0.4, 0.2)),
  star_staff: obj((p) => {
    p.cyl('#6a4a4c', -0.06, 0.36, 0, 0.03, 0.042, 0.74, [0, 0, -0.24]).tube('#6a4a4c', [[0.03, 0.7, 0], [-0.1, 0.84, 0], [0.0, 1.02, 0], [0.16, 0.98, 0]], 0.034, 0.014).ring('#ffd35a', 0.015, 0.66, 0, 0.055, 0.018, [PI / 2, 0.24, 0]);
    p.ball('#fff6c8', 0.07, 0.87, 0, 0.09, 0.09, 0.09, undefined, true); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; p.tube('#ffe27a', [[0.07 + cos(a) * 0.07, 0.87 + sin(a) * 0.07, 0.02], [0.07 + cos(a) * 0.21, 0.87 + sin(a) * 0.21, 0.02]], 0.04, 0.004, true); }
    for (const [x, y, c] of [[-0.3, 0.66, '#9aff5a'], [0.36, 0.7, '#c8a0ff'], [0.26, 0.42, '#7ae8ff']]) p.ball(c, x, y, 0, 0.04, 0.04, 0.04, undefined, true);
  }, { lean: 0.15 }),
  umbra_0: obj(umbra(0)),
  umbra_1: obj(umbra(0.6)),
  beacon_0: obj(beacon(false)),
  beacon_1: obj(beacon(true)),
};
