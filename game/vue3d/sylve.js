// SYLVELUNE en vrai volume : la reine, les elfes, les animaux de la forêt, Malombre, et les objets de la magie.
// Le visage regarde vers +z ; 1 = une case. Les objets (SYLVE_OBJECTS) sont ajoutés à OBJECTS par objects.js.
import * as THREE from './three.js';
import { tint } from './kit.js';
import { MODELS, PEOPLE, PEOPLE_LOOKS, TWO, beast, beastAnim, canine, ears, human, humanAnim } from './models.js';

const { sin, cos, PI } = Math;
const part = (k, n) => k.parts.find((p) => p.name === n);

// ------------------------------------------------------------------ elfes
Object.assign(PEOPLE, {
  reine: { skin: '#f6d8c0', hair: '#f2ecd8', body: '#dcd2f4', bodyDark: '#a890d8', legs: '#c8b8ec' },
  elfe: { skin: '#e2b48c', hair: '#4a3020', body: '#2f7a68', bodyDark: '#1f5548', legs: '#4a3a2a' },
  elfette: { skin: '#f2c8a4', hair: '#c8643a', body: '#c06a9a', bodyDark: '#8a4270', legs: '#5a3a4a' },
  elfion: { skin: '#f2c8a4', hair: '#e8c860', body: '#5a9a4a', bodyDark: '#3a6a34', legs: '#6b4423' },
});
Object.assign(PEOPLE_LOOKS, { reine: { longHair: true }, elfe: { longHair: true }, elfette: { longHair: true }, elfion: {} });

const elfEars = (k, skin) => { const h = part(k, 'head'); for (const s of TWO) h.cyl(skin, s * 0.4, 1.02, -0.02, 0.004, 0.065, 0.3, [-0.15, 0, -s * 1.05]).cyl(tint(skin, -0.18), s * 0.385, 1.01, 0.015, 0.003, 0.035, 0.2, [-0.15, 0, -s * 1.05]); };
const gown = (k, c, hem, h = 0.03) => { const b = part(k, 'body'); b.lathe(c, [[0.001, h], [0.37, h], [0.385, h + 0.04], [0.31, 0.22], [0.25, 0.42]], 0, 1, 0.9).lathe(hem, [[0.36, h - 0.005], [0.39, h], [0.392, h + 0.05], [0.37, h + 0.055]], 0, 1, 0.9); };
const star = (p, x, y, z, s, c = '#ffe066', ry = 0) => { const P = [], pt = (i, d) => { const a = (i / 10) * 2 * PI, r = i % 2 ? 0.48 : 1; return [sin(a) * r, cos(a) * r, d]; }; for (let i = 0; i < 10; i++) for (const d of [0.3, -0.3]) { const a = pt(i, 0), b = pt(i + 1, 0); P.push(...(d > 0 ? [0, 0, d, ...b, ...a] : [0, 0, d, ...a, ...b])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); p.put(g, c, [x, y, z], [s, s, s], [0, 0, ry], true); };

const model = (who, more, opt = {}) => (MODELS[who] = [(k) => { human(k, who); more(k, PEOPLE[who]); }, humanAnim, { size: 1, ...opt }]);
model('reine', (k, c) => {
  elfEars(k, c.skin); gown(k, c.body, '#e8c860');
  const h = part(k, 'head'), b = part(k, 'body');
  h.ball(c.hair, 0, 0.66, -0.19, 0.24, 0.34, 0.1);
  for (const [a, y, r] of [[0, 0.3, 0.034], [0.45, 0.2, 0.026], [-0.45, 0.2, 0.026], [0.85, 0.13, 0.02], [-0.85, 0.13, 0.02]]) h.cyl('#f4dc8a', sin(a) * 0.3, 1.15 + y / 2, cos(a) * 0.24, 0.004, r, y, [0, 0, -a * 0.35]).ball('#bff4ff', sin(a) * 0.31, 1.13, cos(a) * 0.27, 0.026, 0.03, 0.02, undefined, true);
  h.ring('#f4dc8a', 0, 1.13, -0.01, 0.3, 0.02, [PI / 2, 0, 0]);
  b.ball('#bff4ff', 0, 0.6, 0.2, 0.034, 0.045, 0.03, undefined, true);
  for (const s of TWO) b.tube('#c0ecf4', [[s * 0.18, 0.66, -0.1], [s * 0.34, 0.42, -0.24], [s * 0.36, 0.1, -0.34]], 0.07, 0.045);
}, { size: 1.12 });
model('elfe', (k, c) => { elfEars(k, c.skin); part(k, 'back')?.box('#6a4220', 0, 0.5, -0.3, 0.1, 0.4, 0.05); part(k, 'body').ball('#3f9a7a', 0.2, 0.67, 0, 0.12, 0.07, 0.13).ball('#3f9a7a', -0.2, 0.67, 0, 0.12, 0.07, 0.13); part(k, 'head').ring('#8ad0a0', 0, 1.1, -0.01, 0.3, 0.016, [PI / 2, 0, 0]); }, { size: 1.05 });
model('elfette', (k, c) => { elfEars(k, c.skin); gown(k, c.body, '#f4c8dc'); const h = part(k, 'head'); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; h.ball(['#ffe066', '#ffffff', '#ff9ac8'][i % 3], sin(a) * 0.29, 1.16, cos(a) * 0.24, 0.05, 0.04, 0.05); } });
model('elfion', (k, c) => elfEars(k, c.skin), { size: 0.8 });

// ------------------------------------------------------------------ licorne
const MANE = { grise: ['#b8b4c4', '#a8a4b8', '#c8c4d4', '#9c98ac'], vive: ['#ff9ac8', '#c89aff', '#8ac8ff', '#a0f0dc'], or: ['#ffd06a', '#ffb0a0', '#fff0b0', '#ff9ac8'] };
function unicorn(k, { mane, lit = true, fur = '#fbf8ff' }) {
  const { b, h } = beast(k, { fur, belly: '#ece6fa', leg: '#f0ecfa', paw: '#b8a4dc', y: 0.74, r: 0.235, len: 0.42, lr: 0.058, head: [0, 1.36, 0.62], hr: 0.17 });
  b.tube(fur, [[0, 0.86, 0.3], [0, 1.08, 0.46], [0, 1.3, 0.54]], 0.17, 0.12);
  h.ball(fur, 0, 1.31, 0.74, 0.125, 0.12, 0.17).ball('#f6dce6', 0, 1.26, 0.85, 0.1, 0.085, 0.09).eyes(1.4, 0.735, 0.115, 0.044, { white: null, pupil: '#2c2250' }); ears(h, fur, 0.11, 1.55, 0.54, 0.05, 0.17, '#f4c4d8');
  for (const s of TWO) h.ball('#b88aa0', s * 0.045, 1.28, 0.935, 0.014);
  for (let i = 0; i < 6; i++) h.cyl(i % 2 ? '#ffe9a8' : '#ffd35a', 0, 1.585 + i * 0.066, 0.7 + i * 0.026, 0.044 - (i + 1) * 0.0068, 0.046 - i * 0.0068, 0.07, [0.37, 0, 0], lit);
  if (!lit) for (let i = 0; i < 6; i++) h.cyl(i % 2 ? '#a8a4b0' : '#8e8a98', 0, 1.585 + i * 0.066, 0.7 + i * 0.026, 0.046 - (i + 1) * 0.0068, 0.048 - i * 0.0068, 0.07, [0.37, 0, 0]);
  // crinière : des mèches qui retombent d'un côté
  for (let i = 0; i < 9; i++) { const q = i / 8, y = 1.56 - q * 0.62, z = 0.5 - q * 0.24, c = mane[i % mane.length], o = i < 4 ? h : b; const g = i % 2 ? -1 : 1, d = mane[(i + 2) % mane.length]; for (const [e, c1, l] of [[g, c, 0.36], [-g, d, 0.24]]) o.tube(c1, [[0, y, z], [e * 0.13, y - 0.02, z - 0.03], [e * (0.2 + q * 0.03), y - l * 0.55, z - 0.06], [e * (0.17 + q * 0.05), y - l, z - 0.03]], 0.062, 0.018); o.ball(c, 0, y, z - 0.03, 0.07, 0.085, 0.075); }
  h.tube(mane[0], [[0, 1.55, 0.62], [0.06, 1.55, 0.74], [0.09, 1.45, 0.79]], 0.05, 0.015).tube(mane[1], [[0, 1.56, 0.62], [-0.06, 1.54, 0.73], [-0.08, 1.46, 0.78]], 0.042, 0.012);
  const t = k.part('tail', 0, 0.86, -0.42); mane.forEach((c, i) => { const x = (i - 1.5) * 0.05; t.tube(c, [[x * 0.4, 0.88, -0.42], [x, 0.9, -0.6], [x * 1.6, 0.6, -0.76], [x * 2.1, 0.22, -0.72]], 0.06, 0.02); });
}
MODELS.licorne = [(k) => unicorn(k, { mane: MANE.grise, lit: false, fur: '#eeecf4' }), beastAnim, { size: 0.95 }];

// ------------------------------------------------------------------ autres animaux, feu follet
MODELS.cerf = [(k) => {
  const { b, h } = beast(k, { fur: '#f4f2ee', belly: '#ffffff', leg: '#dcd8d4', paw: '#8a8490', y: 0.7, r: 0.2, len: 0.36, lr: 0.045, head: [0, 1.22, 0.52], hr: 0.145 });
  b.tube('#f4f2ee', [[0, 0.8, 0.26], [0, 1.0, 0.38], [0, 1.16, 0.46]], 0.14, 0.1);
  h.ball('#fff8f0', 0, 1.17, 0.64, 0.09, 0.08, 0.13).ball('#3a3440', 0, 1.2, 0.76, 0.035, 0.028, 0.025).eyes(1.26, 0.615, 0.095, 0.036, { white: null }); ears(h, '#f4f2ee', 0.16, 1.34, 0.46, 0.055, 0.17, '#e8c8c4');
  for (const s of TWO) { h.tube('#d8c8a0', [[s * 0.07, 1.34, 0.46], [s * 0.2, 1.52, 0.36], [s * 0.36, 1.68, 0.34], [s * 0.34, 1.92, 0.42]], 0.034, 0.014); for (const [x, y, z, a, c] of [[0.2, 1.52, 0.36, 0.14, 1.72], [0.3, 1.62, 0.35, 0.46, 1.78], [0.36, 1.76, 0.36, 0.5, 1.94]]) h.tube('#d8c8a0', [[s * x, y, z], [s * a, c, z + 0.07]], 0.022, 0.01).ball('#bff8ff', s * a, c + 0.01, z + 0.07, 0.026, 0.026, 0.026, undefined, true); h.ball('#bff8ff', s * 0.34, 1.94, 0.42, 0.026, 0.026, 0.026, undefined, true); }
  k.part('tail', 0, 0.8, -0.34).ball('#ffffff', 0, 0.82, -0.38, 0.06, 0.1, 0.06);
}, beastAnim];
MODELS.renardlune = [(k) => { canine(k, { fur: '#6472c8', belly: '#e8ecff', leg: '#3c4688', muzzle: '#e8ecff', ear: '#4a56a4', inner: '#f0b0d0', eye: '#ffe9a0', tail: '#6472c8' }); const t = part(k, 'tail'); t.tube('#6472c8', [[0, 0.5, -0.3], [0, 0.62, -0.52], [0, 0.84, -0.66], [0, 1.02, -0.6]], 0.08, 0.14).ball('#eaf4ff', 0, 1.12, -0.56, 0.12, 0.15, 0.12, undefined, true); part(k, 'head').ball('#eaf4ff', 0, 0.88, 0.565, 0.035, 0.05, 0.02, undefined, true); }, beastAnim, { size: 0.82 }];
MODELS.wisp = [(k) => { const b = k.part('body', 0, 0.62, 0); b.ball('#4a5ae0', 0, 0.62, 0, 0.22, 0.24, 0.22, undefined, true).cyl('#7a8aff', 0, 0.94, -0.02, 0.004, 0.15, 0.42, [-0.12, 0, 0], true).cyl('#7a8aff', 0.12, 0.84, 0, 0.004, 0.09, 0.28, [0, 0, -0.4], true).cyl('#7a8aff', -0.12, 0.84, 0, 0.004, 0.09, 0.28, [0, 0, 0.4], true).ball('#c8d8ff', 0, 0.56, 0.1, 0.15, 0.14, 0.13, undefined, true).ball('#14183a', -0.07, 0.62, 0.23, 0.036, 0.05, 0.02).ball('#14183a', 0.07, 0.62, 0.23, 0.036, 0.05, 0.02).ball('#14183a', 0, 0.52, 0.235, 0.045, 0.02, 0.015); }, (j, s) => { j.body.position.y = j.body.userData.rest.y + sin(s.t * 4) * 0.08; j.body.scale.set(1 + sin(s.t * 13) * 0.04, 1 + sin(s.t * 11) * 0.07, 1); }, { size: 0.95 }];


// ------------------------------------------------------------------ Malombre, le sorcier noir
MODELS.malombre = [(k) => {
  const C = '#2c2050', D = '#1c1438';
  const b = k.part('body', 0, 0.2, 0).lathe(C, [[0.001, 0.02], [0.62, 0.02], [0.64, 0.08], [0.46, 0.5], [0.34, 1.0], [0.2, 1.34], [0.001, 1.4]], 0, 1, 0.85);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 2 * PI; b.tube(D, [[sin(a) * 0.63, 0.05, cos(a) * 0.54], [sin(a) * 0.45, 0.5, cos(a) * 0.39], [sin(a) * 0.33, 1.0, cos(a) * 0.29]], 0.04, 0.02); }
  for (const s of TWO) b.ball('#3c2c6c', s * 0.33, 1.2, 0, 0.2, 0.13, 0.19).cyl('#8ae0d8', s * 0.42, 1.38, 0, 0.004, 0.05, 0.24, [0, 0, -s * 0.5]);
  b.ball('#6affd8', 0, 1.02, 0.29, 0.06, 0.08, 0.04, undefined, true).ring('#c8a850', 0, 1.02, 0.29, 0.085, 0.018);
  const h = k.part('head', 0, 1.35, 0).ball(C, 0, 1.62, -0.05, 0.33, 0.36, 0.33).ball('#0c0820', 0, 1.6, 0.1, 0.25, 0.27, 0.22).ring('#4a387c', 0, 1.62, 0.13, 0.27, 0.045, [-0.15, 0, 0]);
  for (const s of TWO) h.ball('#6affd8', s * 0.095, 1.64, 0.3, 0.05, 0.03, 0.02, [0, 0, s * 0.35], true).tube('#5a4a6a', [[s * 0.2, 1.88, -0.05], [s * 0.42, 2.06, -0.08], [s * 0.46, 2.34, -0.02], [s * 0.36, 2.52, 0.04]], 0.05, 0.014).tube('#5a4a6a', [[s * 0.45, 2.18, -0.06], [s * 0.62, 2.32, 0]], 0.03, 0.01);
  for (const s of TWO) { const n = s < 0 ? 'L' : 'R'; k.part(`arm${n}`, s * 0.36, 1.18, 0).tube(C, [[s * 0.36, 1.18, 0], [s * 0.56, 0.96, 0.12], [s * 0.6, 0.78, 0.32]], 0.12, 0.17).ball('#8a9ab0', s * 0.6, 0.74, 0.42, 0.075); }
  part(k, 'armL').cyl('#3a2c3c', -0.6, 0.9, 0.48, 0.032, 0.04, 1.75).tube('#3a2c3c', [[-0.6, 1.72, 0.48], [-0.78, 1.9, 0.48], [-0.6, 2.12, 0.48], [-0.46, 1.96, 0.48]], 0.034, 0.016).ball('#6affd8', -0.61, 1.92, 0.48, 0.095, 0.12, 0.095, undefined, true);
}, (j, s) => { j.body.rotation.z = sin(s.t * 1.2) * 0.02; j.head.position.y = j.head.userData.rest.y + sin(s.t * 1.8) * 0.03; j.armR.rotation.x = -0.5 + sin(s.t * 1.6) * 0.25; }];


// ------------------------------------------------------------------ objets
const obj = (build, opt) => [(k) => void build(k.part('a')), opt];
const seed = (glow) => (p) => {
  p.ball('#5a3a22', 0, 0.04, 0, 0.3, 0.08, 0.26).ball('#8a6a3a', 0, 0.13, 0, 0.13, 0.12, 0.13).tube('#6ac84a', [[0, 0.2, 0], [0.03, 0.34, 0], [0.1, 0.46, 0.02], [0.05, 0.55, 0.05]], 0.03, 0.018);
  for (const s of TWO) p.ball('#8ae86a', s * 0.13, 0.4, 0.02, 0.12, 0.03, 0.06, [0, 0, s * 0.5]);
  p.ball(glow, 0.05, 0.57, 0.05, 0.06, 0.07, 0.06, undefined, true);
};
/** Un vieux tronc noueux, ses racines et ses branches. */
const trunk = (p, c, r, h, arms) => {
  p.lathe(c, [[r * 1.7, -0.05], [r * 1.25, 0.12], [r, 0.4], [r * 0.82, h * 0.6], [r * 0.9, h]]);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; p.tube(tint(c, i % 2 ? -0.1 : 0.05), [[sin(a) * r * 0.8, 0.45, cos(a) * r * 0.8], [sin(a) * r * 1.4, 0.14, cos(a) * r * 1.4], [sin(a) * r * 2.3, -0.02, cos(a) * r * 2.1]], r * 0.34, r * 0.14); }
  for (const a of arms) p.tube(c, a, r * 0.5, r * 0.2);
};
const clouds = (p, list, colors) => list.forEach(([x, y, z, r], i) => p.ball(colors[i % colors.length], x, y, z, r, r * 0.76, r * 0.9));
const lamptree = (lit) => (p) => {
  p.lite = true;
  const wood = lit ? '#8a6a50' : '#6e6470';
  trunk(p, wood, 0.15, 1.2, [[[0, 1.1, 0], [-0.3, 1.5, 0.05], [-0.62, 1.62, 0.12]], [[0, 1.15, 0], [0.34, 1.52, 0.02], [0.66, 1.7, 0.08]], [[0, 1.2, 0], [0.02, 1.7, -0.08], [-0.06, 2.1, -0.1]]]);
  clouds(p, [[-0.52, 1.8, -0.06, 0.36], [0.54, 1.88, -0.08, 0.38], [0, 2.24, -0.14, 0.46], [-0.2, 1.92, 0.16, 0.26], [0.24, 2.0, 0.18, 0.28]], lit ? ['#4f9a7c', '#62b490', '#7cc8a4', '#8ed4b0', '#5aa886'] : ['#625e78', '#6e6a86', '#76728e']);
  // les lanternes : des fruits ronds, éteints ou pleins de lumière
  for (const [x, y, z, s] of [[-0.66, 1.24, 0.2, 1], [0.7, 1.3, 0.16, 1.05], [-0.26, 1.42, 0.36, 0.85], [0.3, 1.48, 0.36, 0.9], [0.02, 1.72, 0.42, 0.75]]) {
    p.cyl('#5a4636', x, y + 0.24 * s, z, 0.012, 0.012, 0.2).cyl(lit ? '#d8b860' : '#7a7486', x, y + 0.14 * s, z, 0.02, 0.07 * s, 0.05);
    p.ball(lit ? '#ffe49a' : '#8e8a9e', x, y, z, 0.105 * s, 0.14 * s, 0.105 * s, undefined, lit);
  }
};
const starhouse = (p) => {
  p.lite = true;
  trunk(p, '#94704e', 0.5, 1.5, [[[-0.2, 1.3, 0], [-0.6, 1.7, 0.05], [-0.95, 1.95, 0.05]], [[0.2, 1.3, 0], [0.6, 1.75, 0], [0.98, 2.0, 0]], [[0, 1.4, 0], [0.05, 2.0, -0.1], [0, 2.4, -0.1]]]);
  clouds(p, [[-0.86, 2.05, -0.1, 0.52], [0.88, 2.1, -0.12, 0.54], [0, 2.5, -0.2, 0.68], [-0.36, 2.1, 0.22, 0.42], [0.42, 2.16, 0.22, 0.42], [0.02, 1.86, 0.3, 0.34]], ['#5cae84', '#6cc092', '#82d0a4', '#76c89a', '#64b48a', '#8ed8ae']);
  // porte ronde et son cadre, marche, deux fenêtres allumées
  p.ball('#5a3a22', 0, 0.42, 0.44, 0.33, 0.5, 0.14).ball('#b87a42', 0, 0.42, 0.5, 0.26, 0.42, 0.12).ball('#ffe066', 0.15, 0.4, 0.615, 0.035).box('#b8b0bc', 0, 0.02, 0.72, 0.6, 0.08, 0.26, undefined, 0.4);
  for (const s of TWO) p.ball('#5a3a22', s * 0.33, 1.08, 0.31, 0.16, 0.18, 0.08, [0, s * 0.7, 0]).ball('#ffe6a0', s * 0.345, 1.08, 0.345, 0.115, 0.135, 0.07, [0, s * 0.7, 0], true);
  // des étoiles dans les feuilles, et une grande au sommet
  for (const [x, y, z, s] of [[-0.9, 2.16, 0.38, 0.1], [0.86, 2.3, 0.36, 0.11], [-0.34, 2.46, 0.4, 0.09], [0.4, 2.62, 0.36, 0.1], [0.04, 2.1, 0.62, 0.08]]) star(p, x, y, z, s);
  p.cyl('#d8b860', 0, 3.02, -0.18, 0.015, 0.02, 0.2); star(p, 0, 3.2, -0.18, 0.17);
};
const rock = (p) => {
  const g = new THREE.IcosahedronGeometry(1, 2), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)], r = 1 + sin(x * 5 + y * 3) * 0.06 + sin(z * 7 - y * 4) * 0.05; a.setXYZ(i, x * r, y * r, z * r); }
  g.computeVertexNormals();
  p.put(g, '#8a8496', [0, 0.46, 0], [0.54, 0.5, 0.46]).ball('#6a8a4a', -0.05, 0.86, -0.04, 0.34, 0.09, 0.28).ball('#6a8a4a', 0.28, 0.72, 0.12, 0.14, 0.07, 0.12);
  // une plume gravée, qui brille
  p.tube('#d0b8ff', [[-0.12, 0.26, 0.5], [-0.02, 0.44, 0.51], [0.12, 0.62, 0.46]], 0.02, 0.014, true);
  for (const [x, y] of [[-0.05, 0.38], [0.0, 0.47], [0.05, 0.55]]) for (const s of TWO) p.tube('#d0b8ff', [[x, y, 0.505], [x + s * 0.07 - 0.02, y + 0.09 - s * 0.03, 0.49]], 0.014, 0.008, true);
};
/** Trop grands pour une case : ils ont droit à toute leur hauteur. */
export const TALL = new Set(['lamptree_0', 'lamptree_1', 'starhouse']);
export const SYLVE_OBJECTS = {
  spell_grow: obj((p) => { p.cyl('#7a4a2c', -0.08, 0.32, 0, 0.022, 0.036, 0.62, [0, 0, -0.5]).tube('#6ac84a', [[-0.2, 0.12, 0.03], [-0.12, 0.26, 0.05], [-0.1, 0.36, -0.03], [0.02, 0.48, 0.04]], 0.014, 0.01).ball('#8ae86a', -0.02, 0.3, 0.05, 0.06, 0.025, 0.035, [0, 0, 0.6]); star(p, 0.1, 0.68, 0, 0.17, '#ffe066', 0.2); p.ball('#ffffff', 0.1, 0.68, 0.05, 0.045, 0.045, 0.03, undefined, true); }, { lean: 0.2 }),
  moon_petal: obj((p) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; p.ball(i % 2 ? '#e4e0ff' : '#ffffff', sin(a) * 0.18, 0.42 + cos(a) * 0.18, 0, 0.1, 0.17, 0.05, [0, 0, -a]); } p.ball('#a8f4ff', 0, 0.42, 0.05, 0.075, 0.075, 0.05, undefined, true); }),
  star_seed: obj((p) => { p.ball('#a8743e', 0, 0.24, 0, 0.19, 0.22, 0.18).ball('#7a5028', 0, 0.36, 0, 0.2, 0.1, 0.19).cyl('#6ac84a', 0, 0.48, 0, 0.02, 0.03, 0.14); star(p, 0, 0.64, 0, 0.17); }),
  vine_seed: obj(seed('#f0ffb0')),
  lamp_seed: obj(seed('#ffd98a')),
  soil_plot: obj((p) => { p.ball('#5a3a20', 0, 0.02, 0, 0.5, 0.1, 0.43); for (const z of [-0.22, 0, 0.22]) p.ball('#7a5230', 0, 0.09, z, 0.36, 0.055, 0.08); star(p, 0, 0.2, 0.02, 0.1); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.ball(i % 2 ? '#c4bccc' : '#a8a0b4', sin(a) * 0.47, 0.07, cos(a) * 0.4, 0.1, 0.09, 0.09); } }),
  rune_rock: obj(rock),
  lamptree_0: obj(lamptree(false)),
  lamptree_1: obj(lamptree(true)),
  starhouse: obj(starhouse),
};
