// LES ÎLES VOLANTES en vrai volume : Azurine et ses trois petits, le phénix, les moutons-nuages, Orageon, et leurs objets.
// Mêmes règles que marais.js ; les objets (ILES_OBJECTS) sont ajoutés à SYLVE_OBJECTS. Zéphyrin est dans sylve.js, avec les elfes.
import * as THREE from './three.js';
import { tint } from './kit.js';
import { MODELS, PEOPLE, PEOPLE_LOOKS, TWO, beast, beastAnim, flap, spin, wings } from './models.js';

const { sin, cos, PI, abs, sqrt } = Math;
const max0 = (v) => Math.max(0, v);

PEOPLE.zephyrin = { skin: '#e8c4a4', hair: '#e8f0f8', body: '#7ab0c8', bodyDark: '#4a7a98', legs: '#4a7a98' };
PEOPLE_LOOKS.zephyrin = { beard: '#eef4fa', brows: '#d8e4ee', longHair: true };

// ------------------------------------------------------------------ dragons
const beat = (speed, amp, rest) => (j, s) => { beastAnim(j, s); const a = rest + sin(s.t * speed) * amp; j.wR.rotation.z = a; j.wL.rotation.z = -a; };
const dragonnet = ({ skin, dark, belly, wing, crest }) => (k) => {
  const { b, h } = beast(k, { fur: skin, belly, leg: dark, paw: belly, y: 0.36, r: 0.23, len: 0.3, lr: 0.065, head: [0, 0.78, 0.36], hr: 0.25 });
  h.ball(skin, 0, 0.71, 0.54, 0.15, 0.115, 0.15).ball(tint(belly, 0.05), 0, 0.655, 0.55, 0.12, 0.06, 0.125).eyes(0.87, 0.53, 0.135, 0.075, { white: '#fff6d8', look: 0.62 });
  for (const s of TWO) { h.ball(tint(dark, -0.3), s * 0.05, 0.76, 0.685, 0.016).tube(belly, [[s * 0.12, 0.98, 0.3], [s * 0.18, 1.12, 0.22], [s * 0.17, 1.22, 0.24]], 0.035, 0.008).ball(tint(skin, 0.18), s * 0.19, 0.75, 0.5, 0.05, 0.035, 0.03); h.ball(dark, s * 0.25, 0.86, 0.3, 0.05, 0.1, 0.03, [0, 0, -s * 0.7]); }
  for (let i = 0; i < 3; i++) h.cyl(crest, 0, 1.03 - i * 0.05, 0.32 - i * 0.12, 0.004, 0.045, 0.12, [-0.3 - i * 0.3, 0, 0]);
  for (let i = 0; i < 5; i++) b.cyl(crest, 0, 0.66 - i * 0.03, 0.14 - i * 0.12, 0.004, 0.05, 0.13, [-0.4, 0, 0]);
  wings(k, wing, dark, { x: 0.14, y: 0.6, z: -0.02, w: 0.36, d: 0.22 });
  k.part('tail', 0, 0.36, -0.28).tube(skin, [[0, 0.36, -0.26], [0, 0.26, -0.46], [0.08, 0.24, -0.62], [0.12, 0.36, -0.72]], 0.12, 0.03).cyl(crest, 0.13, 0.42, -0.74, 0.004, 0.08, 0.15);
};
MODELS.braisille = [dragonnet({ skin: '#e8704a', dark: '#b04a30', belly: '#ffe2a8', wing: '#ffb07a', crest: '#ffd35a' }), beat(5, 0.25, 0.45), { size: 0.85 }];
MODELS.rafale = [dragonnet({ skin: '#3fa89a', dark: '#2f8478', belly: '#f4e6b0', wing: '#a4ecd8', crest: '#f08a5a' }), beat(8, 0.35, 0.4), { size: 0.85 }];
MODELS.pepin = [dragonnet({ skin: '#a07ad4', dark: '#7050a4', belly: '#f6e2ee', wing: '#d8c0f8', crest: '#8ae0d8' }), beat(3, 0.18, 0.5), { size: 0.9 }];

/** Une aile de dragon, à demi levée : le bras, trois longs doigts, et la peau tendue entre eux. */
const greatWing = (k, s, skin, bone) => {
  const p = k.part(s < 0 ? 'wL' : 'wR', s * 0.16, 0.74, 0);
  const elbow = [s * 0.42, 0.98, 0.02], tips = [[s * 0.92, 1.36, -0.12], [s * 1.02, 0.98, -0.24], [s * 0.72, 0.66, -0.36]];
  p.tube(bone, [[s * 0.14, 0.74, 0], [s * 0.3, 0.9, 0.03], elbow], 0.05, 0.034).ball(bone, ...elbow, 0.045).cyl('#f4ecd0', s * 0.42, 1.05, 0.03, 0.003, 0.022, 0.09);
  for (const t of tips) p.tube(bone, [elbow, [(elbow[0] + t[0]) / 2, (elbow[1] + t[1]) / 2 + 0.05, (elbow[2] + t[2]) / 2], t], 0.024, 0.008);
  const fan = [...tips, [s * 0.17, 0.66, -0.3]];
  for (let i = 0; i < 3; i++) for (const side of TWO) {
    const N = 6, P = [], I = [];
    for (let a = 0; a <= N; a++) for (let c = 0; c <= N; c++) {
      const u = c / N, q = (a / N) * (1 - 0.2 * 4 * u * (1 - u)), bow = 4 * u * (1 - u) * 0.07 * q; // le bord est creusé, la peau un peu gonflée
      P.push(...[0, 1, 2].map((n) => elbow[n] + (fan[i][n] * (1 - u) + fan[i + 1][n] * u - elbow[n]) * q - (n === 2 ? bow - side * 0.004 : 0)));
      if (a < N && c < N) { const k = a * (N + 1) + c, f = [k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1]; I.push(...(side > 0 ? f : f.reverse())); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); p.put(g, tint(skin, i === 1 ? 0.12 : 0), [0, 0, 0]);
  }
};
MODELS.dragonne = [(k) => {
  const S = '#3f8ad0', D = '#285f9c', B = '#f0e6b8', G = '#ffce5a';
  const b = k.part('body', 0, 0.5, 0);
  b.ball(S, 0, 0.5, -0.04, 0.3, 0.27, 0.44).ball(S, 0, 0.56, 0.22, 0.27, 0.28, 0.26).ball(B, 0, 0.44, 0.04, 0.24, 0.23, 0.38).ball(B, 0, 0.55, 0.33, 0.19, 0.23, 0.17);
  // le cou, en S, avec son plastron
  b.tube(S, [[0, 0.6, 0.3], [0, 0.82, 0.46], [0, 1.02, 0.44], [0, 1.18, 0.46]], 0.19, 0.12);
  for (let i = 0; i < 6; i++) b.ball(tint(B, i % 2 ? 0 : -0.06), 0, 0.64 + i * 0.09, 0.46 + sin(i * 0.7) * 0.07, 0.115 - i * 0.008, 0.055, 0.07);
  for (let i = 0; i < 5; i++) b.cyl(G, 0, 1.2 - i * 0.12, 0.31 - i * 0.045, 0.004, 0.045, 0.14, [-0.9, 0, 0]);
  for (let i = 0; i < 6; i++) b.cyl(G, 0, 0.83 - i * 0.02, 0.08 - i * 0.1, 0.004, 0.05, 0.15 - i * 0.008, [-0.4, 0, 0]);
  for (const [x, y, z] of [[0.24, 0.62, 0], [0.27, 0.5, -0.12], [0.22, 0.62, -0.2], [0.25, 0.58, 0.16]]) for (const s of TWO) b.ball(tint(S, 0.14), s * x, y, z, 0.045, 0.035, 0.05);
  // pattes solides, griffes claires
  [['a', -1, 1], ['b', 1, 1], ['c', -1, -1], ['d', 1, -1]].forEach(([n, sx, sz]) => {
    const x = sx * 0.21, z = sz * 0.25 - 0.02, p = k.part(n, x, 0.36, z);
    p.ball(S, x, 0.36, z, 0.12, 0.17, 0.14).cyl(D, x, 0.17, z, 0.075, 0.07, 0.24).ball(D, x, 0.06, z + 0.05, 0.095, 0.06, 0.13);
    for (const q of [-0.05, 0, 0.05]) p.cyl('#fff6dc', x + q, 0.045, z + 0.18, 0.004, 0.02, 0.07, [PI / 2, 0, 0]);
  });
  // la tête : museau long, cornes en arrière, grands yeux doux
  const h = k.part('head', 0, 1.18, 0.46);
  h.ball(S, 0, 1.28, 0.5, 0.19, 0.17, 0.2).ball(S, 0, 1.22, 0.68, 0.13, 0.1, 0.17).ball(tint(B, 0.05), 0, 1.165, 0.66, 0.11, 0.055, 0.16).ball(tint(S, 0.1), 0, 1.29, 0.72, 0.075, 0.045, 0.1);
  h.eyes(1.34, 0.625, 0.115, 0.058, { white: '#fff2b0', look: 0.6 });
  for (const s of TWO) {
    h.ball(D, s * 0.055, 1.275, 0.825, 0.018).ball(D, s * 0.12, 1.405, 0.6, 0.065, 0.02, 0.05, [0.3, 0, -s * 0.25]);
    h.tube(B, [[s * 0.1, 1.4, 0.42], [s * 0.18, 1.52, 0.28], [s * 0.2, 1.64, 0.16], [s * 0.15, 1.74, 0.1]], 0.045, 0.008);
    h.ball(tint(S, -0.1), s * 0.22, 1.26, 0.4, 0.09, 0.05, 0.02, [0, s * 0.5, s * 0.4]).ball(G, s * 0.24, 1.21, 0.38, 0.06, 0.035, 0.018, [0, s * 0.5, s * 0.1]);
  }
  for (const s of TWO) greatWing(k, s, '#8fc8f0', D);
  const t = k.part('tail', 0, 0.45, -0.4);
  t.tube(S, [[0, 0.45, -0.38], [0.05, 0.28, -0.66], [0.22, 0.14, -0.86], [0.46, 0.14, -0.88], [0.6, 0.24, -0.78]], 0.18, 0.03);
  for (const [x, y, z] of [[0.02, 0.5, -0.52], [0.09, 0.36, -0.7], [0.22, 0.27, -0.84], [0.38, 0.23, -0.89]]) t.cyl(G, x, y, z, 0.004, 0.04, 0.12, [-0.5, 0, 0]);
  t.ball(G, 0.64, 0.3, -0.75, 0.1, 0.13, 0.03, [0, 0.5, -0.5]);
}, (j, s) => {
  beastAnim({ ...j, wag: 0 }, s);
  const a = 0.05 + sin(s.t * 1.3) * 0.1;
  j.wR.rotation.z = a; j.wL.rotation.z = -a;
  j.tail.rotation.y = sin(s.t * 0.9) * 0.12;
  j.body.scale.setScalar(1 + sin(s.t * 1.6) * 0.008);
  j.head.rotation.x = sin(s.t * 0.8) * 0.05;
}, { size: 2.1 }];

// ------------------------------------------------------------------ phénix
MODELS.phenix = [(k) => {
  const b = k.part('body', 0, 0.95, 0);
  b.ball('#f0662a', 0, 0.95, 0, 0.17, 0.2, 0.24, [0.5, 0, 0]).ball('#ffc04a', 0, 0.9, 0.09, 0.13, 0.16, 0.14).tube('#f0662a', [[0, 1.04, 0.1], [0, 1.14, 0.15], [0, 1.2, 0.17]], 0.13, 0.1).ball('#e8482a', 0, 1.22, 0.17, 0.125).cyl('#ffd35a', 0, 1.2, 0.33, 0.004, 0.045, 0.14, [PI / 2 + 0.25, 0, 0]).eyes(1.25, 0.27, 0.06, 0.03, { white: null });
  for (const [x, y] of [[-0.07, 0.96], [0.07, 0.96], [0, 0.88], [-0.06, 0.82], [0.06, 0.82]]) b.ball('#ffe08a', x, y, 0.215, 0.04, 0.05, 0.02);
  for (const s of [-1, 0, 1]) b.tube('#ffd35a', [[0, 1.32, 0.12], [s * 0.06, 1.46, 0.06], [s * 0.12, 1.54, -0.04]], 0.024, 0.012).ball('#fff0a0', s * 0.12, 1.55, -0.05, 0.03, 0.03, 0.03, undefined, true);
  for (const s of [-1, 0, 1]) b.tube(s ? '#ff8a2a' : '#ffc04a', [[s * 0.03, 0.85, -0.18], [s * 0.1, 0.7, -0.42], [s * 0.2, 0.42, -0.6], [s * 0.26, 0.32, -0.82]], 0.055, 0.03).ball('#ffe08a', s * 0.27, 0.31, -0.85, 0.06, 0.05, 0.08, undefined, true);
  for (const s of TWO) b.cyl('#c88a2a', s * 0.07, 0.74, 0.02, 0.018, 0.018, 0.14).ball('#c88a2a', s * 0.07, 0.67, 0.05, 0.04, 0.02, 0.06);
  // ailes levées : de longues plumes en éventail, puis une rangée courte et dorée par-dessus
  for (const s of TWO) {
    const p = k.part(s < 0 ? 'wL' : 'wR', s * 0.13, 1.02, 0), arm = [[s * 0.12, 1.0, 0], [s * 0.3, 1.12, -0.01], [s * 0.5, 1.2, -0.02]];
    p.tube('#c83a1a', arm, 0.055, 0.03);
    for (const [n, len, w, z, cols] of [[9, 0.46, 0.06, -0.02, ['#e8482a', '#f0662a', '#ff8a2a']], [7, 0.24, 0.05, 0.03, ['#ffa83a', '#ffc04a']]]) for (let i = 0; i < n; i++) {
      const q = i / (n - 1), a = 1.15 - q * 2.3, l = len * (1 - q * 0.42), x = 0.48 - q * 0.32, y = 1.19 - q * 0.16;
      p.ball(cols[i % cols.length], s * (x + cos(a) * l * 0.5), y + sin(a) * l * 0.5, z - q * 0.03, l * 0.56, w, 0.018, [0, 0, s * a]);
    }
  }
}, flap(3, 0.4), { size: 1.5 }];

// ------------------------------------------------------------------ moutons-nuages
/** Boules posées en spirale sur un œuf : une toison. `keep(z)` : on laisse la place du visage. */
const fleece = (p, [cx, cy, cz], [rx, ry, rz], n, r, cols, skip = () => false) => {
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, q = sqrt(1 - y * y), a = i * 2.39996, x = cos(a) * q, z = sin(a) * q;
    if (skip(x, y, z)) continue;
    const s = r * (0.82 + 0.36 * abs(sin(i * 5.3)));
    p.ball(cols[i % cols.length], cx + x * rx, cy + y * ry, cz + z * rz, s, s * 0.92, s);
  }
};
const sheep = (wool, face, hoof) => (k) => {
  const b = k.part('body', 0, 0.46, 0);
  b.ball(wool[0], 0, 0.5, -0.02, 0.27, 0.23, 0.33);
  fleece(b, [0, 0.5, -0.02], [0.25, 0.2, 0.31], 26, 0.135, wool);
  [['a', -1, 1], ['b', 1, 1], ['c', -1, -1], ['d', 1, -1]].forEach(([n, sx, sz]) => k.part(n, sx * 0.13, 0.32, sz * 0.18).cyl(face, sx * 0.13, 0.17, sz * 0.18, 0.045, 0.038, 0.32).ball(hoof, sx * 0.13, 0.03, sz * 0.18 + 0.015, 0.05, 0.035, 0.06));
  const h = k.part('head', 0, 0.6, 0.26);
  h.ball(face, 0, 0.66, 0.42, 0.125, 0.15, 0.14, [0.35, 0, 0]).ball(tint(face, 0.16), 0, 0.6, 0.52, 0.085, 0.07, 0.07);
  for (const s of TWO) h.ball(face, s * 0.17, 0.68, 0.36, 0.085, 0.032, 0.05, [0, 0, s * 0.35]).ball('#f0a8b8', s * 0.175, 0.677, 0.385, 0.05, 0.018, 0.03, [0, 0, s * 0.35]).ball(tint(face, -0.5), s * 0.028, 0.61, 0.587, 0.01);
  h.eyes(0.71, 0.53, 0.062, 0.042, { look: 0.62 });
  for (const [x, y, z, r] of [[0, 0.83, 0.38, 0.095], [-0.085, 0.8, 0.36, 0.075], [0.085, 0.8, 0.36, 0.075], [0, 0.8, 0.46, 0.07]]) h.ball(wool[0], x, y, z, r);
  k.part('tail', 0, 0.55, -0.33).ball(wool[0], 0, 0.57, -0.38, 0.08);
};
const woolly = (j, s) => { beastAnim({ ...j, wag: 3 }, s); j.body.scale.setScalar(1 + sin(s.t * 1.8) * 0.012); };
MODELS.mouton = [sheep(['#ffffff', '#eef4ff', '#f8fbff', '#e2ecfb'], '#5e5878', '#3c3650'), woolly, { size: 1.05 }];
MODELS.moutongris = [sheep(['#a2a2bc', '#9090ac', '#b0b0c8'], '#4a4660', '#2c2840'), woolly, { size: 0.85 }];

// ------------------------------------------------------------------ nuages d'orage
MODELS.nimbus = [(k) => {
  const b = k.part('body', 0, 0.62, 0);
  b.ball('#56507c', 0, 0.62, 0, 0.27, 0.2, 0.21); fleece(b, [0, 0.62, -0.02], [0.27, 0.16, 0.18], 20, 0.12, ['#6a6490', '#5a5480', '#7a74a0'], (x, y, z) => z > 0.45 && abs(y) < 0.7);
  b.eyes(0.63, 0.2, 0.095, 0.058, { white: '#fff2a0', glow: true }).brows('#2c2848', 0.725, 0.235, 0.1, 0.12, 0.5).ball('#1c1830', 0, 0.52, 0.2, 0.05, 0.018, 0.02);
  const z = k.part('zap', 0, 0.45, 0); for (const [x, q] of [[-0.12, 0], [0.13, 0.08]]) z.tube('#fff2a0', [[x, 0.46, 0.02], [x + 0.06, 0.32 + q, 0.02], [x - 0.03, 0.3 + q, 0.02], [x + 0.03, 0.14 + q, 0.02]], 0.026, 0.008, true);
}, (j, s) => { const y = sin(s.t * 3) * 0.05; j.body.position.y = j.body.userData.rest.y + y; j.zap.position.y = j.zap.userData.rest.y + y; j.zap.scale.set(1, 0.7 + 0.45 * max0(sin(s.t * 9)), 1); }, { size: 0.95 }];
MODELS.orageon = [(k) => {
  const b = k.part('body', 0, 0.75, 0);
  b.ball('#4a4474', 0, 0.8, -0.05, 0.52, 0.45, 0.45);
  fleece(b, [0, 0.8, -0.06], [0.52, 0.42, 0.42], 54, 0.2, ['#5c5688', '#6c669a', '#4e487a', '#7a74a8'], (x, y, z) => z > 0.6 && y > -0.35 && y < 0.75 && abs(x) < 0.5);
  // de la foudre qui court dans la laine
  for (const s of TWO) b.tube('#c8b8ff', [[s * 0.42, 1.08, 0.24], [s * 0.6, 0.94, 0.22], [s * 0.5, 0.82, 0.4], [s * 0.63, 0.64, 0.26]], 0.018, 0.008, true);
  const h = k.part('head', 0, 0.85, 0.3);
  h.ball('#2a2446', 0, 0.86, 0.36, 0.27, 0.29, 0.2, [0.12, 0, 0]).ball('#3a3458', 0, 0.75, 0.5, 0.17, 0.13, 0.11);
  h.eyes(0.95, 0.525, 0.125, 0.072, { white: '#ffe45a', glow: true, look: 0.42 }).brows('#8a84b4', 1.07, 0.55, 0.13, 0.17, 0.5);
  h.ball('#0e0a1c', 0, 0.695, 0.585, 0.09, 0.035, 0.03); for (const x of [-0.045, 0, 0.045]) h.cyl('#ffffff', x, 0.705, 0.61, 0.016, 0.002, 0.045);
  for (const s of TWO) {
    // cornes de bélier
    const P = []; for (let i = 0; i < 9; i++) { const a = i * 0.68, r = 0.27 - i * 0.022; P.push([s * (0.5 + i * 0.03), 1.06 + cos(a) * r, 0.42 - sin(a) * r]); }
    h.tube('#c8b890', [[s * 0.24, 1.1, 0.4], [s * 0.36, 1.27, 0.42], ...P], 0.1, 0.025); for (let i = 0; i < 7; i++) h.ball('#a89468', ...P[i], 0.1 - i * 0.009);
    h.ball('#2a2446', s * 0.3, 0.9, 0.34, 0.1, 0.04, 0.06, [0, 0, s * 0.5]);
  }
  for (const [x, y, z, r] of [[0, 1.17, 0.34, 0.15], [-0.14, 1.13, 0.32, 0.12], [0.14, 1.13, 0.32, 0.12]]) h.ball('#7a74a8', x, y, z, r);
  const z = k.part('zap', 0, 0.45, 0); for (const [x, c] of [[-0.3, 0.05], [0.02, -0.15], [0.32, 0]]) z.tube('#fff2a0', [[x, 0.46, c], [x + 0.1, 0.3, c], [x - 0.05, 0.26, c], [x + 0.05, 0.02, c]], 0.045, 0.012, true);
}, (j, s) => {
  const y = sin(s.t * 2.2) * 0.06;
  for (const n of ['body', 'head', 'zap']) j[n].position.y = j[n].userData.rest.y + y;
  j.body.scale.setScalar(1 + sin(s.t * 3) * 0.018);
  j.zap.scale.set(1, 0.55 + 0.5 * max0(sin(s.t * 8)), 1);
  j.head.rotation.z = sin(s.t * 1.4) * 0.05;
}, { size: 1.75 }];
MODELS.orageon_shield = [(k) => {
  const o = k.part('orbit', 0, 0, 0).ball('#b8d4ff', 0, 0.9, 0, 1.2, 1.06, 1.16);
  for (let i = 0; i < 5; i++) { const y = 0.2 + i * 0.36, r = 1.2 * sqrt(1 - ((y - 0.9) / 1.1) ** 2), P = []; for (let q = 0; q < 8; q++) { const a = i * 1.3 + q * 0.45; P.push([sin(a) * r, y + q * 0.02, cos(a) * r]); } o.tube('#ffffff', P, 0.05, 0.012); }
}, spin(2.2), { glass: true, size: 0.95 }];

// ------------------------------------------------------------------ objets
const obj = (build, opt) => [(k) => void build(k.part('a')), opt];
const cork = (p, y) => p.cyl('#e8f0ff', 0, y, 0, 0.07, 0.08, 0.16).cyl('#a87a4a', 0, y + 0.11, 0, 0.065, 0.075, 0.09);
const spark = (turn) => (p) => { p.ball('#fffbe0', 0, 0.4, 0, 0.15, 0.15, 0.15, undefined, true); for (let i = 0; i < 8; i++) { const a = i * 0.785 + turn, e = (i % 2 ? 0.7 : -0.7), d = [cos(a) * cos(e), sin(e), sin(a) * cos(e)]; p.tube(i % 2 ? '#c8b8ff' : '#fff2a0', [[d[0] * 0.1, 0.4 + d[1] * 0.1, d[2] * 0.1], [d[0] * 0.2 + 0.03, 0.4 + d[1] * 0.2, d[2] * 0.2 - 0.03], [d[0] * 0.33, 0.4 + d[1] * 0.33, d[2] * 0.33]], 0.03, 0.006, true); } };
export const ILES_OBJECTS = {
  spell_echo: obj((p) => {
    p.cyl('#7a4a2c', -0.1, 0.27, 0, 0.022, 0.036, 0.54, [0, 0, -0.42]).ring('#e8c860', 0.0, 0.485, 0, 0.055, 0.018, [PI / 2, 0.42, 0]);
    // un petit coquillage qui chante, et des ronds de son
    p.lathe('#ffd98a', [[0.001, 0.5], [0.05, 0.52], [0.13, 0.66], [0.16, 0.72], [0.13, 0.72], [0.04, 0.58]]);
    for (const [x, r] of [[0.0, 0.1], [0, 0.17], [0, 0.24]]) p.ring('#7ae8ff', x, 0.72 + r * 0.75, 0, r, 0.014, [PI / 2, 0, 0], true);
  }, { lean: 0.15 }),
  cloud_wool: obj((p) => { for (const [x, y, z, r] of [[0, 0.26, 0, 0.19], [-0.17, 0.21, 0.02, 0.14], [0.17, 0.21, 0.02, 0.14], [0.08, 0.34, -0.03, 0.13], [-0.09, 0.33, 0.02, 0.12], [0, 0.18, 0.12, 0.12]]) p.ball(r > 0.15 ? '#ffffff' : '#eaf2ff', x, y, z, r, r * 0.88, r); p.tube('#ffffff', [[0.24, 0.24, 0], [0.32, 0.3, 0], [0.3, 0.38, 0], [0.24, 0.36, 0]], 0.03, 0.012); }),
  wind_stone: obj((p) => { p.ball('#8e96a8', 0, 0.2, 0, 0.27, 0.19, 0.22).ball('#a8b0c0', -0.05, 0.27, 0.03, 0.19, 0.12, 0.16); const P = []; for (let i = 0; i < 12; i++) { const a = i * 0.72, r = 0.13 - i * 0.0095; P.push([cos(a) * r, 0.24 + sin(a) * r, 0.2 - r * 0.25]); } p.tube('#9af0ff', P, 0.016, 0.01, true); }),
  stone_potion: obj((p) => { p.ball('#a88a5c', 0, 0.29, 0, 0.24, 0.23, 0.21).ball('#fff0d0', -0.08, 0.39, 0.14, 0.05, 0.05, 0.03, undefined, true); cork(p, 0.55); for (const [x, y, r] of [[-0.05, 0.2, 0.065], [0.07, 0.23, 0.055], [0.01, 0.32, 0.045]]) p.ball('#e4d8c0', x, y, 0.18, r, r * 0.8, 0.035); }),
  dragon_scale: obj((p) => { p.ball('#3f8ad0', 0, 0.4, 0, 0.25, 0.3, 0.06).ball('#8fc8f0', -0.03, 0.44, 0.035, 0.17, 0.2, 0.045).ball('#d8f0ff', -0.08, 0.52, 0.075, 0.05, 0.07, 0.015, [0, 0, -0.4], true).ball('#ffce5a', 0, 0.36, 0.085, 0.045, 0.07, 0.015, undefined, true).ball('#3f8ad0', 0, 0.16, 0, 0.1, 0.12, 0.05); }, { lean: 0.15 }),
  zap_0: obj(spark(0)),
  zap_1: obj(spark(0.4)),
  bolt: obj((p) => { p.tube('#fff2a0', [[0.1, 2.6, 0], [-0.14, 1.75, 0.04], [0.12, 1.6, 0], [-0.12, 0.85, -0.04], [0.1, 0.75, 0], [0, 0.02, 0]], 0.05, 0.03, true).ball('#fff8d0', 0, 0.05, 0, 0.32, 0.07, 0.3, undefined, true); for (let i = 0; i < 6; i++) { const a = i * 1.05; p.tube('#c8b8ff', [[0, 0.06, 0], [sin(a) * 0.22, 0.14, cos(a) * 0.2], [sin(a) * 0.42, 0.04, cos(a) * 0.38]], 0.025, 0.008, true); } }),
};
