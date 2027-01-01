import { FRANCE, VOISINS, CONTINENTS } from '../../content/quiz/cartes.js';

// IMAGES DES QUESTIONS, dessinées par le jeu (aucun fichier). Une question : `image: { ... }`
//   { clock: [h, m] }                       horloge à aiguilles
//   { money: [2, 1, 0.5, 10] }              pièces et billets en euros
//   { map: 'france', city | river | mountain | sea: nom }   carte de France, le lieu demandé en rouge
//   { map: 'monde', continent | ocean: nom }                carte du monde, une couleur par continent, le lieu demandé porte un « ? »
//   { timeline: [[image, nom], ...], ask: n }               frise du temps, la case n cachée
//   { chain: ['🌿', '🐛', '🐦'], ask: n }                    chaîne alimentaire (la flèche veut dire « est mangé par »)
//   { fraction: [3, 4] }                    tarte coupée en 4, 3 parts coloriées
//   { shape: 'triangle' }                   figure de géométrie
//   { line: [0, 100, 10], ask: 70 }         droite graduée (début, fin, pas), le nombre à lire
//   { bars: [['lundi', 3], ...] }           graphique en barres
//   { flag: 'France' }                      drapeau
//   { compass: 'est' }                      rose des vents, une direction à nommer ('nord-est' : huit directions)
//   { compass: 'est', turn: true }          la flèche rouge est connue, on demande une autre direction (N reste écrit)
// drawPicture(r, img, cx, top, { w, h, solved }) dessine dans w × h au plus et renvoie la hauteur utilisée.
// solved : la réponse est connue ; la carte du monde écrit alors le nom de tous les continents.

const EMOJI = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif";
const RED = '#e8342a';
const INK = '#2a2030';
const PAPER = '#fbf6e8';

export const CITIES = {
  Paris: [2.35, 48.86], Marseille: [5.37, 43.3], Lyon: [4.84, 45.76], Toulouse: [1.44, 43.6], Nice: [7.26, 43.7], Nantes: [-1.55, 47.22],
  Strasbourg: [7.75, 48.58], Bordeaux: [-0.58, 44.84], Lille: [3.06, 50.63], Rennes: [-1.68, 48.11], Brest: [-4.49, 48.39], Dijon: [5.04, 47.32],
};
export const RIVERS = {
  'la Loire': [[4.2, 44.85], [4, 45.6], [4.05, 46.2], [3.16, 46.99], [2.63, 47.69], [1.9, 47.9], [1.33, 47.59], [0.69, 47.39], [-0.5, 47.42], [-1.55, 47.21], [-2.15, 47.28]],
  'la Seine': [[4.72, 47.49], [4.08, 48.3], [3.2, 48.5], [2.66, 48.54], [2.35, 48.86], [1.7, 49], [1.09, 49.44], [0.15, 49.45]],
  'le Rhône': [[6.15, 46.2], [5.8, 45.85], [5.4, 45.8], [4.84, 45.76], [4.89, 44.93], [4.8, 43.95], [4.62, 43.68], [4.85, 43.35]],
  'la Garonne': [[0.7, 42.85], [1.44, 43.6], [0.62, 44.2], [-0.57, 44.84], [-1.05, 45.55]],
};
export const MOUNTAINS = {
  'les Alpes': [[6.6, 45.3], [6.9, 44.6], [6.2, 44.7], [6.8, 46]],
  'les Pyrénées': [[-0.7, 42.95], [0.2, 42.75], [1.1, 42.75], [2, 42.5]],
  'le Massif central': [[2.8, 45.1], [3.3, 44.5], [2.5, 45.7], [3.6, 45.3]],
  'le Jura': [[5.8, 46.5], [6.3, 46.95]],
  'les Vosges': [[6.9, 48.3], [7, 47.9]],
};
export const SEAS = { 'la Manche': [-1.4, 49.95], 'l’océan Atlantique': [-3.7, 45.6], 'la mer Méditerranée': [5.3, 42.1] };
export const OCEANS = { 'l’océan Atlantique': [-38, 28], 'l’océan Pacifique': [-140, 2], 'l’océan Indien': [78, -27] };
export const CONTINENT_NAMES = { 'l’Afrique': 'afrique', 'l’Europe': 'europe', 'l’Asie': 'asie', 'l’Océanie': 'oceanie', 'l’Amérique du Nord': 'ameriqueNord', 'l’Amérique du Sud': 'ameriqueSud', 'l’Antarctique': 'antarctique' };

/** Chaque continent : sa couleur (ni rouge ni vert : ce sont les couleurs des réponses), où écrire son nom, et le nom en une ou deux lignes. */
const LANDS = {
  afrique: ['#bd8a5c', [20, 8], 'Afrique'],
  europe: ['#9a78e6', [27, 53], 'Europe'],
  asie: ['#f7cf3e', [96, 48], 'Asie'],
  oceanie: ['#3f6fd0', [134, -25], 'Océanie'],
  ameriqueNord: ['#f59a3c', [-101, 47], 'Amérique', 'du Nord'],
  ameriqueSud: ['#ee8cc0', [-59, -13], 'Amérique', 'du Sud'],
  antarctique: ['#ffffff', [20, -76], 'Antarctique'],
};

/**
 * Drapeaux : bandes ('v' verticales, 'h' horizontales, avec leurs largeurs si elles diffèrent),
 * croix ('+', 'x' avec un bord en plus), rond 'o', étoiles '*', et deux dessins à part : 'uk', 'us'.
 */
export const FLAGS = {
  'la France': ['v', '#1f3c9a', '#ffffff', '#e0323c'],
  'l’Italie': ['v', '#1a8a4a', '#ffffff', '#d0303a'],
  'la Belgique': ['v', '#1c1c1c', '#f8d83a', '#e0323c'],
  'l’Irlande': ['v', '#1a9a5a', '#ffffff', '#f08a3a'],
  'l’Allemagne': ['h', '#1c1c1c', '#d8202a', '#f8cc2a'],
  'les Pays-Bas': ['h', '#b02030', '#ffffff', '#24489a'],
  'la Suisse': ['+', '#d8202a', '#ffffff'],
  'la Suède': ['x', '#1a5a9a', '#f8cc2a'],
  'le Japon': ['o', '#ffffff', '#c8203a'],
  'l’Espagne': ['h', '#c01a24', '#f8c82a', '#c01a24', [1, 2, 1]],
  'l’Autriche': ['h', '#d8202a', '#ffffff', '#d8202a'],
  'la Pologne': ['h', '#ffffff', '#d8203a'],
  'l’Ukraine': ['h', '#1a5ab8', '#f8d82a'],
  'la Hongrie': ['h', '#c8303a', '#ffffff', '#3a7a50'],
  'la Russie': ['h', '#ffffff', '#1a3aa0', '#d8202a'],
  'la Bulgarie': ['h', '#ffffff', '#0a9a6a', '#d8202a'],
  'l’Estonie': ['h', '#1a72ce', '#1c1c1c', '#ffffff'],
  'la Colombie': ['h', '#f8d02a', '#1a3a9a', '#c8202a', [2, 1, 1]],
  'la Roumanie': ['v', '#1a2f8a', '#f8d02a', '#c8202a'],
  'la Côte d’Ivoire': ['v', '#f0802a', '#ffffff', '#1a9a5a'],
  'le Mali': ['v', '#1aa04a', '#f8d82a', '#c8202a'],
  'la Guinée': ['v', '#c8202a', '#f8d82a', '#1a9a5a'],
  'le Nigeria': ['v', '#0a8a50', '#ffffff', '#0a8a50'],
  'le Danemark': ['x', '#c8142e', '#ffffff'],
  'la Finlande': ['x', '#ffffff', '#12386e'],
  'la Norvège': ['x', '#c0142e', '#ffffff', '#12285a'],
  'la Chine': ['*', '#de2a18', '#ffde1a'],
  'le Royaume-Uni': ['uk', '#14246a'],
  'les États-Unis': ['us', '#ffffff'],
};

/** Une image qui gagne à être grande (carte, frise...) : l'écran large lui réserve une moitié. */
export const isBig = (img) => !!img && typeof img === 'object' && !img.clock && !img.money;

const points = new Map();
const parse = (str) => points.get(str) ?? points.set(str, str.split(' ').map((p) => p.split(',').map(Number))).get(str);

export function drawPicture(r, img, cx, top, { w = 150, h = 44, solved = false } = {}) {
  const c = r.ctx;
  const kind = ['clock', 'money', 'map', 'timeline', 'chain', 'fraction', 'shape', 'line', 'bars', 'flag', 'compass'].find((k) => img[k] != null);
  if (!kind) return 0;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const used = PAINT[kind](c, img, cx, top, w, h, solved);
  c.restore();
  return used;
}

const path = (c, pts) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
};
const disc = (c, x, y, rad, fill, stroke = null, lw = 1) => {
  c.beginPath();
  c.arc(x, y, rad, 0, Math.PI * 2);
  if (fill) (c.fillStyle = fill), c.fill();
  if (stroke) (c.strokeStyle = stroke), (c.lineWidth = lw), c.stroke();
};
const label = (c, text, x, y, size, color = INK, font = 'Nunito, system-ui, sans-serif') => {
  c.font = `bold ${size}px ${font}`;
  c.fillStyle = color;
  c.fillText(text, x, y);
};
const question = (c, x, y, rad = 6, color = RED) => {
  disc(c, x, y, rad, color, '#ffffff', 1);
  label(c, '?', x, y + rad * 0.08, rad * 1.5, '#ffffff');
};

const PAINT = {
  clock(c, img, cx, top, w, h) {
    const [hh, m] = img.clock;
    const R = Math.min(22, h / 2);
    const y = top + R;
    disc(c, cx, y, R, PAPER, '#333', 2);
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      label(c, String(i), cx + Math.cos(a) * (R - 6), y + Math.sin(a) * (R - 6), 5, '#333');
    }
    const hand = (angle, len, width, color) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      path(c, [[cx, y], [cx + Math.cos(angle) * len, y + Math.sin(angle) * len]]);
      c.stroke();
    };
    hand((((hh % 12) + m / 60) / 12) * Math.PI * 2 - Math.PI / 2, R * 0.5, 2.5, '#c43a3a'); // petite aiguille : heures
    hand((m / 60) * Math.PI * 2 - Math.PI / 2, R * 0.8, 1.5, '#2a4a9a'); // grande aiguille : minutes
    disc(c, cx, y, 1.5, '#333');
    return R * 2;
  },

  money(c, img, cx, top) {
    const items = img.money;
    const widths = items.map((v) => (v >= 5 ? 30 : 16));
    let x = cx - widths.reduce((a, b) => a + b + 3, -3) / 2;
    const H = 18;
    items.forEach((v, i) => {
      const w = widths[i];
      if (v >= 5) {
        // billet
        c.fillStyle = { 5: '#9aa4a8', 10: '#d88a8a', 20: '#7a9ad8', 50: '#e8a050' }[v] ?? '#9ad89a';
        c.fillRect(x, top, w, H);
        c.strokeStyle = '#333';
        c.lineWidth = 0.6;
        c.strokeRect(x, top, w, H);
      } else {
        // pièce : 1 € et 2 € bicolores, centimes cuivre / or
        const outer = v === 2 ? '#d8b040' : v === 1 ? '#c0c0c8' : v >= 0.1 ? '#d8b040' : '#c87a4a';
        const rad = v >= 1 ? 7.5 : v >= 0.1 ? 6.5 : 5.5;
        disc(c, x + w / 2, top + H / 2, rad, outer);
        disc(c, x + w / 2, top + H / 2, rad * 0.65, v === 2 ? '#c0c0c8' : v === 1 ? '#d8b040' : outer);
      }
      label(c, moneyLabel(v).replace(' ', ''), x + w / 2, top + H / 2 + 0.5, 5, '#111');
      x += w + 3;
    });
    return H;
  },

  map(c, img, cx, top, w, h, solved) {
    const world = img.map === 'monde';
    const [x0, x1, y0, y1] = world ? [-169.5, 190, -81, 84] : [-6.2, 10.2, 41.1, 51.5];
    // Carte du monde : elle s'élargit un peu s'il le faut, pour remplir sa place.
    const kx = world ? Math.max(0.86, Math.min(1, (w / (x1 - x0)) / (h / (y1 - y0)))) : Math.cos((46.5 * Math.PI) / 180);
    const k = Math.min(w / ((x1 - x0) * kx), h / (y1 - y0));
    const W = (x1 - x0) * kx * k;
    const H = (y1 - y0) * k;
    const at = ([x, y]) => [cx - W / 2 + (x - x0) * kx * k, top + (y1 - y) * k];
    c.beginPath();
    c.roundRect(cx - W / 2, top, W, H, 3);
    c.clip();
    c.fillStyle = '#7ec4ec';
    c.fillRect(cx - W / 2, top, W, H);
    const land = (list, fill, stroke, lw) => {
      for (const str of list) {
        path(c, parse(str).map(at));
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
      }
    };
    if (world) {
      const inside = ([x, y], dx, dy) => [Math.max(cx - W / 2 + dx, Math.min(cx + W / 2 - dx, x)), Math.max(top + dy, Math.min(top + H - dy, y))];
      const on = CONTINENT_NAMES[img.continent];
      const size = Math.max(4.4, W / 28);
      for (const [id, list] of Object.entries(CONTINENTS)) if (id !== on) land(list, LANDS[id][0], 'rgba(60,40,30,.55)', 0.35);
      if (on) {
        // le continent demandé : un large bord blanc, puis un trait sombre
        land(CONTINENTS[on], '#ffffff', INK, 2.6);
        land(CONTINENTS[on], '#ffffff', '#ffffff', 1.6);
        land(CONTINENTS[on], LANDS[on][0], INK, 0.5);
        if (!solved) question(c, ...inside(at(LANDS[on][1]), H / 13, H / 13), H / 15, INK);
      }
      const name = ([px, py], lines, big, color = INK) => lines.forEach((text, i) => {
        c.strokeStyle = '#ffffff';
        c.lineWidth = big * 0.32;
        c.font = `bold ${big}px Nunito, system-ui, sans-serif`;
        const [x, y] = inside([px, py], c.measureText(text).width / 2 + 2, big * 0.5);
        const ty = y + (i - (lines.length - 1) / 2) * big;
        c.strokeText(text, x, ty);
        label(c, text, x, ty, big, color);
      });
      if (solved) for (const [id, [, where, ...lines]] of Object.entries(LANDS)) name(at(where), lines, id === on ? size * 1.25 : size);
      if (img.ocean && !solved) question(c, ...at(OCEANS[img.ocean]), H / 15, INK);
      if (img.ocean && solved) name(at(OCEANS[img.ocean]), ['océan', img.ocean.replace('l’océan ', '')], size * 1.1, '#1b4f9c');
      return H;
    }
    land(VOISINS, '#d8cfb8', '#b0a488', 0.4);
    land(FRANCE, '#fbf0c8', '#6a5a3a', 0.9);
    const curve = (pts, color, lw) => {
      const p = pts.map(at);
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(...p[0]);
      for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      c.lineTo(...p[p.length - 1]);
      c.stroke();
    };
    for (const [n, pts] of Object.entries(RIVERS)) if (n !== img.river) curve(pts, '#7ab4dc', 0.8);
    const peak = ([x, y], color, s) => {
      path(c, [[x - s, y + s * 0.7], [x, y - s], [x + s, y + s * 0.7]]);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 0.5;
      c.stroke();
    };
    const size = Math.max(2.4, H / 34);
    if (!img.city) for (const [n, pts] of Object.entries(MOUNTAINS)) if (n !== img.mountain) pts.forEach((p) => peak(at(p), '#c4a878', size * 0.7));
    if (img.river) curve(RIVERS[img.river], RED, 2);
    if (img.mountain) MOUNTAINS[img.mountain].forEach((p) => peak(at(p), RED, size * 1.3));
    if (img.city !== 'Paris') {
      const [px, py] = at(CITIES.Paris);
      disc(c, px, py, 1.4, INK);
      label(c, 'Paris', px, py - 5, Math.max(4.5, H / 18));
    }
    if (img.city) {
      const [x, y] = at(CITIES[img.city]);
      disc(c, x, y, Math.max(2.6, H / 26), RED, '#ffffff', 1);
    }
    if (img.sea) question(c, ...at(SEAS[img.sea]), Math.max(5, H / 14));
    return H;
  },

  timeline(c, img, cx, top, w, h) {
    const n = img.timeline.length;
    const W = Math.min(w, n * 46);
    const bw = W / n;
    const H = Math.min(h, 46);
    const COL = ['#c9a06a', '#e8c65a', '#8fb4d8', '#a6cf7a', '#e39a86'];
    img.timeline.forEach(([pic, name], i) => {
      const x = cx - W / 2 + i * bw;
      const hidden = i === img.ask;
      const tip = Math.min(5, bw * 0.14);
      path(c, [[x, top], [x + bw - 1, top], [x + bw - 1 + tip, top + H * 0.32], [x + bw - 1, top + H * 0.64], [x, top + H * 0.64], [x + (i ? tip : 0), top + H * 0.32]]);
      c.closePath();
      c.fillStyle = hidden ? '#ffffff' : COL[i % COL.length];
      c.fill();
      if (hidden) question(c, x + bw / 2 + tip / 2, top + H * 0.32, Math.min(7, H * 0.2));
      else label(c, pic, x + bw / 2 + tip / 2, top + H * 0.34, Math.min(bw * 0.5, H * 0.38), INK, EMOJI);
      const words = hidden ? ['?'] : name.split(' ');
      const lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.at(-1)] : words;
      let size = 6;
      c.font = `bold ${size}px Nunito, system-ui, sans-serif`;
      const wide = Math.max(...lines.map((l) => c.measureText(l).width));
      if (wide > bw - 1) size *= (bw - 1) / wide;
      lines.forEach((l, k) => label(c, l, x + bw / 2, top + H * 0.74 + k * size * 1.1, size, '#fff4dc'));
    });
    return H;
  },

  chain(c, img, cx, top, w, h) {
    const n = img.chain.length;
    const size = Math.min(30, h - 6, (w / n) * 0.55);
    const step = Math.min(size * 1.9, w / n);
    const y = top + size / 2 + 3;
    img.chain.forEach((e, i) => {
      const x = cx + (i - (n - 1) / 2) * step;
      disc(c, x, y, size / 2 + 3, PAPER, i === img.ask ? RED : '#8a7a5a', 1.2);
      if (i === img.ask) question(c, x, y, size * 0.36);
      else label(c, e, x, y + 1, size * 0.72, INK, EMOJI);
      if (i < n - 1) {
        const a = x + size / 2 + 5;
        const b = x + step - size / 2 - 5;
        c.strokeStyle = c.fillStyle = '#ffd35a';
        c.lineWidth = 1.5;
        path(c, [[a, y], [b - 2, y]]);
        c.stroke();
        path(c, [[b - 4, y - 3], [b + 1, y], [b - 4, y + 3]]);
        c.fill();
      }
    });
    return size + 6;
  },

  fraction(c, img, cx, top, w, h) {
    const [n, d] = img.fraction;
    const R = Math.min(h, 80, w) / 2;
    const y = top + R;
    for (let i = 0; i < d; i++) {
      const a = (i / d) * Math.PI * 2 - Math.PI / 2;
      c.beginPath();
      c.moveTo(cx, y);
      c.arc(cx, y, R - 1, a, a + (Math.PI * 2) / d);
      c.closePath();
      c.fillStyle = i < n ? '#f0803c' : PAPER;
      c.fill();
      c.strokeStyle = '#6a3a1a';
      c.lineWidth = 1;
      c.stroke();
    }
    return R * 2;
  },

  shape(c, img, cx, top, w, h) {
    const H = Math.min(h, 70);
    const y = top + H / 2;
    const s = H / 2 - 2;
    const poly = (n, turn = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2 - Math.PI / 2 + turn) * s, y + Math.sin((i / n) * Math.PI * 2 - Math.PI / 2 + turn) * s]);
    const k = s * 0.8;
    const pts = {
      triangle: [[cx, y - s], [cx + s * 1.1, y + s], [cx - s * 1.1, y + s]],
      'triangle rectangle': [[cx - s, y - s], [cx + s, y + s], [cx - s, y + s]],
      carré: [[cx - k, y - k], [cx + k, y - k], [cx + k, y + k], [cx - k, y + k]],
      rectangle: [[cx - s * 1.5, y - k], [cx + s * 1.5, y - k], [cx + s * 1.5, y + k], [cx - s * 1.5, y + k]],
      losange: [[cx, y - s], [cx + s * 0.7, y], [cx, y + s], [cx - s * 0.7, y]],
      pentagone: poly(5),
      hexagone: poly(6),
      octogone: poly(8, Math.PI / 8),
      trapèze: [[cx - s * 0.6, y - k], [cx + s * 0.6, y - k], [cx + s * 1.4, y + k], [cx - s * 1.1, y + k]],
      parallélogramme: [[cx - s * 0.7, y - k], [cx + s * 1.5, y - k], [cx + s * 0.7, y + k], [cx - s * 1.5, y + k]],
    }[img.shape];
    if (pts) (path(c, pts), c.closePath());
    else (c.beginPath(), c.arc(cx, y, s, 0, Math.PI * 2)); // cercle
    c.fillStyle = '#8fc4f0';
    c.fill();
    c.strokeStyle = '#1f4a7a';
    c.lineWidth = 1.5;
    c.stroke();
    return H;
  },

  line(c, img, cx, top, w, h) {
    const [a, b, step] = img.line;
    const W = Math.min(w - 16, 200);
    const H = Math.min(h, 34);
    const y = top + H * 0.6;
    const at = (v) => cx - W / 2 + ((v - a) / (b - a)) * W;
    c.strokeStyle = PAPER;
    c.lineWidth = 1.2;
    path(c, [[cx - W / 2 - 4, y], [cx + W / 2 + 6, y]]);
    c.stroke();
    for (let v = a; v <= b + 1e-9; v += step) {
      const end = v === a || Math.abs(v - b) < 1e-9;
      path(c, [[at(v), y - (end ? 4 : 2.5)], [at(v), y + (end ? 4 : 2.5)]]);
      c.stroke();
    }
    // 100000 -> « 100 000 »
    const big = (n) => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : String(n));
    label(c, big(a), at(a), y + 9, 7, PAPER);
    label(c, big(b), at(b), y + 9, 7, PAPER);
    question(c, at(img.ask), y - 11, 5);
    path(c, [[at(img.ask) - 2, y - 5.5], [at(img.ask) + 2, y - 5.5], [at(img.ask), y - 2]]);
    c.fillStyle = RED;
    c.fill();
    return H;
  },

  bars(c, img, cx, top, w, h) {
    const max = Math.max(...img.bars.map((b) => b[1]));
    const H = Math.min(h, 84);
    const W = Math.min(w, 170);
    const x0 = cx - W / 2 + 12;
    const base = top + H - 9;
    const unit = (base - top - 4) / max;
    c.fillStyle = PAPER;
    c.fillRect(cx - W / 2, top, W, H);
    const every = max > 10 ? 5 : unit < 5 ? 2 : 1;
    for (let v = 0; v <= max; v++) {
      c.strokeStyle = v ? '#d8ccb0' : INK;
      c.lineWidth = v ? 0.4 : 1;
      path(c, [[x0, base - v * unit], [cx + W / 2 - 3, base - v * unit]]);
      c.stroke();
      if (v % every === 0) label(c, String(v), x0 - 5, base - v * unit, Math.min(6, unit * every * 0.95));
    }
    const bw = (W - 16) / img.bars.length;
    img.bars.forEach(([name, v], i) => {
      c.fillStyle = ['#e8604a', '#4a90d8', '#f0b03a', '#58a85a', '#9a6ad0'][i % 5];
      c.fillRect(x0 + bw * (i + 0.2), base - v * unit, bw * 0.6, v * unit);
      label(c, name, x0 + bw * (i + 0.5), base + 5, Math.min(6, (bw / name.length) * 1.7));
    });
    return H;
  },

  flag(c, img, cx, top, w, h) {
    const H = Math.min(h, 60);
    const W = H * 1.5;
    const x = cx - W / 2;
    const [kind, ...cols] = FLAGS[img.flag];
    const [a, b, d] = cols;
    const box = (X, Y, ww, hh, col) => ((c.fillStyle = col), c.fillRect(X, Y, ww, hh));
    box(x, top, W, H, a);
    if (kind === 'v' || kind === 'h') {
      const bands = cols.filter((col) => typeof col === 'string');
      const sizes = cols.find(Array.isArray) ?? bands.map(() => 1);
      const all = sizes.reduce((t, n) => t + n, 0);
      let from = 0;
      bands.forEach((col, i) => {
        const [p, size] = [from / all, sizes[i] / all];
        if (kind === 'v') box(x + p * W, top, size * W, H, col);
        else box(x, top + p * H, W, size * H, col);
        from += sizes[i];
      });
    }
    if (kind === '+') (box(cx - H * 0.09, top + H * 0.2, H * 0.18, H * 0.6, b), box(cx - H * 0.3, top + H * 0.41, H * 0.6, H * 0.18, b));
    const nordic = (t, col) => (box(x + W * 0.3 + H * (0.1 - t / 2), top, H * t, H, col), box(x, top + H * (0.5 - t / 2), W, H * t, col));
    if (kind === 'x') (nordic(d ? 0.26 : 0.2, b), d && nordic(0.13, d));
    const star = (X, Y, rad) => {
      path(c, Array.from({ length: 10 }, (_, i) => [X + Math.sin((i * Math.PI) / 5) * rad * (i % 2 ? 0.4 : 1), Y - Math.cos((i * Math.PI) / 5) * rad * (i % 2 ? 0.4 : 1)]));
      c.closePath();
      c.fillStyle = b;
      c.fill();
    };
    if (kind === '*') (star(x + W * 0.17, top + H * 0.26, H * 0.16), [[0.34, 0.1], [0.4, 0.2], [0.4, 0.34], [0.34, 0.44]].forEach(([u, v]) => star(x + W * u, top + H * v, H * 0.055)));
    if (kind === 'uk') {
      c.lineCap = 'butt';
      const bar = (X, Y, X2, Y2, lw, col) => ((c.strokeStyle = col), (c.lineWidth = H * lw), path(c, [[x + X * W, top + Y * H], [x + X2 * W, top + Y2 * H]]), c.stroke());
      c.save();
      c.beginPath();
      c.rect(x, top, W, H);
      c.clip();
      for (const [lw, col] of [[0.2, '#ffffff'], [0.07, '#c8142e']]) (bar(0, 0, 1, 1, lw, col), bar(0, 1, 1, 0, lw, col));
      for (const [lw, col] of [[0.33, '#ffffff'], [0.2, '#c8142e']]) (bar(0, 0.5, 1, 0.5, lw, col), bar(0.5, 0, 0.5, 1, lw, col));
      c.restore();
    }
    if (kind === 'us') {
      for (let i = 0; i < 13; i += 2) box(x, top + (i * H) / 13, W, H / 13, '#b8223a');
      box(x, top, W * 0.42, (H * 7) / 13, '#2a3466');
      for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) disc(c, x + W * (0.05 + k * 0.08), top + H * (0.08 + i * 0.13), H * 0.018, '#ffffff');
    }
    if (kind === 'o') disc(c, cx, top + H / 2, H * 0.3, b);
    c.strokeStyle = '#3a3040';
    c.lineWidth = 0.8;
    c.strokeRect(x, top, W, H);
    return H;
  },

  compass(c, img, cx, top, w, h) {
    const R = Math.min(h, 84) / 2;
    const y = top + R;
    disc(c, cx, y, R - 0.5, PAPER, '#8a6a3a', 1);
    const eight = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
    const diagonal = img.compass.includes('-');
    // La flèche rouge en dernier : aucune autre pointe ne la recouvre.
    [...eight].sort((d, e) => (d === img.compass) - (e === img.compass)).forEach((d) => {
      const i = eight.indexOf(d);
      if (i % 2 && !diagonal) return;
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const dir = [Math.cos(a), Math.sin(a)];
      path(c, [[cx + dir[0] * R * 0.55, y + dir[1] * R * 0.55], [cx - dir[1] * R * 0.14, y + dir[0] * R * 0.14], [cx + dir[1] * R * 0.14, y - dir[0] * R * 0.14]]);
      c.closePath();
      c.fillStyle = d === img.compass ? RED : '#4a5a8a';
      c.fill();
      const p = [cx + dir[0] * R * 0.77, y + dir[1] * R * 0.77];
      if (d === img.compass && !img.turn) question(c, ...p, R * 0.16);
      else if (d === 'nord' || (img.compass === 'nord' && d === 'sud' && !img.turn)) label(c, d[0].toUpperCase(), ...p, R * 0.32);
    });
    return R * 2;
  },
};

export const moneyLabel = (v) => (v >= 1 ? `${v} €` : `${Math.round(v * 100)} c`);

/** L'image en quelques mots, pour le bilan des parents. */
export function describePicture(img) {
  if (img.clock) return `horloge ${img.clock[0]} h ${String(img.clock[1]).padStart(2, '0')}`;
  if (img.money) return img.money.map(moneyLabel).join(' + ');
  if (img.map) return `carte : ${img.city ?? img.river ?? img.mountain ?? img.sea ?? img.continent ?? img.ocean}`;
  if (img.timeline) return `frise du temps, case ${img.ask + 1} cachée`;
  if (img.chain) return `chaîne alimentaire : ${img.chain.map((e, i) => (i === img.ask ? '?' : e)).join(' → ')}`;
  if (img.fraction) return `tarte : ${img.fraction[0]} parts sur ${img.fraction[1]}`;
  if (img.shape) return `figure : ${img.shape}`;
  if (img.line) return `droite graduée de ${img.line[0]} à ${img.line[1]}`;
  if (img.bars) return `graphique : ${img.bars.map((b) => b.join(' ')).join(', ')}`;
  if (img.flag) return `drapeau : ${img.flag}`;
  if (img.compass) return `boussole : flèche vers ${img.compass}`;
  return 'image';
}
