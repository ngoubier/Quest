// LA CARTE DU ROYAUME — île illustrée en formes lisses (comme l'écran titre) : un pays et un monument par monde.
// Les lieux (positions, noms, pierres) viennent de data/worldmap.js ; l'écran est gameplay/ui/WorldMapScene.js.
// Tout est en pixels de jeu ; le terrain et les monuments sont dessinés une fois, puis gardés.
import { createCanvas } from '../../engine/index.js';
import { STONE_COLORS } from '../themes.js';

const FONT = "'Iris Nunito', 'Nunito', 'Trebuchet MS', system-ui, sans-serif";
const LAND = {
  prebois: [134, 207, 94], givre: [236, 243, 251], seve: [72, 160, 82], temps: [178, 170, 212],
  marees: [92, 208, 212], soleil: [243, 210, 128], aurore: [188, 214, 108], volcan: [112, 80, 78], sylve: [150, 132, 214],
};

/** Position d'un lieu dans une carte de w × h : `tall` (téléphone droit) ou `wide` (écran large). */
export const placeOn = (n, w, h) => {
  const [x, y] = w > h ? n.wide : n.tall;
  return { x: x * w, y: y * h };
};

// ---------------------------------------------------------------- terrain
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi)), v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
/** Bruit calculé une fois tous les 1,5 pixels de jeu, puis lissé : bien plus rapide sur téléphone. */
function field(W, H, fn) {
  const G = 1.5, w = Math.ceil(W / G) + 2, h = Math.ceil(H / G) + 2, v = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = fn(i * G, j * G);
  return (x, y) => {
    const gx = x / G, gy = y / G, i = gx | 0, j = gy | 0, u = gx - i, o = j * w + i;
    const a = v[o] + (v[o + 1] - v[o]) * u, b = v[o + w] + (v[o + w + 1] - v[o + w]) * u;
    return a + (b - a) * (gy - j);
  };
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const dim = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const step = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/** Couleurs endormies : un gris bleuté et clair, pour que la carte reste gaie. */
const asleep = (rgb, k) => {
  const g = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  return mix(rgb, [g * 0.72 + 44, g * 0.72 + 48, g * 0.72 + 64], k);
};
const SLEEP = 0.82;

function terrain(nodes, W, H, k, awake) {
  const w = Math.round(W * k), h = Math.round(H * k);
  const cv = createCanvas(w, h);
  if (!cv) return null;
  const c = cv.getContext('2d');
  const im = c.createImageData(w, h);
  const px = im.data;
  const spots = nodes.map((n) => {
    const p = placeOn(n, W, H), on = awake.has(n.id);
    const sand = n.id === 'marees' ? [206, 243, 236] : n.id === 'givre' ? [214, 228, 242] : [246, 226, 170];
    return { x: p.x, y: p.y - 13, near: n.id === 'volcan' ? 5 : 0, land: on ? LAND[n.id] : asleep(LAND[n.id], SLEEP), sand: on ? sand : asleep(sand, SLEEP * 0.7) };
  });
  const coast = field(W, H, (x, y) => noise(x / 22, y / 22, 3) * 0.7 + noise(x / 8, y / 8, 4) * 0.3);
  const bendX = field(W, H, (x, y) => (noise(x / 16, y / 16, 11) - 0.5) * 17);
  const bendY = field(W, H, (x, y) => (noise(x / 16, y / 16, 23) - 0.5) * 17);
  const grainAt = field(W, H, (x, y) => noise(x / 9, y / 9, 31));
  const half = Math.min(W, H) / 2;
  const cols = Float64Array.from({ length: w }, (_, i) => (Math.abs(i / k / W - 0.5) / 0.485) ** 3.4);
  for (let j = 0; j < h; j++) {
    const y = j / k, row = (Math.abs(y / H - 0.52) / 0.475) ** 3.4;
    for (let i = 0; i < w; i++) {
      const x = i / k;
      const d = (1 - (cols[i] + row) ** (1 / 3.4)) * half - coast(x, y) * 11 + 2; // distance (à peu près) jusqu'à la côte
      let col;
      if (d < 3.2) {
        // mer : fond, hauts-fonds, écume
        col = d > -10.5 ? [66, 152, 212] : [38, 116, 186];
        if (d > -5) col = mix(col, [112, 200, 230], step(-5, -4.4, d));
        if (d > -1.4) col = mix(col, [226, 247, 252], step(-1.4, -0.9, d));
      }
      if (d > -0.3) {
        // région la plus proche, frontières ondulées
        const wx = x + bendX(x, y), wy = y + bendY(x, y);
        let a = 1e9, b = 1e9, best = null, second = null;
        for (const s of spots) {
          const q = Math.sqrt((wx - s.x) ** 2 + (wy - s.y) ** 2) + s.near;
          if (q < a) (b = a), (second = best), (a = q), (best = s);
          else if (q < b) (b = q), (second = s);
        }
        if (d < 3.2) col = mix(col, best.sand, step(-0.3, 0.3, d));
        if (d > 2.6) {
          let land = b - a < 0.9 ? mix(best.land, second.land, 0.5 - 0.5 * step(0, 0.9, b - a)) : best.land;
          const grain = grainAt(x, y);
          land = dim(land, (grain > 0.56 ? 1.045 : grain < 0.4 ? 0.955 : 1) * (0.8 + 0.2 * step(0.6, 2.2, b - a))); // liseré entre deux pays
          col = d < 3.2 ? mix(col, land, step(2.6, 3.2, d)) : land;
        }
      }
      const o = (j * w + i) * 4;
      px[o] = col[0];
      px[o + 1] = col[1];
      px[o + 2] = col[2];
      px[o + 3] = 255;
    }
  }
  c.putImageData(im, 0, 0);
  return cv;
}

// ---------------------------------------------------------------- outils
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const ell = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const stroke = (c, col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); f(c); c.stroke(); };
function tree(c, x, y, s, a = '#3f9a3c', b = '#2a7030', hi = '#6cc25a') {
  ell(c, x, y, s * 0.5, s * 0.14, 'rgba(20,40,20,.25)');
  box(c, x - s * 0.09, y - s * 0.45, s * 0.18, s * 0.45, '#6e4526');
  ell(c, x, y - s * 0.72, s * 0.46, s * 0.46, b);
  ell(c, x - s * 0.05, y - s * 0.77, s * 0.39, s * 0.38, a);
  ell(c, x - s * 0.16, y - s * 0.9, s * 0.15, s * 0.12, hi);
}
function pine(c, x, y, s) {
  box(c, x - 0.6, y - s * 0.2, 1.2, s * 0.2, '#5a3a22');
  for (let i = 0; i < 3; i++) {
    const w = s * (0.36 - i * 0.08), t = y - s * (0.15 + i * 0.25);
    poly(c, '#3f7f7a', [[x - w, t], [x, t - s * 0.42], [x + w, t]]);
    poly(c, '#ffffff', [[x - w * 0.5, t - s * 0.21], [x, t - s * 0.42], [x + w * 0.5, t - s * 0.21], [x, t - s * 0.15]]);
  }
}
function house(c, x, y, s, roof, wall = '#fbeccb', lit = '#8fd0ee') {
  ell(c, x, y, s * 0.72, s * 0.14, 'rgba(20,40,20,.25)');
  box(c, x - s * 0.5, y - s * 0.55, s, s * 0.55, wall);
  box(c, x + s * 0.2, y - s * 0.55, s * 0.3, s * 0.55, 'rgba(90,50,20,.16)');
  poly(c, roof, [[x - s * 0.66, y - s * 0.5], [x, y - s * 1.1], [x + s * 0.66, y - s * 0.5]]);
  poly(c, 'rgba(0,0,0,.16)', [[x, y - s * 1.1], [x + s * 0.66, y - s * 0.5], [x + s * 0.16, y - s * 0.5]]);
  box(c, x - s * 0.13, y - s * 0.32, s * 0.26, s * 0.32, '#6e4024');
  box(c, x - s * 0.4, y - s * 0.38, s * 0.17, s * 0.17, lit);
  box(c, x + s * 0.23, y - s * 0.38, s * 0.17, s * 0.17, lit);
}

// ---------------------------------------------------------------- un monument par monde (sol en 0,0 ; ~40 de large)
const ART = {
  prebois(c) {
    tree(c, -17, -5, 12); tree(c, 17, -6, 11);
    house(c, -8, -5, 11, '#d0573c'); house(c, 8, -6, 10, '#3f74b8'); 
    ell(c, 1, 0.4, 4.6, 1.9, '#8a8f9c'); ell(c, 1, -0.7, 3.6, 1.3, '#6cc8f0');
    box(c, -2.6, -6, 0.9, 6, '#7a4c28'); box(c, 3.8, -6, 0.9, 6, '#7a4c28'); poly(c, '#b0683a', [[-4, -5.6], [1, -9], [6, -5.6]]);
    tree(c, -19, 1, 9);
  },
  givre(c) {
    const m = (x, w, h, y = 0) => {
      poly(c, '#8c9ebf', [[x - w, y], [x, y - h], [x + w, y]]);
      poly(c, '#6f82a8', [[x, y - h], [x + w, y], [x + w * 0.2, y]]);
      poly(c, '#ffffff', [[x - w * 0.46, y - h * 0.54], [x, y - h], [x + w * 0.46, y - h * 0.54], [x + w * 0.2, y - h * 0.62], [x + w * 0.02, y - h * 0.42], [x - w * 0.18, y - h * 0.6]]);
      poly(c, '#d5e6f6', [[x, y - h], [x + w * 0.46, y - h * 0.54], [x + w * 0.2, y - h * 0.62], [x + w * 0.1, y - h * 0.52]]);
    };
    ell(c, 0, 0, 21, 2.6, 'rgba(70,100,140,.25)');
    m(-12, 10, 19); m(12, 9, 16); m(0, 13, 31);
    // le temple de glace, au pied
    box(c, -4.5, -7, 9, 7, '#c9f1ff'); poly(c, '#5fc4e8', [[-6, -7], [0, -11.5], [6, -7]]); box(c, -1.3, -4.6, 2.6, 4.6, '#2a6f9c');
    box(c, -4.5, -7, 1.2, 7, '#8fdcf5'); box(c, 3.3, -7, 1.2, 7, '#8fdcf5');
    pine(c, -16, 1, 9); pine(c, 15.5, 1.2, 8.5); pine(c, 10, 2, 7);
  },
  seve(c) {
    const d = ['#2f8640', '#1d5d2e', '#5cb457'];
    tree(c, -17, -7, 15, ...d); tree(c, 17, -8, 14, ...d);
    ell(c, 0, 0, 12, 2.4, 'rgba(10,40,20,.3)');
    poly(c, '#7a4e2a', [[-4, -18], [4, -18], [4.4, -5], [9, 0.6], [3, -0.6], [0, 1], [-3, -0.6], [-9, 0.6], [-4.4, -5]]);
    poly(c, '#5c381c', [[1, -18], [4, -18], [4.4, -5], [9, 0.6], [3, -0.6], [2, -6]]);
    for (const [x, y, r] of [[-9, -19, 8], [9, -19, 8], [0, -26, 10], [0, -18, 7.5]]) ell(c, x, y + 1, r, r * 0.92, '#1d5d2e');
    for (const [x, y, r] of [[-9.5, -20, 7], [8.4, -20, 7], [-0.6, -27, 8.8], [-0.4, -19, 6]]) ell(c, x, y, r, r * 0.9, '#3a9a48');
    for (const [x, y, r] of [[-12, -23, 3], [5.6, -23, 2.8], [-4, -31, 3.6]]) ell(c, x, y, r, r * 0.7, '#7ed069');
    ell(c, 0, -5, 2.2, 3.2, '#2c1a0c'); ell(c, 0, -4.4, 1.3, 2.2, '#ffd866');
    tree(c, -14, 1, 11, ...d); tree(c, 15, 1, 10, ...d);
  },
  aurore(c) {
    const l = '#ffe27a';
    ell(c, 0, 0.4, 22, 2.6, 'rgba(40,40,20,.25)');
    const t = (x, w, h, roof, wall) => {
      box(c, x - w / 2, -h, w, h, wall); box(c, x + w * 0.2, -h, w * 0.3, h, 'rgba(90,40,30,.16)');
      poly(c, roof, [[x - w * 0.62, -h + 0.5], [x, -h - w * 0.85], [x + w * 0.62, -h + 0.5]]);
      for (let y = -h + 2.4; y < -4; y += 4.4) { box(c, x - w * 0.3, y, 1.8, 2.3, l); box(c, x + w * 0.3 - 1.8, y, 1.8, 2.3, l); }
      box(c, x - 1.3, -3.4, 2.6, 3.4, '#6e3b2a');
    };
    t(-14.5, 9, 13, '#a8465e', '#f7dcc0'); t(14.5, 9, 14, '#4f6fb4', '#f3e2c4'); t(-5.6, 8.4, 9, '#d47a34', '#fbe9cf'); t(6, 8.4, 10, '#7a5cab', '#f6dfd0');
    // la tour de l'horloge
    box(c, -3.4, -24, 6.8, 24, '#e9cfae'); box(c, 1, -24, 2.4, 24, 'rgba(90,40,30,.16)');
    poly(c, '#b8433e', [[-4.8, -23.6], [0, -33], [4.8, -23.6]]);
    ell(c, 0, -19, 2.6, 2.6, '#7a4a2a'); ell(c, 0, -19, 2, 2, '#fff7dc'); stroke(c, '#4a2a18', 0.55, (k) => { k.moveTo(0, -20.4); k.lineTo(0, -19); k.lineTo(1, -18.6); });
    box(c, -1.4, -4.4, 2.8, 4.4, '#6e3b2a');
    // guirlande de lanternes
    stroke(c, '#5a3a24', 0.5, (k) => { k.moveTo(-19, -9); k.quadraticCurveTo(-9, -3, 0, -10.5); k.quadraticCurveTo(9, -3, 19, -9); });
    for (const [x, y] of [[-15, -7.2], [-9.5, -6.2], [-4.5, -7.8], [4.5, -7.8], [9.5, -6.2], [15, -7.2]]) { ell(c, x, y + 1, 2.5, 2.5, 'rgba(255,190,60,.35)'); ell(c, x, y + 1, 1.35, 1.6, '#ff9a2e'); ell(c, x, y + 1, 0.6, 0.9, '#fff2b0'); }
  },
  temps(c) {
    // labyrinthe vu de biais : murs dessinés de l'arrière vers l'avant
    const g = ['#########', '#...#...#', '#.#.#.#.#', '#.#...#.#', '#.##.##.#', '#...#...#', '####.####'];
    const u = 4.3, v = 3, z = 4, X = (i, j) => (i - 4.5) * u * (0.8 + j * 0.035), Y = (j) => -21 + j * v;
    poly(c, '#d9d2ee', [[X(0, 0), Y(0)], [X(9, 0), Y(0)], [X(9, 7), Y(7)], [X(0, 7), Y(7)]]);
    g.forEach((row, j) => {
      for (let i = 0; i < 9; i++) if (row[i] === '#') {
        const q = (a, b) => [[X(i, a), Y(a) + b], [X(i + 1, a), Y(a) + b], [X(i + 1, j + 1), Y(j + 1) + b], [X(i, j + 1), Y(j + 1) + b]];
        poly(c, '#6a5d9c', [[X(i, j + 1) - 0.1, Y(j + 1) - z], [X(i + 1, j + 1) + 0.1, Y(j + 1) - z], [X(i + 1, j + 1) + 0.1, Y(j + 1)], [X(i, j + 1) - 0.1, Y(j + 1)]]);
        poly(c, '#a598d6', q(j, -z).map(([x, y], n) => [x + (n === 1 || n === 2 ? 0.1 : -0.1), y]));
      }
    });
    // l'horloge qui domine le tout
    box(c, -1.6, -24, 3.2, 12, '#4d4280'); ell(c, 0, -27, 6, 6, '#4d4280'); ell(c, 0, -27, 4.8, 4.8, '#fff8e2');
    for (let i = 0; i < 12; i++) ell(c, Math.sin(i * 0.5236) * 3.9, -27 - Math.cos(i * 0.5236) * 3.9, 0.35, 0.35, '#4d4280');
    stroke(c, '#4d4280', 0.8, (k) => { k.moveTo(0, -30); k.lineTo(0, -27); k.lineTo(2.2, -25.8); });
  },
  soleil(c) {
    ell(c, 0, 0, 22, 3, 'rgba(150,100,30,.2)');
    const p = (x, w, h, y = 0) => {
      poly(c, '#f4c65c', [[x - w, y], [x, y - h], [x + w * 0.3, y]]); poly(c, '#c98f35', [[x, y - h], [x + w, y - 1.5], [x + w * 0.3, y]]);
      for (let i = 1; i < 5; i++) stroke(c, 'rgba(140,90,30,.35)', 0.45, (k) => { const f = i / 5; k.moveTo(x - w * f, y - h * (1 - f)); k.lineTo(x + w * 0.3 * f, y - h * (1 - f)); });
    };
    p(11, 11, 17, -2); p(-5, 16, 26); box(c, -5.8, -5, 3.2, 5, '#6a4218');
    const palm = (x, y, s) => {
      stroke(c, '#8a5a2c', 1.5, (k) => { k.moveTo(x, y); k.quadraticCurveTo(x + 1, y - s * 0.5, x + 2.4, y - s); });
      for (const [a, b] of [[-6, 1.4], [-4.4, -3], [0.4, -4.4], [5, -2.4], [5.8, 1.6]]) stroke(c, '#3f9a3c', 1.6, (k) => { k.moveTo(x + 2.4, y - s); k.quadraticCurveTo(x + 2.4 + a * 0.6, y - s - 3, x + 2.4 + a, y - s + b); });
    };
    palm(15, 1, 12); ell(c, 9.5, 1, 6, 1.8, '#55c4e4');
    const cactus = (x, y) => { stroke(c, '#3d8c4c', 1.9, (k) => { k.moveTo(x, y); k.lineTo(x, y - 7); k.moveTo(x, y - 3); k.lineTo(x - 2.6, y - 3); k.lineTo(x - 2.6, y - 5.4); k.moveTo(x, y - 2.2); k.lineTo(x + 2.4, y - 2.2); k.lineTo(x + 2.4, y - 4.4); }); };
    cactus(-19, 1);
  },
  marees(c) {
    ell(c, 0, -5, 21, 9.5, '#2fa6c6'); ell(c, 0, -5, 17.5, 7.4, '#1f86b4'); ell(c, 0, -5, 12, 4.8, '#17689c');
    const coral = (x, y, s, col) => stroke(c, col, s * 0.17, (k) => {
      for (const [a, h] of [[-0.5, 0.75], [0, 1.05], [0.5, 0.8]]) { k.moveTo(x, y); k.quadraticCurveTo(x + a * s * 0.8, y - s * h * 0.4, x + a * s, y - s * h); }
      k.moveTo(x - 0.33 * s, y - 0.42 * s); k.lineTo(x - 0.75 * s, y - 0.55 * s); k.moveTo(x + 0.33 * s, y - 0.42 * s); k.lineTo(x + 0.76 * s, y - 0.5 * s);
    });
    coral(-12, -3, 14, '#ff6f91'); coral(13, -4, 12, '#ff9c4a'); coral(5, -10, 9, '#c77bea');
    // la grande coquille et sa perle
    ell(c, 0, 0.4, 7, 2.2, '#f7b9c8');
    c.fillStyle = '#ffd9e2'; c.beginPath(); c.moveTo(-7.4, -1); c.bezierCurveTo(-9, -12, 9, -12, 7.4, -1); c.closePath(); c.fill();
    for (const x of [-4.6, -1.6, 1.6, 4.6]) stroke(c, '#ee9db2', 0.6, (k) => { k.moveTo(x * 0.5, -1.2); k.lineTo(x, -7.8); });
    ell(c, 0, -1.4, 6.6, 1.5, '#a94f72'); ell(c, 0, -2.4, 2.4, 2.4, '#ffffff'); ell(c, -0.7, -3.1, 0.8, 0.8, '#d7ecff');
    for (const [x, y] of [[-17, -9], [17.4, -10], [-6, -12]]) stroke(c, '#d8f6ff', 0.7, (k) => { k.moveTo(x - 2.4, y); k.quadraticCurveTo(x - 1.2, y - 1.4, x, y); k.quadraticCurveTo(x + 1.2, y + 1.4, x + 2.4, y); });
    stroke(c, '#3fbf83', 1.2, (k) => { k.moveTo(-18, 1); k.quadraticCurveTo(-20, -3, -17.6, -6); k.moveTo(18, 1); k.quadraticCurveTo(20, -2, 18, -5); });
  },
  sylve(c) {
    ell(c, 0, 0, 20, 2.8, 'rgba(40,20,80,.28)');
    const old = (x, y, s, a, b, hi) => {
      poly(c, '#6a4a34', [[x - s * 0.13, y - s * 0.6], [x + s * 0.13, y - s * 0.6], [x + s * 0.15, y - s * 0.14], [x + s * 0.3, y + 0.5], [x - s * 0.3, y + 0.5], [x - s * 0.15, y - s * 0.14]]);
      for (const [i, j, r] of [[-0.26, -0.72, 0.24], [0.26, -0.72, 0.24], [0, -0.92, 0.3], [0, -0.66, 0.24]]) ell(c, x + i * s, y + j * s + 0.7, r * s, r * s * 0.9, b);
      for (const [i, j, r] of [[-0.28, -0.76, 0.2], [0.24, -0.76, 0.2], [-0.02, -0.96, 0.26]]) ell(c, x + i * s, y + j * s, r * s, r * s * 0.86, a);
      for (const [i, j, r] of [[-0.34, -0.84, 0.08], [-0.1, -1.08, 0.1], [0.18, -0.84, 0.07]]) ell(c, x + i * s, y + j * s, r * s, r * s * 0.7, hi);
    };
    old(-14, -6, 17, '#5cab9c', '#2f6f6c', '#96dccb'); old(15, -6, 16, '#7f9ad8', '#475c9c', '#b8cbf6');
    // l'arbre-maison de la reine, tout rose, et ses fenêtres
    old(0, 0, 29, '#e79ac4', '#a85a8c', '#ffd0e6');
    ell(c, 0, -3.2, 2.1, 3.2, '#4a2c1c'); ell(c, 0, -3, 1.5, 2.6, '#c07a3e');
    for (const [x, y] of [[-1.6, -9.4], [1.7, -11.4], [-1.2, -14]]) { ell(c, x, y, 1.5, 1.6, 'rgba(255,220,120,.45)'); ell(c, x, y, 0.95, 1.1, '#ffe69a'); }
    // une licorne, au pied
    c.save(); c.translate(11.5, 0.6);
    stroke(c, '#cfc6e2', 0.9, (k) => { for (const x of [-2.6, -1.4, 1.4, 2.5]) { k.moveTo(x, -3.4); k.lineTo(x + 0.1, 0); } });
    stroke(c, '#c08af0', 1.3, (k) => { k.moveTo(-3.6, -4.8); k.quadraticCurveTo(-6, -4, -5.2, -1.2); });
    ell(c, 0, -4.4, 3.9, 1.9, '#ffffff'); stroke(c, '#ffffff', 2, (k) => { k.moveTo(2.6, -5); k.lineTo(4.2, -8); }); ell(c, 5, -8.4, 1.9, 1.15, '#ffffff');
    stroke(c, '#ff9ac8', 1.1, (k) => { k.moveTo(3.4, -9.3); k.quadraticCurveTo(1.6, -7.6, 1.7, -5.4); });
    poly(c, '#ffcf4a', [[4.6, -9.2], [6.6, -13], [5.8, -9]]); ell(c, 5.3, -8.6, 0.3, 0.35, '#2a2040');
    c.restore();
    for (const [x, y, s] of [[-8, -25, 1.6], [9.5, -23, 1.3], [-17, -20.5, 1.1], [18, -20, 1.2]]) poly(c, '#fff0a0', [[x, y - s], [x + s * 0.3, y - s * 0.3], [x + s, y], [x + s * 0.3, y + s * 0.3], [x, y + s], [x - s * 0.3, y + s * 0.3], [x - s, y], [x - s * 0.3, y - s * 0.3]]);
  },
  volcan(c, { open }) {
    ell(c, 0, 0, 25, 3.2, 'rgba(20,10,10,.35)');
    poly(c, '#4c383c', [[-25, 0], [-17, -10], [-8, -30], [8, -30], [17, -10], [25, 0]]);
    poly(c, '#37282e', [[4, -30], [8, -30], [17, -10], [25, 0], [7, 0]]);
    ell(c, 0, -30, 8, 2.2, '#ffb13d'); ell(c, 0, -29.8, 5.6, 1.4, '#ff6a1f');
    for (const p of [[[-5, -29], [-7, -22], [-11.5, -17], [-13, -9]], [[5, -29], [8, -23], [10.6, -17], [16, -8]]]) stroke(c, '#ff7a24', 1.8, (k) => { k.moveTo(...p[0]); k.bezierCurveTo(...p[1], ...p[2], ...p[3]); });
    // fumée, immobile
    ell(c, 2, -35, 4.6, 2.8, 'rgba(90,76,88,.75)'); ell(c, 7, -38.4, 5, 3, 'rgba(110,96,108,.55)');
    // château de Morgor
    box(c, -8, -12, 16, 12, '#241a30'); box(c, -12, -17, 5.6, 17, '#2e2240'); box(c, 6.4, -17, 5.6, 17, '#2e2240'); box(c, -3, -21, 6, 21, '#35274a');
    for (const [x, y, w] of [[-9.2, -17, 4], [9.2, -17, 4], [0, -21, 4.2]]) poly(c, '#7a2f86', [[x - w, y + 0.2], [x, y - w * 1.9], [x + w, y + 0.2]]);
    for (const [x, y] of [[-9.8, -13], [8.6, -13], [-0.7, -17]]) box(c, x, y, 1.5, 2.5, '#ffc24a');
    ell(c, 0, -5, 3.2, 3.4, '#120b18'); box(c, -3.2, -5, 6.4, 5, '#120b18');
    if (open) { ell(c, 0, -4.4, 2.3, 2.6, '#ff9c3a'); box(c, -2.3, -4.4, 4.6, 4.4, '#ff9c3a'); }
    else {
      for (const x of [-1.8, 0, 1.8]) box(c, x - 0.3, -7.4, 0.6, 7.4, '#6d6780');
      stroke(c, '#e8d9a0', 0.9, (k) => k.arc(0, -3.2, 1.6, Math.PI, 0)); box(c, -2.4, -3.2, 4.8, 3.8, '#ffc93c'); box(c, -0.4, -2, 0.8, 1.6, '#6a4210');
    }
  },
};

function monument(id, size, k, awake, opts) {
  const w = Math.ceil(56 * size * k), h = Math.ceil(50 * size * k);
  const cv = createCanvas(w, h);
  if (!cv) return null;
  const c = cv.getContext('2d');
  c.scale(size * k, size * k);
  c.translate(28, 45);
  ART[id](c, opts);
  if (!awake) {
    const im = c.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) [d[i], d[i + 1], d[i + 2]] = asleep([d[i], d[i + 1], d[i + 2]], SLEEP * 0.9);
    c.putImageData(im, 0, 0);
  }
  return { cv, w: w / k, h: h / k, ox: 28 * size, oy: 45 * size };
}

/** Pierre magique en losange ; sans couleur : la place vide. */
export function gem(c, x, y, r, col = null) {
  const p = [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]];
  poly(c, col ?? 'rgba(30,20,14,.35)', p);
  if (col) {
    poly(c, 'rgba(255,255,255,.55)', [[x, y - r], [x - r * 0.8, y], [x, y]]);
    poly(c, 'rgba(0,0,0,.2)', [[x, y + r], [x + r * 0.8, y], [x, y]]);
  }
  stroke(c, col ? '#3a2412' : '#f4e2b4', r * 0.2, (k) => {
    p.forEach((q, i) => (i ? k.lineTo(...q) : k.moveTo(...q)));
    k.closePath();
  });
}

/** Rectangle arrondi (tracé seulement ; roundRect n'existe pas sur les vieux téléphones). */
export function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// La route fait le tour du royaume ; un chemin monte de Prébois au volcan (rouge tant qu'il est fermé).
// Un sentier mène de la Forêt à Sylvelune, le royaume des elfes : il s'ouvre avec trois pierres.
const MAGIC = 3;
const LOOP = ['prebois', 'marees', 'seve', 'givre', 'temps', 'soleil', 'aurore'];
const RAINBOW = ['#ff5d73', '#ffa14a', '#ffe15a', '#5fd86e', '#55a9ff', '#a77bff'];

const cache = { key: '', ground: null, arts: null };

/**
 * Dessine la carte dans la zone `box` et renvoie les zones à toucher : [{ id, x, y, w, h }] (repère de l'écran).
 * @param {object} o
 * @param {object[]} o.nodes         lieux (data/worldmap.js)
 * @param {Set<string>} o.stones     pierres trouvées
 * @param {boolean} o.freed          Alia est libre : tout est en couleurs, avec un arc-en-ciel
 * @param {string} o.here            lieu où se trouve le héros
 * @param {string} o.selected        lieu choisi
 * @param {Object<string,{kind:string}>} [o.marks]  repères « ! » et « ? »
 * @param {(cx:number, ground:number, size:number) => void} [o.hero]  dessine le héros
 */
export function paintKingdom(r, box, { nodes, stones, freed, here, selected, marks = {}, hero }) {
  const c = r.ctx;
  const { w: W, h: H } = box;
  const k = Math.min(r.scale || 1, 3);
  const open = stones.size >= LOOP.length - 1;
  const size = W > H ? Math.min(1.05, H / 172) : Math.min(1, H / 225);
  const awake = new Set(freed ? nodes.map((n) => n.id) : ['prebois', 'volcan', ...(stones.size >= MAGIC ? ['sylve'] : []), ...stones]);
  const key = [W, H, k, [...awake].sort(), open].join('|');
  if (cache.key !== key) {
    cache.key = key;
    cache.ground = terrain(nodes, W, H, k, awake);
    cache.arts = Object.fromEntries(nodes.map((n) => [n.id, monument(n.id, size, r.scale || 1, awake.has(n.id), { open })]));
  }
  const pos = Object.fromEntries(nodes.map((n) => [n.id, placeOn(n, W, H)]));
  const order = [...nodes].sort((a, b) => pos[a.id].y - pos[b.id].y); // de l'arrière vers l'avant
  const hits = [];
  c.save();
  c.translate(box.x, box.y);
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  c.imageSmoothingEnabled = true;
  if (cache.ground) c.drawImage(cache.ground, 0, 0, W, H);
  // routes
  const road = (a, b, out, col) => {
    const mx = (pos[a].x + pos[b].x) / 2, my = (pos[a].y + pos[b].y) / 2 - 4;
    for (const [s, w] of [['rgba(80,50,20,.35)', 3.2], [col, 1.9]]) {
      stroke(c, s, w, (q) => {
        q.moveTo(pos[a].x, pos[a].y + 1);
        q.quadraticCurveTo(mx + (mx - W / 2) * out, my + (my - H / 2) * out, pos[b].x, pos[b].y + 1);
      });
    }
  };
  LOOP.forEach((a, i) => road(a, LOOP[(i + 1) % LOOP.length], 0.04, '#fff0c8'));
  road('seve', 'sylve', 0, awake.has('sylve') ? '#e6c8ff' : '#b8b0c4');
  road('prebois', 'volcan', 0, open ? '#fff0c8' : '#c96a4a');
  if (freed) {
    c.globalAlpha = 0.85;
    RAINBOW.forEach((col, i) => stroke(c, col, 2.6 * size, (q) => q.arc(pos.volcan.x, pos.volcan.y - 4, (44 - i * 2.5) * size, Math.PI, 0)));
    c.globalAlpha = 1;
  }
  // monuments
  for (const n of order) {
    const { x, y } = pos[n.id];
    const a = cache.arts[n.id];
    if (n.id === selected) {
      ell(c, x, y - 1, 27 * size, 7.5 * size, 'rgba(255,211,90,.55)');
      stroke(c, '#fff3c0', 1.3, (q) => q.ellipse(x, y - 1, 27 * size, 7.5 * size, 0, 0, 7));
    }
    if (a) c.drawImage(a.cv, x - a.ox, y - a.oy, a.w, a.h);
  }
  // noms, avec la pierre du lieu
  const fs = 6.6, lh = 7.2;
  for (const n of order) {
    const { x, y } = pos[n.id];
    const sel = n.id === selected, pad = n.region ? 8 : 0;
    c.font = `bold ${fs}px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const w = Math.max(...n.sign.map((t) => c.measureText(t).width)) + 7 + pad;
    const h = n.sign.length * lh + 2.6;
    const lx = Math.max(1.5, Math.min(W - w - 1.5, x - w / 2));
    const ly = Math.min(H - h - 1, y + 3.6);
    c.fillStyle = sel ? '#ffd35a' : 'rgba(43,27,16,.9)';
    rounded(c, lx, ly, w, h, 4);
    c.fill();
    c.strokeStyle = sel ? '#5a3410' : '#d8a840';
    c.lineWidth = 0.7;
    c.stroke();
    c.fillStyle = sel ? '#2b1b10' : '#fff3d6';
    n.sign.forEach((t, i) => c.fillText(t, lx + 3.5 + pad, ly + 1.7 + lh * (i + 0.5)));
    if (pad) gem(c, lx + 6.4, ly + h / 2, 4, stones.has(n.region) ? STONE_COLORS[n.region][0] : null);
    const tw = Math.max(44 * size, w);
    hits.push({ id: n.id, x: box.x + x - tw / 2, y: box.y + y - 32 * size, w: tw, h: ly + h - y + 32 * size });
  }
  // repères
  for (const n of order) {
    const kind = marks[n.id]?.kind;
    if (!kind) continue;
    const x = pos[n.id].x + 17 * size, y = Math.max(8, pos[n.id].y - (n.kind === 'start' ? 18 : 27) * size);
    poly(c, '#3a2412', [[x - 4, y + 4], [x - 6.6, y + 10], [x + 1.6, y + 6]]);
    ell(c, x, y, 6.6, 6.6, '#3a2412');
    ell(c, x, y, 5.5, 5.5, kind === '!' ? '#ffd35a' : '#ffffff');
    c.fillStyle = '#3a2412';
    c.font = `bold 9px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(kind, x, y + 0.5);
  }
  // le héros, là où il se trouve
  if (hero && pos[here]) {
    const x = pos[here].x - (here === 'volcan' || here === 'prebois' ? 18 : 13) * size;
    ell(c, x, pos[here].y + 1.6, 6 * size, 1.7 * size, 'rgba(20,20,10,.4)');
    c.imageSmoothingEnabled = false;
    hero(x, pos[here].y + 2.6, 21 * size);
  }
  c.restore();
  return hits;
}
