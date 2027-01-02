// Les objets du jeu en vrai volume : à ramasser, à pousser, à ouvrir, à lancer. Un nom = le nom de l'image 2D.
// Unité : la case ; y = 0 au sol, z vers la caméra. Options : `obj` (posé tel quel, ne regarde pas le héros),
// `aim` (projectile : dessiné pointe vers +z, tourné dans le sens du vol), `spin` (tournoie), `lean` (couché vers l'arrière).
import * as THREE from './three.js';
import { COLORS, DOTS, PAINT, blade } from '../art/boomerang.js';
import { MODELS } from './models.js';
import { tint } from './kit.js';
import { HIDDEN_MODELS } from './tresors.js';
import { SYLVE_OBJECTS } from './sylve.js';

const { sin, cos, abs, PI } = Math;
const still = () => {};
/** La lame plate de game/art/boomerang.js, en volume : couchée à mi-hauteur, bords arrondis. */
export function boomerang(p, { size = 0.86, y = 0.45, rot = [PI / 2, 0, 0], thick = 0.05 } = {}) {
  const slab = (pts, color, d, bevel) => {
    const shape = new THREE.Shape();
    pts.forEach(([x, v], i) => (i ? shape.lineTo(x, v) : shape.moveTo(x, v)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: d, steps: 1, curveSegments: 1, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
    g.translate(0, 0, -d / 2);
    p.put(g, color, [0, y, 0], [size, size, size], rot);
  };
  slab(blade(), '#dd8f3e', thick, 0.013);
  for (const [a, b, col] of PAINT) slab(blade(a, b, 0.004), col, thick + 0.032, 0);
  DOTS.forEach(([x, v, r, col], i) => slab(range(20).map((n) => [x + cos(n * 0.314) * r, v + sin(n * 0.314) * r]), col, thick + 0.036 + i * 0.01, 0));
}
const GOLD = '#f2c02e';
const WOOD = '#8a5a2c';
const IRON = '#4a4656';
const STEEL = '#c8d0de';
const RAINBOW = ['#ff4a4a', '#ff9a2a', '#ffe03a', '#4ac85a', '#3a8aff', '#a05aff'];
const upright = [PI / 2, 0, 0]; // un disque debout, face à la caméra
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ------------------------------------------------------------------ formes communes
/** Facettes nettes (pierres précieuses). */
const facets = (g) => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
const gem = (p, color, x, y, z, r, h, sides = 6, glow = false) => p
  .put(facets(new THREE.CylinderGeometry(r * 0.55, r, h * 0.3, sides)), tint(color, 0.18), [x, y + h * 0.15, z], undefined, undefined, glow)
  .put(facets(new THREE.CylinderGeometry(r, 0.005, h * 0.7, sides)), color, [x, y - h * 0.35, z], undefined, undefined, glow);
/** Cœur bombé : une boule creusée en haut et pincée en bas. `color` peut dépendre de x (arc-en-ciel). */
function heart(p, color, y, s, depth = 0.5, part = null) {
  const g = new THREE.SphereGeometry(1, 32, 20);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i);
    a.setXYZ(i, x * 1.02, a.getY(i) * 0.95 + 0.62 * abs(x) ** 0.8 - 0.3, a.getZ(i) * depth);
  }
  g.computeVertexNormals();
  p.put(g, color, [0, y, 0], [s, s, s]);
  if (part) {
    const c = g.attributes.color;
    for (let i = 0; i < a.count; i++) { const k = new THREE.Color(part(a.getX(i) / s)); c.setXYZ(i, k.r, k.g, k.b); }
  } else p.ball(tint(color, 0.7), -0.48 * s, y + 0.42 * s, depth * 0.72 * s, 0.17 * s, 0.13 * s, 0.09 * s, [0, 0, 0.5]);
  return p;
}
const flower = (p, x, y, z, c) => { for (const i of range(5)) p.ball(c, x + sin(i * 1.257) * 0.07, y + cos(i * 1.257) * 0.07, z, 0.05, 0.05, 0.03); return p.ball('#ffe27a', x, y, z + 0.02, 0.04); };
const key = (color, gemColor) => (k) => {
  const p = k.part('a').ring(color, -0.2, 0.42, 0, 0.13, 0.05).cyl(color, 0.12, 0.42, 0, 0.045, 0.045, 0.5, [0, 0, PI / 2]).ring(tint(color, -0.2), -0.03, 0.42, 0, 0.05, 0.022, [0, PI / 2, 0]);
  p.box(color, 0.2, 0.34, 0, 0.07, 0.14, 0.07).box(color, 0.32, 0.32, 0, 0.07, 0.18, 0.07);
  if (gemColor) p.ball(gemColor, -0.2, 0.42, 0, 0.07, 0.07, 0.05);
};
const lever = (on) => (k) => {
  const s = on ? 1 : -1;
  k.part('a').box('#8a7a4a', 0, 0.12, 0, 0.72, 0.24, 0.46, undefined, 0.25).box('#5a4e30', 0, 0.245, 0, 0.42, 0.03, 0.14, undefined, 0.3)
    .tube(WOOD, [[0, 0.22, 0], [s * 0.12, 0.45, 0], [s * 0.24, 0.68, 0]], 0.05, 0.04).ball(on ? '#4ae04a' : '#f0443a', s * 0.27, 0.76, 0, 0.12).ball('#ffffff', s * 0.27 - 0.04, 0.8, 0.09, 0.03, 0.03, 0.02);
};
const chest = (open) => (k) => {
  const p = k.part('a').box('#8f4a22', 0, 0.24, 0, 0.84, 0.46, 0.56, undefined, 0.1);
  for (const x of [-0.39, 0.39]) p.box(GOLD, x, 0.24, 0, 0.09, 0.48, 0.6, undefined, 0.2);
  p.box('#5e2e14', 0, 0.05, 0, 0.86, 0.09, 0.58, undefined, 0.2);
  // couvercle bombé, autour d'un axe couché
  const lid = (y, z, tilt) => {
    const [c, s] = [cos(tilt), sin(tilt)];
    const at = (h, d) => [0, y + h * c + d * s, z - h * s + d * c];
    p.put(new THREE.CylinderGeometry(0.28, 0.28, 0.82, 20), '#a35a2c', at(0, 0), [1, 1, 1], [0, 0, PI / 2]);
    for (const x of [-0.39, 0.39]) p.put(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 20), GOLD, [x, ...at(0, 0).slice(1)], [1, 1, 1], [0, 0, PI / 2]);
  };
  if (open) {
    lid(0.66, -0.34, 0);
    p.box('#1e120a', 0, 0.475, 0, 0.7, 0.012, 0.42, undefined, 0.1).box('#1e120a', 0, 0.62, -0.09, 0.7, 0.3, 0.03, undefined, 0.1);
    for (const [x, z] of [[-0.18, 0.05], [0.02, 0.1], [0.2, 0.02]]) p.ball(GOLD, x, 0.475, z, 0.09, 0.05, 0.08);
  } else {
    lid(0.47, 0, 0);
    p.box(GOLD, 0, 0.42, 0.3, 0.2, 0.22, 0.07).cyl('#1e120a', 0, 0.44, 0.34, 0.03, 0.03, 0.02, upright).box('#1e120a', 0, 0.39, 0.34, 0.025, 0.07, 0.02);
  }
};
/** Cube qui remplit sa case, avec un cadre en relief sur chaque face. */
const cube = (color, frame = tint(color, 0.18), extra) => (k) => {
  const p = k.part('a');
  p.lite = true; // il y en a parfois des dizaines
  p.box(color, 0, 0.47, 0, 0.92, 0.92, 0.92, undefined, 0.05);
  for (const s of [-1, 1]) {
    for (const [a, b] of [[0, 0.41], [0, -0.41]]) p.box(frame, a, 0.47 + b, s * 0.45, 0.94, 0.12, 0.06, undefined, 0.2).box(frame, s * 0.45, 0.47 + b, a, 0.06, 0.12, 0.94, undefined, 0.2).box(frame, 0, 0.92, b, 0.94, 0.06, 0.12, undefined, 0.2);
    for (const q of [-0.41, 0.41]) p.box(frame, q, 0.47, s * 0.45, 0.12, 0.94, 0.06, undefined, 0.2).box(frame, s * 0.45, 0.47, q, 0.06, 0.94, 0.12, undefined, 0.2).box(frame, q, 0.92, 0, 0.12, 0.06, 0.94, undefined, 0.2);
  }
  extra?.(p);
};
const frameDown = (color) => (k) => { const p = k.part('a'); for (const s of [-0.4, 0.4]) p.box(color, 0, 0.05, s, 0.94, 0.09, 0.14, undefined, 0.3).box(color, s, 0.05, 0, 0.14, 0.09, 0.94, undefined, 0.3); };
/** Grille : barreaux ronds et traverses. */
const bars = (color, { cross = tint(color, -0.25), n = 5, r = 0.05, tip = true, glow = false, h = 1 } = {}) => (k) => {
  const p = k.part('a');
  for (const i of range(n)) { const x = -0.42 + (i * 0.84) / (n - 1); p.cyl(color, x, h / 2, 0, r, r, h, undefined, glow); if (tip) p.cyl(cross, x, h + 0.07, 0, 0.004, r * 1.5, 0.16); }
  for (const y of [0.22, 0.76]) p.box(cross, 0, y * h, 0, 1, 0.09, 0.12, undefined, 0.3);
};
const target = (hit) => (k) => {
  const p = k.part('a').cyl(WOOD, 0, 0.12, -0.04, 0.07, 0.09, 0.26);
  for (const [r, c, z] of [[0.45, '#f4ecd8', 0], [0.35, '#e23a3a', 0.05], [0.23, '#f4ecd8', 0.075], [0.12, '#e23a3a', 0.1]]) p.cyl(c, 0, 0.55, z, r, r, 0.12, upright);
  if (hit) p.cyl(WOOD, 0, 0.55, 0.32, 0.025, 0.025, 0.4, upright).ball('#ffd84a', 0, 0.55, 0.17, 0.09, 0.09, 0.05, undefined, true).box('#e23a3a', 0, 0.55, 0.5, 0.16, 0.02, 0.12).box('#e23a3a', 0, 0.55, 0.5, 0.02, 0.16, 0.12);
};
const scroll = (paper, draw) => (k) => {
  const p = k.part('a').box(paper, 0, 0.42, 0, 0.66, 0.54, 0.03, undefined, 0.3);
  for (const x of [-0.36, 0.36]) p.cyl(tint(paper, -0.12), x, 0.42, 0.01, 0.055, 0.055, 0.6).ball(WOOD, x, 0.74, 0.01, 0.05).ball(WOOD, x, 0.1, 0.01, 0.05);
  draw(p, 0.022);
};
const shell = (c, hit) => (k) => {
  const p = k.part('a').ball(tint(c, -0.35), 0, 0.09, 0, 0.2, 0.1, 0.18);
  for (const i of range(7)) { const a = (i - 3) * 0.3; p.ball(i % 2 ? tint(c, 0.25) : c, sin(a) * 0.26, 0.2 + cos(a) * 0.28, 0, 0.085, 0.32, 0.15, [0, 0, -a]); }
  if (hit) for (const i of range(3)) p.ball('#fff6c0', (i - 1) * 0.36, 0.86 + (i % 2) * 0.1, 0, 0.05, 0.05, 0.05, undefined, true);
};
const seal = (hit) => (k) => {
  const c = hit ? '#ffd84a' : '#2e1440';
  const p = k.part('a').box('#3a3444', 0, 0.07, 0, 0.78, 0.14, 0.62, undefined, 0.3).box('#4e4660', 0, 0.18, 0, 0.56, 0.1, 0.46, undefined, 0.3).cyl(c, 0, 0.48, 0, 0.2, 0.25, 0.56, undefined, hit).ball(c, 0, 0.78, 0, 0.2, 0.18, 0.2, undefined, hit);
  if (!hit) for (const s of [-1, 1]) p.ball('#ff3a3a', s * 0.08, 0.7, 0.18, 0.045, 0.035, 0.03, [0, 0, s * 0.4], true);
  else for (const i of range(4)) p.ball('#fff6c0', cos(i * 1.6) * 0.42, 0.5 + i * 0.14, sin(i * 1.6) * 0.2, 0.045, 0.045, 0.045, undefined, true);
};
const drum = (hit) => (k) => {
  const p = k.part('a').cyl('#c8382e', 0, 0.3, 0, 0.4, 0.36, 0.5).cyl('#fff4d8', 0, 0.57, 0, 0.38, 0.38, 0.05).ring(GOLD, 0, 0.54, 0, 0.4, 0.045, upright).ring(GOLD, 0, 0.07, 0, 0.36, 0.045, upright);
  for (const i of range(8)) { const a = (i / 8) * PI * 2; p.cyl(GOLD, sin(a) * 0.395, 0.3, cos(a) * 0.395, 0.02, 0.02, 0.48, [0, 0, 0]); }
  if (hit) for (const i of range(3)) p.ball('#ffe27a', (i - 1) * 0.36, 0.86 + (i % 2) * 0.08, 0, 0.06, 0.06, 0.06, undefined, true);
};
const bomb = (lit) => (k) => k.part('a').ball('#2e2c40', 0, 0.32, 0, 0.32).ball('#8a88b0', -0.12, 0.44, 0.22, 0.07, 0.05, 0.04, [0, 0, 0.5]).cyl('#4a4860', 0.08, 0.62, 0, 0.09, 0.1, 0.1, [0, 0, -0.2]).tube('#d8c8a0', [[0.1, 0.66, 0], [0.14, 0.76, 0], [0.22, 0.82, 0]], 0.025).ball(lit ? '#ffe45a' : '#ff8a2a', 0.24, 0.85, 0, lit ? 0.11 : 0.075, undefined, undefined, undefined, true);
const trap = (rot) => (k) => {
  cube('#54486e', '#6a5e88')(k);
  k.parts[0].cyl('#1a1424', sin(rot) * 0.47, 0.5, cos(rot) * 0.47, 0.19, 0.19, 0.06, [PI / 2, 0, -rot]).ball('#ff4040', sin(rot) * 0.49, 0.5, cos(rot) * 0.49, 0.08, 0.08, 0.08, undefined, true).ball('#ff4040', 0, 0.95, 0, 0.09, 0.04, 0.09, undefined, true);
};
const gourd = (full) => (k) => { const p = k.part('a').ball('#a8703a', 0, 0.25, 0, 0.25, 0.25, 0.22).ball('#b87e44', 0, 0.54, 0, 0.15, 0.15, 0.14).cyl('#6a4420', 0, 0.71, 0, 0.055, 0.065, 0.1).ring('#6a4420', 0, 0.42, 0, 0.13, 0.025, upright); if (full) p.ball('#4aa8ff', 0, 0.24, 0.17, 0.13, 0.14, 0.07); };
const stone = (c) => [(k) => { gem(k.part('a'), c, 0, 0.46, 0, 0.29, 0.62); k.parts[0].ball('#ffffff', -0.11, 0.6, 0.17, 0.035, 0.05, 0.02, undefined, true); }];
const plate = (y) => (k) => k.part('a').box('#8a8474', 0, 0.025, 0, 0.92, 0.05, 0.92, undefined, 0.3).box('#b8b09a', 0, y, 0, 0.76, 0.1, 0.76, undefined, 0.3).cyl('#8a8474', 0, y + 0.05, 0, 0.17, 0.17, 0.02);
const vent = (hot) => (k) => { const p = k.part('a').cyl(hot ? '#ff8a2a' : '#3a1c18', 0, 0.02, 0, 0.27, 0.27, 0.03, undefined, hot); for (const i of range(9)) { const a = (i / 9) * PI * 2; p.ball(i % 2 ? '#3c3036' : '#4a3c42', sin(a) * 0.35, 0.05, cos(a) * 0.32, 0.13, 0.1 + (i % 3) * 0.03, 0.12); } if (hot) for (const i of range(3)) p.ball('#ffd04a', (i - 1) * 0.12, 0.12 + (i % 2) * 0.12, 0, 0.05, 0.05, 0.05, undefined, true); };
const log = (p, r, w, y) => p.cyl('#9a6432', 0, y, 0, r, r, w, [0, 0, PI / 2]).cyl('#e8c088', 0, y, 0, r * 0.86, r * 0.86, w + 0.02, [0, 0, PI / 2]).cyl('#c89a5e', 0, y, 0, r * 0.45, r * 0.45, w + 0.03, [0, 0, PI / 2]);

// ------------------------------------------------------------------ la liste
const ringPost = (lit) => (k) => { const p = k.part('a'); p.cyl('#8a8290', 0, 0.06, 0, 0.24, 0.28, 0.12).cyl('#a59cac', 0, 0.38, 0, 0.11, 0.15, 0.6).cyl('#8a8290', 0, 0.7, 0, 0.16, 0.13, 0.08).ring(lit ? '#fff3b0' : GOLD, 0, 1.0, 0, 0.24, lit ? 0.075 : 0.06, undefined, lit); if (lit) p.ring('#ffd35a', 0, 0.13, 0, 0.42, 0.03, upright, true); };
const OBJECTS = {
  // à ramasser
  coin: [(k) => k.part('a').cyl(GOLD, 0, 0.42, 0, 0.32, 0.32, 0.09, upright).ring('#ffdf6a', 0, 0.42, 0, 0.3, 0.045).cyl('#d89a18', 0, 0.42, 0, 0.21, 0.21, 0.1, upright).ring('#fff0a0', 0.03, 0.42, 0.055, 0.1, 0.022).box('#fff0a0', -0.03, 0.45, 0.06, 0.15, 0.025, 0.02).box('#fff0a0', -0.03, 0.39, 0.06, 0.15, 0.025, 0.02).ring('#fff0a0', 0.03, 0.42, -0.055, 0.1, 0.022)],
  nugget: [(k) => k.part('a').ball('#e0a820', 0, 0.2, 0, 0.3, 0.2, 0.22).ball('#f4c83a', -0.08, 0.32, 0.02, 0.18, 0.16, 0.16).ball('#c88e14', 0.18, 0.17, 0.08, 0.16, 0.14, 0.15).ball('#fff0a0', -0.12, 0.42, 0.12, 0.04, 0.03, 0.03)],
  heart: [(k) => heart(k.part('a'), '#f0304a', 0.42, 0.26)],
  heart_container: [(k) => { heart(k.part('a'), '#f0304a', 0.46, 0.36); const p = k.parts[0]; for (const s of [-1, 1]) p.ball('#ffe27a', s * 0.42, 0.42 + s * 0.22, 0.1, 0.05, 0.05, 0.05, undefined, true); }],
  iris_heart: [(k) => heart(k.part('a'), '#ffffff', 0.44, 0.35, 0.5, (x) => RAINBOW[Math.min(5, Math.max(0, Math.floor((x + 1) * 3)))])],
  key: [key(GOLD)],
  key_red: [key('#e8404a', '#ffb0b0')],
  key_blue: [key('#3a7ae8', '#b0d8ff')],
  hint: [(k) => k.part('a').ball('#ffe45a', 0, 0.56, 0, 0.25, 0.25, 0.25, undefined, true).cyl('#ffe45a', 0, 0.33, 0, 0.18, 0.11, 0.14, undefined, true).cyl('#a8b0c0', 0, 0.2, 0, 0.12, 0.12, 0.05).cyl('#8088a0', 0, 0.15, 0, 0.11, 0.11, 0.05).cyl('#a8b0c0', 0, 0.1, 0, 0.1, 0.07, 0.06).ball('#ffffff', -0.1, 0.65, 0.2, 0.05, 0.06, 0.03, undefined, true)],
  amulet: [(k) => k.part('a').ring(GOLD, 0, 0.7, -0.01, 0.17, 0.025).cyl(GOLD, 0, 0.36, 0, 0.27, 0.27, 0.1, upright).ring('#fff0a0', 0, 0.36, 0.03, 0.25, 0.035).ball('#e8305a', 0, 0.36, 0.05, 0.17, 0.17, 0.1).ball('#ffd0e0', -0.06, 0.43, 0.14, 0.04, 0.03, 0.02)],
  potion: [(k) => k.part('a').ball('#f03a4a', 0, 0.24, 0, 0.27, 0.24, 0.25).ball('#ffd8dc', -0.1, 0.33, 0.19, 0.05, 0.07, 0.03, [0, 0, 0.4]).cyl('#e8f4ff', 0, 0.52, 0, 0.08, 0.1, 0.16).ring('#ffffff', 0, 0.6, 0, 0.08, 0.025, upright).cyl(WOOD, 0, 0.66, 0, 0.075, 0.06, 0.12)],
  // un cèpe, qui se mange : pied renflé, chapeau brun (le rouge à points blancs, l'amanite, est toxique)
  mushroom: [(k) => k.part('a').cyl('#f6e6c6', 0, 0.2, 0, 0.13, 0.17, 0.4).ball('#f2dfba', 0, 0.14, 0, 0.2, 0.15, 0.19).ball('#ecd9a4', 0, 0.42, 0, 0.32, 0.07, 0.3).ball('#a5642e', 0, 0.46, 0, 0.36, 0.21, 0.34).ball('#c98a4c', -0.1, 0.58, 0.13, 0.13, 0.05, 0.1, [0.5, 0, 0.35])],
  flowers: [(k) => { const p = k.part('a'); for (const [x, y, z, c] of [[-0.18, 0.56, 0, '#ff7aa0'], [0.03, 0.68, -0.04, '#ffffff'], [0.2, 0.5, 0.03, '#ff7aa0'], [0, 0.44, 0.1, '#ffffff']]) { p.tube('#3a9a38', [[x * 0.25, 0, 0], [x * 0.7, y * 0.5, z], [x, y, z]], 0.02); flower(p, x, y, z + 0.02, c); } for (const s of [-1, 1]) p.ball('#4aaa44', s * 0.11, 0.17, 0.04, 0.05, 0.15, 0.03, [0, 0, -s * 0.5]); }],
  bouquet: [(k) => { const p = k.part('a').cyl('#f05a8a', 0, 0.2, 0, 0.23, 0.05, 0.4).ring('#c82a5a', 0, 0.2, 0, 0.13, 0.03, upright); for (const [x, y, z, c] of [[-0.18, 0.5, 0.04, '#ff7aa0'], [0.02, 0.62, -0.05, '#ffffff'], [0.2, 0.52, 0.02, '#ff7aa0'], [0, 0.46, 0.15, '#ffd35a']]) { p.ball('#4aaa44', x * 0.9, y - 0.1, z - 0.02, 0.09, 0.08, 0.06); flower(p, x, y, z, c); } }],
  ribbon: [(k) => { const p = k.part('a').ball('#e02a5a', 0, 0.48, 0.03, 0.09, 0.1, 0.09); for (const s of [-1, 1]) p.ball('#f0406e', s * 0.23, 0.5, 0, 0.2, 0.13, 0.09, [0, 0, s * 0.25]).ball('#c02048', s * 0.25, 0.5, 0.05, 0.1, 0.05, 0.06, [0, 0, s * 0.25]).box('#e02a5a', s * 0.12, 0.25, 0, 0.11, 0.34, 0.04, [0, 0, s * 0.25], 0.3); }],
  planks: [(k) => { const p = k.part('a'); [['#c08a4a', 0.02, 0.08], ['#d09a58', -0.03, 0.21], ['#b07a3c', 0.03, 0.34]].forEach(([c, x, y], i) => p.box(c, x, y, i % 2 ? 0.03 : -0.02, 0.86, 0.11, 0.34, [0, (i - 1) * 0.09, 0], 0.15)); }],
  nails: [(k) => { const p = k.part('a'); for (const x of [-0.2, 0, 0.2]) p.cyl(STEEL, x, 0.62, 0, 0.09, 0.09, 0.05).cyl('#a8b0c0', x, 0.38, 0, 0.04, 0.035, 0.45).cyl('#a8b0c0', x, 0.11, 0, 0.035, 0.004, 0.1); }],
  tarte: [(k) => { const p = k.part('a').cyl('#d8944a', 0, 0.12, 0, 0.42, 0.33, 0.2).cyl('#d84a2a', 0, 0.22, 0, 0.35, 0.35, 0.04); for (const i of range(14)) p.ball('#e8a85a', sin(i * 0.449) * 0.39, 0.22, cos(i * 0.449) * 0.39, 0.075, 0.06, 0.075); for (const x of [-0.16, 0, 0.16]) p.box('#f0b868', x, 0.25, 0, 0.05, 0.03, 0.64).box('#f0b868', 0, 0.255, x, 0.64, 0.03, 0.05); }],
  apple: [(k) => k.part('a').ball('#e02a30', -0.09, 0.3, 0, 0.24, 0.28, 0.27).ball('#e02a30', 0.09, 0.3, 0, 0.24, 0.28, 0.27).ball('#ffb0a8', -0.17, 0.41, 0.2, 0.05, 0.07, 0.03, [0, 0, 0.4]).cyl('#6a4420', 0, 0.62, 0, 0.022, 0.03, 0.16, [0, 0, -0.2]).ball('#4aaa3a', 0.13, 0.67, 0, 0.12, 0.05, 0.07, [0, 0, 0.35])],
  cake: [(k) => { const p = k.part('a').cyl('#f0d098', 0, 0.16, 0, 0.36, 0.36, 0.3).cyl('#ff8ab4', 0, 0.35, 0, 0.375, 0.375, 0.13).ring('#ff8ab4', 0, 0.17, 0, 0.36, 0.03, upright).cyl('#ffffff', 0, 0.52, 0, 0.035, 0.035, 0.22).ball('#ffb02a', 0, 0.69, 0, 0.045, 0.075, 0.045, undefined, true); for (const i of range(9)) { const a = i * 0.698; p.ball(['#e02a40', '#ffe05a', '#6ac8ff'][i % 3], sin(a) * 0.28, 0.43, cos(a) * 0.28, 0.045).ball('#ff8ab4', sin(a) * 0.36, 0.27, cos(a) * 0.36, 0.06, 0.09, 0.05); } }],
  big_bag: [(k) => k.part('a').box('#a8683a', 0, 0.28, 0, 0.68, 0.54, 0.42, undefined, 0.35).box('#c08048', 0, 0.45, 0.06, 0.7, 0.24, 0.36, undefined, 0.35).ring('#6a3e1c', 0, 0.58, 0, 0.17, 0.035).box(GOLD, 0, 0.34, 0.24, 0.14, 0.13, 0.05).box('#6a3e1c', -0.23, 0.27, 0.2, 0.07, 0.5, 0.06).box('#6a3e1c', 0.23, 0.27, 0.2, 0.07, 0.5, 0.06)],
  royal_map: [scroll('#f4e2b0', (p, z) => p.ball('#5ab04a', -0.08, 0.5, z, 0.14, 0.11, 0.015).ball('#3a8ae8', 0.13, 0.46, z, 0.1, 0.13, 0.015).ball('#e87a3a', 0.02, 0.3, z, 0.15, 0.07, 0.015).ball('#e02a2a', -0.05, 0.42, z + 0.015, 0.035))],
  maze_map: [scroll('#f4e8d0', (p, z) => { for (const [x, y, w, h] of [[0, 0.62, 0.46, 0.03], [-0.22, 0.47, 0.03, 0.32], [0.05, 0.5, 0.3, 0.03], [0.21, 0.4, 0.03, 0.22], [-0.05, 0.34, 0.03, 0.2], [0.06, 0.26, 0.24, 0.03]]) p.box('#5a4e8a', x, y, z, w, h, 0.02); p.ball('#e02a2a', 0.1, 0.4, z, 0.045, 0.045, 0.02); })],
  treasure_map: [scroll('#e8c888', (p, z) => { for (const i of range(4)) p.ball('#8a5a2c', -0.22 + i * 0.09, 0.27 + i * 0.05, z, 0.025, 0.025, 0.012); for (const s of [-1, 1]) p.box('#e02a2a', 0.16, 0.52, z, 0.18, 0.04, 0.02, [0, 0, s * 0.78]); })],
  wool: [(k) => { const p = k.part('a').ball('#f05a88', 0, 0.32, 0, 0.32); for (const i of range(6)) p.ring(i % 2 ? '#d83a6c' : '#ff80a8', 0, 0.32, 0, 0.312, 0.022, [i * 0.52, i * 0.9, 0]); p.tube('#d83a6c', [[0.24, 0.12, 0.1], [0.38, 0.04, 0.16], [0.46, 0.04, 0.05]], 0.025); }],
  wood: [(k) => { const p = k.part('a'); for (const [y, z, a] of [[0.13, 0.14, 0.05], [0.13, -0.14, -0.06], [0.36, 0, 0.1]]) p.cyl('#9a6432', 0, y, z, 0.13, 0.13, 0.74, [0, a, PI / 2]).cyl('#e8c088', 0, y, z, 0.105, 0.105, 0.76, [0, a, PI / 2]); }],
  firewood: [(k) => { log(k.part('a'), 0.19, 0.76, 0.19); k.parts[0].tube('#7a4a22', [[0.12, 0.34, 0], [0.2, 0.48, 0.03]], 0.045, 0.035).ball('#5ab04a', 0.23, 0.53, 0.03, 0.08, 0.05, 0.06); }],
  choco: [(k) => { const p = k.part('a').cyl('#f4f6fc', 0, 0.25, 0, 0.27, 0.21, 0.42).ring('#ffffff', 0, 0.46, 0, 0.26, 0.03, upright).cyl('#6a3a1c', 0, 0.455, 0, 0.235, 0.235, 0.02).ring('#f4f6fc', 0.3, 0.26, 0, 0.11, 0.035); for (const s of [-1, 1]) p.ball('#ffffff', s * 0.08, 0.48, s * 0.05, 0.07, 0.05, 0.06); }],
  egg: [(k) => { const p = k.part('a').ball('#fbf6ea', 0, 0.3, 0, 0.24, 0.31, 0.24); for (const [x, y, z] of [[0.1, 0.22, 0.2], [-0.12, 0.32, 0.18], [0.04, 0.42, 0.18], [0.18, 0.36, 0.1]]) p.ball('#d8c098', x, y, z, 0.035, 0.03, 0.03); }],
  honey: [(k) => k.part('a').cyl('#ffb42a', 0, 0.27, 0, 0.26, 0.25, 0.5).cyl('#fff4d8', 0, 0.57, 0, 0.27, 0.27, 0.12).box('#c87a1c', 0, 0.27, 0.24, 0.32, 0.18, 0.06, undefined, 0.3).ball('#fff0b0', -0.14, 0.42, 0.21, 0.035, 0.08, 0.02)],
  letter: [(k) => { const p = k.part('a').box('#fbf4e2', 0, 0.36, 0, 0.72, 0.48, 0.05, undefined, 0.2); for (const s of [-1, 1]) p.box('#c8b890', s * 0.17, 0.45, 0.028, 0.42, 0.025, 0.015, [0, 0, s * 0.6]); heart(p, '#e02a3a', 0.33, 0.085, 0.5); p.ball('#e02a3a', 0, 0.33, 0.03, 0.08, 0.07, 0.03); }],
  bread: [(k) => { const p = k.part('a').ball('#c87e34', 0, 0.2, 0, 0.42, 0.2, 0.2); for (const x of [-0.2, 0, 0.2]) p.ball('#f4cc88', x, 0.35, 0.06, 0.045, 0.045, 0.12, [0.3, 0.4, 0]); }],
  pearl: [(k) => k.part('a').ball('#f0ecfa', 0, 0.32, 0, 0.24).ball('#ffffff', -0.08, 0.42, 0.18, 0.06, 0.05, 0.04, undefined, true).ball('#ffc8e8', 0.1, 0.22, 0.17, 0.07, 0.05, 0.05)],
  bubble: [(k) => k.part('a').ball('#a8e4ff', 0, 0.45, 0, 0.32).ball('#ffffff', -0.12, 0.57, 0.22, 0.08, 0.06, 0.04, undefined, true).ball('#a8e4ff', 0.3, 0.17, 0.05, 0.11).ball('#a8e4ff', -0.28, 0.12, 0, 0.07).ring('#e6faff', 0, 0.45, 0, 0.33, 0.022, [-0.85, 0, 0], true), { glass: true }], // le bord clair se voit sur le fond de la mer
  hourglass: [(k) => { const p = k.part('a'); for (const y of [0.05, 0.79]) p.cyl(WOOD, 0, y, 0, 0.28, 0.28, 0.09); for (const i of range(4)) p.cyl('#a86ae0', cos(i * 1.57 + 0.78) * 0.24, 0.42, sin(i * 1.57 + 0.78) * 0.24, 0.025, 0.025, 0.68); p.cyl('#d8f0ff', 0, 0.6, 0, 0.18, 0.04, 0.3).cyl('#d8f0ff', 0, 0.25, 0, 0.04, 0.18, 0.3).cyl('#ffc83a', 0, 0.6, 0, 0.19, 0.05, 0.13).cyl('#ffc83a', 0, 0.16, 0, 0.1, 0.19, 0.12); }],
  gourd_empty: [gourd(false)],
  gourd_full: [gourd(true)],
  spyglass: [(k) => { const p = k.part('a'); const at = (t) => [-0.27 + t * 0.6, 0.16 + t * 0.6, 0]; const r = [0, 0, -PI / 4]; p.cyl(WOOD, ...at(0.12), 0.11, 0.13, 0.34, r).cyl('#e0a040', ...at(0.48), 0.095, 0.095, 0.3, r).cyl('#c08030', ...at(0.8), 0.13, 0.1, 0.24, r).cyl('#8adcff', ...at(0.965), 0.11, 0.11, 0.03, r).cyl(GOLD, ...at(0.3), 0.135, 0.135, 0.05, r).cyl(GOLD, ...at(0.63), 0.12, 0.12, 0.05, r); }],
  diving_suit: [(k) => k.part('a').box('#2a7090', 0, 0.21, 0, 0.56, 0.42, 0.36, undefined, 0.4).ball('#f0a040', 0, 0.6, 0, 0.27, 0.27, 0.25).cyl('#7adcff', 0, 0.61, 0.2, 0.16, 0.16, 0.12, upright).ring(GOLD, 0, 0.61, 0.26, 0.16, 0.035).ring('#c87a28', 0, 0.41, 0, 0.23, 0.05, upright).box('#1c5068', -0.31, 0.24, 0, 0.12, 0.34, 0.2).box('#1c5068', 0.31, 0.24, 0, 0.12, 0.34, 0.2)],
  // outils et armure
  fire_staff: [(k) => k.part('a').tube(WOOD, [[-0.3, 0.06, 0], [0, 0.34, 0], [0.22, 0.56, 0]], 0.05, 0.045).ring(GOLD, 0.24, 0.58, 0, 0.08, 0.03, [PI / 2, PI / 4, 0]).ball('#ff6a1a', 0.3, 0.7, 0, 0.15, 0.18, 0.15, undefined, true).ball('#ffd84a', 0.3, 0.69, 0.06, 0.09, 0.12, 0.1, undefined, true).cyl('#ff8a2a', 0.31, 0.89, 0, 0.004, 0.08, 0.18, undefined, true)],
  bow: [(k) => k.part('a').tube('#a8642c', [[0.02, 0.02, 0], [-0.2, 0.2, 0], [-0.24, 0.42, 0], [-0.2, 0.64, 0], [0.02, 0.82, 0]], 0.045, 0.045).cyl('#f8f0d8', 0.03, 0.42, 0, 0.013, 0.013, 0.78).cyl('#c89a5e', 0.06, 0.42, 0, 0.022, 0.022, 0.66, [0, 0, PI / 2]).cyl(STEEL, 0.44, 0.42, 0, 0.004, 0.07, 0.14, [0, 0, -PI / 2])],
  shovel: [(k) => { const p = k.part('a').tube('#a8703a', [[-0.3, 0.08, 0], [0.12, 0.5, 0]], 0.045, 0.045).ball('#7a4a22', -0.31, 0.07, 0, 0.09, 0.06, 0.06, [0, 0, -0.8]); p.ball(STEEL, 0.24, 0.63, 0, 0.23, 0.17, 0.05, [0, 0, PI / 4]).ball('#eef2fa', 0.26, 0.66, 0.03, 0.13, 0.09, 0.03, [0, 0, PI / 4]); }],
  trident: [(k) => { const p = k.part('a').cyl('#c89a2a', 0, 0.35, 0, 0.04, 0.045, 0.7).tube(GOLD, [[-0.24, 0.92, 0], [-0.23, 0.72, 0], [0, 0.65, 0], [0.23, 0.72, 0], [0.24, 0.92, 0]], 0.045, 0.045).cyl(GOLD, 0, 0.8, 0, 0.045, 0.045, 0.3); for (const x of [-0.24, 0, 0.24]) p.cyl('#fff0a0', x, 1.0, 0, 0.004, 0.065, 0.15); }],
  iris_armor: [(k) => armor(k.part('a'))],
  iris_plate: [(k) => armor(k.part('a'))],
  iris_helmet: [(k) => k.part('a').ball('#d8dcea', 0, 0.42, 0, 0.31, 0.33, 0.31).box('#3a3448', 0, 0.35, 0.27, 0.36, 0.1, 0.1).box('#3a3448', 0, 0.2, 0.26, 0.1, 0.26, 0.1).cyl('#b0b4c8', 0, 0.11, 0, 0.29, 0.31, 0.12).tube('#f0405a', [[0, 0.7, 0.14], [0, 0.88, -0.02], [0, 0.74, -0.3], [0, 0.5, -0.4]], 0.08, 0.05)],
  iris_shield: [(k) => { const p = k.part('a').ball('#d8dcea', 0, 0.44, 0, 0.38, 0.42, 0.08).ball('#8a5ae8', -0.11, 0.47, 0.035, 0.2, 0.3, 0.06).ball('#4a9aff', 0.11, 0.47, 0.035, 0.2, 0.3, 0.06); p.ball(GOLD, 0, 0.47, 0.09, 0.085, 0.085, 0.05); }],
  // à ouvrir, à pousser, à frapper
  chest: [chest(false)],
  chest_open: [chest(true)],
  lever_off: [lever(false)],
  lever_on: [lever(true)],
  plate: [plate(0.09)],
  plate_down: [plate(0.03)],
  gate: [bars('#e0c070', { cross: WOOD, tip: true })],
  cage_gate: [bars('#a8a4b8', { cross: '#6a667a' })],
  lava_gate: [bars('#ff7a2a', { cross: '#4a3a40', n: 4, r: 0.07, glow: true })],
  coral_gate: [(k) => { const p = k.part('a'); for (const i of range(5)) { const x = -0.4 + i * 0.2; p.tube(i % 2 ? '#ff9ab0' : '#ff6a88', [[x, 0, 0], [x + 0.05, 0.35, 0.05], [x - 0.04, 0.7, -0.03], [x + 0.02, 1, 0.02]], 0.09, 0.06); } p.tube('#e04a70', [[-0.48, 0.5, 0.06], [0, 0.58, 0.1], [0.48, 0.5, 0.06]], 0.06, 0.06); }],
  bramble: [(k) => { const p = k.part('a'); for (const i of range(4)) { const x = -0.38 + i * 0.25; p.tube(i % 2 ? '#4a2a4e' : '#38203c', [[x, 0, 0], [x + 0.13, 0.35, 0.12], [x - 0.1, 0.68, -0.08], [x + 0.08, 1, 0.04]], 0.075, 0.05); } for (const y of [0.28, 0.7]) p.tube('#5a3460', [[-0.5, y, 0], [-0.15, y + 0.12, 0.14], [0.2, y - 0.08, -0.02], [0.5, y + 0.06, 0.08]], 0.065, 0.055); for (const i of range(14)) p.cyl('#e8dccc', -0.42 + (i * 0.37) % 0.86, 0.15 + (i * 0.29) % 0.8, 0.14, 0.004, 0.035, 0.14, [1.1, 0, (i % 3 - 1) * 0.8]); }],
  locked: [(k) => { const p = k.part('a').box('#a8683a', 0, 0.48, 0, 0.98, 0.96, 0.3, undefined, 0.08); for (const x of [-0.32, 0, 0.32]) p.box('#8a5228', x, 0.48, 0.15, 0.03, 0.94, 0.02); for (const y of [0.14, 0.82]) p.box(IRON, 0, y, 0, 1, 0.09, 0.34, undefined, 0.2); p.box(GOLD, 0, 0.5, 0.17, 0.3, 0.32, 0.08).cyl('#1e120a', 0, 0.55, 0.215, 0.05, 0.05, 0.02, upright).box('#1e120a', 0, 0.45, 0.215, 0.04, 0.12, 0.02); }],
  clockgate: [(k) => { const p = k.part('a'); for (const i of range(6)) p.box(i % 2 ? '#4a4258' : '#d0b468', -0.42 + i * 0.168, 0.48, 0, 0.168, 0.96, 0.3, undefined, 0.05); p.cyl('#7a5a2c', 0, 0.55, 0.13, 0.36, 0.36, 0.1, upright).cyl('#fff6e0', 0, 0.55, 0.15, 0.31, 0.31, 0.1, upright).box('#2a2030', 0, 0.63, 0.21, 0.04, 0.18, 0.02).box('#2a2030', 0.06, 0.55, 0.21, 0.14, 0.04, 0.02); for (const i of range(4)) p.ball('#7a5a2c', sin(i * 1.571) * 0.25, 0.55 + cos(i * 1.571) * 0.25, 0.2, 0.025); }],
  block: [cube('#a8a498', '#c4c0b2', (p) => p.box('#8e8a7e', 0, 0.47, 0.46, 0.36, 0.36, 0.05, undefined, 0.3))],
  block_red: [cube('#e03a3a', '#ff6a62')],
  block_blue: [cube('#2f6ae0', '#5a94ff')],
  block_red_down: [frameDown('#e03a3a')],
  block_blue_down: [frameDown('#2f6ae0')],
  ice_block: [cube('#8cd4f4', '#c4ecff', (p) => p.box('#f4fcff', -0.22, 0.62, 0.47, 0.09, 0.26, 0.03, undefined, 0.4))],
  icewall: [cube('#9adcf8', '#c4ecff', (p) => { for (const [x, y, a, h] of [[0, 0.35, 0.1, 0.36], [0.12, 0.62, -0.7, 0.32], [-0.1, 0.64, 0.6, 0.28]]) p.box('#3a86b8', x, y, 0.475, 0.035, h, 0.02, [0, 0, a]); })],
  trap_down: [trap(0)], trap_right: [trap(PI / 2)], trap_up: [trap(PI)], trap_left: [trap(-PI / 2)],
  log: [(k) => { log(k.part('a'), 0.42, 0.94, 0.42); for (const i of range(5)) k.parts[0].box('#7a4a22', -0.3 + i * 0.15, 0.42 + 0.41 * cos(i * 0.5 - 0.3), 0.41 * sin(i * 0.5 - 0.3) + 0.02, 0.2, 0.02, 0.03); }],
  target: [target(false)],
  target_hit: [target(true)],
  shell: [shell('#f0a0c0', false)],
  shell_hit: [shell('#ffc83a', true)],
  seal: [seal(false)],
  seal_hit: [seal(true)],
  drum: [drum(false)],
  drum_hit: [drum(true)],
  post: [(k) => k.part('a').cyl(WOOD, 0, 0.35, 0, 0.055, 0.08, 0.7).ring('#e02a2a', 0, 0.55, 0, 0.09, 0.035, upright).box('#3a2a20', 0, 0.74, 0, 0.32, 0.06, 0.32).box('#ffe27a', 0, 0.87, 0, 0.22, 0.2, 0.22, undefined, 0.25, true).cyl('#3a2a20', 0, 1.01, 0, 0.03, 0.15, 0.1)],
  // l'anneau du grappin : un poteau de pierre, un crochet, un gros anneau d'or ('lit' : à portée)
  anneau: [ringPost(false)],
  anneau_lit: [ringPost(true)],
  grappin_0: [(k) => { const p = k.part('a').cyl(STEEL, 0, 0.5, 0, 0.035, 0.035, 0.3, upright).ring(GOLD, 0, 0.5, -0.17, 0.06, 0.022); for (const i of range(3)) { const a = i * PI * 2 / 3, x = sin(a), y = cos(a); p.tube(STEEL, [[0, 0.5, 0.14], [x * 0.1, 0.5 + y * 0.1, 0.17], [x * 0.19, 0.5 + y * 0.19, 0.08], [x * 0.2, 0.5 + y * 0.2, -0.03]], 0.032, 0.012); } }, { aim: true }],
  tonneau: [(k) => { const p = k.part('a'), c = '#a8702f'; p.lathe(c, [[0.001, 0.02], [0.31, 0.02], [0.37, 0.25], [0.39, 0.48], [0.37, 0.7], [0.31, 0.94], [0.001, 0.94]]); for (const [y, r] of [[0.14, 0.352], [0.33, 0.389], [0.68, 0.385], [0.84, 0.352]]) p.cyl('#5c5a6a', 0, y, 0, r, r, 0.05); p.cyl(tint(c, 0.2), 0, 0.95, 0, 0.28, 0.28, 0.02); p.box('#140c06', 0, 0.56, 0.35, 0.42, 0.14, 0.12, undefined, 0.3); for (const s of [-1, 1]) p.ball('#ffffff', s * 0.09, 0.56, 0.405, 0.05, 0.055, 0.03).ball('#20160f', s * 0.09, 0.555, 0.432, 0.024, 0.032, 0.014); for (const s of [-1, 1]) p.ball('#5a3418', s * 0.14, 0.03, 0.1, 0.1, 0.06, 0.15); }],
  book: [(k) => { const p = k.part('a').cyl(WOOD, 0, 0.22, 0, 0.08, 0.16, 0.44).box(WOOD, 0, 0.46, 0, 0.6, 0.05, 0.4, [0.5, 0, 0]); for (const s of [-1, 1]) { p.box('#fbf4e2', s * 0.17, 0.54, 0.02, 0.34, 0.06, 0.4, [0.5, 0, s * 0.14], 0.25); for (const i of range(3)) p.box('#8a7a68', s * 0.17, 0.625 - i * 0.05, -0.07 + i * 0.09, 0.2, 0.012, 0.02, [0.5, 0, s * 0.14]); } }],
  bomb_0: [bomb(false)],
  bomb_1: [bomb(true)],
  sign: [(k) => { const p = k.part('a').cyl('#6a4020', 0, 0.3, -0.02, 0.06, 0.075, 0.6).box('#a8682e', 0, 0.68, 0.03, 0.86, 0.44, 0.1, [-0.35, 0, 0], 0.2).box('#c88a48', 0, 0.68, 0.06, 0.74, 0.33, 0.08, [-0.35, 0, 0], 0.2); for (const [y, w] of [[0.1, 0.52], [0, 0.56], [-0.1, 0.36]]) p.box('#5a3418', (w - 0.56) / 2, 0.68 + y * 0.94, 0.105 - y * 0.34, w, 0.035, 0.02, [-0.35, 0, 0]); for (const x of [-0.38, 0.38]) p.ball(IRON, x, 0.68, 0.1, 0.025); }],
  well: [(k) => { const p = k.part('a').cyl('#a8947c', 0, 0.2, 0, 0.44, 0.47, 0.4).ring('#d0bea0', 0, 0.41, 0, 0.4, 0.07, upright).cyl('#3a90e0', 0, 0.38, 0, 0.36, 0.36, 0.04); for (const x of [-0.42, 0.42]) p.cyl('#7a4a22', x, 0.72, -0.05, 0.04, 0.045, 0.7); for (const s of [-1, 1]) p.box(s < 0 ? '#a84a2c' : '#c8603a', 0, 1.1, -0.05 + s * 0.13, 1.02, 0.05, 0.34, [s * 0.65, 0, 0], 0.2); for (const i of range(8)) p.box('#8a765e', sin(i * 0.785) * 0.45, 0.14 + (i % 2) * 0.13, cos(i * 0.785) * 0.45, 0.17, 0.09, 0.05, [0, i * 0.785, 0], 0.3); }],
  lightdoor: [(k) => { const p = k.part('a'); p.lite = true; const arch = (r, d, z, c) => p.box(c, 0, 0.6, z, r * 2, 1.2, d, undefined, 0.02, true).cyl(c, 0, 1.2, z, r, r, d, upright, true); arch(0.5, 0.06, -0.04, '#ffb84a'); arch(0.42, 0.06, 0, '#ffe066'); arch(0.32, 0.06, 0.03, '#fff4b0'); arch(0.2, 0.06, 0.06, '#ffffff'); for (const s of [-1, 1]) for (const i of range(4)) p.box(i % 2 ? '#d8b060' : '#f0d088', s * 0.6, 0.15 + i * 0.3, 0, 0.2, 0.29, 0.3, undefined, 0.15); for (const i of range(7)) { const a = (i - 3) * 0.45; p.box(i % 2 ? '#d8b060' : i === 3 ? '#fff4b0' : '#f0d088', sin(a) * 0.6, 1.2 + cos(a) * 0.6, 0, 0.27, 0.2, 0.3, [0, 0, -a], 0.15); } }],
  geyser: [vent(false)],
  geyser_warn: [vent(true)],
  // ce qui vole : pointe vers +z, à mi-hauteur
  arrow: [(k) => k.part('a').cyl('#a8703a', 0, 0.45, 0, 0.028, 0.028, 0.6, upright).cyl(STEEL, 0, 0.45, 0.37, 0.004, 0.075, 0.17, upright).box('#e02a2a', 0, 0.45, -0.26, 0.17, 0.02, 0.16).box('#e02a2a', 0, 0.45, -0.26, 0.02, 0.17, 0.16), { aim: true }],
  knife: [(k) => k.part('a').cyl('#5a3a20', 0, 0.45, -0.17, 0.035, 0.035, 0.16, upright).box(GOLD, 0, 0.45, -0.08, 0.17, 0.04, 0.04).box(STEEL, 0, 0.45, 0.07, 0.08, 0.025, 0.28).cyl(STEEL, 0, 0.45, 0.26, 0.004, 0.04, 0.1, upright), { aim: true }],
  thorn: [(k) => k.part('a').cyl('#5a3468', 0, 0.45, 0.1, 0.004, 0.09, 0.3, upright).cyl('#3a1c44', 0, 0.45, -0.12, 0.09, 0.02, 0.16, upright), { aim: true }],
  trident_fly: [(k) => { const p = k.part('a').cyl('#c89a2a', 0, 0.45, -0.12, 0.035, 0.04, 0.62, upright).tube(GOLD, [[-0.2, 0.45, 0.42], [-0.19, 0.45, 0.24], [0, 0.45, 0.18], [0.19, 0.45, 0.24], [0.2, 0.45, 0.42]], 0.04, 0.04).cyl(GOLD, 0, 0.45, 0.3, 0.04, 0.04, 0.26, upright); for (const x of [-0.2, 0, 0.2]) p.cyl('#fff0a0', x, 0.45, 0.49, 0.004, 0.06, 0.13, upright); }, { aim: true }],
  iris: [(k) => { const p = k.part('a'); RAINBOW.forEach((c, i) => p.ball(c, (i - 2.5) * 0.07, 0.45, -abs(i - 2.5) * 0.06, 0.05, 0.05, 0.32, undefined, true)); p.ball('#ffffff', 0, 0.45, 0.2, 0.12, 0.09, 0.12, undefined, true); }, { aim: true }],
  boomerang: [(k) => boomerang(k.part('a')), { spin: true }],
};
['givre', 'seve', 'aurore', 'temps', 'soleil', 'marees'].forEach((n, i) => { OBJECTS[`stone_${n}`] = stone(['#18c4ea', '#12b04a', '#f4b800', '#8a30e0', '#f46a08', '#1a58f0'][i]); });

Object.assign(OBJECTS, HIDDEN_MODELS, SYLVE_OBJECTS);

// ce qui est plat ou qui a un pied se couche un peu vers l'arrière : on le voit mieux d'en haut
for (const n of ['royal_map', 'maze_map', 'treasure_map', 'letter', 'iris_shield', 'mushroom', 'nails', 'bow', 'ribbon', 'honey', 'egg']) OBJECTS[n][1] = { lean: 0.4 };

function armor(p) {
  p.ball('#d8dcea', 0, 0.4, 0, 0.31, 0.36, 0.2).cyl('#b0b4c8', 0, 0.1, 0, 0.25, 0.28, 0.14).ring('#b0b4c8', 0, 0.71, 0, 0.13, 0.04, upright);
  for (const s of [-1, 1]) p.ball('#c4c8da', s * 0.33, 0.58, 0, 0.16, 0.13, 0.17);
  RAINBOW.slice(0, 5).forEach((c, i) => p.box(c, 0, 0.53 - i * 0.065, 0.19, 0.3, 0.055, 0.05, undefined, 0.3));
  return p;
}

for (const [name, [build, opt]] of Object.entries(OBJECTS)) MODELS[name] = [build, still, { obj: true, ...opt }];

/** Le modèle d'une image d'objet, quand il n'a pas exactement son nom (mêmes objets, tournés autrement). */
export const objectOf = (frame) => (/^arrow_/.test(frame) ? 'arrow' : /^trident_/.test(frame) ? 'trident_fly' : MODELS[frame]?.[2]?.obj ? frame : null);
export const OBJECT_NAMES = Object.keys(OBJECTS);
