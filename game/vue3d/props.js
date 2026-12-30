// Le mobilier des mondes en volume : maisons, clôtures, lanternes, fleurs, rochers, coquillages…
// Une fonction par objet (noms et tailles : game/art/decor.js). Unité : la case ; x = 0 au milieu, z = 0 au bas de l'objet
// (devant), y = 0 au sol. Les images 2D (game/img/decor/) sont des photos de ces mêmes modèles.
import { FURNITURE } from './furniture.js';
import { Kit, tint } from './kit.js';

const { sin, cos, PI } = Math;
const WOOD = '#8a5a34';
const PALE = '#b98d5e';
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ------------------------------------------------------------------ morceaux communs
const petals = (p, x, z, c, s = 1, h = 0.2) => {
  p.cyl('#3f9a34', x, h / 2, z, 0.014, 0.014, h);
  for (const i of range(5)) p.ball(c, x + sin(i * 1.257) * 0.055 * s, h, z + cos(i * 1.257) * 0.055 * s, 0.042 * s, 0.025, 0.042 * s);
  p.ball('#ffe27a', x, h + 0.02, z, 0.032 * s);
};
const bed = (p, colors, n = 7) => { for (const i of range(n)) petals(p, sin(i * 2.4) * (0.12 + i * 0.045), -0.5 + cos(i * 2.4) * (0.1 + i * 0.04), colors[i % colors.length], 1.15, 0.14 + (i % 3) * 0.05); };
const blades = (p, color, n = 7, h = 0.3) => { for (const i of range(n)) { const a = i * 2.4; const k = h * (0.7 + (i % 3) * 0.2); p.cyl(tint(color, (i % 3) * 0.09 - 0.06), cos(a) * 0.14, k / 2, -0.5 + sin(a) * 0.12, 0.003, 0.032, k, [sin(a) * 0.35, 0, -cos(a) * 0.35]); } };
const stones = (p, color, list = [[-0.18, -0.4, 0.11], [0.12, -0.55, 0.15], [0.2, -0.32, 0.08]]) => { for (const [x, z, r] of list) p.ball(tint(color, r), x, r * 0.45, z, r, r * 0.7, r * 0.85); };
const cap = (p, x, z, s, c, dots = '#ffffff', glow = false) => {
  p.cyl('#f4ead6', x, 0.14 * s, z, 0.05 * s, 0.075 * s, 0.28 * s);
  p.ball(c, x, 0.29 * s, z, 0.19 * s, 0.14 * s, 0.19 * s, undefined, glow);
  if (dots) for (const a of [0.4, 2.2, 4.4]) p.ball(dots, x + cos(a) * 0.1 * s, 0.38 * s, z + sin(a) * 0.1 * s, 0.032 * s, 0.02 * s, 0.032 * s);
};
const crystal = (p, x, z, h, r, c, lean = 0) => p.cyl(c, x, h * 0.42, z, r * 0.8, r, h * 0.84, [0, 0, lean]).cyl(tint(c, 0.35), x - sin(lean) * h * 0.55, h * 0.42 + cos(lean) * h * 0.55, z, 0.005, r * 0.8, h * 0.28, [0, 0, lean]);
const plank = (p, x, y, z, w, h, d, c = PALE) => p.box(c, x, y, z, w, h, d, undefined, 0.15);
const barrel = (p, x, z, s = 1, c = '#a0692f') => p.cyl(c, x, 0.32 * s, z, 0.23 * s, 0.23 * s, 0.6 * s).ball(c, x, 0.32 * s, z, 0.27 * s, 0.27 * s, 0.27 * s).cyl('#5a5a6a', x, 0.16 * s, z, 0.255 * s, 0.25 * s, 0.05 * s).cyl('#5a5a6a', x, 0.48 * s, z, 0.25 * s, 0.255 * s, 0.05 * s).cyl(tint(c, 0.2), x, 0.63 * s, z, 0.2 * s, 0.2 * s, 0.02);
const crate = (p, x, y, z, s = 0.5, c = '#c08a4a') => p.box(c, x, y + s / 2, z, s, s, s, undefined, 0.06).box(tint(c, -0.25), x, y + s * 0.92, z, s * 1.05, s * 0.13, s * 1.05, undefined, 0.1).box(tint(c, -0.25), x, y + s * 0.08, z, s * 1.05, s * 0.13, s * 1.05, undefined, 0.1).box(tint(c, -0.2), x, y + s / 2, z + s * 0.5, s * 0.12, s * 1.1, 0.03, [0, 0, 0.75]);

/** Maison : w × d cases, sa façade vers le sud. Toit de tuiles à deux pentes, porte, fenêtres fleuries. */
function house(p, w, d, { wall = '#fbeed2', roof = '#e2574c', door = 0.2, h = 1.65, snow = false } = {}) {
  const z = -d / 2;
  const front = z + d / 2 - 0.12;
  const W = w - 0.3;
  p.box(wall, 0, h / 2, z, W, h, d - 0.25, undefined, 0.05).box(PALE, 0, 0.08, z, W + 0.08, 0.16, d - 0.17, undefined, 0.2);
  for (const s of [-1, 1]) p.box(WOOD, s * (W / 2 - 0.04), h / 2, front, 0.12, h, 0.08);
  p.box(WOOD, 0, h - 0.06, front, W, 0.1, 0.08);
  const rows = 6;
  const rise = 0.4 + d * 0.17;
  for (const s of [1, -1]) for (const i of range(rows)) {
    const t = i / rows;
    p.box(tint(roof, (i % 2) * 0.07 - 0.03), 0, h + 0.05 + t * rise, z + s * (d / 2 + 0.08) * (1 - t), w + 0.12 - i * 0.02, 0.16, (d / 2 + 0.25) / rows + 0.14, [s * Math.atan2(rise, d / 2), 0, 0]);
  }
  p.box(tint(roof, -0.22), 0, h + rise + 0.05, z, w + 0.14, 0.14, 0.18);
  // pignons
  for (const s of [-1, 1]) for (const i of range(5)) p.box(wall, s * (W / 2 - 0.05), h + (i + 0.4) * rise * 0.18, z, 0.09, rise * 0.2, (d - 0.3) * (1 - i * 0.19));
  if (snow) p.box('#ffffff', 0, h + rise + 0.13, z, w + 0.1, 0.12, 0.6);
  const x = w * door;
  p.box(WOOD, x, 0.48, front + 0.04, 0.56, 0.94, 0.06).box('#6a4024', x, 0.46, front + 0.06, 0.44, 0.84, 0.05).ball('#ffd35a', x + 0.13, 0.4, front + 0.1, 0.035).box('#c9b8a0', x, 0.03, front + 0.16, 0.6, 0.07, 0.24);
  for (const q of w > 3 ? [-w * 0.32, -w * 0.06] : [-w * 0.24]) {
    p.box(WOOD, q, 0.8, front + 0.04, 0.6, 0.56, 0.05).box('#ffe6a0', q, 0.8, front + 0.07, 0.5, 0.46, 0.03, undefined, 0.1, true).box('#ffffff', q, 0.8, front + 0.09, 0.04, 0.46, 0.02).box('#ffffff', q, 0.8, front + 0.09, 0.5, 0.04, 0.02).box('#a86a3a', q, 0.48, front + 0.13, 0.62, 0.1, 0.16);
    for (const i of range(5)) p.ball(['#ff6b8a', '#ffd35a', '#ffffff'][i % 3], q - 0.24 + i * 0.12, 0.58, front + 0.14, 0.065);
  }
  p.box('#c9b8a0', -w * 0.3, h + rise * 0.8, z - 0.2, 0.28, 0.75, 0.28).box('#a89880', -w * 0.3, h + rise * 0.8 + 0.38, z - 0.2, 0.34, 0.08, 0.34);
}

/** Arbre-maison des elfes : `c` = son feuillage, `w` = sa largeur (cases). */
const treeHouse = (leaf, bark, w) => (p) => {
  const z = -1.45, r = w * 0.27, top = w > 4 ? 3.4 : 2.5;
  p.lathe(bark, [[r * 1.6, -0.06], [r * 1.22, 0.2], [r, 0.7], [r * 0.84, top * 0.7], [r * 0.95, top]], z, 1, 0.9);
  for (const i of range(8)) { const a = i * 0.785 + 0.4; p.tube(tint(bark, i % 2 ? -0.12 : 0.06), [[sin(a) * r * 0.8, 0.8, z + cos(a) * r * 0.75], [sin(a) * r * 1.25, 0.25, z + cos(a) * r * 1.15], [sin(a) * r * 1.75, -0.02, z + cos(a) * r * 1.5]], r * 0.26, r * 0.1); }
  for (const s of [-1, 1]) p.tube(tint(bark, -0.05), [[0, top * 0.75, z], [s * w * 0.2, top * 0.95, z], [s * w * 0.36, top * 1.12, z]], r * 0.36, r * 0.16);
  // le feuillage : une grande couronne de bosses, plus claires en haut
  for (const i of range(19)) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 19), k = 1 - q * q; p.ball(tint(leaf, k * 0.28 - 0.1 + (i % 3) * 0.05), cos(a) * q * w * 0.42, top + 0.15 + k * 1.15 + (i % 2) * 0.16, z - 0.1 + sin(a) * q * 1.15, w * 0.15, w * 0.115, w * 0.14); }
  // porte ronde, marche, fenêtres allumées
  const f = z + r * 1.02;
  p.ball(tint(bark, -0.35), 0, 0.55, f, 0.42, 0.7, 0.16).ball('#b87a42', 0, 0.54, f + 0.07, 0.33, 0.6, 0.14).ball('#ffe066', 0.19, 0.54, f + 0.2, 0.045).box('#b8b0bc', 0, 0.03, f + 0.34, 0.8, 0.1, 0.34, undefined, 0.4);
  for (const [x, y, s] of w > 4 ? [[-0.72, 1.6, 1], [0.74, 1.85, 0.9], [0.02, 2.3, 1.1]] : [[-0.55, 1.35, 0.9], [0.56, 1.55, 0.8]]) { const d = z + Math.sqrt(Math.max(0.05, 1 - (x / r) ** 2)) * r * 0.8; p.ball(tint(bark, -0.35), x, y, d, 0.24 * s, 0.27 * s, 0.1).ball('#ffe09a', x, y, d + 0.05, 0.18 * s, 0.21 * s, 0.08, undefined, true).box(tint(bark, -0.35), x, y, d + 0.13, 0.03, 0.4 * s, 0.02).box(tint(bark, -0.35), x, y, d + 0.13, 0.34 * s, 0.03, 0.02); }
};
/** Tour du sorcier : ronde, un peu plus large en haut, toit pointu bleu. */
const wizardTower = (p) => {
  const z = -1.45;
  p.lathe('#a49aa8', [[1.42, -0.06], [1.3, 0.35], [1.12, 1.4], [0.98, 2.6], [1.0, 2.9], [1.24, 3.15], [1.26, 4.0]], z).lathe('#3f4f98', [[1.62, 3.92], [1.3, 4.3], [0.86, 5.0], [0.48, 5.75], [0.2, 6.35], [0.001, 6.8]], z);
  for (const y of [0.35, 1.2, 2.05, 2.8]) p.ring('#8c8294', 0, y, z, y < 1 ? 1.29 : y < 2 ? 1.15 : 1.02, 0.03, [PI / 2, 0, 0]);
  for (const y of [3.1, 4.05]) p.ring('#5a4030', 0, y, z, 1.27, 0.07, [PI / 2, 0, 0]);
  p.cyl('#e8c860', 0, 6.85, z, 0.02, 0.03, 0.5).ball('#ffe88a', 0, 7.12, z, 0.12, 0.12, 0.12, undefined, true);
  for (const [a, y, s] of [[-0.5, 1.9, 1], [0.55, 2.4, 0.85], [-0.55, 3.56, 1.1], [0.15, 3.56, 1.1], [0.85, 3.56, 1.1]]) { const r = (y > 3 ? 1.26 : 1.06), x = sin(a) * r, d = z + cos(a) * r; p.ball('#ffd98a', x, y, d, 0.2 * s, 0.22 * s, 0.05, [0, a, 0], true).ring('#5a4030', x, y, d + 0.01, 0.21 * s, 0.045, [0, a, 0]); }
  p.ball('#5a4030', 0.1, 0.6, z + 1.26, 0.44, 0.72, 0.12).ball('#8a5a34', 0.1, 0.58, z + 1.32, 0.35, 0.62, 0.12).ball('#e8c860', 0.31, 0.58, z + 1.44, 0.045).box('#b8aebc', 0.1, 0.03, z + 1.62, 1, 0.12, 0.4, undefined, 0.3);
  for (const i of range(14)) { const a = 0.95 + sin(i * 7.3) * 0.32, y = 0.15 + i * 0.17, r = 1.36 - y * 0.13; p.ball(tint('#4a8a4a', (i % 3) * 0.12 - 0.08), sin(a) * r, y, z + cos(a) * r, 0.19, 0.15, 0.09, [0, a, i]); }
};

/** La cabane de Mère Roselle : de guingois sur ses pieds tordus, un toit de chaume trop grand, des champignons partout. */
const WITCH = { wall: '#8a6a4a', wood: '#4e3a2a', roof: '#6a6a3a', moss: '#6a9a4a' };
export const witchHut = (p, thatch = (f) => f()) => {
  const z = -1.5, { wall, wood, roof, moss } = WITCH;
  for (const [x, d] of [[-1.25, 0.95], [1.25, 0.95], [-1.25, -0.8], [1.25, -0.8]]) p.tube(wood, [[x * 1.12, -0.08, z + d * 1.1], [x * 0.98, 0.25, z + d], [x * 1.04, 0.55, z + d * 0.95]], 0.15, 0.1);
  p.box(wood, 0, 0.42, z, 3.2, 0.12, 2.3, undefined, 0.3);
  // murs de planches, un peu penchés
  for (const i of range(11)) { const x = -1.35 + i * 0.27; p.box(tint(wall, (i % 3) * 0.08 - 0.08), x, 1.17, z + 0.98, 0.26, 1.48 + (i % 2) * 0.06, 0.1, [0, 0, 0.05 + sin(i * 3.1) * 0.02], 0.2); }
  for (const s of [-1, 1]) p.box(tint(wall, -0.12), s * 1.42, 1.17, z, 0.1, 1.48, 1.95, [0, 0, 0.05], 0.1);
  p.box(tint(wall, -0.2), 0, 1.17, z - 0.95, 2.85, 1.48, 0.1);
  // toit : des couches de chaume qui montent en pointe et penchent à droite
  thatch(() => { for (const i of range(9)) { const q = i / 8, w = (1 - q ** 0.8) * 2.15 + 0.12; for (const j of range(Math.max(5, 16 - i))) { const n = Math.max(5, 16 - i), a = (j / n) * 2 * PI + i; p.ball(tint(roof, ((i + j) % 4) * 0.07 - 0.1), q * q * 0.75 + sin(a) * w * 0.84, 1.98 + q * 1.9 + (j % 2) * 0.05, z + cos(a) * w * 0.6, 0.3 + (1 - q) * 0.14, 0.17, 0.28, [cos(a) * 0.5, 0, -sin(a) * 0.5]); } } }, 1);
  p.tube(wood, [[0.72, 3.7, z], [0.95, 4.15, z], [1.3, 4.25, z + 0.05]], 0.12, 0.04).ball('#b8f06a', 1.32, 4.06, z + 0.06, 0.12, 0.15, 0.12, undefined, true);
  p.ball(moss, -0.75, 2.62, z + 0.72, 0.4, 0.14, 0.28, [0.6, 0, 0.4]).ball(moss, 0.9, 2.34, z + 1.02, 0.36, 0.12, 0.24, [0.7, 0, -0.3]);
  for (const [x, y, d, s, c] of [[-1.3, 2.4, 0.86, 1.1, '#d8503a'], [-1.02, 2.3, 1.08, 0.7, '#e88a3a'], [1.36, 2.34, 0.84, 0.9, '#d8503a'], [0.42, 3.1, 0.62, 0.8, '#e88a3a']]) { p.cyl('#f4ead6', x, y + 0.08 * s, z + d, 0.05 * s, 0.07 * s, 0.2 * s).ball(c, x, y + 0.2 * s, z + d, 0.17 * s, 0.11 * s, 0.17 * s); for (const a of [0.4, 2.4, 4.4]) p.ball('#fff4e0', x + cos(a) * 0.09 * s, y + 0.29 * s, z + d + sin(a) * 0.09 * s, 0.026 * s); }
  // porte ronde, marches, deux fenêtres, une cheminée
  const f = z + 1.05;
  p.ball(wood, 0.35, 0.98, f, 0.42, 0.62, 0.08).ball('#7a4a6a', 0.35, 0.96, f + 0.05, 0.34, 0.54, 0.07).ball('#e8c860', 0.56, 0.95, f + 0.13, 0.04).ball('#ffe08a', 0.35, 1.2, f + 0.11, 0.09, 0.09, 0.03, undefined, true);
  for (const i of range(3)) p.box(tint(wood, 0.12 + i * 0.05), 0.35, 0.36 - i * 0.14, f + 0.16 + i * 0.17, 0.85, 0.07, 0.22, undefined, 0.3);
  for (const [x, y, s] of [[-0.75, 1.2, 1.05]]) p.ball(wood, x, y, f, 0.3 * s, 0.32 * s, 0.07).ball('#d8f08a', x, y, f + 0.04, 0.23 * s, 0.25 * s, 0.05, undefined, true).box(wood, x, y, f + 0.1, 0.035, 0.5 * s, 0.02).box(wood, x, y, f + 0.1, 0.46 * s, 0.035, 0.02);
  p.cyl('#7e7886', -0.85, 3.15, z - 0.35, 0.15, 0.2, 1.1, [0, 0, 0.12]).cyl('#5e5866', -0.92, 3.7, z - 0.35, 0.21, 0.19, 0.12, [0, 0, 0.12]);
  // fioles pendues au bord du toit
  for (const [x, c] of [[-1.5, '#ff8ad8'], [-1.2, '#8ad8ff'], [1.05, '#ffd35a'], [1.35, '#b8f06a']]) p.cyl('#c8b890', x, 1.72, f + 0.26, 0.008, 0.008, 0.24).ball(c, x, 1.52, f + 0.26, 0.075, 0.09, 0.075, undefined, true).cyl('#a87a4a', x, 1.62, f + 0.26, 0.03, 0.035, 0.05);
};
/** Un vieux saule tordu, presque sans feuilles, d'où pendent des mousses. */
export const crookedWillow = (p, leaf = (f) => f()) => {
  p.tube('#6a5848', [[0, -0.06, -0.5], [-0.12, 0.5, -0.5], [0.06, 1.05, -0.52], [-0.06, 1.55, -0.5]], 0.2, 0.11);
  for (const i of range(5)) { const a = i * 1.257 + 0.3; p.tube('#5e4c3e', [[cos(a) * 0.08, 0.26, -0.5 + sin(a) * 0.08], [cos(a) * 0.26, 0.05, -0.5 + sin(a) * 0.22], [cos(a) * 0.42, -0.05, -0.5 + sin(a) * 0.34]], 0.09, 0.03); }
  const arms = [[-0.72, 1.8, -0.4], [0.7, 1.95, -0.55], [0.32, 2.2, -0.32], [-0.36, 2.15, -0.68]];
  for (const [x, y, z] of arms) p.tube('#6a5848', [[0, 1.35, -0.5], [x * 0.5, y - 0.12, z], [x, y, z], [x * 1.18, y - 0.18, z]], 0.075, 0.02);
  leaf(() => { for (const [n, [x, y, z]] of arms.entries()) for (const i of range(5)) { const q = 0.55 + i * 0.15, h = 0.42 + ((i * 7 + n * 3) % 5) * 0.1; p.tube(tint('#7f9a5e', ((i + n) % 3) * 0.09 - 0.08), [[x * q, y - 0.05, z + (i % 2 ? 0.08 : -0.05)], [x * q + 0.03, y - h * 0.5, z + (i % 2 ? 0.11 : -0.04)], [x * q, y - h, z + (i % 2 ? 0.08 : -0.05)]], 0.05, 0.012); } });
};
const reeds = (p) => { for (const i of range(7)) { const a = i * 2.4, r = 0.07 + i * 0.035, x = cos(a) * r, z = -0.5 + sin(a) * r, h = 0.62 + (i % 3) * 0.2, l = cos(a) * 0.12; p.cyl('#6a8a4a', x + l * h * 0.5, h / 2, z, 0.01, 0.017, h, [0, 0, -l]); if (i % 2 === 0) p.cyl('#6a4426', x + l * h, h + 0.05, z, 0.034, 0.034, 0.2, [0, 0, -l]).cyl('#c8b070', x + l * h * 1.1, h + 0.2, z, 0.004, 0.009, 0.11, [0, 0, -l]); } blades(p, '#6f8f48', 9, 0.52); };

// ------------------------------------------------------------------ la liste
export const PROPS = {
  // Sylvelune
  grand_arbre: treeHouse('#dc92bc', '#8f7a72', 5), maison_elfe: treeHouse('#5aa682', '#86684c', 4),
  tour_sorcier: wizardTower, hutte_sorciere: (p) => witchHut(p), saule_tordu: (p) => crookedWillow(p), roseaux: reeds,
  table_potions: (p) => { p.box('#7a5636', 0, 0.55, -0.5, 1.8, 0.09, 0.72, undefined, 0.2); for (const x of [-0.75, 0.75]) for (const z of [-0.75, -0.25]) p.cyl('#5a3e26', x, 0.27, z, 0.05, 0.06, 0.54); for (const [x, z, c, s] of [[-0.62, -0.42, '#ff7ac8', 1], [-0.3, -0.6, '#7ae0ff', 1.25], [0.02, -0.4, '#b8f06a', 0.85], [0.66, -0.55, '#c89aff', 1.1]]) p.ball(c, x, 0.6 + 0.13 * s, z, 0.12 * s, 0.13 * s, 0.12 * s).ball('#ffffff', x - 0.04 * s, 0.6 + 0.17 * s, z + 0.1 * s, 0.025 * s).cyl('#dfe8f0', x, 0.6 + 0.29 * s, z, 0.04 * s, 0.045 * s, 0.13 * s).cyl('#8a6238', x, 0.6 + 0.38 * s, z, 0.045 * s, 0.04 * s, 0.05 * s); p.box('#7a2a4a', 0.34, 0.62, -0.42, 0.36, 0.05, 0.3, [0, 0.2, 0]).box('#f0e4c4', 0.34, 0.655, -0.42, 0.32, 0.03, 0.27, [0, 0.2, 0]).cyl('#f4ecd8', 0.86, 0.7, -0.35, 0.035, 0.04, 0.2).ball('#ffcf6a', 0.86, 0.85, -0.35, 0.025, 0.05, 0.025, undefined, true); },
  lampe_elfe: (p) => p.tube('#8a6a4a', [[0, -0.05, -0.5], [-0.05, 0.5, -0.5], [0.02, 1.0, -0.5], [0.16, 1.3, -0.48], [0.32, 1.32, -0.44], [0.36, 1.2, -0.42]], 0.07, 0.025).ball('#4a8a4a', 0.1, 1.29, -0.49, 0.12, 0.03, 0.07, [0, 0, 0.5]).ball('#5aa25a', -0.08, 0.62, -0.46, 0.11, 0.03, 0.06, [0, 0, -0.6]).cyl('#d8b860', 0.36, 1.16, -0.42, 0.015, 0.09, 0.07).ball('#ffe6a0', 0.36, 1.0, -0.42, 0.12, 0.16, 0.12, undefined, true).cyl('#d8b860', 0.36, 0.84, -0.42, 0.05, 0.02, 0.05),
  cristaux_lune: (p) => { crystal(p, 0, -0.52, 1.05, 0.15, '#8fa4f0'); crystal(p, -0.24, -0.42, 0.62, 0.11, '#b49af0', 0.35); crystal(p, 0.24, -0.4, 0.74, 0.11, '#7ad0e8', -0.3); crystal(p, 0.08, -0.22, 0.4, 0.08, '#b49af0', -0.12); },

  // Prébois et partout où l'herbe pousse
  house_elder: (p) => house(p, 4, 3, { roof: '#d8734f' }),
  house_red: (p) => house(p, 3, 2, { roof: '#d9564a' }),
  house_blue: (p) => house(p, 3, 2, { roof: '#4a86d0', wall: '#f4f0e6', door: -0.22 }),
  house_straw: (p) => house(p, 3, 2, { roof: '#e0b04a', wall: '#f0dcb4' }),
  flowers: (p) => bed(p, ['#ff8fb0', '#ffffff', '#ffd35a']),
  flowers_blue: (p) => bed(p, ['#a98bff', '#8fc8ff', '#ffffff']),
  tuft: (p) => blades(p, '#4c9c3c', 9, 0.32),
  pebbles: (p) => stones(p, '#a8a4b4'),
  fence: (p) => { for (const x of [-0.36, 0, 0.36]) p.box('#f3e3c2', x, 0.25, -0.5, 0.12, 0.5, 0.08).ball('#f3e3c2', x, 0.5, -0.5, 0.06, 0.06, 0.045); p.box('#e2cc9f', 0, 0.35, -0.5, 1.02, 0.07, 0.05).box('#e2cc9f', 0, 0.17, -0.5, 1.02, 0.07, 0.05); },
  lantern: (p) => p.cyl('#5a4632', 0, 0.55, -0.5, 0.045, 0.07, 1.1).cyl('#5a4632', 0, 0.05, -0.5, 0.14, 0.18, 0.1).ball('#ffe08a', 0, 1.2, -0.5, 0.14, 0.15, 0.14, undefined, true).cyl('#5a4632', 0, 1.38, -0.5, 0.02, 0.19, 0.14),
  bench: (p) => { plank(p, 0, 0.3, -0.42, 1.3, 0.07, 0.34); plank(p, 0, 0.56, -0.6, 1.3, 0.2, 0.06); for (const x of [-0.5, 0.5]) p.box('#5a4632', x, 0.18, -0.45, 0.09, 0.3, 0.32).box('#5a4632', x, 0.42, -0.62, 0.08, 0.5, 0.06); },
  barrel: (p) => { barrel(p, -0.05, -0.5); },
  barrels: (p) => { barrel(p, -0.42, -0.55); barrel(p, 0.16, -0.58, 0.95, '#b07838'); barrel(p, 0.6, -0.36, 0.7); },
  crates: (p) => { crate(p, -0.12, 0, -0.55, 0.52); crate(p, 0.28, 0, -0.32, 0.34, '#d09a58'); crate(p, -0.16, 0.54, -0.58, 0.36, '#d09a58'); },
  hay: (p) => { p.cyl('#e8c050', 0, 0.36, -0.5, 0.36, 0.36, 0.72, [0, 0, PI / 2]).cyl('#d0a038', 0, 0.36, -0.5, 0.37, 0.37, 0.07, [0, 0, PI / 2]).cyl('#f4d47a', 0.37, 0.36, -0.5, 0.26, 0.26, 0.02, [0, 0, PI / 2]); blades(p, '#e8c050', 6, 0.16); },
  stump: (p) => { p.cyl(WOOD, 0, 0.16, -0.5, 0.26, 0.33, 0.32).cyl('#e0b880', 0, 0.33, -0.5, 0.24, 0.24, 0.03).cyl('#c89a60', 0, 0.345, -0.5, 0.13, 0.13, 0.02); cap(p, 0.34, -0.3, 0.6, '#e5394e'); },
  log: (p) => { p.cyl('#7a4e2a', -0.05, 0.22, -0.5, 0.21, 0.23, 1.4, [0, 0, PI / 2]).cyl('#e0b880', 0.66, 0.22, -0.5, 0.18, 0.18, 0.03, [0, 0, PI / 2]).ball('#6cb04a', -0.25, 0.4, -0.52, 0.32, 0.08, 0.18).cyl('#7a4e2a', -0.3, 0.42, -0.36, 0.05, 0.06, 0.28, [0.7, 0, 0.4]); cap(p, 0.3, -0.22, 0.55, '#f0a040'); },
  well: (p) => { p.cyl('#b8b2c4', 0, 0.3, -1, 0.62, 0.66, 0.6).cyl('#d4cedc', 0, 0.62, -1, 0.7, 0.7, 0.1).cyl('#3a78c0', 0, 0.665, -1, 0.5, 0.5, 0.02); for (const s of [-1, 1]) p.box(WOOD, s * 0.6, 1, -1, 0.1, 1, 0.1); p.cyl(PALE, 0, 1.12, -1, 0.05, 0.05, 1.2, [0, 0, PI / 2]).cyl('#8a8a98', 0.05, 0.85, -1, 0.13, 0.1, 0.2).cyl('#e8d8b0', 0.05, 1.03, -1, 0.015, 0.015, 0.2); for (const s of [-1, 1]) p.box('#d9564a', 0, 1.6, -1 + s * 0.27, 1.55, 0.09, 0.72, [s * 0.62, 0, 0]); },
  cart: (p) => { p.box(PALE, -0.05, 0.42, -0.55, 1.15, 0.1, 0.62).box(WOOD, -0.05, 0.58, -0.25, 1.15, 0.22, 0.06).box(WOOD, -0.05, 0.58, -0.85, 1.15, 0.22, 0.06).box(WOOD, 0.75, 0.38, -0.55, 0.6, 0.06, 0.08, [0, 0, -0.35]); for (const z of [-0.18, -0.92]) p.ring('#5a3a22', -0.15, 0.28, z, 0.25, 0.045).cyl('#5a3a22', -0.15, 0.28, z, 0.06, 0.06, 0.08, [PI / 2, 0, 0]).box('#5a3a22', -0.15, 0.28, z, 0.48, 0.04, 0.04).box('#5a3a22', -0.15, 0.28, z, 0.04, 0.48, 0.04); for (const i of range(7)) p.ball(['#ff9a3a', '#e5394e', '#8fc84a'][i % 3], -0.48 + (i % 4) * 0.27, 0.58, -0.7 + (i % 2) * 0.27, 0.15); },
  garden: (p) => { p.box('#8a5a38', 0, 0.05, -1, 1.8, 0.12, 1.7, undefined, 0.3); for (const r of range(3)) for (const i of range(4)) { const x = -0.63 + i * 0.42; const z = -1.55 + r * 0.55; if (r === 1) p.cyl('#ff8a2a', x, 0.13, z, 0.08, 0.05, 0.12).cyl('#4fae3f', x, 0.28, z, 0.09, 0.02, 0.2); else p.ball('#6cc05a', x, 0.18, z, 0.16, 0.13, 0.16).ball('#a8e08a', x, 0.24, z, 0.09, 0.09, 0.09); } },
  beehive: (p) => { for (const i of range(4)) p.cyl(i % 2 ? '#f0c04a' : '#e0a830', 0, 0.28 + i * 0.13, -0.5, 0.27 - i * 0.05, 0.29 - i * 0.04, 0.13); p.box(WOOD, 0, 0.12, -0.5, 0.6, 0.07, 0.5).box(WOOD, -0.22, 0.05, -0.5, 0.07, 0.12, 0.4).box(WOOD, 0.22, 0.05, -0.5, 0.07, 0.12, 0.4).ball('#4a2a12', 0, 0.34, -0.23, 0.06, 0.06, 0.03); },
  windmill: (p) => { p.cyl('#f4e8d0', 0, 1, -1, 0.55, 0.85, 2).cyl('#c9b8a0', 0, 0.1, -1, 0.9, 0.95, 0.2).cyl('#d9564a', 0, 2.3, -1, 0.02, 0.72, 0.7).box('#6a4024', 0, 0.42, -0.2, 0.45, 0.75, 0.12).box('#ffe6a0', 0, 1.35, -0.4, 0.3, 0.3, 0.1, undefined, 0.1, true).cyl(WOOD, 0, 1.95, -0.35, 0.09, 0.09, 0.3, [PI / 2, 0, 0]); for (const i of range(4)) { const a = i * PI / 2 + 0.4; p.box(WOOD, sin(a) * 0.58, 1.95 + cos(a) * 0.58, -0.18, 0.07, 1.15, 0.05, [0, 0, -a]).box('#fff4de', sin(a) * 0.68 + cos(a) * 0.15, 1.95 + cos(a) * 0.68 - sin(a) * 0.15, -0.17, 0.28, 0.85, 0.03, [0, 0, -a]); } },
  laundry: (p) => { for (const s of [-1, 1]) p.cyl(WOOD, s * 0.85, 0.5, -0.5, 0.035, 0.05, 1); p.cyl('#e8d8b0', 0, 0.93, -0.5, 0.012, 0.012, 1.7, [0, 0, PI / 2]); ['#ffffff', '#ff8fa8', '#8fc8ff', '#ffe08a'].forEach((c, i) => p.box(c, -0.6 + i * 0.4, 0.72, -0.5, 0.3, 0.4, 0.03)); },

  // Mont Givré
  snowman: (p) => p.ball('#ffffff', 0, 0.28, -0.5, 0.34, 0.31, 0.34).ball('#ffffff', 0, 0.72, -0.5, 0.25).ball('#ffffff', 0, 1.06, -0.5, 0.19).cyl('#ff8a2a', 0, 1.06, -0.25, 0.005, 0.04, 0.2, [PI / 2, 0, 0]).ball('#1a1a22', -0.07, 1.12, -0.33, 0.028).ball('#1a1a22', 0.07, 1.12, -0.33, 0.028).cyl('#e5394e', 0, 0.92, -0.5, 0.2, 0.22, 0.08).box('#e5394e', 0.12, 0.78, -0.27, 0.09, 0.26, 0.05).cyl('#3a3a5a', 0, 1.23, -0.5, 0.2, 0.2, 0.03).cyl('#3a3a5a', 0, 1.34, -0.5, 0.12, 0.13, 0.2).cyl(WOOD, -0.36, 0.8, -0.5, 0.018, 0.022, 0.4, [0, 0, 0.9]).cyl(WOOD, 0.36, 0.8, -0.5, 0.018, 0.022, 0.4, [0, 0, -0.9]),
  snow_bush: (p) => p.ball('#3f8f78', 0, 0.2, -0.5, 0.36, 0.26, 0.32).ball('#3f8f78', 0.2, 0.2, -0.38, 0.24, 0.21, 0.22).ball('#ffffff', 0, 0.36, -0.52, 0.29, 0.13, 0.26).ball('#ffffff', 0.21, 0.33, -0.4, 0.17, 0.09, 0.16).ball('#e5394e', -0.2, 0.24, -0.22, 0.04).ball('#e5394e', 0.1, 0.17, -0.17, 0.04).ball('#e5394e', 0.3, 0.22, -0.2, 0.04),
  snow_tuft: (p) => { blades(p, '#a8c8b8', 7, 0.28); p.ball('#ffffff', 0, 0.02, -0.5, 0.24, 0.06, 0.2); },
  snow_stones: (p) => { stones(p, '#8f9cb8', [[-0.15, -0.45, 0.17], [0.17, -0.55, 0.13]]); p.ball('#ffffff', -0.15, 0.17, -0.46, 0.13, 0.06, 0.11).ball('#ffffff', 0.17, 0.13, -0.56, 0.1, 0.05, 0.08); },
  woodpile: (p) => { for (const [x, y] of [[-0.42, 0.14], [-0.14, 0.14], [0.14, 0.14], [0.42, 0.14], [-0.28, 0.38], [0, 0.38], [0.28, 0.38], [-0.14, 0.61], [0.14, 0.61]]) p.cyl('#7a4e2a', x, y, -0.5, 0.135, 0.135, 0.72, [PI / 2, 0, 0]).cyl('#e8c890', x, y, -0.13, 0.11, 0.11, 0.02, [PI / 2, 0, 0]); p.ball('#ffffff', 0, 0.76, -0.5, 0.3, 0.09, 0.36); },
  sled: (p) => { for (const z of [-0.3, -0.72]) p.tube('#c8483a', [[-0.6, 0.06, z], [0.45, 0.06, z], [0.68, 0.2, z], [0.6, 0.36, z]], 0.035); for (const i of range(3)) plank(p, 0, 0.26, -0.68 + i * 0.17, 1.05, 0.05, 0.14, '#d8a868'); for (const x of [-0.35, 0.3]) p.box(WOOD, x, 0.15, -0.51, 0.06, 0.2, 0.42); p.box('#4a86d0', -0.2, 0.42, -0.5, 0.36, 0.26, 0.34).box('#ffd35a', -0.2, 0.42, -0.5, 0.07, 0.28, 0.36); },
  ice_crystals: (p) => { crystal(p, 0, -0.52, 0.85, 0.15, '#8fdcf8'); crystal(p, -0.22, -0.42, 0.52, 0.11, '#b4ecff', 0.35); crystal(p, 0.22, -0.4, 0.6, 0.11, '#a0e2fa', -0.3); },

  // Forêt des Murmures
  fern: (p) => { for (const i of range(8)) { const a = i * 0.785; p.tube(i % 2 ? '#3f9a4a' : '#58b858', [[0, 0.03, -0.5], [cos(a) * 0.18, 0.28, -0.5 + sin(a) * 0.16], [cos(a) * 0.4, 0.14, -0.5 + sin(a) * 0.33]], 0.05, 0.012); } },
  shrooms: (p) => { cap(p, -0.12, -0.52, 0.95, '#e5394e'); cap(p, 0.18, -0.4, 0.7, '#e5394e'); cap(p, 0.05, -0.26, 0.5, '#f0a040'); },
  shrooms_glow: (p) => { cap(p, -0.14, -0.5, 1, '#6ae8d8', null, true); cap(p, 0.16, -0.42, 0.75, '#8af0b8', null, true); cap(p, 0.02, -0.25, 0.5, '#a8c8ff', null, true); },
  giant_shroom: (p) => { p.cyl('#f4ead6', 0, 0.42, -0.5, 0.13, 0.19, 0.84).cyl('#e0d0b8', 0, 0.7, -0.5, 0.22, 0.14, 0.05).ball('#b45ad0', 0, 0.9, -0.5, 0.52, 0.3, 0.5); for (const [a, k] of [[0.8, 0.28], [2, 0.3], [3.3, 0.26], [4.7, 0.3], [5.7, 0.28]]) p.ball('#ffe6ff', cos(a) * k, 1.1, -0.5 + sin(a) * k, 0.075, 0.05, 0.075); p.ball('#ffe6ff', 0, 1.19, -0.5, 0.09, 0.04, 0.09); cap(p, 0.33, -0.2, 0.7, '#b45ad0', '#ffe6ff'); },
  moss_rock: (p) => { p.ball('#8a90a0', 0, 0.24, -0.5, 0.42, 0.34, 0.36).ball('#7a8090', 0.28, 0.13, -0.3, 0.2, 0.17, 0.18).ball('#6cb04a', -0.04, 0.43, -0.52, 0.31, 0.15, 0.27).ball('#86c85a', 0.12, 0.5, -0.46, 0.13, 0.08, 0.12); petals(p, -0.3, -0.16, '#ffffff', 1, 0.16); },

  // Bourg-Lanterne
  flowerpots: (p) => { [[-0.24, -0.5, '#ff6b8a'], [0.12, -0.55, '#ffd35a'], [0.28, -0.28, '#a98bff']].forEach(([x, z, c]) => { p.cyl('#c8683a', x, 0.13, z, 0.14, 0.1, 0.26).ball('#4fae3f', x, 0.32, z, 0.17, 0.13, 0.17); for (const a of [0, 2.1, 4.2]) p.ball(c, x + cos(a) * 0.09, 0.42, z + sin(a) * 0.09, 0.065); }); },
  statue: (p) => { p.box('#a8a4bc', 0, 0.16, -0.5, 0.72, 0.32, 0.66, undefined, 0.1).box('#c4c0d4', 0, 0.36, -0.5, 0.56, 0.1, 0.5, undefined, 0.1).ball('#d8d4e6', 0.02, 0.76, -0.5, 0.24, 0.19, 0.15); for (const [x, z] of [[-0.12, -0.42], [-0.12, -0.58], [0.14, -0.42], [0.14, -0.58]]) p.cyl('#d8d4e6', x, 0.52, z, 0.04, 0.04, 0.3); p.cyl('#d8d4e6', -0.2, 0.96, -0.5, 0.075, 0.1, 0.3, [0, 0, 0.35]).ball('#d8d4e6', -0.29, 1.12, -0.5, 0.15, 0.11, 0.1).cyl('#ffd35a', -0.3, 1.33, -0.5, 0.005, 0.035, 0.26, [0, 0, 0.2]); },

  // Labyrinthe
  apple_tree: (p) => {
    p.tube(WOOD, [[0, 0, -0.5], [0.03, 0.5, -0.5], [0, 1, -0.5]], 0.15, 0.1);
    p.ball('#4f9a3a', 0, 1.3, -0.5, 0.58, 0.48, 0.52).ball('#5fae44', -0.3, 1.15, -0.35, 0.36, 0.32, 0.34).ball('#458a34', 0.34, 1.2, -0.45, 0.34, 0.32, 0.34).ball('#74c052', 0.05, 1.62, -0.45, 0.36, 0.26, 0.34);
    for (const [x, y, z] of [[-0.36, 1.12, -0.02], [0.05, 1.3, 0.02], [0.4, 1.18, -0.12], [-0.12, 1.62, -0.12], [0.26, 1.58, -0.14]]) p.ball('#e8443a', x, y, z, 0.075, 0.075, 0.075);
  },
  topiary: (p) => p.cyl('#c8683a', 0, 0.14, -0.5, 0.24, 0.18, 0.28).cyl(WOOD, 0, 0.4, -0.5, 0.04, 0.04, 0.3).ball('#4a9c4a', 0, 0.68, -0.5, 0.31).ball('#5cb054', 0, 1.1, -0.5, 0.2).ball('#6cc060', 0, 1.35, -0.5, 0.1),
  column: (p) => p.box('#cfc6e2', 0, 0.08, -0.5, 0.66, 0.16, 0.66, undefined, 0.15).cyl('#e4ddf2', 0, 0.75, -0.5, 0.21, 0.24, 1.2).box('#cfc6e2', 0, 1.4, -0.5, 0.6, 0.14, 0.6, undefined, 0.15).ball('#ffd35a', 0, 1.6, -0.5, 0.15),
  column_broken: (p) => p.box('#cfc6e2', -0.12, 0.08, -0.55, 0.6, 0.16, 0.58, undefined, 0.15).cyl('#e4ddf2', -0.12, 0.38, -0.55, 0.21, 0.23, 0.5).cyl('#d6cee8', -0.1, 0.66, -0.55, 0.12, 0.21, 0.12, [0.1, 0, 0.25]).cyl('#e4ddf2', 0.28, 0.16, -0.26, 0.17, 0.17, 0.34, [0.3, 0.4, PI / 2]),
  sundial: (p) => { p.cyl('#b8aed0', 0, 0.06, -0.5, 0.42, 0.45, 0.12).cyl('#cfc6e2', 0, 0.32, -0.5, 0.13, 0.17, 0.45).cyl('#e4ddf2', 0, 0.58, -0.5, 0.34, 0.3, 0.09).cyl('#ffd35a', 0, 0.63, -0.5, 0.28, 0.28, 0.02).box('#8a5ad0', 0.02, 0.74, -0.5, 0.26, 0.22, 0.03, [0, 0, 0.6]); for (const i of range(8)) p.ball('#6a4aa8', sin(i * PI / 4) * 0.23, 0.645, -0.5 + cos(i * PI / 4) * 0.23, 0.025, 0.012, 0.025); },
  gears: (p) => { for (const [x, z, r, c] of [[-0.14, -0.5, 0.26, '#c8923a'], [0.24, -0.36, 0.16, '#a8a4bc']]) { p.cyl(c, x, 0.045, z, r, r, 0.07).cyl(tint(c, -0.3), x, 0.085, z, r * 0.35, r * 0.35, 0.02); for (const i of range(8)) p.box(c, x + sin(i * PI / 4) * r, 0.045, z + cos(i * PI / 4) * r, r * 0.35, 0.07, r * 0.35, [0, i * PI / 4, 0]); } },

  // Désert
  desert_bloom: (p) => { p.ball('#5cb054', 0, 0.14, -0.5, 0.2, 0.17, 0.2).ball('#4fa04a', 0.24, 0.09, -0.38, 0.12, 0.11, 0.12).ball('#ff6b9a', 0, 0.32, -0.48, 0.08, 0.05, 0.08).ball('#ffd35a', 0, 0.36, -0.48, 0.035).ball('#ff6b9a', 0.24, 0.21, -0.37, 0.05, 0.035, 0.05); },
  dry_grass: (p) => blades(p, '#c8a04a', 8, 0.32),
  sand_stones: (p) => stones(p, '#c89a68', [[-0.18, -0.42, 0.13], [0.14, -0.55, 0.17], [0.22, -0.3, 0.09]]),
  skull: (p) => p.ball('#f4ead6', 0, 0.2, -0.5, 0.23, 0.19, 0.22).box('#f4ead6', 0, 0.09, -0.33, 0.2, 0.16, 0.24).ball('#3a2a2a', -0.085, 0.2, -0.3, 0.05, 0.06, 0.04).ball('#3a2a2a', 0.085, 0.2, -0.3, 0.05, 0.06, 0.04).tube('#e8d8b8', [[-0.18, 0.28, -0.5], [-0.38, 0.32, -0.48], [-0.46, 0.5, -0.46]], 0.05, 0.015).tube('#e8d8b8', [[0.18, 0.28, -0.5], [0.38, 0.32, -0.48], [0.46, 0.5, -0.46]], 0.05, 0.015),
  ribs: (p) => { p.tube('#f0e4cc', [[-0.85, 0.12, -0.5], [0, 0.2, -0.5], [0.8, 0.08, -0.5]], 0.07, 0.04); for (const i of range(5)) for (const s of [-1, 1]) p.tube('#f4ead6', [[-0.6 + i * 0.28, 0.14, -0.5], [-0.6 + i * 0.28, 0.5 - i * 0.05, -0.5 + s * 0.38], [-0.6 + i * 0.28, 0.66 - i * 0.08, -0.5 + s * 0.12]], 0.045, 0.015); },
  jars: (p) => { [[-0.2, -0.55, 1, '#c8683a'], [0.2, -0.5, 0.78, '#d8884a'], [0, -0.22, 0.55, '#a8502a']].forEach(([x, z, s, c]) => p.ball(c, x, 0.26 * s, z, 0.24 * s, 0.26 * s, 0.24 * s).cyl(c, x, 0.52 * s, z, 0.15 * s, 0.11 * s, 0.12 * s).cyl('#ffe0a0', x, 0.3 * s, z, 0.243 * s, 0.243 * s, 0.05 * s)); },
  ruin: (p) => p.box('#d8a860', -0.05, 0.1, -0.5, 0.75, 0.2, 0.7, undefined, 0.1).cyl('#e8be78', -0.05, 0.62, -0.5, 0.23, 0.26, 0.86).cyl('#d8a860', -0.05, 1.08, -0.5, 0.1, 0.24, 0.14, [0.1, 0, 0.3]).box('#c8923a', -0.05, 0.5, -0.25, 0.2, 0.26, 0.05).box('#e8be78', 0.36, 0.11, -0.22, 0.26, 0.22, 0.24, [0, 0.6, 0.1]),
  carpets: (p) => { p.box('#d9564a', 0, 0.02, -0.5, 1.7, 0.03, 0.8).box('#ffd35a', 0, 0.035, -0.5, 1.5, 0.02, 0.62).box('#4a86d0', 0, 0.045, -0.5, 1.3, 0.02, 0.44); for (const i of range(3)) p.box('#ffe6a0', -0.4 + i * 0.4, 0.055, -0.5, 0.2, 0.02, 0.2, [0, PI / 4, 0]); },

  // Plage et fond de mer
  shells: (p) => { for (const [x, z, s, c] of [[-0.2, -0.45, 1, '#ffb0a0'], [0.18, -0.58, 0.8, '#ffe0c0']]) for (const i of range(5)) p.ball(tint(c, (i % 2) * 0.25), x + (i - 2) * 0.05 * s, 0.045 * s, z - Math.abs(i - 2) * -0.015, 0.035 * s, 0.05 * s, 0.11 * s, [0, (i - 2) * -0.25, 0]); p.cyl('#f0d0e8', 0.12, 0.05, -0.28, 0.005, 0.06, 0.18, [PI / 2, 0, 0.8]); },
  starfish: (p) => { for (const i of range(5)) { const a = i * 1.257 + 0.3; p.tube('#ff8a5a', [[0, 0.05, -0.5], [sin(a) * 0.12, 0.045, -0.5 + cos(a) * 0.12], [sin(a) * 0.25, 0.03, -0.5 + cos(a) * 0.25]], 0.07, 0.025); } p.ball('#ffc0a0', 0, 0.1, -0.5, 0.05, 0.03, 0.05); },
  parasol: (p) => { p.box('#4aa8ff', 0.35, 0.02, -0.45, 0.85, 0.03, 0.62).box('#ffffff', 0.35, 0.035, -0.45, 0.16, 0.02, 0.62).box('#ffffff', 0.72, 0.09, -0.45, 0.2, 0.1, 0.42).cyl('#f4ead6', -0.45, 0.62, -0.5, 0.03, 0.03, 1.24, [0, 0, 0.1]); for (const i of range(8)) p.ball(i % 2 ? '#ffffff' : '#ef3f5b', -0.51 + cos(i * PI / 4) * 0.3, 1.2, -0.5 + sin(i * PI / 4) * 0.3, 0.27, 0.11, 0.2, [0, -i * PI / 4, 0]); p.ball('#ffd35a', -0.51, 1.33, -0.5, 0.06); },
  sandcastle: (p) => { p.box('#f0d08a', 0, 0.12, -0.5, 0.6, 0.24, 0.5); for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, -0.72], [0.28, -0.72]]) p.cyl('#f4d896', x, 0.24, z, 0.11, 0.14, 0.48).cyl('#e8c078', x, 0.56, z, 0.005, 0.13, 0.18); p.cyl('#f4d896', 0, 0.38, -0.5, 0.14, 0.17, 0.4).cyl(WOOD, 0, 0.72, -0.5, 0.012, 0.012, 0.34).box('#ef3f5b', 0.09, 0.82, -0.5, 0.17, 0.11, 0.02).box('#8a5a34', 0, 0.12, -0.24, 0.14, 0.2, 0.03); },
  driftwood: (p) => p.tube('#c8b8a0', [[-0.75, 0.1, -0.4], [-0.2, 0.14, -0.55], [0.35, 0.12, -0.45], [0.75, 0.3, -0.6]], 0.11, 0.045).tube('#b8a890', [[0.1, 0.14, -0.5], [0.2, 0.36, -0.42], [0.32, 0.44, -0.3]], 0.05, 0.02),
  rowboat: (p) => { p.ball('#e8604a', 0, 0.2, -0.5, 0.85, 0.24, 0.38).ball('#7a4a2a', 0, 0.33, -0.5, 0.72, 0.13, 0.28).box('#f4ead6', -0.25, 0.4, -0.5, 0.14, 0.05, 0.56).box('#f4ead6', 0.25, 0.4, -0.5, 0.14, 0.05, 0.56).cyl(PALE, 0.05, 0.48, -0.32, 0.025, 0.025, 1.3, [0, 0.35, PI / 2 - 0.12]); },
  fishnet: (p) => { for (const s of [-1, 1]) p.cyl(WOOD, s * 0.8, 0.45, -0.5, 0.035, 0.05, 0.9); for (const i of range(6)) p.cyl('#e8dcc0', 0, 0.8 - i * 0.12 - 0.02, -0.5, 0.01, 0.01, 1.6, [0, 0, PI / 2]); for (const i of range(9)) p.cyl('#e8dcc0', -0.68 + i * 0.17, 0.5, -0.5, 0.01, 0.01, 0.62); for (const x of [-0.5, 0.1, 0.55]) p.ball('#ef3f5b', x, 0.8, -0.48, 0.07); p.ball('#8fc8e8', -0.1, 0.5, -0.46, 0.14, 0.08, 0.04); },
  seagrass: (p) => { for (const i of range(6)) { const a = i * 1.9; const x = cos(a) * 0.17; const z = -0.5 + sin(a) * 0.14; p.tube(i % 2 ? '#3fae7a' : '#58c890', [[x, 0, z], [x + 0.06, 0.2, z], [x - 0.04, 0.38, z], [x + 0.05, 0.5 + (i % 3) * 0.08, z]], 0.035, 0.008); } },
  amphora: (p) => p.cyl('#c8784a', 0, 0.42, -0.5, 0.2, 0.1, 0.5, [0.15, 0, 0.2]).ball('#c8784a', -0.02, 0.62, -0.47, 0.21, 0.14, 0.21).cyl('#d8885a', -0.07, 0.8, -0.44, 0.09, 0.09, 0.2, [0.15, 0, 0.2]).ring('#d8885a', -0.24, 0.7, -0.46, 0.09, 0.022).ring('#d8885a', 0.12, 0.76, -0.46, 0.09, 0.022).ball('#e8d8a8', 0, 0.04, -0.48, 0.34, 0.1, 0.28),
  anchor: (p) => p.cyl('#5a6a88', 0, 0.55, -0.5, 0.05, 0.05, 0.95, [0, 0, 0.25]).ring('#5a6a88', -0.14, 1.07, -0.5, 0.1, 0.03).box('#8a6a48', -0.08, 0.84, -0.5, 0.5, 0.08, 0.08, [0, 0, 0.25]).tube('#5a6a88', [[-0.36, 0.38, -0.5], [-0.14, 0.12, -0.5], [0.14, 0.09, -0.5], [0.42, 0.2, -0.5], [0.46, 0.4, -0.5]], 0.055).ball('#e8d8a8', 0.1, 0.02, -0.5, 0.42, 0.12, 0.3),
  clam: (p) => { for (const i of range(7)) { const a = (i - 3) * 0.32; p.ball(i % 2 ? '#e8a8d8' : '#f4c8e8', sin(a) * 0.24, 0.1, -0.42 + cos(a) * 0.12 - 0.1, 0.09, 0.08, 0.24, [0, a, 0]).ball(i % 2 ? '#e8a8d8' : '#f4c8e8', sin(a) * 0.27, 0.38, -0.62, 0.09, 0.24, 0.08, [-0.35, 0, -a]); } p.ball('#ffffff', 0, 0.23, -0.4, 0.1, 0.1, 0.1, undefined, true); },
  coral_fan: (p) => { for (const i of range(7)) { const a = (i - 3) * 0.33; p.tube(i % 2 ? '#ff7a9a' : '#ff9ab0', [[0, 0, -0.5], [sin(a) * 0.22, 0.28, -0.5], [sin(a) * 0.48, 0.3 + cos(a) * 0.36, -0.48]], 0.05, 0.03); } },

  // Volcan Noir
  ash_stones: (p) => stones(p, '#6a565c', [[-0.17, -0.42, 0.14], [0.14, -0.54, 0.17], [0.2, -0.28, 0.08]]),
  ember_cracks: (p) => { p.tube('#ff8a2a', [[-0.36, 0.015, -0.3], [-0.12, 0.015, -0.5], [0.08, 0.015, -0.45], [0.36, 0.015, -0.7]], 0.032, 0.018, true).tube('#ffc04a', [[-0.12, 0.015, -0.5], [-0.2, 0.015, -0.75]], 0.026, 0.012, true).tube('#ff8a2a', [[0.08, 0.015, -0.45], [0.2, 0.015, -0.22]], 0.026, 0.012, true); },
  fire_crystals: (p) => { crystal(p, 0, -0.52, 0.85, 0.14, '#ff6a4a'); crystal(p, -0.22, -0.42, 0.5, 0.1, '#ff9a4a', 0.35); crystal(p, 0.22, -0.4, 0.62, 0.11, '#ff5a6a', -0.3); },
  lava_rock: (p) => p.ball('#54424a', 0, 0.26, -0.5, 0.42, 0.36, 0.36).ball('#483840', 0.27, 0.14, -0.3, 0.2, 0.18, 0.18).tube('#ff9a3a', [[-0.3, 0.42, -0.28], [-0.1, 0.36, -0.13], [0.06, 0.22, -0.12]], 0.025, 0.02, true).tube('#ff9a3a', [[-0.1, 0.36, -0.13], [0.04, 0.5, -0.22]], 0.02, 0.015, true),
  campfire: (p) => { for (const i of range(8)) p.ball('#8a7a80', cos(i * PI / 4) * 0.33, 0.07, -0.5 + sin(i * PI / 4) * 0.3, 0.1, 0.08, 0.1); for (const a of [0.3, 1.4, 2.5]) p.cyl(WOOD, 0, 0.12, -0.5, 0.045, 0.045, 0.5, [PI / 2, 0, a]); p.cyl('#ff7a1a', 0, 0.33, -0.5, 0.01, 0.17, 0.44, undefined, true).cyl('#ffd84a', 0, 0.27, -0.45, 0.01, 0.1, 0.28, undefined, true); },
  cauldron: (p) => { for (const a of [0.5, 2.6, 4.7]) p.cyl('#2a2430', cos(a) * 0.26, 0.09, -0.5 + sin(a) * 0.24, 0.03, 0.04, 0.2); p.ball('#3a3444', 0, 0.36, -0.5, 0.37, 0.3, 0.35).ring('#4a4458', 0, 0.56, -0.5, 0.3, 0.05, [PI / 2, 0, 0]).cyl('#8af05a', 0, 0.565, -0.5, 0.28, 0.28, 0.03, undefined, true).ball('#c0ff8a', 0.08, 0.6, -0.44, 0.06, 0.05, 0.06, undefined, true); },
  bones: (p) => { for (const [x, z, a] of [[-0.1, -0.5, 0.5], [0.12, -0.38, -0.7]]) { const [u, v] = [cos(a) * 0.2, sin(a) * 0.2]; p.tube('#f0e4cc', [[x - u, 0.05, z - v], [x + u, 0.05, z + v]], 0.035); for (const s of [-1, 1]) for (const k of [-1, 1]) p.ball('#f0e4cc', x + s * u - k * sin(a) * 0.035, 0.05, z + s * v + k * cos(a) * 0.035, 0.05); } },

  // Grottes et donjons
  stalagmite: (p) => p.cyl('#8d8598', 0, 0.4, -0.5, 0.01, 0.22, 0.8).cyl('#a098ac', -0.22, 0.2, -0.36, 0.01, 0.13, 0.4).cyl('#7d7588', 0.22, 0.25, -0.42, 0.01, 0.15, 0.5),
  cave_crystals: (p) => { crystal(p, 0, -0.52, 0.8, 0.14, '#b08aff'); crystal(p, -0.2, -0.42, 0.48, 0.1, '#d0b4ff', 0.35); crystal(p, 0.2, -0.4, 0.56, 0.1, '#9a78f0', -0.3); },
};

const built = new Map();
/** Les deux géométries d'un objet : { solid, glow } (l'une peut manquer). Fabriquées une fois. */
export function propShape(kind) {
  if (!built.has(kind)) {
    const k = new Kit({ lite: true });
    (PROPS[kind] ?? FURNITURE[kind])(k.part('a'));
    const [{ solid, glow }] = k.done();
    built.set(kind, { solid, glow });
  }
  return built.get(kind);
}
