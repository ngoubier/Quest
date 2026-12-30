// LE MARAIS AUX CHAUDRONS en vrai volume : Mère Roselle, les crapauds, le héros en renard, Gobe-Lune, et leurs objets.
// Mêmes règles que sylve.js ; les objets (MARAIS_OBJECTS) sont ajoutés à SYLVE_OBJECTS.
import { tint } from './kit.js';
import { MODELS, PEOPLE, PEOPLE_LOOKS, TWO, beastAnim, canine, spin } from './models.js';

const { sin, cos, PI, abs } = Math;
const part = (k, n) => k.parts.find((p) => p.name === n);

PEOPLE.roselle = { skin: '#9ab86a', hair: '#7a4a8a', body: '#4a5a3a', bodyDark: '#34402a', legs: '#34402a' };
PEOPLE_LOOKS.roselle = { longHair: true, brows: '#5a3468' };

// ------------------------------------------------------------------ crapauds
/** Un crapaud assis : `y` = hauteur de ses yeux. Son ventre brille si `moon`. */
export function toadBody(k, { skin, back, belly, iris = '#ffb02a', moon = false, specs = false, warts = true }) {
  const b = k.part('body', 0, 0.05, 0);
  b.ball(skin, 0, 0.36, 0, 0.4, 0.33, 0.37).ball(back, 0, 0.42, -0.1, 0.37, 0.31, 0.33).ball(belly, 0, 0.29, 0.13, 0.32, 0.26, 0.29);
  if (moon) b.ball('#fff2b8', 0, 0.29, 0.21, 0.2, 0.19, 0.235, undefined, true).ball('#f0d888', 0.07, 0.35, 0.405, 0.035, 0.035, 0.02, undefined, true).ball('#f0d888', -0.07, 0.25, 0.41, 0.045, 0.04, 0.02, undefined, true).ball('#f0d888', 0.05, 0.2, 0.4, 0.024, 0.024, 0.02, undefined, true);
  for (const s of TWO) {
    b.ball(back, s * 0.36, 0.2, -0.12, 0.17, 0.19, 0.25, [0, s * 0.3, 0]).ball(skin, s * 0.42, 0.07, 0.0, 0.085, 0.07, 0.16, [0, s * 0.35, 0]);
    for (const q of [-0.35, 0, 0.35]) b.ball(skin, s * 0.44 + sin(q + s * 0.35) * 0.13, 0.03, 0.07 + cos(q) * 0.11, 0.05, 0.028, 0.09, [0, q + s * 0.35, 0]);
    b.tube(skin, [[s * 0.26, 0.36, 0.2], [s * 0.31, 0.2, 0.32], [s * 0.27, 0.05, 0.35]], 0.075, 0.055);
    for (const q of [-0.45, 0, 0.45]) b.ball(skin, s * 0.27 + sin(q) * 0.08, 0.03, 0.36 + cos(q) * 0.07, 0.032, 0.024, 0.065, [0, q, 0]);
  }
  const h = k.part('head', 0, 0.45, 0.05);
  h.ball(skin, 0, 0.6, 0.12, 0.36, 0.2, 0.28).ball(tint(belly, -0.04), 0, 0.53, 0.17, 0.31, 0.12, 0.25);
  h.tube(tint(back, -0.35), [[-0.33, 0.6, 0.2], [-0.2, 0.55, 0.355], [0, 0.535, 0.405], [0.2, 0.55, 0.355], [0.33, 0.6, 0.2]], 0.014, 0.014);
  for (const s of TWO) {
    h.ball(skin, s * 0.21, 0.76, 0.12, 0.125, 0.125, 0.12).ball(iris, s * 0.225, 0.775, 0.175, 0.092, 0.092, 0.075).ball('#1a1410', s * 0.23, 0.775, 0.238, 0.06, 0.026, 0.02).ball('#ffffff', s * 0.23 - 0.03, 0.805, 0.238, 0.015, 0.015, 0.012, undefined, true);
    h.ball(tint(skin, -0.1), s * 0.215, 0.835, 0.15, 0.115, 0.05, 0.1, [0.25, 0, 0]).ball(tint(back, -0.3), s * 0.05, 0.665, 0.375, 0.012);
    if (specs) h.ring('#d8b040', s * 0.235, 0.77, 0.285, 0.115, 0.013);
  }
  if (specs) h.tube('#d8b040', [[-0.125, 0.78, 0.287], [0, 0.8, 0.3], [0.125, 0.78, 0.287]], 0.012);
  if (warts) for (const [x, y, z, r] of [[-0.2, 0.68, -0.2, 0.045], [0.16, 0.7, -0.16, 0.05], [0.29, 0.52, -0.17, 0.04], [-0.32, 0.46, -0.14, 0.05], [0.02, 0.72, -0.02, 0.035], [0.05, 0.62, -0.36, 0.04]]) b.ball(tint(skin, 0.18), x, y, z, r);
  return { b, h };
}
const toadAnim = (j, s) => {
  const a = sin(s.t * 2.4), hop = abs(sin(s.walk)) * s.move;
  j.body.scale.set(1 + a * 0.018, 1 - a * 0.012, 1 + a * 0.018);
  j.body.position.y = j.body.userData.rest.y + hop * 0.12;
  j.head.position.y = j.head.userData.rest.y + a * 0.008 + hop * 0.14;
};
MODELS.crapaud = [(k) => { toadBody(k, { skin: '#8a9a5a', back: '#626e3c', belly: '#e6e2b8', specs: true }); part(k, 'body').tube('#a84a3a', [[-0.3, 0.46, 0.2], [-0.12, 0.42, 0.4], [0.12, 0.42, 0.4], [0.3, 0.46, 0.2]], 0.05, 0.05).box('#a84a3a', 0.13, 0.3, 0.43, 0.1, 0.24, 0.05, [-0.1, 0, 0.12]); }, toadAnim, { size: 0.95 }];
MODELS.toad = [(k) => toadBody(k, { skin: '#b86a4a', back: '#7a4230', belly: '#f0d0a0', iris: '#e8f060' }), toadAnim, { size: 0.66 }];
MODELS.gobedoux = [(k) => toadBody(k, { skin: '#5a9a8a', back: '#2f6a68', belly: '#f4ecc4' }), toadAnim, { size: 1.7 }];

// ------------------------------------------------------------------ Gobe-Lune : la lumière du marais dans le ventre
MODELS.gobelune = [(k) => {
  const { h } = toadBody(k, { skin: '#4f8f80', back: '#2f6560', belly: '#d8d49a', moon: true });
  for (const s of TWO) h.ball('#234c4a', s * 0.205, 0.862, 0.205, 0.118, 0.024, 0.05, [0.3, 0, s * 0.36]);
  h.tube('#ffeaa0', [[-0.2, 0.548, 0.362], [0, 0.532, 0.412], [0.2, 0.548, 0.362]], 0.007, 0.007, true);
}, toadAnim, { size: 2.2 }];
MODELS.gobelune_shield = [(k) => {
  const o = k.part('orbit', 0, 0, 0).ball('#8af0dc', 0, 0.9, 0, 1.24, 1.1, 1.2);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; o.ball('#e8fffa', sin(a) * 1.2, 0.9 + sin(i * 2.4) * 0.5, cos(a) * 1.16, 0.07, 0.07, 0.07); }
}, spin(0.5), { glass: true }];

// ------------------------------------------------------------------ le héros en renard, écharpe verte au cou
MODELS.renardmoi = [(k) => {
  canine(k, { fur: '#ec7a2a', belly: '#fff0dc', leg: '#6a3a22', muzzle: '#fff4e6', ear: '#a84a1c', inner: '#ffd8b8', eye: '#ffffff', tail: '#ec7a2a' });
  part(k, 'tail').tube('#ec7a2a', [[0, 0.5, -0.3], [0, 0.58, -0.52], [0, 0.8, -0.7], [0, 0.98, -0.68]], 0.08, 0.15).ball('#fff8ee', 0, 1.09, -0.65, 0.125, 0.15, 0.125);
  const h = part(k, 'head'), b = part(k, 'body');
  for (const s of TWO) h.ball('#fff4e6', s * 0.12, 0.67, 0.5, 0.08, 0.075, 0.09);
  b.ring('#3fae66', 0, 0.55, 0.3, 0.145, 0.055, [1.0, 0, 0]).tube('#3fae66', [[0.1, 0.6, 0.2], [0.24, 0.58, 0.05], [0.32, 0.48, -0.1]], 0.05, 0.075).tube('#34965a', [[0.08, 0.6, 0.2], [0.16, 0.66, 0.02], [0.22, 0.6, -0.14]], 0.045, 0.065);
}, beastAnim, { size: 0.92 }];

// ------------------------------------------------------------------ objets
const obj = (build, opt) => [(k) => void build(k.part('a')), opt];
const pad = (p, x, z, r, c) => p.cyl(c, x, 0.05, z, r, r * 0.94, 0.035).cyl(tint(c, 0.14), x, 0.07, z, r * 0.8, r * 0.8, 0.02);
const burrow = (shut) => (p) => {
  p.lite = true;
  p.ball('#7a5a38', 0, 0.2, -0.05, 0.5, 0.29, 0.4).ball('#7a5a38', 0, 0.3, -0.06, 0.42, 0.3, 0.36).ball('#5f8a42', 0, 0.36, -0.12, 0.44, 0.3, 0.33);
  for (const [x, y, z, r] of [[-0.42, 0.1, 0.12, 0.13], [0.43, 0.1, 0.1, 0.14], [-0.3, 0.38, 0.14, 0.12], [0.31, 0.38, 0.13, 0.12], [0, 0.55, 0.06, 0.15]]) p.ball('#8a6844', x, y, z, r, r * 0.9, r);
  p.ball('#120b08', 0, 0.2, 0.25, 0.27, 0.27, 0.15);
  for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; p.ball(i % 2 ? '#9a7850' : '#86643e', cos(a) * 0.29, 0.17 + sin(a) * 0.28, 0.33, 0.075, 0.07, 0.07); }
  p.ball('#a07c50', 0, 0.02, 0.42, 0.3, 0.05, 0.14);
  if (shut) for (const [x, y, r] of [[-0.14, 0.11, 0.13], [0.14, 0.11, 0.14], [0, 0.29, 0.14], [-0.17, 0.27, 0.08], [0.18, 0.28, 0.085]]) p.ball('#8e889a', x, y, 0.37, r, r * 0.85, r * 0.8);
};
const cork = (p, y) => p.cyl('#e8f0ff', 0, y, 0, 0.07, 0.08, 0.16).cyl('#a87a4a', 0, y + 0.11, 0, 0.065, 0.075, 0.09);
export const MARAIS_OBJECTS = {
  silver_lily: obj((p) => {
    pad(p, 0, 0, 0.34, '#4a9a50');
    for (const [n, r, y, l, c] of [[8, 0.17, 0.13, 0.15, '#dfe6f6'], [7, 0.1, 0.2, 0.14, '#f4f7ff'], [5, 0.05, 0.25, 0.11, '#ffffff']]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + n; p.ball(c, sin(a) * r, y, cos(a) * r, 0.05, l, 0.026, [cos(a) * 0.75, a * 0, -sin(a) * 0.75]); }
    p.ball('#fff0a0', 0, 0.24, 0, 0.055, 0.05, 0.055, undefined, true);
  }),
  gold_moss: obj((p) => {
    p.ball('#7a6a5a', 0, 0.08, 0, 0.3, 0.13, 0.24);
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.27 * Math.sqrt((i + 0.5) / 15); p.ball(['#ffc93a', '#f0b020', '#ffe27a'][i % 3], sin(a) * r, 0.26 - r * 0.45, cos(a) * r * 0.8, 0.085, 0.075, 0.08); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; p.cyl('#d89a18', sin(a) * 0.14, 0.33, cos(a) * 0.11, 0.008, 0.012, 0.2, [cos(a) * 0.3, 0, -sin(a) * 0.3]).ball('#fff6c0', sin(a) * 0.17, 0.44, cos(a) * 0.14, 0.03, 0.035, 0.03, undefined, true); }
  }),
  spell_fox: obj((p) => {
    p.cyl('#7a4a2c', -0.1, 0.27, 0, 0.022, 0.036, 0.54, [0, 0, -0.42]);
    // une petite tête de renard sculptée au bout
    p.ball('#ec7a2a', 0.06, 0.62, 0, 0.17, 0.145, 0.13).ball('#fff4e6', 0.0, 0.57, 0.07, 0.085, 0.065, 0.07).ball('#fff4e6', 0.12, 0.57, 0.07, 0.085, 0.065, 0.07).ball('#fff4e6', 0.06, 0.55, 0.13, 0.05, 0.042, 0.06).ball('#1a1a22', 0.06, 0.565, 0.19, 0.024, 0.02, 0.018);
    for (const s of TWO) p.cyl('#ec7a2a', 0.06 + s * 0.11, 0.79, -0.01, 0.005, 0.06, 0.17, [0, 0, -s * 0.25]).cyl('#7a3416', 0.06 + s * 0.118, 0.82, -0.005, 0.004, 0.035, 0.1, [0, 0, -s * 0.25]).ball('#1a1a22', 0.06 + s * 0.062, 0.65, 0.115, 0.02, 0.026, 0.015);
    p.ring('#e8c860', -0.0, 0.485, 0, 0.055, 0.018, [PI / 2, 0.42, 0]);
  }, { lean: 0.15 }),
  feather_potion: obj((p) => {
    p.ball('#7ad4ff', 0, 0.3, 0, 0.23, 0.23, 0.2).ball('#e8faff', -0.08, 0.4, 0.13, 0.05, 0.05, 0.03, undefined, true); cork(p, 0.56);
    p.tube('#ffffff', [[-0.09, 0.17, 0.19], [0, 0.3, 0.215], [0.09, 0.42, 0.18]], 0.014, 0.008, true);
    for (const q of [0.25, 0.5, 0.75]) for (const s of TWO) p.ball('#ffffff', -0.09 + q * 0.18 + s * 0.035, 0.17 + q * 0.25 - s * 0.022, 0.205, 0.05, 0.02, 0.012, [0, 0, s > 0 ? 0.3 : 1.6], true);
  }),
  phoenix_feather: obj((p) => {
    for (let i = 0; i < 10; i++) { const q = i / 9, w = 0.35 + 0.65 * sin(PI * (0.15 + q * 0.8)), x = -0.12 + q * 0.3, y = 0.22 + q * 0.6; for (const s of TWO) p.ball(['#ff5a2a', '#ff8a2a', '#ffb83a'][i % 3], x + s * 0.06 * w, y - s * 0.028 * w, 0, 0.12 * w, 0.045, 0.022, [0, 0, 1.05 - s * 0.55], i % 3 === 2); }
    p.tube('#fff0b0', [[-0.24, 0.04, 0.01], [-0.1, 0.24, 0.025], [0.08, 0.56, 0.03], [0.2, 0.88, 0.01]], 0.018, 0.006, true).ball('#ffe88a', 0.19, 0.84, 0.01, 0.075, 0.1, 0.03, [0, 0, -0.35], true);
  }, { lean: 0.2 }),
  toadlet: obj((p) => {
    p.ball('#8aba4a', 0, 0.16, 0, 0.18, 0.14, 0.17).ball('#f0ecc0', 0, 0.13, 0.06, 0.14, 0.11, 0.13).ball('#8aba4a', 0, 0.26, 0.06, 0.16, 0.09, 0.13);
    for (const s of TWO) p.ball('#8aba4a', s * 0.16, 0.08, -0.04, 0.075, 0.08, 0.11).ball('#8aba4a', s * 0.12, 0.03, 0.17, 0.05, 0.025, 0.05).ball('#8aba4a', s * 0.095, 0.34, 0.06, 0.06).ball('#ffd04a', s * 0.1, 0.35, 0.095, 0.045, 0.045, 0.035).ball('#1a1410', s * 0.1, 0.35, 0.126, 0.026, 0.018, 0.012);
  }),
  burrow: obj(burrow(false)),
  burrow_shut: obj(burrow(true)),
  tongue: obj((p) => p.ball('#e8688a', 0, 0.24, 0, 0.3, 0.13, 0.3).ball('#ffa8bc', 0, 0.33, 0, 0.13, 0.05, 0.13)),
  tongue_tip: obj((p) => p.ball('#e8688a', 0, 0.26, 0, 0.36, 0.2, 0.36).ball('#ffa8bc', 0, 0.4, 0.05, 0.18, 0.07, 0.18)),
  mud: obj((p) => p.ball('#6a5230', 0, 0.3, 0, 0.27, 0.24, 0.26).ball('#8a7040', -0.05, 0.4, 0.08, 0.17, 0.12, 0.15).ball('#5a4428', 0.2, 0.22, 0.08, 0.1).ball('#5a4428', -0.2, 0.3, -0.08, 0.09)),
};
