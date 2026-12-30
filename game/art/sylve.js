// SYLVELUNE en dessins 2D : les animaux et Malombre (formes lisses, repère 16 × 16, sol en y = 15), les objets en lettres,
// les grands arbres (32 × 32). Les modèles 3D : vue3d/sylve.js.
import { fillOf, radial, ell, shape, line } from './kit.js';

const shadow = (c, rx = 5) => ell(c, 8, 15, rx, rx * 0.2, 'rgba(0,0,0,.28)');
const eye = (c, x, y, r = 0.55) => (ell(c, x, y, r, r * 1.2, '#1c1830'), ell(c, x - r * 0.3, y - r * 0.5, r * 0.35, r * 0.35, '#ffffff'));

/** Un animal à quatre pattes : de profil (vers la droite), de face ou de dos. */
function beast(c, dir, step, { fur, dark, belly, muzzle, h = 0, low = 0, head, tail }) {
  shadow(c);
  const s = step ? 0.7 : 0;
  if (dir === 'side') {
    for (const [x, k] of [[4.6, s], [6, -s], [10, s], [11.4, -s]]) line(c, dark, 1.1, [[x, 10.5 - h * 0.5], [x + k, 14.7]]);
    tail(c, 3.4, 9 - h * 0.7, 'side');
    ell(c, 8, 9.6 - h * 0.6, 4.6, 2.7, fillOf(c, [fur, belly], 7, 13));
    line(c, fur, 2.6, [[11, 8.6 - h * 0.6], [12.2, 5.8 - h]]);
    head(c, 12.6, 5 - h, 'side');
    ell(c, 14.2, 5.9 - h, 1.1, 0.8, muzzle);
    eye(c, 12.8, 4.8 - h, 0.45);
    return;
  }
  for (const [x, k] of [[5.8, s], [10.2, -s]]) line(c, dark, 1.4, [[x, 11 - h * 0.4], [x, 14.7 - Math.max(0, k)]]);
  if (dir === 'up') tail(c, 8, 9.4 - h * 0.6, 'up');
  ell(c, 8, 10 - h * 0.5, 3.3, 3.2, fillOf(c, [fur, belly], 7, 14));
  if (dir === 'up') tail(c, 8, 9.4 - h * 0.6, 'up');
  const y = (dir === 'up' ? 0 : low) - h; // low : tête plus basse de face, pour laisser la place d'une corne
  head(c, 8, 5.6 + y, dir);
  if (dir === 'up') return;
  ell(c, 8, 7.2 + y, 1.7, 1.3, muzzle);
  for (const x of [6.4, 9.6]) eye(c, x, 5.4 + y);
}

/** Une licorne : couleurs de la crinière, de la corne et du poil. */
const unicorn = (MANE, HORN, FUR) => (c, dir, step) => {
  const locks = (x, y, w) => MANE.forEach((m, i) => line(c, m, 1.3, [[x + (i - 1) * 0.5, y + i], [x - w, y + 2 + i], [x - w * 0.8, y + 4.6 + i * 0.8]]));
  beast(c, dir, step, {
    fur: FUR, dark: '#d8d4e2', belly: '#dcd8e8', muzzle: '#f0d8e0', h: 1, low: 2.4,
    tail: (k, x, y, d) => MANE.forEach((m, i) => line(k, m, 1.1, d === 'side' ? [[x, y], [x - 1.8 - i * 0.3, y + 1.4], [x - 1.5 + i * 0.4, y + 5]] : [[x, y], [x + (i - 1) * 0.9, y + 2.5], [x + (i - 1) * 1.1, y + 5]])),
    head: (k, x, y, d) => {
      if (d === 'side') locks(x - 1, y - 0.8, 1.4);
      if (d === 'down') for (const s of [-1, 1]) MANE.forEach((m, i) => line(k, m, 1.3, [[x + s * 0.8, y - 1.8], [x + s * (2.9 - i * 0.3), y + 0.4 + i], [x + s * (3 - i * 0.5), y + 3 + i * 1.1]]));
      ell(k, x, y, d === 'side' ? 1.9 : 2.4, d === 'side' ? 1.7 : 2.5, FUR);
      for (const s of d === 'side' ? [-0.8] : [-1.6, 1.6]) shape(k, FUR, [[x + s - 0.5, y - 1.4], [x + s * 1.1, y - 3.4], [x + s + 0.6, y - 1.5]]);
      if (d === 'up') MANE.forEach((m, i) => line(k, m, 1.5, [[x + (i - 1) * 0.8, y - 2], [x + (i - 1) * 0.8, y + 4]]));
      else {
        const hx = d === 'side' ? x + 0.6 : x;
        const w = d === 'side' ? 0.55 : 0.8;
        shape(k, HORN, [[hx - w, y - 1.8], [hx + (d === 'side' ? 1 : 0), y - (d === 'side' ? 5 : 6)], [hx + w, y - 1.8]]);
        if (d === 'side') line(k, MANE[0], 1.1, [[x - 0.4, y - 2.1], [x - 1.2, y - 0.6]]);
        else for (const s of [-1, 1]) line(k, MANE[s < 0 ? 0 : 2], 0.9, [[x + s * 0.9, y - 2.2], [x + s * 1.7, y - 1.1]]);
      }
    },
  });
};
const licorne = unicorn(['#b8b4c4', '#a29eb4', '#cac6d6'], '#98949f', '#f1eff6');
const licornevive = unicorn(['#ff8ac0', '#b888ff', '#7ac0ff'], '#ffce4a', '#fdfaff');
const foal = unicorn(['#ffc65a', '#ffa494', '#fff0b0'], '#ffce4a', '#fffaf0');
const licorneau = (c, dir, step) => (c.save(), c.translate(3, 5.6), c.scale(0.62, 0.62), foal(c, dir, step), c.restore());

function cerf(c, dir, step) {
  beast(c, dir, step, {
    fur: '#f6f3ee', dark: '#cfc8c2', belly: '#ffffff', muzzle: '#fff8f0', h: 0.4,
    tail: (k, x, y) => ell(k, x, y, 0.8, 1.1, '#ffffff'),
    head: (k, x, y, d) => {
      for (const s of [-1, 1]) {
        const b = d === 'side' ? x - 0.8 + s * 0.5 : x + s * 1.1;
        line(k, '#c8b48a', 0.6, [[b, y - 1.4], [b + s * 1.4, y - 3.2], [b + s * 1.2, y - 4.9]]);
        line(k, '#c8b48a', 0.45, [[b + s * 1.3, y - 3], [b + s * 2.7, y - 4.2]]);
        ell(k, b + s * 1.2, y - 5, 0.4, 0.4, '#bff8ff');
        ell(k, b + s * 2.7, y - 4.3, 0.35, 0.35, '#bff8ff');
        shape(k, '#f6f3ee', [[b, y - 1.2], [b + s * 1.9, y - 1.5], [b + s * 0.5, y - 0.2]]);
      }
      ell(k, x, y, d === 'side' ? 1.8 : 2.1, d === 'side' ? 1.6 : 2.2, '#f6f3ee');
      if (d !== 'up') ell(k, d === 'side' ? x + 2.4 : x, d === 'side' ? y + 0.6 : y + 1.1, 0.5, 0.4, '#3a3440');
    },
  });
}

/** Un renard : F = fourrure, D = pattes, B = ventre et museau, E = oreilles, T = bout de la queue ; scarf : son écharpe. */
const fox = ({ F, D, B, M, E, T, N = '#22264a', mark, scarf }) => (c, dir, step) => {
  beast(c, dir, step, {
    fur: F, dark: D, belly: B, muzzle: M, h: -1,
    tail: (k, x, y, d) => {
      const e = d === 'side' ? [x - 2, y - 2.8] : [x + 2.4, y - 1];
      line(k, F, 2.4, [[x, y + 1], [e[0], y], e]);
      ell(k, e[0], e[1] - 0.6, 1.3, 1.6, T);
    },
    head: (k, x, y, d) => {
      if (scarf) ell(k, d === 'side' ? x - 1 : x, y + 2.6, d === 'side' ? 1.9 : 2.7, 1.1, scarf);
      for (const s of d === 'side' ? [-0.9, 0.7] : [-1.8, 1.8]) shape(k, E, [[x + s - 0.9, y - 1.2], [x + s * 1.2, y - 4], [x + s + 0.9, y - 1.2]]);
      ell(k, x, y, d === 'side' ? 2.1 : 2.8, d === 'side' ? 1.8 : 2.3, F);
      if (d !== 'up') ell(k, d === 'side' ? x + 2.6 : x, d === 'side' ? y + 0.6 : y + 1, 0.5, 0.4, N);
      if (mark && d === 'down') ell(k, x, y - 1.4, 0.45, 0.7, mark);
    },
  });
};
const renardlune = fox({ F: '#6472c8', D: '#3c4688', B: '#8c9ae0', M: '#e8ecff', E: '#4a56a4', T: '#eaf4ff', mark: '#eaf4ff' });
/** Le héros changé en renard : roux, avec une écharpe verte. */
const renardmoi = fox({ F: '#ec7a2a', D: '#5a3020', B: '#fff0dc', M: '#fff4e6', E: '#8a3a1a', T: '#fff8ee', N: '#2a1a14', scarf: '#4ab06a' });

/** Un crapaud assis. K : peau, dos, ventre. */
export function toad(c, dir, step, { skin = '#7a9a4a', back = '#566e34', belly = '#e6e2b0', iris = '#ffb02a', specs = false } = {}) {
  const y = step ? 0.5 : 0;
  shadow(c, 6);
  for (const s of [-1, 1]) (ell(c, 8 + s * 4.6, 12.2, 2.5, 2.6, back), ell(c, 8 + s * 5, 14.4, 2.4, 0.8, skin));
  ell(c, 8, 10.6 + y, 5.4, 4.4 - y * 0.5, fillOf(c, [skin, back], 6, 15));
  if (dir !== 'up') ell(c, dir === 'side' ? 9.6 : 8, 12 + y, 3.6, 2.8, belly);
  for (const s of [-1, 1]) line(c, back, 1.2, [[8 + s * 3, 11.6], [8 + s * 2.8, 14.5]]);
  const x = dir === 'side' ? 9 : 8;
  ell(c, x, 7 + y, 4.6, 2.9, skin);
  for (const s of [-1, 1]) {
    ell(c, x + s * 2.7, 4.7 + y, 1.6, 1.6, skin);
    if (dir === 'up') continue;
    ell(c, x + s * 2.7, 4.7 + y, 1.15, 1.15, iris);
    ell(c, x + s * 2.7, 4.8 + y, 0.8, 0.45, '#1c1a10');
    if (specs) { c.strokeStyle = '#d8b040'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(x + s * 2.7, 4.8 + y, 1.7, 1.7, 0, 0, 7); c.stroke(); }
  }
  if (dir !== 'up') line(c, '#3a4a20', 0.5, [[x - 3.2, 8 + y], [x, 8.9 + y], [x + 3.2, 8 + y]]);
  for (const [a, b] of [[4.6, 9.6], [11.6, 9.4], [6, 6.4]]) ell(c, a, b + y, 0.5, 0.4, back);
}
const crapaud = (c, dir, step) => toad(c, dir, step, { skin: '#8a9a5a', back: '#626e3c', specs: true });
const gobedoux = (c, dir, step) => toad(c, dir, step, { skin: '#5a9a8a', back: '#2f6a68', belly: '#f4ecc4' });
/** Crapotin : le petit crapaud qui saute partout. */
export const toadling = (c, step = 0) => (c.save(), c.translate(2, step ? 1.4 : 3.2), c.scale(0.76, 0.76), toad(c, 'down', step, { skin: '#b06a4a', back: '#7a4230', belly: '#f0d0a0', iris: '#e8f060' }), c.restore());

function malombre(c, dir, step) {
  shadow(c, 6);
  for (const s of [-1, 1]) {
    line(c, '#5a4a6a', 0.8, [[8 + s * 1.4, 3], [8 + s * 3.2, 1.2], [8 + s * 3, -0.6]]);
    line(c, '#5a4a6a', 0.6, [[8 + s * 3.1, 1.2], [8 + s * 4.6, 0]]);
  }
  shape(c, '#2c2050', [[8, 2], [12, 6.5], [13.4 + step * 0.3, 15], [2.6 - step * 0.3, 15], [4, 6.5]]);
  for (const x of [5.4, 8, 10.6]) line(c, '#1c1438', 0.6, [[8 + (x - 8) * 0.5, 8], [x, 14.8]]);
  ell(c, 8, 4.8, 3, 3.1, '#2c2050');
  if (dir !== 'up') {
    ell(c, dir === 'side' ? 9 : 8, 5.1, 2.1, 2.2, '#0c0820');
    for (const x of dir === 'side' ? [9.8] : [7, 9]) ell(c, x, 5, 0.6, 0.4, '#6affd8');
    ell(c, 8, 8.8, 0.7, 0.8, '#6affd8');
  }
  line(c, '#3a2c3c', 0.8, [[13.6, 14.8], [13.6, 4]]);
  ell(c, 13.6, 3.2, 1, 1.2, '#6affd8');
}

// ------------------------------------------------------------------ les îles volantes : dragons, phénix, moutons-nuages
/** Un dragon : trapu et tout rond (les petits), ou plus long de cou (Azurine). */
const dragon = ({ skin, dark, belly, wing, crest, tall = 0, plump = 0 }) => (c, dir, step) => {
  const wag = step ? 0.6 : 0;
  shadow(c, 6);
  if (dir === 'side') {
    line(c, skin, 2.4, [[5, 11], [2.6, 11.6 - wag], [0.9, 9.4 - wag]]);
    shape(c, crest, [[1.6, 9.8 - wag], [0.2, 7.2 - wag], [-0.2, 9.8 - wag]]);
    for (const [x, k] of [[5, wag], [10, -wag]]) (line(c, dark, 1.8, [[x, 11], [x + k, 14.4]]), ell(c, x + k + 0.5, 14.5, 1.2, 0.6, belly));
    ell(c, 7.6, 10.4, 4.6, 3.1 + plump, fillOf(c, [skin, dark], 7, 15));
    ell(c, 8.4, 11.8, 3.2, 1.6 + plump, belly);
    shape(c, dark, [[6, 8.6], [2.4, 3.4 - wag * 2], [5.6, 3.8 - wag * 2], [8.8, 2.8 - wag * 2], [9.2, 8.6]]);
    shape(c, wing, [[6.4, 8.2], [3.4, 4.2 - wag * 2], [5.8, 4.6 - wag * 2], [8.4, 3.6 - wag * 2], [8.8, 8.2]]);
    line(c, skin, 2.8, [[10.6, 9.4], [11.8, 6.4 - tall]]);
    for (const y of [4.2, 6.2, 8]) shape(c, crest, [[10 - (y > 7 ? 1 : 0), y - tall], [8.6 - (y > 7 ? 1 : 0), y - 1.2 - tall], [10.4 - (y > 7 ? 1 : 0), y - 1.6 - tall]]);
    ell(c, 11.8, 5 - tall, 2.6, 2.3, skin);
    ell(c, 13.8, 5.9 - tall, 1.9, 1.3, skin);
    ell(c, 14.8, 5.4 - tall, 0.3, 0.3, dark);
    line(c, belly, 0.9, [[11, 3.2 - tall], [9.8, 1 - tall]]);
    eye(c, 12.3, 4.6 - tall, 0.7);
    return;
  }
  for (const s of [-1, 1]) {
    shape(c, dark, [[8 + s * 2.4, 9.4], [8 + s * 7.4, 4.4 - wag], [8 + s * 7.8, 9 - wag], [8 + s * 5.4, 9.4], [8 + s * 4.4, 11.4]]);
    shape(c, wing, [[8 + s * 2.6, 9.2], [8 + s * 6.8, 5.4 - wag], [8 + s * 7, 8.4 - wag], [8 + s * 5, 8.8], [8 + s * 4, 10.6]]);
    ell(c, 8 + s * 2.2, 14.3, 1.5, 0.8, belly);
  }
  ell(c, 8, 11, 3.8 + plump, 3.6, fillOf(c, [skin, dark], 7, 15));
  if (dir === 'down') { ell(c, 8, 11.6, 2.5 + plump, 2.8, belly); for (const y of [10.4, 11.8, 13.2]) line(c, 'rgba(120,80,30,.3)', 0.35, [[6.2, y], [9.8, y]]); }
  else line(c, skin, 2, [[8, 12], [8 + wag, 14.4], [9.6 + wag, 14.8]]);
  ell(c, 8, 5.6 - tall, 3.4, 3, skin);
  for (const s of [-1, 1]) line(c, belly, 0.9, [[8 + s * 1.9, 3.4 - tall], [8 + s * 2.8, 1 - tall]]);
  shape(c, crest, [[7.2, 3.2 - tall], [8, 1.2 - tall], [8.8, 3.2 - tall]]);
  if (dir === 'up') return void [6, 8, 10].forEach((y) => shape(c, crest, [[7.3, y - tall], [8, y - 1.8 - tall], [8.7, y - tall]]));
  ell(c, 8, 7 - tall, 2.3, 1.5, skin);
  for (const s of [-1, 1]) (ell(c, 8 + s * 0.8, 6.7 - tall, 0.3, 0.25, dark), ell(c, 8 + s * 1.8, 5 - tall, 0.95, 1, '#fff4c8'), eye(c, 8 + s * 1.7, 5 - tall, 0.62));
  line(c, dark, 0.4, [[6.8, 7.8 - tall], [8, 8.2 - tall], [9.2, 7.8 - tall]]);
};
const dragonne = dragon({ skin: '#3f8ad0', dark: '#285f9c', belly: '#f0e6b8', wing: '#8fc8f0', crest: '#ffce5a', tall: 0.6 });
const small = (o) => { const d = dragon(o); return (c, dir, step) => (c.save(), c.translate(2, 3.75), c.scale(0.75, 0.75), d(c, dir, step), c.restore()); };
const braisille = small({ skin: '#e8704a', dark: '#b04a30', belly: '#ffe2a8', wing: '#ffb07a', crest: '#ffd35a' });
const rafale = small({ skin: '#4ab8a4', dark: '#2f8478', belly: '#f4ecc0', wing: '#a4ecd8', crest: '#f08a5a' });
const pepin = small({ skin: '#a884d8', dark: '#7656a8', belly: '#f6e6f0', wing: '#d8c0f8', crest: '#8ae0d8', plump: 0.5 });

function phenix(c, dir, step) {
  const up = step ? 1.4 : 0;
  ell(c, 8, 9, 7.6, 7.2, radial(c, 8, 9, 7.6, ['rgba(255,200,90,.45)', 'rgba(255,140,50,.18)', 'rgba(255,120,40,0)']));
  shadow(c, 4);
  const plume = (x, y, x2, y2) => (line(c, '#e8482a', 1.5, [[x, y], [(x + x2) / 2, y + 0.8], [x2, y2]]), line(c, '#ffb83a', 0.7, [[x, y], [(x + x2) / 2, y + 0.8], [x2, y2]]), ell(c, x2, y2, 0.9, 0.9, '#fff0a0'));
  if (dir === 'side') {
    for (const [x2, y2] of [[0.6, 9], [0.8, 12], [2.4, 14.2]]) plume(5.6, 10, x2, y2);
    for (const x of [8, 9.4]) line(c, '#c88a2a', 0.6, [[x, 12], [x, 14.8]]);
    ell(c, 8.4, 9.8, 3.4, 2.9, fillOf(c, ['#f8782e', '#d8401e'], 7, 13));
    shape(c, '#c83a1a', [[9.6, 9.2], [7, 3 - up], [4.4, 3.6 - up], [3.4, 6 - up], [6, 11]]);
    shape(c, '#ffa83a', [[9, 9.2], [7, 4.6 - up], [5.2, 5 - up], [4.8, 7 - up], [6.4, 10.4]]);
    line(c, '#f0602a', 2.4, [[10.4, 8.6], [11.6, 5.6]]);
    ell(c, 11.9, 4.8, 1.9, 1.8, '#f0602a');
    shape(c, '#ffd35a', [[13.4, 4.2], [15.6, 5.4], [13.4, 5.8]]);
    for (const [x, y] of [[10.6, 1.2], [9.6, 2.2]]) line(c, '#ffd35a', 0.7, [[11.4, 3.4], [x, y]]);
    return eye(c, 12.4, 4.5, 0.55);
  }
  for (const s of [-1, 0, 1]) plume(8 + s, 12, 8 + s * 3.4, 14.8 - (s ? 0.6 : 0));
  for (const s of [-1, 1]) {
    shape(c, '#c83a1a', [[8 + s * 2, 8], [8 + s * 5.4, 4.6 - up], [8 + s * 8, 5.4 - up], [8 + s * 7.2, 9.4], [8 + s * 4, 12]]);
    shape(c, '#ffa83a', [[8 + s * 2.2, 8.4], [8 + s * 5.2, 6 - up], [8 + s * 6.8, 6.8 - up], [8 + s * 6, 9.2], [8 + s * 3.6, 11]]);
  }
  ell(c, 8, 10, 3, 3.3, fillOf(c, ['#f8782e', '#d8401e'], 7, 13));
  if (dir === 'down') ell(c, 8, 10.6, 1.9, 2.3, '#ffc04a');
  ell(c, 8, 5.4, 2.3, 2.2, '#f0602a');
  for (const s of [-1, 0, 1]) (line(c, '#ffd35a', 0.7, [[8, 3.6], [8 + s * 1.6, 1.2 + Math.abs(s) * 0.5]]), ell(c, 8 + s * 1.6, 1.1 + Math.abs(s) * 0.5, 0.5, 0.5, '#fff0a0'));
  if (dir === 'up') return;
  shape(c, '#ffd35a', [[7.2, 5.6], [8.8, 5.6], [8, 7.4]]);
  for (const s of [-1, 1]) eye(c, 8 + s * 1.2, 5, 0.55);
}

/** Un mouton-nuage : un nuage avec quatre pattes et une petite tête. */
const sheep = (WOOL, SHADE, FACE) => (c, dir, step) => {
  shadow(c, 5.6);
  const k = step ? 0.6 : 0;
  for (const [x, d] of dir === 'side' ? [[5, k], [7, -k], [10, k], [11.6, -k]] : [[5.8, k], [10.2, -k]]) line(c, FACE, 1.1, [[x, 11], [x + (dir === 'side' ? d : 0), 14.6 - (dir === 'side' ? 0 : Math.max(0, d))]]);
  const puffs = [[4.4, 9.4, 2.7], [11.6, 9.4, 2.7], [8, 10.4, 3.6], [5.8, 7, 2.6], [10.2, 7, 2.6], [8, 6.2, 2.5]];
  for (const [x, y, r] of puffs) ell(c, x, y + 0.5, r, r * 0.92, SHADE);
  for (const [x, y, r] of puffs) ell(c, x - 0.2, y - 0.2, r * 0.9, r * 0.8, WOOL);
  if (dir === 'up') return ell(c, 8, 11.6, 1.2, 1, WOOL);
  const x = dir === 'side' ? 12.8 : 8, y = 8.4;
  for (const s of [-1, 1]) ell(c, x + s * 2.3, y - 0.3, 1.1, 0.6, FACE, s * 0.35);
  ell(c, x, y + 0.3, 1.9, 2.2, FACE);
  ell(c, x, y - 1.5, 1.7, 1, WOOL);
  for (const s of dir === 'side' ? [1] : [-1, 1]) (ell(c, x + s * 0.8, y, 0.62, 0.7, '#ffffff'), ell(c, x + s * 0.75, y + 0.05, 0.36, 0.46, '#1c1830'));
  ell(c, x + (dir === 'side' ? 0.9 : 0), y + 1.6, 0.6, 0.35, '#f0a8b8');
};
const mouton = sheep('#ffffff', '#c2d4ee', '#6a6484');
const moutongris = sheep('#c8c8da', '#8e8eac', '#4a4660');

// ------------------------------------------------------------------ la tour de Malombre
/** Malombre sans sa capuche : un vieil elfe à longue barbe, avec des feuilles neuves sur ses bois. */
function malombrelfe(c, dir, step) {
  shadow(c, 5.4);
  for (const s of [-1, 1]) {
    line(c, '#7a6268', 0.8, [[8 + s * 1.6, 2.8], [8 + s * 3, 1], [8 + s * 2.6, -1]]);
    line(c, '#7a6268', 0.6, [[8 + s * 2.9, 1.2], [8 + s * 4.5, 0.2]]);
    for (const [x, y] of [[2.6, -1.2], [4.8, 0]]) ell(c, 8 + s * x, y, 0.9, 0.5, '#8ad066', s * 0.5);
  }
  shape(c, '#4a3f7a', [[8, 6], [11.4, 8], [12.8 + step * 0.3, 15], [3.2 - step * 0.3, 15], [4.6, 8]]);
  line(c, '#8ae0d8', 0.6, [[3.3, 14.5], [12.7, 14.5]]);
  const x = dir === 'side' ? 9 : 8;
  ell(c, 8, 5.2, 3.3, 3.1, '#d8d4e4');
  if (dir === 'up') return ell(c, 8, 8, 2.8, 3, '#c8c4d8');
  for (const s of dir === 'side' ? [-1] : [-1, 1]) shape(c, '#c8b0a8', [[x + s * 2, 5], [x + s * 4.6, 3.8], [x + s * 2.2, 6.4]]);
  ell(c, x, 5.6, 2.4, 2.2, '#d6beb4');
  shape(c, '#e6e2f0', [[x - 2.3, 6.4], [x, 7.2], [x + 2.3, 6.4], [x + 1.2, 10], [x, 11.6], [x - 1.2, 10]]);
  for (const s of dir === 'side' ? [1] : [-1, 1]) (eye(c, x + s * 1, 5.4, 0.42), line(c, '#b8b4c8', 0.5, [[x + s * 0.5, 4.6], [x + s * 1.6, 4.4]]));
}
function corbeau(c, dir, step) {
  shadow(c, 3.6);
  line(c, '#7a6a82', 1, [[8, 15], [8, 10.6]]);
  line(c, '#7a6a82', 1, [[4.4, 10.8], [11.6, 10.8]]);
  const d = dir === 'side' ? 1 : 0;
  shape(c, '#24243e', [[6.6 - d, 9], [9.4 - d, 9], [8.6 - d * 3.4, 13.4], [7 - d * 3.4, 13]]);
  ell(c, 8, 7.6 - step * 0.2, 2.9, 3.4, fillOf(c, ['#4a4a72', '#2c2c48'], 4, 11));
  if (dir === 'down') ell(c, 8, 8.2, 1.7, 2.3, '#6a6a9a');
  for (const s of d ? [-0.2] : [-1, 1]) ell(c, 8 + s * 2.5, 7.8, 0.9, 2.7, '#24243e', s * 0.15);
  ell(c, 8 + d, 3.8, 2.4, 2.3, '#3a3a5c');
  for (const s of [-1, 0, 1]) line(c, '#24243e', 0.6, [[8 + s * 0.4, 1.8], [7.6 + s * 0.9, 0.2]]);
  if (dir === 'up') return;
  shape(c, '#e8b850', d ? [[11, 3.2], [14.4, 4.6], [11, 5]] : [[7.1, 4.4], [8.9, 4.4], [8, 6.8]]);
  for (const s of d ? [0.6] : [-1, 1]) (ell(c, 8 + d + s * 1.05, 3.5, 0.8, 0.85, '#fff6d0'), ell(c, 8 + d + s * 0.95, 3.6, 0.38, 0.5, '#1c1830'));
}
/** La Porte bavarde : elle remplit toute sa case. */
function porte(c, dir, step) {
  P0(c, 0, -3, 16, 18.6, '#4a2c1e');
  for (let i = 0; i < 4; i++) P0(c, 0.7 + i * 3.7, -2.4, 3.3, 17.4, i % 2 ? '#94643f' : '#865738');
  for (const y of [-0.8, 12.6]) { P0(c, 0.4, y, 15.2, 1.5, '#6a6a8c'); for (const x of [2, 6, 10, 14]) ell(c, x, y + 0.75, 0.4, 0.4, '#b0b0cc'); }
  if (dir === 'up') return;
  for (const s of [-1, 1]) {
    ell(c, 8 + s * 2.9, 3.8, 1.6, 1.7, '#fff6dc');
    ell(c, 8 + s * 2.6, 4, 0.8, 1, '#1c1210');
    line(c, '#3a2014', 0.8, [[8 + s * 1.4, 2], [8 + s * 4.4, 1.5 + step * 0.3]]);
    line(c, '#6a6a8c', 0.9, [[8, 8.4], [8 + s * 3, 8.9], [8 + s * 5, 7.6]]);
  }
  ell(c, 8, 6.6, 1.5, 1.7, '#a8744c');
  ell(c, 8, 10.4, 2.6, 0.9 + step * 0.3, '#2c1410');
  ell(c, 8, 10.8, 1.5, 0.4, '#c8606a');
}
const P0 = (c, x, y, w, h, col) => ((c.fillStyle = col), c.fillRect(x, y, w, h));
/** Une petite lumière ronde, avec trois rayons sur la tête. */
function glim(c, x, y, r) {
  ell(c, x, y, r * 2, r * 2, radial(c, x, y, r * 2, ['rgba(255,236,150,.75)', 'rgba(255,214,90,.25)', 'rgba(255,214,90,0)']));
  for (const s of [-1, 0, 1]) line(c, '#ffe27a', r * 0.28, [[x + s * r * 0.4, y - r * 0.8], [x + s * r * 0.8, y - r * (s ? 1.4 : 1.7)]]);
  ell(c, x, y, r, r, '#ffd35a');
  ell(c, x, y - r * 0.05, r * 0.86, r * 0.82, '#fff4c0');
}
function lueur(c, dir, step) {
  ell(c, 8, 14.8, 2.6, 0.5, 'rgba(0,0,0,.2)');
  const y = 8.6 - step * 0.8;
  glim(c, 8, y, 3.6);
  if (dir === 'up') return;
  const d = dir === 'side' ? 1.2 : 0;
  for (const s of [-1, 1]) (eye(c, 8 + d + s * 1.3, y - 0.3, 0.55), ell(c, 8 + d + s * 2.1, y + 0.9, 0.5, 0.3, '#ffb08a'));
  ell(c, 8 + d, y + 1.1, 0.5, 0.35, '#c86a3a');
}
/** Un éclat d'ombre : le tir de Malombre. */
export function umbra(c, s) {
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + s * 0.6; line(c, '#5a3aa8', 1, [[8 + Math.cos(a) * 2, 8 + Math.sin(a) * 2], [8 + Math.cos(a + 0.5) * 4.6, 8 + Math.sin(a + 0.5) * 4.6], [8 + Math.cos(a + 1) * 5.8, 8 + Math.sin(a + 1) * 5.8]]); }
  ell(c, 8, 8, 3.8, 3.8, '#2c1c5c');
  ell(c, 8, 8, 1.9, 1.9, radial(c, 8, 8, 2, ['#d8fff4', '#6affd8']));
}
/** La Grande Lanterne (32 × 32). */
export function beacon(c, lit) {
  if (lit) ell(c, 16, 15, 16, 15, radial(c, 16, 15, 16, ['rgba(255,236,160,.8)', 'rgba(255,214,110,.3)', 'rgba(255,214,110,0)']));
  const G = lit ? '#e8c050' : '#8a8294';
  ell(c, 16, 30, 9, 1.8, 'rgba(0,0,0,.3)');
  shape(c, '#5a5474', [[7.6, 30.4], [24.4, 30.4], [22, 26.4], [10, 26.4]]);
  shape(c, '#7a7296', [[10.4, 27], [21.6, 27], [18.6, 22.4], [13.4, 22.4]]);
  shape(c, G, [[8.6, 20.6], [23.4, 20.6], [20, 23.2], [12, 23.2]]);
  ell(c, 16, 14.4, 6.2, 6.6, lit ? radial(c, 16, 14, 7, ['#ffffff', '#fff0b0', '#ffc84a']) : fillOf(c, ['#6a6682', '#45415c'], 8, 21));
  for (const x of [8.6, 13, 19, 23.4]) line(c, G, 0.9, [[16 + (x - 16) * 0.86, 20.6], [x, 14.4], [16 + (x - 16) * 0.86, 8.4]]);
  shape(c, G, [[8.4, 8.8], [23.6, 8.8], [22.6, 7.4], [9.4, 7.4]]);
  shape(c, lit ? '#4a6ac0' : '#4a4668', [[8.4, 7.6], [23.6, 7.6], [19, 4.4], [16.6, 0.6], [15.4, 0.6], [13, 4.4]]);
  ell(c, 16, 0.8, 1, 1, G);
}
/** Le ciel de nuit, sous la tour : des étoiles et un peu de brume. */
export function nightHole(c, o) {
  const r = o.rng;
  for (let i = 0; i < 2; i++) { const x = r.int(0, 15), y = r.int(0, 15); ell(c, x, y, r.int(4, 8), 1.8, 'rgba(120,110,200,.2)'); }
  for (let i = 0; i < 3; i++) ell(c, r.int(1, 15), r.int(1, 15), 0.35, 0.35, i ? 'rgba(255,255,255,.55)' : '#bff4ff');
}

/** Perline, la maman dauphin : dressée hors de l'eau, au milieu de ses ronds. */
function perline(c, dir, step) {
  const y = step * 0.4;
  for (const [r, a] of [[6.6, 0.35], [5, 0.7]]) ell(c, 8, 13.8, r, r * 0.26, `rgba(230,250,255,${a})`);
  if (dir === 'side') {
    shape(c, '#b84a82', [[5.4, 7 + y], [2.6, 9.4 + y], [5.6, 10.6 + y]]);
    shape(c, fillOf(c, ['#e888b8', '#d86aa0'], 3, 14), [[4.8, 14], [5, 7 + y], [7, 2.8 + y], [10, 2.6 + y], [11.6, 5 + y], [11.4, 14]]);
    shape(c, '#fde6f0', [[9, 14], [9.8, 8 + y], [11.4, 6.6 + y], [11.6, 14]]);
    shape(c, '#e888b8', [[10.8, 3.8 + y], [15.2, 5.4 + y], [15, 6.6 + y], [11, 6.8 + y]]);
    line(c, '#b84a82', 0.35, [[11, 6.1 + y], [14.9, 6 + y]]);
    shape(c, '#c85a92', [[8.4, 9 + y], [6.4, 12.6 + y], [9.6, 10.8 + y]]);
    return eye(c, 9.9, 4.9 + y, 0.65);
  }
  for (const s of [-1, 1]) shape(c, '#c85a92', [[8 + s * 2.8, 8 + y], [8 + s * 6.2, 11.6 + y], [8 + s * 3, 11 + y]]);
  shape(c, fillOf(c, ['#e888b8', '#d86aa0'], 3, 14), [[4.6, 14], [4.8, 7.4 + y], [5.6, 3.6 + y], [8, 2 + y], [10.4, 3.6 + y], [11.2, 7.4 + y], [11.4, 14]]);
  if (dir === 'up') return shape(c, '#b84a82', [[7.2, 7 + y], [8, 5.4 + y], [8.8, 7 + y], [8, 11 + y]]);
  ell(c, 8, 11.4 + y * 0.5, 2.3, 2.6, '#fde6f0');
  ell(c, 8, 7.2 + y, 1.7, 1.5, '#f4a8cc');
  line(c, '#b84a82', 0.4, [[6.7, 7.5 + y], [8, 8.1 + y], [9.3, 7.5 + y]]);
  for (const s of [-1, 1]) eye(c, 8 + s * 2, 5 + y, 0.65);
}

export const SYLVE_FOLK = { malombrelfe, corbeau, porte, lueur, licorne, licornevive, licorneau, cerf, renardlune, malombre, renardmoi, crapaud, gobedoux, dragonne, braisille, rafale, pepin, phenix, mouton, moutongris, perline };

/** Feu follet : une flamme bleue avec deux yeux. */
export function wisp(c, step = 0) {
  const y = step ? -0.6 : 0;
  ell(c, 8, 14.8, 3, 0.6, 'rgba(60,80,220,.3)');
  ell(c, 8, 9 + y, 5.4, 5.6, radial(c, 8, 9 + y, 5.6, ['rgba(130,150,255,.55)', 'rgba(90,110,240,.25)', 'rgba(90,110,240,0)']));
  shape(c, '#5a6af0', [[4.4, 9.6 + y], [4, 6 + y], [6, 7 + y], [7.6 + step * 0.5, 2 + y], [9.8, 6.4 + y], [11.8, 5.4 + y], [11.6, 9.6 + y], [10, 12.6 + y], [6, 12.6 + y]]);
  ell(c, 8, 10 + y, 2.5, 2.4, '#c8d8ff');
  for (const x of [7, 9]) ell(c, x, 9.4 + y, 0.5, 0.8, '#14183a');
  ell(c, 8, 11.2 + y, 0.6, 0.35, '#14183a');
}

// ------------------------------------------------------------------ images de deux cases sur deux (32 × 32, sol en y = 31)
const bark = (c, pts, w) => (line(c, '#4a3524', w + 1, pts), line(c, '#7d6048', w, pts));
export function lamptree(c, lit) {
  ell(c, 16, 30, 7, 1.6, 'rgba(0,0,0,.3)');
  bark(c, [[16, 30], [15.4, 22], [16.4, 14]], 3.4);
  const arms = [[[16, 18], [10, 14], [7, 15.5]], [[16.3, 15], [22, 11], [25, 13]], [[16.4, 14], [14, 8], [10.5, 7.5]], [[16.4, 14], [18, 7], [20, 5.5]]];
  for (const a of arms) bark(c, a, 1.3);
  for (const [x, y, r] of [[9, 12, 4], [16, 8, 5], [23, 9.6, 4.2]]) {
    ell(c, x, y, r, r * 0.8, lit ? '#3f8a6a' : '#5a5670');
    ell(c, x - r * 0.25, y - r * 0.25, r * 0.6, r * 0.45, lit ? '#6cc49a' : '#726e88');
  }
  for (const [x, y] of [[7, 19], [25, 17], [12, 14.5], [20, 13.5]]) {
    line(c, '#4a3524', 0.4, [[x, y - 4], [x, y - 1.6]]);
    if (lit) ell(c, x, y, 3.6, 3.6, radial(c, x, y, 3.6, ['rgba(255,230,150,.8)', 'rgba(255,210,110,.3)', 'rgba(255,210,110,0)']));
    ell(c, x, y, 1.5, 2, lit ? '#ffe9a0' : '#8a859a');
    if (lit) ell(c, x - 0.4, y - 0.6, 0.5, 0.7, '#ffffff');
  }
}

export function starhouse(c) {
  ell(c, 16, 30, 14, 2, 'rgba(0,0,0,.3)');
  shape(c, '#4a3524', [[7, 13], [25, 13], [25, 24], [29, 30.6], [3, 30.6], [7, 24]]);
  shape(c, '#8a6a4c', [[8, 13], [24, 13], [24, 24], [27.4, 30], [4.6, 30], [8, 24]]);
  for (const x of [10.5, 21.5]) line(c, '#6a4e36', 0.7, [[x, 15], [x + (x > 16 ? 1.5 : -1.5), 29]]);
  for (const [x, y, r] of [[7, 11, 6], [25, 11, 6], [16, 7, 7.4], [16, 13, 5]]) ell(c, x, y, r, r * 0.8, '#3a7a5a');
  for (const [x, y, r] of [[6, 9.6, 4.4], [24, 9.6, 4.4], [15, 5.4, 5.6]]) ell(c, x, y, r, r * 0.7, '#62b484');
  for (const [x, y] of [[5, 12], [11, 4], [20, 6], [27, 10], [16, 11]]) shape(c, '#ffe88a', [[x, y - 1.6], [x + 0.5, y - 0.4], [x + 1.6, y], [x + 0.5, y + 0.4], [x, y + 1.6], [x - 0.5, y + 0.4], [x - 1.6, y], [x - 0.5, y - 0.4]]);
  ell(c, 16, 24.6, 4, 5.6, '#4a2c18');
  ell(c, 16, 24.8, 3.2, 4.8, '#b0743e');
  ell(c, 17.8, 25.4, 0.5, 0.5, '#ffe066');
  for (const x of [9.8, 22.2]) (ell(c, x, 20.4, 1.9, 2.1, '#4a2c18'), ell(c, x, 20.4, 1.4, 1.6, '#ffe6a0'), line(c, '#4a2c18', 0.4, [[x, 18.8], [x, 22]]), line(c, '#4a2c18', 0.4, [[x - 1.4, 20.4], [x + 1.4, 20.4]]));
}

/** Objets : douze lignes de douze lettres (couleurs : art/tresors.js). */
export const SYLVE_ART = {
  spell_lift: '.....p......|....pPp.cc..|...pppPc.yc.|....ppp.cc..|.....p.n....|......nN....|.....nN.....|....nN......|...nN.......|..nN........|.nN.........|............',
  silver_flute: '..........ww|.........wws|........wks.|.......wss..|......wks...|.....gss....|....wks.....|...wss......|..wks.......|.gss........|.gs.........|............',
  grimoire: '............|..PPPPPPPP..|.PpppppppPi.|.PgpppppgPi.|.PpppygppPi.|.PppgyyggPi.|.PpppggppPi.|.PppgppgpPi.|.PgpppppgPi.|.PpppppppPi.|.PPPPPPPPPi.|..iiiiiiii..',
  lost_book: '............|...BBBBBB...|..BbbbbbBi..|..BbggggBi..|..BbbbbbBi..|..BbbgbbBi..|..BbgggbBi..|..BbbgbbBi..|..BbbbbbBi..|..BBBBBBBi..|...iiiiii...|............',
  fly_book: '............|............|.ii......ii.|iiii....iiii|isiii..iiisi|iisiiBBiisii|isiiiBBiiisi|BiisiBBisiiB|BBiiiBBiiiBB|..BBBBBBBB..|.....BB.....|............',
  star_berry: '.....e......|....eEe.....|...eeE.e....|..ppp..ppp..|.pmpPppgpPp.|.pppPppppPp.|..pPpppPPp..|....pppp....|...pgppPp...|...ppppPp...|....pPPp....|............',
  moon_shroom: '............|....cccc....|..cccwcccC..|.ccwcccccCC.|.cccccwccCC.|.CCiiiiiiCC.|....iiis....|....iiis.cc.|.cc.iiisccCC|cccCiiis.ii.|.ii.iiis.is.|.is.isss.is.',
  friend_potion: '.....nn.....|.....nN.....|....wwss....|.....ww.....|....wccs....|...wmmmms...|..wmwmmmMs..|..wmmmgmMs..|..wmmmmmMs..|...wmmMMs...|....ssss....|............',
  lynx_potion: '.....nn.....|.....nN.....|....wwss....|.....ww.....|.....wo.....|....wooO....|....wooO....|...wokoko...|...wooooO...|..woooyooO..|..wOooooOO..|...ssssss...',
  spell_grow: '.....g......|....gyg..e..|..ggyyygg...|...gyyyg..e.|...gg.gg....|......nN.e..|.....nNe....|....nNee....|...nNeE.....|..nN.E......|.nN.........|.N..........',
  moon_petal: '............|....www.....|...wssw.ww..|...wsswwssw.|....wwccwssw|..wwwccwww..|.wsswwwww...|.wssw.wssw..|..ww..wssw..|.......ww...|............|............',
  spell_fox: '..o.....o...|..oo...oo...|..oOoooOo...|..owooowo...|...wwNww..e.|....www.....|.e..nN......|....nN...e..|...nN.......|..nN........|.nN.........|............',
  silver_lily: '............|.....ww.....|..w..ww..w..|..ww.ss.ww..|...wsssssw..|.ww.syys.ww.|..wwsyyssw..|...wssssw...|.gggGssGggg.|gggggggGGggG|.ggGgggggGG.|...GGGGGG...',
  gold_moss: '............|.....y......|..y..y..y...|...y.o.yo...|..yyoyoyy.y.|.yoyyyyoyyo.|.yyoywyyoyy.|yyyyyoyyywyo|yoyywyyoyyyo|.ooyyyyyooo.|...NNNNNN...|............',
  feather_potion: '.....nn.....|.....nN.....|....wwss....|.....ww.....|....wccs....|...wcwccs...|..wccwwccs..|..wccwwcCs..|..wcwwccCs..|...wcccCs...|....ssss....|............',
  toadlet: '............|............|..gg....gg..|.gyyg..gyyg.|.gyNg..gNyg.|.gggggggggg.|.gNggggggNg.|..gNNNNNNg..|.GggyyyyggG.|GGgyyyyyygGG|.GG.G..G.GG.|............',
  phoenix_feather: '.........yy.|.......yyoy.|......yoroy.|.....yorroy.|....yorwroy.|...yorwroy..|...orwrroy..|..yrwrroy...|..owrroy....|..wrroy.....|.w..........|w...........',
  spell_echo: '............|......c...c.|....c..c...c|...yy..c.c.c|..yoyy..c.c.|..yooyyc.c.c|...yyyy.c...|....nn..c...|...nN.......|..nN........|.nN.........|............',
  cloud_wool: '............|............|....www.....|...wwwwww...|.wwwwwwwwww.|wwwwwwwwwwww|wwwwwwwwwwsw|.swwwwwwwss.|..ssswwsss..|....sss.....|............|............',
  wind_stone: '............|............|....ssss....|...swwwss...|..swwssssn..|..swsccssn..|.ssscsscssn.|.sssscsssnn.|.nsssssssnn.|..nnsssnnn..|...nnnnnn...|............',
  stone_potion: '.....nn.....|.....nN.....|....wwss....|.....ww.....|....wnns....|...wnynns...|..wnynnnNs..|..wnnnnnNs..|..wnnynnNs..|...wnnnNs...|....ssss....|............',
  dragon_scale: '............|...cccccc...|..cwwccccb..|.cwwccccccb.|.cwccccccbb.|.cccyyyccbb.|.ccccyccbbb.|..ccccccbb..|..cccccbbb..|...cccbbb...|....cbbb....|.....bb.....',
  little_light: '.....y......|...y.y..y...|............|....gyyg....|..yygwwgyy..|...gywwyg...|...yywwyy...|...gyyyyg...|..y.gggg.y..|............|....y..y....|............',
  star_staff: '.....y...g..|..p.yyy.....|....yywyy...|..nyywwyyy..|..n.yywyy...|..nn.yyy..c.|...nn.y.....|....nn......|...nN.......|..nN........|.nN.........|............',
  star_seed: '.....g......|....gyg.....|.gggyyyggg..|..gyyyyyg...|...gywyg....|..gyyyyyg...|..ggg.ggg...|...nnnnn....|..nNnnnNn...|..nnnNnnn...|...NnnnN....|....NNN.....',
};

// ------------------------------------------------------------------ le marais : tuiles et petites choses (repère 16 × 16)
export function burrow(c, shut) {
  ell(c, 8, 13.6, 7.6, 2, 'rgba(0,0,0,.25)');
  ell(c, 8, 9.6, 7.4, 5.6, '#5e4028');
  ell(c, 8, 9, 6.8, 5, fillOf(c, ['#94704a', '#6e4e30'], 4, 14));
  for (const [x, y] of [[3, 7.4], [6, 4.8], [10, 4.6], [13, 7.2]]) ell(c, x, y, 1.8, 1, '#6a9a4a');
  ell(c, 8, 10.6, 3.9, 3.7, '#1c1210');
  ell(c, 8, 12.4, 3, 1.5, '#38261a');
  if (shut) for (const [x, y, r] of [[6.4, 12.2, 1.7], [9.6, 12.2, 1.8], [8, 9.6, 1.8], [5.8, 9.9, 1.2], [10.4, 9.7, 1.3]]) (ell(c, x, y, r, r * 0.85, '#6e6876'), ell(c, x - 0.3, y - 0.35, r * 0.7, r * 0.5, '#a8a2b0'));
}
export const tongue = (c, tip) => (ell(c, 8, 12, tip ? 5 : 4.2, tip ? 4 : 2.8, '#a83a5a'), ell(c, 8, 11.4, tip ? 4.4 : 4.2, tip ? 3.3 : 2, '#f07a9a'), ell(c, 6.8, 10.4, 1.4, 0.6, '#ffc0d0'));
export const mud = (c, s) => (ell(c, 8, 8, 4.8 + s * 0.4, 4.4 - s * 0.4, '#4a3a22'), ell(c, 7.6, 7.4, 3.8, 3.2, '#7a6238'), ell(c, 6.6, 6.2, 1.2, 0.8, '#c0a468'), ell(c, 12.6 - s, 11.4, 1, 1, '#5a4628'));
/** Grandes feuilles rondes posées sur l'eau. */
export function lilypads(c, o) {
  const r = o.rng, green = ['#3f8a4c', '#4a9a50', '#579f4a'];
  for (const [x, y, k] of [[5.4 + r.int(0, 1), 5.6, 5], [11.4, 11 + r.int(0, 1), 4.4], [12.6, 3.4, 2.8], [3.6, 13, 2.8]]) {
    ell(c, x + 0.3, y + 0.6, k, k * 0.82, 'rgba(8,20,24,.45)');
    ell(c, x, y, k, k * 0.82, '#2c6438');
    ell(c, x, y - 0.25, k * 0.92, k * 0.72, green[r.int(0, 2)]);
    const a = r.int(0, 5);
    shape(c, '#1f4a50', [[x, y], [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.82], [x + Math.cos(a + 0.45) * k, y + Math.sin(a + 0.45) * k * 0.82]]);
    for (const q of [1.2, 2.4, 3.6, 4.8]) line(c, 'rgba(190,240,160,.5)', 0.25, [[x, y], [x + Math.cos(a + q) * k * 0.75, y + Math.sin(a + q) * k * 0.58]]);
  }
}
/** La vase : brune, avec des traînées et des bulles qui éclatent. */
export function bog(c, o) {
  const r = o.rng, f = o.frame ?? 0;
  for (let i = 0; i < 5; i++) ell(c, r.int(1, 15), r.int(1, 15), r.int(2, 5), r.int(1, 2) * 0.6, i % 2 ? 'rgba(120,96,50,.5)' : 'rgba(40,30,18,.45)');
  for (let i = 0; i < 2; i++) { const x = r.int(3, 13), y = r.int(3, 13), q = 0.9 + ((i + f) % 2) * 0.7; ell(c, x, y, q, q * 0.8, '#3c2e18'); ell(c, x, y - 0.15, q * 0.8, q * 0.6, '#8c7440'); ell(c, x - q * 0.3, y - q * 0.4, q * 0.25, q * 0.2, '#e0d090'); }
}

// ------------------------------------------------------------------ les îles volantes : tuiles, foudre, petit nuage noir
/** Le ciel, vu de haut : des bancs de nuages, loin en dessous. */
export function skyHole(c, o) {
  const r = o.rng;
  for (let i = 0; i < 3; i++) { const x = r.int(0, 15), y = r.int(0, 15), w = r.int(4, 8); ell(c, x, y, w, w * 0.4, 'rgba(255,255,255,.22)'); ell(c, x - 1, y - 0.6, w * 0.6, w * 0.24, 'rgba(255,255,255,.3)'); }
}
/** Un nuage épais, sur lequel on marche. */
export function cloudTop(c, o) {
  const r = o.rng;
  for (const [x, y] of [[2, 3], [8, 2.4], [14, 3.4], [2.4, 9], [8, 9], [14, 9.4], [3, 14], [9, 14.4], [14, 14]]) ell(c, x, y + 0.9, 4.2, 3.4, '#c4d6ee');
  for (const [x, y] of [[2, 3], [8, 2.4], [14, 3.4], [2.4, 9], [8, 9], [14, 9.4], [3, 14], [9, 14.4], [14, 14]]) ell(c, x + r.int(0, 1) - 0.5, y, 3.9, 2.9, '#ffffff');
  for (let i = 0; i < 3; i++) ell(c, r.int(2, 13), r.int(2, 13), 1.8, 0.6, 'rgba(180,204,236,.5)');
}
/** Des rafales qui filent sur le pont. */
export function galeWind(c, o) {
  const f = (o.frame ?? 0) * 7;
  for (const [x, y, w] of [[0, 3, 9], [6, 7.6, 8], [2, 12.4, 10]]) {
    const a = ((x + f) % 16) - 3;
    line(c, 'rgba(70,130,190,.75)', 0.9, [[a, y], [a + w * 0.5, y - 0.9], [a + w, y]]);
    line(c, 'rgba(70,130,190,.75)', 0.7, [[a + w, y], [a + w + 1.4, y - 1], [a + w + 0.6, y - 2]]);
  }
}
export function nimbus(c, s) {
  const y = s ? -0.7 : 0;
  shadow(c, 4.4);
  for (const [x, h, r] of [[4.2, 8.6, 2.9], [11.8, 8.6, 2.9], [8, 9.4, 3.8], [6, 6.2, 2.9], [10, 6, 3]]) (ell(c, x, h + y + 0.5, r, r * 0.9, '#3a3658'), ell(c, x - 0.2, h + y - 0.3, r * 0.88, r * 0.76, '#6a6490'));
  for (const k of [-1, 1]) (ell(c, 8 + k * 1.9, 8.2 + y, 1, 1.1, '#fff2a0'), ell(c, 8 + k * 1.7, 8.4 + y, 0.45, 0.6, '#1c1830'), line(c, '#2c2848', 0.8, [[8 + k * 3.1, 6.3 + y], [8 + k * 0.9, 7.2 + y]]));
  line(c, '#1c1830', 0.6, [[6.8, 10.6 + y], [8, 10.1 + y], [9.2, 10.6 + y]]);
  if (s) shape(c, '#ffe45a', [[8.6, 11.4], [6.6, 13.4], [8, 13.4], [7.2, 15.4], [10, 12.8], [8.6, 12.8]]);
}
/** Étincelle de foudre : le tir d'Orageon. */
export function zap(c, s) {
  ell(c, 8, 8, 6, 6, radial(c, 8, 8, 6, ['rgba(255,244,150,.8)', 'rgba(140,120,255,.4)', 'rgba(120,100,255,0)']));
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + s * 0.5, m = a + 0.3; line(c, i % 2 ? '#fff6b0' : '#b8a8ff', 0.8, [[8 + Math.cos(a) * 2, 8 + Math.sin(a) * 2], [8 + Math.cos(m) * 4, 8 + Math.sin(m) * 4], [8 + Math.cos(a) * 5.8, 8 + Math.sin(a) * 5.8]]); }
  ell(c, 8, 8, 2.6, 2.6, '#fffbe0');
}
export function bolt(c) {
  ell(c, 8, 14, 5.4, 1.8, 'rgba(255,240,140,.6)');
  shape(c, '#7a68e8', [[9.8, -1], [4, 7.6], [7, 7.6], [4.4, 14.8], [12.4, 5.8], [9, 5.8], [12.6, -1]]);
  shape(c, '#fff2a0', [[10, -0.4], [5.4, 6.8], [8.2, 6.8], [6.4, 12], [11, 6.6], [8, 6.6], [11.6, -0.4]]);
}
