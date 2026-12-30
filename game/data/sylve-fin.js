// LA FIN DE SYLVELUNE, en quatre images : la Grande Lanterne se rallume, Malombre s'excuse, la fête, puis chacun chez soi.
// Même système que l'histoire d'ouverture (StoryScene). Les personnages sont ceux de game/art/sylve.js, en grand.
import { TAU, ell, halo, shape, unit } from '../art/kit.js';
import { SYLVE_FOLK, lamptree } from '../art/sylve.js';
import { glow, hills, sky, sparkle, vignette } from './story.js';

const folk = (c, who, x, y, s, { flip = false, step = 0, dir = 'side' } = {}) => {
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.scale(s / 16, s / 16); // ces dessins-là tiennent dans 16 unités, le sol en y = 15
  c.translate(-8, -15);
  c.lineCap = c.lineJoin = 'round';
  SYLVE_FOLK[who](c, dir, step);
  c.restore();
};

/** Un elfe tout simple, de face, les bras levés si `joy` (repère de 32 unités, sol en y = 30). */
const elf = (c, x, y, s, { hair, body, skin = '#f2c8a4', crown, long = false, joy = 0, ears = true, hood = false }) =>
  unit(c, x, y, s, () => {
    ell(c, 16, 30, 6, 1.2, 'rgba(0,0,10,.3)');
    if (long) shape(c, hair, (q) => (q.moveTo(10.6, 8), q.quadraticCurveTo(8.4, 17, 10, 22), q.lineTo(22, 22), q.quadraticCurveTo(23.6, 17, 21.4, 8)));
    for (const d of [-1, 1]) {
      const up = joy * 7;
      shape(c, body, [[16 + d * 3, 15], [16 + d * 8.4, 20.6 - up], [16 + d * 6.8, 22 - up], [16 + d * 3, 19]]);
      ell(c, 16 + d * 8, 21.6 - up, 1.4, 1.4, skin);
    }
    shape(c, body, (q) => (q.moveTo(13, 14.4), q.quadraticCurveTo(10.6, 24, 9.8, 29.6), q.lineTo(22.2, 29.6), q.quadraticCurveTo(21.4, 24, 19, 14.4)));
    if (ears) for (const d of [-1, 1]) shape(c, skin, [[16 + d * 4, 8.4], [16 + d * 8.6, 6.4], [16 + d * 4.2, 11]]);
    ell(c, 16, 9.6, 5, 5.2, skin);
    shape(c, hair, (q) => (q.moveTo(10.6, 9.6), q.quadraticCurveTo(10.6, 3, 16, 3.2), q.quadraticCurveTo(21.4, 3, 21.4, 9.6), q.quadraticCurveTo(19, 6.6, 15, 6.8), q.quadraticCurveTo(12, 7, 10.6, 9.6)));
    if (hood) (shape(c, '#2a7a36', (q) => (q.moveTo(11, 6), q.quadraticCurveTo(16, 0.4, 23.6, 5.4), q.quadraticCurveTo(21, 6, 21, 8), q.quadraticCurveTo(16, 4.6, 11, 6))), shape(c, '#c8403a', [[13, 14.2], [19, 14.2], [20, 16.4], [12, 16.4]]), shape(c, '#8a4a1c', (q) => (q.moveTo(12, 8.6), q.quadraticCurveTo(16, 5.6, 20, 8.6), q.quadraticCurveTo(16, 7.4, 12, 8.6))));
    for (const d of [-1, 1]) ell(c, 16 + d * 2, 10, 0.6, 0.85, '#2a2036');
    c.strokeStyle = '#9a4a4a';
    c.lineWidth = 0.5;
    c.beginPath();
    c.arc(16, 11.6, 1.5, 0.3, Math.PI - 0.3);
    c.stroke();
    if (crown) for (const k of [-3, 0, 3]) shape(c, crown, [[16 + k - 1.2, 4.4], [16 + k, k ? 1.8 : 0.6], [16 + k + 1.2, 4.4]]);
  });
const QUEEN = { hair: '#f2ecd8', body: '#cfc0f0', skin: '#f6d8c0', crown: '#f4dc8a', long: true };
const HERO = { hair: '#3fa34d', body: '#3fa34d', ears: false, hood: true };

const stars = (c, b, t, n = 50) => {
  for (let i = 0; i < n; i++) ell(c, b.x + ((i * 0.618) % 1) * b.w, b.y + ((i * 0.377) % 1) * b.h * 0.6, 0.5 + (i % 3) * 0.25, 0.5 + (i % 3) * 0.25, `rgba(255,255,240,${0.4 + 0.35 * Math.sin(t * 1.5 + i * 2)})`);
};
/** La scène, jamais plus haute que `k` fois sa largeur : sur un téléphone tenu debout, le ciel et l'herbe prennent le reste. */
const low = (f, k = 0.56) => { const h = Math.min(f.h, f.w * k); return { x: f.x, w: f.w, h, y: f.y + (f.h - h) * 0.7 }; };
/** La forêt, la nuit : `lit` (0 à 1) allume les arbres-lanternes de gauche à droite. */
const forest = (c, b, t, lit) => {
  hills(c, b, b.h * 0.3, 8, 52, 0.7, '#2a4668', '#1c3050');
  hills(c, b, b.h * 0.2, 6, 40, 2.2, '#28584e', '#173a38');
  for (const [i, fx] of [0.06, 0.26, 0.5, 0.74, 0.95].entries()) {
    const on = lit * 1.15 > fx, x = b.x + b.w * fx, s = b.h * (0.36 + (i % 2) * 0.08), y = b.y + b.h * (0.84 + (i % 2) * 0.03);
    if (on) glow(c, x, y - s * 0.5, s * 0.8, 'rgba(255,220,130,.45)');
    unit(c, x, y, s, () => lamptree(c, on));
  }
};
const ground = (c, f, b, top, deep) => {
  hills(c, b, b.h * 0.12, 2, 60, 1, top, deep);
  if (f.y + f.h > b.y + b.h) (c.fillStyle = deep), c.fillRect(f.x, b.y + b.h - 1, f.w, f.y + f.h - b.y - b.h + 1);
};

/** @returns {{text: string, paint: Function}[]} pages de l'histoire */
export const sylveEnd = () => [
  {
    text: 'Tout en haut de la tour, la Grande Lanterne brille. Un arbre s’allume, puis dix, puis toute la forêt !',
    paint(r, f, t) {
      const c = r.ctx, b = low(f, 0.95), W = b.w, H = b.h, k = Math.min(1, t * 0.35);
      sky(c, f, [[0, '#141438'], [0.6, '#34387a'], [1, '#7a6ab0']]);
      stars(c, f, t);
      // la tour, et sa lumière qui balaie la forêt
      const x = b.x + W * 0.5, y = b.y + H * 0.74, top = b.y + H * 0.2;
      halo(c, x, top, H * (0.3 + k * 0.5), 'rgba(255,226,140,.75)', k);
      shape(c, '#3a3460', [[x - 17, y], [x - 12, top + 12], [x + 12, top + 12], [x + 17, y]]);
      shape(c, '#4e4680', [[x - 17, y], [x - 12, top + 12], [x - 3, top + 12], [x - 5, y]]);
      for (const [dx, h] of [[-4, 0.34], [5, 0.46], [-6, 0.58]]) ell(c, x + dx, b.y + H * h + 8, 2, 3.2, '#ffd98a');
      for (const dx of [-12, -4, 4, 12]) shape(c, '#4e4680', [[x + dx - 2.6, top + 13], [x + dx - 2.6, top + 7], [x + dx + 2.6, top + 7], [x + dx + 2.6, top + 13]]);
      ell(c, x, top, 7, 8, '#ffe9a0');
      ell(c, x, top, 4, 5, '#ffffff');
      forest(c, b, t, k);
      ground(c, f, b, '#2f6a50', '#163830');
      vignette(c, f, 0.35);
    },
  },
  {
    text: 'Malombre demande pardon à tout le monde, même au petit Brin. La reine lui rend sa vieille perche d’allumeur de lanternes.',
    paint(r, f, t) {
      const c = r.ctx, b = low(f), W = b.w, H = b.h, y = b.y + H * 0.95, s = H * 0.62;
      sky(c, f, [[0, '#1c1c4a'], [0.7, '#4a4a94'], [1, '#9a80b8']]);
      stars(c, f, t, 30);
      forest(c, b, t, 1);
      ground(c, f, b, '#4a8a58', '#2a5a40');
      const mid = b.x + W * 0.5;
      // la perche, entre les deux
      const tip = [mid + 4, y - s * 1.02 + Math.sin(t * 1.4)];
      c.strokeStyle = '#8a6238';
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(mid - 3, y - 4); c.lineTo(...tip); c.stroke();
      halo(c, ...tip, 24, 'rgba(255,226,140,.8)', 0.8 + 0.2 * Math.sin(t * 3));
      ell(c, ...tip, 4, 5, '#fff2b8');
      elf(c, mid - s * 0.42, y, s, QUEEN);
      folk(c, 'malombrelfe', mid + s * 0.46, y, s * 1.06, { dir: 'down' });
      elf(c, mid + s * 1.05, y + 2, s * 0.56, { hair: '#e8c860', body: '#5a9a4a', joy: 0.5 + 0.5 * Math.sin(t * 4) });
      elf(c, mid - s * 1.08, y + 1, s * 0.74, HERO);
      folk(c, 'corbeau', mid + s * 0.98, y - s * 0.68 + Math.sin(t * 2) * 1.5, s * 0.42, { flip: true, step: Math.floor(t * 4) % 2 });
      vignette(c, f, 0.35);
    },
  },
  {
    text: 'Ce soir-là, Sylvelune danse ! Les licornes, les dragons, les crapauds : tout le monde est là, et tout le monde te dit merci.',
    paint(r, f, t) {
      const c = r.ctx, b = low(f), W = b.w, H = b.h, y = b.y + H * 0.95, s = H * 0.5, bob = (i) => Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 4, beat = Math.floor(t * 3) % 2;
      sky(c, f, [[0, '#20204e'], [0.7, '#5a4a94'], [1, '#c088b0']]);
      stars(c, f, t, 30);
      folk(c, 'dragonne', b.x + W * 0.8, f.y + f.h * 0.5 + Math.sin(t) * 3, Math.min(f.h * 0.52, W * 0.44), { flip: true, step: beat });
      folk(c, 'phenix', b.x + W * 0.2, f.y + f.h * (0.42 - 0.1 * (f.h > W)) + Math.cos(t) * 3, Math.min(f.h * 0.38, W * 0.34), { step: beat });
      forest(c, b, t, 1);
      // une guirlande de lumières
      const flag = (k) => [b.x + W * k, f.y + f.h * 0.16 + H * (0.12 * Math.sin((k * 3 % 1) * Math.PI))];
      c.strokeStyle = 'rgba(30,20,50,.7)';
      c.lineWidth = 0.8;
      c.beginPath();
      for (let i = 0; i <= 60; i++) c[i ? 'lineTo' : 'moveTo'](...flag(i / 60));
      c.stroke();
      for (let i = 1; i < 24; i++) { const [x, z] = flag(i / 24); halo(c, x, z + 3, 8, 'rgba(255,226,140,.7)', 0.6 + 0.4 * Math.sin(t * 2 + i)); ell(c, x, z + 3, 2, 2.4, ['#ffe9a0', '#ffc0e0', '#b8f0ff'][i % 3]); }
      ground(c, f, b, '#4f925c', '#2a5a40');
      const row = [['licornevive', 0.1, 1.1], ['crapaud', 0.26, 0.8], [QUEEN, 0.38, 0.95], [HERO, 0.5, 0.95], ['malombrelfe', 0.63, 1.05], [{ hair: '#c8643a', body: '#c06a9a', long: true }, 0.75, 0.85], ['licornevive', 0.9, 1.1]];
      for (const [i, [who, fx, k]] of row.entries()) {
        const x = b.x + W * fx, z = y - bob(i);
        if (typeof who === 'string') folk(c, who, x, z, s * k, { flip: fx > 0.8, step: beat, dir: /^mal|crap/.test(who) ? 'down' : 'side' });
        else elf(c, x, z, s * k, { ...who, joy: 0.5 + 0.5 * Math.sin(t * 3.2 + i) });
      }
      for (let i = 0; i < 16; i++) { const q = (t * 0.16 + i / 16) % 1; sparkle(c, b.x + W * ((i * 0.37) % 1), f.y + f.h * q, 2, ['#ffe27a', '#ffb0dc', '#a8f0ff'][i % 3], Math.sin(q * Math.PI)); }
      vignette(c, f, 0.3);
    },
  },
  {
    text: 'Et chaque soir, un vieil elfe allume les lanternes, une par une, en chantant faux. Sylvelune n’a plus jamais eu peur du noir.',
    paint(r, f, t) {
      const c = r.ctx, b = low(f, 0.95), W = b.w, H = b.h, y = b.y + H * 0.94, s = H * 0.5;
      sky(c, f, [[0, '#12122e'], [0.6, '#2c3270'], [1, '#5a5aa0']]);
      stars(c, f, t, 70);
      const mx = b.x + W * 0.82, my = f.y + f.h * 0.2;
      halo(c, mx, my, H * 0.36, 'rgba(255,246,210,.6)', 1);
      ell(c, mx, my, H * 0.09, H * 0.09, '#fff6d8');
      // il passe, et les arbres s'allument derrière lui
      const k = Math.min(1, 0.12 + t * 0.13), x = b.x + W * (0.02 + k * 0.76);
      forest(c, b, t, k * 0.8);
      ground(c, f, b, '#2f6a50', '#143028');
      const hop = Math.abs(Math.sin(t * 3)) * (k < 1 ? 1.5 : 0.4);
      c.strokeStyle = '#8a6238';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(x + s * 0.28, y - hop); c.lineTo(x + s * 0.44, y - s * 1.1 - hop); c.stroke();
      halo(c, x + s * 0.44, y - s * 1.12 - hop, 26, 'rgba(255,226,140,.85)', 1);
      ell(c, x + s * 0.44, y - s * 1.12 - hop, 3.4, 4.2, '#fff2b8');
      folk(c, 'malombrelfe', x, y - hop, s, { step: Math.floor(t * 4) % 2 });
      folk(c, 'corbeau', x - s * 0.55, y - s * 0.6 + Math.sin(t * 3) * 3, s * 0.45, { step: Math.floor(t * 5) % 2 });
      for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#ffe9a0'; c.font = `${8 + i * 2}px sans-serif`; c.fillText(i % 2 ? '♪' : '♫', x + s * 0.1 + Math.sin(q * TAU + i) * 5, y - s * 1.05 - q * 22); c.globalAlpha = 1; }
      vignette(c, f, 0.4);
    },
  },
];
