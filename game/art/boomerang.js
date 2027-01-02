// LE BOOMERANG — une seule forme pour tous ses dessins : sac, bouton, liste des armes, vol, 2D et 3D.
// Une lame de bois plate et coudée, pointes rouges, filets crème.
// Repère : le coude vers -y, les pointes vers +y, 1 unité = la largeur du boomerang.
import { ell, fillOf, shape } from './kit.js';

export const COLORS = { wood: '#c9782e', light: '#eda552', dark: '#8a4a1a', tip: '#e0343c', cream: '#fff0cf' };

const mid = (u) => [0.42 * u, 0.56 * (Math.sqrt(u * u + 0.035) - 0.62)];
const half = (u) => 0.09 + 0.028 * (1 - Math.min(1, Math.abs(u) * 1.6)); // plus large au coude

/** Contour d'un morceau de la lame, de u0 à u1 (-1 et 1 : les pointes, arrondies). `grow` l'élargit. */
export function blade(u0 = -1, u1 = 1, grow = 0) {
  const n = Math.max(2, Math.ceil((u1 - u0) * 14));
  const sides = [[], []];
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    const [x, y] = mid(u);
    const [a, b] = [mid(u - 0.01), mid(u + 0.01)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    const w = half(u) + grow;
    sides[0].push([x - nx * w, y - ny * w]);
    sides[1].unshift([x + nx * w, y + ny * w]);
  }
  const cap = (u, s) => {
    if (Math.abs(u) < 1) return [];
    const [[x, y], [a, b]] = [mid(u), mid(u - s * 0.01)];
    const t = Math.atan2(y - b, x - a);
    return [-60, -30, 0, 30, 60].map((k) => { const q = t + (k * Math.PI) / 180; return [x + Math.cos(q) * (half(u) + grow), y + Math.sin(q) * (half(u) + grow)]; });
  };
  return [...sides[0], ...cap(u1, 1), ...sides[1], ...cap(u0, -1)];
}

/** Les morceaux peints, posés sur la lame : [de, à, couleur]. */
export const PAINT = [
  [-1, -0.72, COLORS.tip], [0.72, 1, COLORS.tip],
  [-0.72, -0.61, COLORS.cream], [0.61, 0.72, COLORS.cream],
];
/** La pastille du coude : [x, y, rayon, couleur], de la plus grande à la plus petite. */
export const DOTS = [[...mid(0), 0.075, COLORS.cream], [...mid(0), 0.044, COLORS.tip]];

/** Dessin lisse, centré en (x, y), large de `s`, tourné de `angle`. */
export function drawBoomerang(c, x, y, s, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, s);
  shape(c, COLORS.dark, blade(-1, 1, 0.035));
  shape(c, fillOf(c, [COLORS.light, COLORS.wood], -0.3, 0.3), blade());
  for (const [a, b, col] of PAINT) shape(c, col, blade(a, b));
  for (const [dx, dy, r, col] of DOTS) ell(c, dx, dy, r, r, col);
  c.restore();
}

/** Petite image (16 × 16), pixel par pixel : c et d, le bois ; r, le rouge ; w, le crème. */
const PIXELS = [
  '......cccc......', '.....cccccc.....', '....cccwwccc....', '....ccdrrdcc....', '...ccdd..ddcc...', '...ccd....dcc...',
  '..ccd......dcc..', '..wwd......dww..', '.wwr........rww.', '.rrr........rrr.', '.rr..........rr.',
];
const INK = { c: COLORS.light, d: COLORS.wood, r: COLORS.tip, w: COLORS.cream };

/** Image d'une case (k : 1 en petit, 2 en détaillé) : 'boomerang_0' (coude en haut) ou 'boomerang_1' (un quart de tour plus loin). */
export function paintBoomerang(c, name, k = 1) {
  const m = /^boomerang_([01])$/.exec(name);
  if (!m) return false;
  const turned = m[1] === '1';
  if (k > 1) drawBoomerang(c, 8 * k, 8 * k, 13.6 * k, turned ? Math.PI / 2 : 0);
  else PIXELS.forEach((row, y) => [...row].forEach((p, x) => { if (INK[p]) (c.fillStyle = INK[p]), c.fillRect(turned ? 12 - y : x, turned ? x : y + 3, 1, 1); }));
  return true;
}
