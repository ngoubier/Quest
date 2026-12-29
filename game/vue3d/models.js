// Les personnages de Prébois en vrai volume. Le visage regarde vers +z ; 1 = une case.
import { PlaneGeometry } from './three.js';
import { Kit, tint } from './kit.js';
import { LOOKS } from '../../demos/02-gameplay/hd-people.js';
import { OUTFITS } from '../outfits.js';

const { sin, cos, PI, abs } = Math;
const TWO = [-1, 1];

// ------------------------------------------------------------------ les humains
// Mêmes couleurs que les dessins 2D (demos/02-gameplay/themes.js).
const PEOPLE = {
  player: { skin: '#f2c49b', hair: '#7a4a1a', body: '#3fa34d', bodyDark: '#2a7a36', legs: '#6b4423', hat: 'hood', hatColor: '#3fa34d' },
  elder: { skin: '#e8b88a', hair: '#eeeeee', body: '#5a3a8a', bodyDark: '#3a2a5a', legs: '#3a2a5a', hat: 'hood', hatColor: '#5a3a8a' },
  merchant: { skin: '#f2c49b', hair: '#c4542a', body: '#d8a03a', bodyDark: '#a8701a', legs: '#5a3a1a' },
  guard: { skin: '#d9a07a', hair: '#333333', body: '#8a8a9a', bodyDark: '#5a5a6a', legs: '#4a4a5a', hat: 'helmet', hatColor: '#9a9aaa' },
  gardener: { skin: '#f2c49b', hair: '#e8c040', body: '#5aa04a', bodyDark: '#3a7a2a', legs: '#6b4423', hat: 'cap', hatColor: '#e8d080', hatDark: '#b8a050' },
  seller: { skin: '#c48a6a', hair: '#3a2a1a', body: '#c43a3a', bodyDark: '#8a2a2a', legs: '#3a2a1a' },
  teacher: { skin: '#f2c49b', hair: '#5a2a1a', body: '#3a5ac8', bodyDark: '#2a3a8a', legs: '#2a2a3a' },
  leon: { skin: '#f2c49b', hair: '#c47a2a', body: '#7a3fa3', bodyDark: '#5a2a7a', legs: '#4a3020' },
  carpenter: { skin: '#d9a07a', hair: '#5a3a1a', body: '#8a5a2a', bodyDark: '#5a3a1a', legs: '#3a3a5a', hat: 'cap', hatColor: '#c43a3a', hatDark: '#8a2a2a' },
  fisher: { skin: '#f2c49b', hair: '#dddddd', body: '#2a6a9a', bodyDark: '#1a4a6a', legs: '#4a3a2a', hat: 'cap', hatColor: '#e8d080', hatDark: '#a89050' },
  scholar: { skin: '#e8b88a', hair: '#888888', body: '#3a2a5a', bodyDark: '#2a1a3a', legs: '#2a1a3a', hat: 'hood', hatColor: '#3a2a5a' },
  writer: { skin: '#f2c49b', hair: '#5a3a1a', body: '#2a6a5a', bodyDark: '#1a4a3a', legs: '#3a2a1a', hat: 'cap', hatColor: '#8a2a2a', hatDark: '#5a1a1a' },
};
const DRESS = Object.fromEntries(OUTFITS.map((o) => [o.id, o.look])); // tenues du héros
for (const o of OUTFITS) PEOPLE[o.id] = o.col;
const SIZE = { leon: 0.86 };

function limbs(k, { skin, sleeve, legs, boot, ax = 0.25, ay = 0.62, r = 0.075, foot = 0.1 }) {
  for (const s of TWO) {
    const n = s < 0 ? 'L' : 'R';
    k.part(`arm${n}`, s * ax, ay, 0).tube(sleeve, [[s * ax, ay, 0], [s * (ax + 0.07), ay - 0.12, 0.02], [s * (ax + 0.08), ay - 0.2, 0.05]], r, r * 1.05).ball(skin, s * (ax + 0.08), ay - 0.29, 0.07, r * 0.95);
    k.part(`leg${n}`, s * 0.11, 0.3, 0).cyl(legs, s * 0.11, 0.2, 0, 0.085, 0.08, 0.22).ball(boot, s * 0.11, 0.075, 0.04, foot, 0.075, foot * 1.45);
  }
}

function human(k, who) {
  const c = PEOPLE[who];
  const l = DRESS[who] ?? LOOKS[who] ?? {};
  const hero = !!l.hero;
  const boot = hero ? '#5a3418' : tint(c.legs, -0.4);
  const b = k.part('body', 0, 0.3, 0);
  b.lathe(c.body, [[0.001, 0.24], [0.27, 0.24], [0.275, 0.29], [0.235, 0.44], [0.215, 0.58], [0.15, 0.69], [0.001, 0.72]], 0, 1, 0.82);
  b.lathe(c.bodyDark, [[0.001, 0.225], [0.275, 0.23], [0.283, 0.27], [0.268, 0.3]], 0, 1, 0.83);
  if (!l.armor) b.lathe(hero ? '#5a3418' : tint(c.bodyDark, -0.35), [[0.24, 0.4], [0.252, 0.405], [0.247, 0.455], [0.232, 0.46]], 0, 1, 0.85).box('#e8c860', 0, 0.43, 0.205, 0.09, 0.08, 0.04);
  else {
    b.lathe('#b4b4c4', [[0.25, 0.4], [0.265, 0.45], [0.25, 0.6], [0.16, 0.7]], 0, 1, 0.86);
    for (const s of TWO) b.ball('#c4c4d4', s * 0.25, 0.65, 0, 0.12, 0.09, 0.13);
  }
  if (l.apron) b.ball(l.apron, 0, 0.43, 0.075, 0.205, 0.235, 0.17).ball(tint(l.apron, -0.2), 0, 0.35, 0.2, 0.085, 0.045, 0.05);
  if (hero) b.ball('#8a5a2c', 0.17, 0.36, 0.17, 0.065, 0.075, 0.05);
  if (l.toolbelt) b.cyl('#8a5a2c', 0.2, 0.34, 0.15, 0.022, 0.022, 0.24).box('#a8a8b8', 0.2, 0.46, 0.15, 0.13, 0.065, 0.07);
  if (l.scarf) b.ring(l.scarf, 0, 0.69, 0, 0.15, 0.06, [PI / 2, 0, 0]).box(l.scarf, 0.09, 0.57, 0.2, 0.09, 0.22, 0.05, [-0.1, 0, 0]);
  if (l.quill) b.ball('#f4f4f4', 0.36, 0.45, 0.14, 0.03, 0.15, 0.05, [0.3, 0, -0.3]);

  // tête
  const h = k.part('head', 0, 0.7, 0);
  const skinD = tint(c.skin, -0.18);
  h.ball(c.skin, 0, 0.96, 0, 0.3, 0.275, 0.275);
  if (c.hat !== 'hood' && c.hat !== 'helmet') for (const s of TWO) h.ball(skinD, s * 0.295, 0.93, 0.0, 0.05, 0.065, 0.04);
  h.eyes(0.965, 0.262, 0.105, 0.05, { white: null }).ball(tint(c.skin, -0.06), 0, 0.905, 0.285, 0.035, 0.03, 0.035);
  for (const s of TWO) h.ball(tint(c.skin, -0.05).replace(/^#(..)..../, '#$17a70'), s * 0.175, 0.885, 0.205, 0.045, 0.028, 0.03, [0, s * 0.6, 0]);
  if (!l.beard && !l.mustache) h.ball('#a8504a', 0, 0.845, 0.246, 0.045, 0.014, 0.02);
  if (l.freckles) for (const s of TWO) for (const [x, y] of [[0.13, 0.91], [0.17, 0.925], [0.155, 0.89]]) h.ball(tint(c.skin, -0.35), s * x, y, 0.236, 0.011);
  h.brows(l.brows ?? tint(c.hair, -0.25), 1.045, 0.262, 0.105, 0.085, 0.04);
  if (l.glasses) { for (const s of TWO) h.ring(l.glasses, s * 0.105, 0.965, 0.29, 0.075, 0.013, [0, s * 0.25, 0]); h.cyl(l.glasses, 0, 0.975, 0.305, 0.012, 0.012, 0.07, [0, 0, PI / 2]); }
  if (l.beard) h.ball(l.beard, 0, 0.8, 0.16, 0.215, 0.13, 0.14).ball(l.beard, 0, 0.7, 0.19, 0.13, 0.13, 0.09).ball(tint(l.beard, 0.12), -0.06, 0.862, 0.27, 0.08, 0.03, 0.035, [0, 0, 0.25]).ball(tint(l.beard, 0.12), 0.06, 0.862, 0.27, 0.08, 0.03, 0.035, [0, 0, -0.25]);
  if (l.mustache) for (const s of TWO) h.ball(l.mustache, s * 0.065, 0.86, 0.27, 0.08, 0.03, 0.035, [0, 0, -s * 0.3]);
  // cheveux
  const hood = c.hat === 'hood';
  const hr = c.hair;
  if (!hood) h.ball(hr, 0, 1.0, -0.055, 0.322, 0.29, 0.285);
  for (const [x, y, r] of [[-0.19, 1.1, 0.095], [-0.07, 1.135, 0.1], [0.07, 1.13, 0.1], [0.19, 1.1, 0.095]]) h.ball(hr, x, y, 0.165 - abs(x) * 0.22, r, r * 0.62, r * 0.85, [0.5, 0, -x * 2]);
  if (l.longHair) { h.ball(hr, 0, 0.8, -0.17, 0.27, 0.3, 0.13); for (const s of TWO) h.ball(hr, s * 0.265, 0.84, 0.03, 0.07, 0.21, 0.09); }
  // couvre-chef
  const hc = c.hatColor;
  if (hood) {
    h.ball(hc, 0, 1.015, -0.085, 0.345, 0.32, 0.305);
    h.ring(tint(hc, -0.22), 0, 0.985, 0.075, 0.3, 0.035, [-0.28, 0, 0]);
    if (!hero) h.ball(hc, 0, 0.74, -0.09, 0.24, 0.09, 0.2);
  } else if (c.hat === 'cap') {
    h.ball(hc, 0, 1.12, -0.04, 0.325, 0.2, 0.3).cyl(c.hatDark, 0, 1.105, -0.02, 0.325, 0.33, 0.055).ball(c.hatDark, 0, 1.1, 0.25, 0.22, 0.028, 0.14, [0.12, 0, 0]);
  } else if (c.hat === 'helmet') {
    h.ball(hc, 0, 1.03, -0.03, 0.345, 0.31, 0.315).cyl(tint(hc, -0.25), 0, 1.075, -0.02, 0.35, 0.352, 0.06).box(tint(hc, -0.15), 0, 0.98, 0.29, 0.05, 0.18, 0.05);
    for (const s of TWO) h.ball(hc, s * 0.28, 0.9, 0.06, 0.07, 0.15, 0.13);
    h.ball('#d83a3a', 0, 1.36, -0.08, 0.05, 0.11, 0.2);
  } else if (c.hat === 'wizard') {
    h.cyl(tint(hc, -0.15), 0, 1.13, -0.03, 0.5, 0.52, 0.045).cyl(c.hatDark, 0, 1.19, -0.03, 0.31, 0.32, 0.08);
    h.tube(hc, [[0, 1.17, -0.03], [0, 1.42, -0.06], [0.05, 1.62, -0.16], [0.12, 1.7, -0.32]], 0.3, 0.03);
  } else if (c.hat === 'tricorn') {
    h.ball(hc, 0, 1.13, -0.04, 0.33, 0.24, 0.31);
    for (const a of [0, 2.09, 4.19]) h.box(hc, sin(a + PI) * 0.27, 1.19, cos(a + PI) * 0.27 - 0.03, 0.62, 0.17, 0.06, [0, a, 0]).box(c.hatDark, sin(a + PI) * 0.28, 1.285, cos(a + PI) * 0.28 - 0.03, 0.62, 0.035, 0.075, [0, a, 0]);
  } else if (c.hat === 'crown') {
    crown(h, 1.17, 0.25, hc);
  }
  limbs(k, { skin: c.skin, sleeve: l.armor ? '#9a9aaa' : c.body, legs: c.legs, boot });
  if (hero) {
    // pointe du capuchon, qui retombe et se balance
    if (hood) k.part('tip', 0, 1.2, -0.2, 'head').tube(hc, [[0, 1.16, -0.14], [0.16, 1.2, -0.28], [0.36, 1.08, -0.34], [0.45, 0.86, -0.3]], 0.2, 0.05);
    k.part('cape', 0, 0.68, -0.14).put(capeGeo(0.42, 0.52), l.cape ?? '#a83226', [0, 0.43, -0.2], [1, 1, 1], [0.16, 0, 0]);
    k.part('back', 0, 0.5, -0.2).box('#6a4220', 0.03, 0.52, -0.36, 0.09, 0.5, 0.05, [0.16, 0, -0.5]).box('#c8a040', 0.17, 0.77, -0.33, 0.17, 0.04, 0.06, [0.16, 0, -0.5]).cyl('#4a2a5a', 0.21, 0.84, -0.32, 0.025, 0.025, 0.13, [0.16, 0, -0.5]);
    k.part('swing', 0, 0.5, 0).tube(c.body, [[0.2, 0.6, 0.02], [0.12, 0.54, 0.24]], 0.075).ball(c.skin, 0.07, 0.52, 0.35, 0.075).box('#c8a040', 0.05, 0.52, 0.45, 0.24, 0.06, 0.05).box('#dfe8f4', 0.05, 0.52, 0.8, 0.09, 0.035, 0.66, undefined, 0.3).cyl('#dfe8f4', 0.05, 0.52, 1.18, 0.001, 0.045, 0.12, [PI / 2, 0, 0]);
  }
}
function capeGeo(w, h) { const g = new PlaneGeometry(w, h, 6, 5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / h; p.setX(i, p.getX(i) * (0.8 + v * 0.45)); p.setZ(i, 0.09 * cos(p.getX(i) * 7) - 0.08); } g.computeVertexNormals(); return g; }

function humanAnim(j, s) {
  const a = sin(s.walk) * s.move;
  j.legL.rotation.x = a * 0.85; j.legR.rotation.x = -a * 0.85;
  if (j.armL) { j.armL.rotation.x = -a * 0.8; j.armR.rotation.x = a * 0.8; }
  const bob = abs(sin(s.walk)) * 0.035 * s.move + sin(s.t * 2.2) * 0.006;
  j.body.position.y = j.body.userData.rest.y + bob;
  j.head.position.y = j.head.userData.rest.y + bob * 1.3;
  j.head.rotation.z = a * 0.05;
  if (j.tip) { j.tip.rotation.x = -0.15 * s.move + sin(s.walk * 2) * 0.1 * s.move + sin(s.t * 1.7) * 0.03; j.tip.rotation.z = a * 0.15; }
  if (j.cape) j.cape.rotation.x = 0.3 * s.move + abs(a) * 0.15 + sin(s.t * 2) * 0.03;
  if (j.swing) {
    const on = s.attack != null;
    j.swing.visible = on; j.armR.visible = !on; j.back.visible = !on;
    if (on) { const q = Math.min(1, s.attack * 1.5); j.swing.rotation.y = 1.5 - 2.6 * (1 - (1 - q) ** 2); j.body.rotation.y = j.swing.rotation.y * 0.3; } else j.body.rotation.y = 0;
  }
}

// ------------------------------------------------------------------ quatre pattes
function beast(k, { fur, belly = tint(fur, 0.2), leg = tint(fur, -0.2), y = 0.42, r = 0.2, len = 0.34, lr = 0.055, head = [0, 0.66, 0.42], hr = 0.19, neck = true, paw = leg }) {
  const b = k.part('body', 0, y, 0);
  b.ball(fur, 0, y, 0, r, r * 0.98, len).ball(fur, 0, y + 0.02, len * 0.5, r * 1.02, r * 1.05, len * 0.55).ball(belly, 0, y - r * 0.28, 0.02, r * 0.8, r * 0.78, len * 0.85);
  [['a', -1, 1], ['b', 1, 1], ['c', -1, -1], ['d', 1, -1]].forEach(([n, sx, sz]) => {
    const x = sx * r * 0.62; const z = sz * len * 0.62;
    k.part(n, x, y - r * 0.4, z).cyl(leg, x, (y - r * 0.4) / 2 + 0.03, z, lr * 1.25, lr, y - r * 0.3).ball(paw, x, lr * 0.8, z + lr * 0.5, lr * 1.25, lr * 0.85, lr * 1.6);
  });
  const h = k.part('head', 0, head[1] - hr * 0.5, head[2] - hr * 0.6);
  if (neck) b.tube(fur, [[0, y + r * 0.25, len * 0.65], [0, head[1] - hr * 0.35, head[2] - hr * 0.4]], r * 0.78, hr * 0.75);
  h.ball(fur, ...head, hr, hr * 0.95, hr);
  return { b, h };
}
function beastAnim(j, s) {
  const a = sin(s.walk) * s.move * 0.75;
  j.a.rotation.x = a; j.d.rotation.x = a; j.b.rotation.x = -a; j.c.rotation.x = -a;
  j.body.position.y = j.body.userData.rest.y + abs(sin(s.walk)) * 0.03 * s.move;
  j.head.position.y = j.head.userData.rest.y + abs(sin(s.walk + 0.5)) * 0.035 * s.move + sin(s.t * 2) * 0.008;
  if (j.tail) { j.tail.rotation.y = sin(s.t * (j.wag ?? 7)) * 0.35; }
}
const ears = (h, col, x, y, z, w, hh, inner) => { for (const s of TWO) { h.cyl(col, s * x, y, z, 0.005, w, hh, [-0.1, 0, -s * 0.25]); if (inner) h.cyl(inner, s * x, y - 0.01, z + w * 0.45, 0.004, w * 0.6, hh * 0.75, [-0.1, 0, -s * 0.25]); } };
// ------------------------------------------------------------------ ailes
function wings(k, col, bone, { x = 0.15, y = 0.8, z = 0, w = 0.5, d = 0.24, feather = false } = {}) {
  for (const s of TWO) {
    const p = k.part(s < 0 ? 'wL' : 'wR', s * x, y, z);
    p.tube(bone, [[s * x, y, z + 0.06], [s * (x + w * 0.5), y + 0.07, z + 0.08], [s * (x + w), y, z]], 0.032, 0.016);
    const n = feather ? 5 : 3;
    for (let i = 0; i < n; i++) { const q = (i + 0.6) / n; p.ball(i % 2 && feather ? tint(col, 0.14) : col, s * (x + w * q), y + 0.02 - q * 0.01, z - d * 0.4, (w / n) * 0.75, 0.025, d * (1 - q * 0.35), [0, s * q * 0.5, 0]); }
  }
}
const flap = (speed, amp = 0.75) => (j, s) => { const a = sin(s.t * speed) * amp; j.wR.rotation.z = a; j.wL.rotation.z = -a; const y = sin(s.t * speed + 2) * 0.035; for (const n of ['body', 'wL', 'wR']) j[n].position.y = j[n].userData.rest.y + y; };
function batLike(k, { fur, wing, bone, eye, inner }) {
  const y = 0.85;
  const b = k.part('body', 0, y, 0);
  b.ball(fur, 0, y, 0, 0.2, 0.2, 0.18).ball(tint(fur, 0.15), 0, y - 0.05, 0.05, 0.15, 0.14, 0.15);
  ears(b, fur, 0.11, y + 0.22, 0, 0.075, 0.19, inner);
  b.eyes(y + 0.04, 0.165, 0.075, 0.05, { white: eye, glow: true });
  for (const s of TWO) b.cyl('#ffffff', s * 0.035, y - 0.095, 0.18, 0.016, 0.001, 0.07);
  wings(k, wing, bone, { y });
}

const squash = (sp, k = 0.1) => (j, s) => { const a = sin(s.t * sp); j.body.scale.set(1 - a * k, 1 + a * k, 1 - a * k); };
const gel = (k, col, dark, r = 0.42) => {
  const b = k.part('body', 0, 0, 0);
  b.lathe(col, [[0.001, 0.02], [r * 0.95, 0.02], [r * 1.05, r * 0.2], [r, r * 0.6], [r * 0.82, r * 1.0], [r * 0.48, r * 1.3], [0.001, r * 1.42]]);
  b.lathe(dark, [[r * 0.9, 0.0], [r * 1.07, 0.03], [r * 1.085, r * 0.17], [r * 1.04, r * 0.24]]);
  b.ball(tint(col, 0.75), -r * 0.42, r * 1.05, r * 0.38, r * 0.17, r * 0.09, r * 0.1, [0.5, 0, 0.5]);
  return b;
};
const crown = (p, y, r, gold = '#ffcf3a', glow = false, tipCol = '#ffffff') => { p.lathe(gold, [[r * 0.9, y - 0.02], [r, y], [r * 1.04, y + 0.16], [r * 0.92, y + 0.16], [r * 0.88, y]]); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; const [x, z] = [sin(a) * r, cos(a) * r]; p.cyl(gold, x, y + 0.27, z, 0.012, r * 0.24, 0.26, undefined, glow).ball(tipCol, x, y + 0.41, z, 0.035, 0.035, 0.035, undefined, glow); p.ball(['#e8303a', '#3a8ad8', '#5ac83a'][i % 3], sin(a + 0.45) * r * 1.03, y + 0.08, cos(a + 0.45) * r * 1.03, 0.045); } };
// ------------------------------------------------------------------ catalogue : [construction, animation, options]
export const MODELS = {
  blob: [(k) => gel(k, '#5ac83a', '#2f8a22').eyes(0.36, 0.385, 0.145, 0.085).ball('#1f5a18', 0, 0.2, 0.44, 0.06, 0.02, 0.02), squash(8), { size: 0.92 }],
  flyer: [(k) => batLike(k, { fur: '#6a35a0', wing: '#9a5ad8', bone: '#5a2a8a', eye: '#ffe03a', inner: '#ff9ac8' }), flap(13)],
  boss: [(k) => { const b = gel(k, '#5ac83a', '#2f8a22', 0.92).eyes(0.86, 0.8, 0.29, 0.17).brows('#1f5a18', 1.09, 0.8, 0.29, 0.34, 0.25).ball('#173f12', 0, 0.48, 0.955, 0.22, 0.06, 0.05); for (const s of TWO) b.cyl('#ffffff', s * 0.1, 0.5, 1.0, 0.035, 0.002, 0.09); crown(b, 1.24, 0.42); }, squash(4, 0.05)],
  boss_shield: [(k) => k.part('orbit', 0, 0, 0).ball('#9ad8ff', 0, 0.85, 0, 1.3, 1.2, 1.2), (j, s) => { j.orbit.rotation.y = s.t * 0.3; }, { glass: true }],
  pet: [(k) => {
    const { b, h } = beast(k, { fur: '#b07a40', belly: '#d8a060', leg: '#a06c36', paw: '#d8a060', y: 0.33, r: 0.17, len: 0.26, head: [0, 0.6, 0.3], hr: 0.2 });
    h.ball('#e0ae72', 0, 0.54, 0.47, 0.105, 0.085, 0.1).ball('#1a1a1a', 0, 0.58, 0.57, 0.04, 0.032, 0.028).ball('#ff7a8a', 0, 0.47, 0.52, 0.035, 0.02, 0.04).eyes(0.64, 0.475, 0.085, 0.036, { white: null });
    for (const s of TWO) h.ball('#6a4220', s * 0.195, 0.58, 0.27, 0.05, 0.15, 0.085, [0, 0, s * 0.2]);
    b.ring('#e8303a', 0, 0.44, 0.23, 0.13, 0.03, [PI / 2 - 0.5, 0, 0]).ball('#ffd35a', 0, 0.36, 0.34, 0.035);
    k.part('tail', 0, 0.4, -0.24).tube('#b07a40', [[0, 0.4, -0.22], [0, 0.52, -0.34], [0, 0.64, -0.34]], 0.045, 0.03);
  }, (j, s) => { beastAnim(j, s); j.tail.rotation.y = sin(s.t * 14) * 0.5; }],
};
for (const who of Object.keys(PEOPLE)) MODELS[who] = [(k) => human(k, who), humanAnim, { size: SIZE[who] ?? 1 }];

export function buildModel(name) { const k = new Kit(); MODELS[name][0](k); return k.done(); }
