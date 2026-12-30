import { drawHeart, drawStar, roundRect, roundStroke } from '../../engine/index.js';
import { roundPath } from '../../engine/ui/shapes.js';

// Dessin d'une case d'énigme (voir puzzles.js) dans un carré de `z` pixels centré en (x, y).

export const INKS = ['#2f7de1', '#f2ab0c', '#e23b57', '#1f9a6b'];
const DARK = ['#1c55a3', '#b47700', '#a31c36', '#0f6847'];
const EMOJI = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif";

function path(c, s, x, y, q) {
  const poly = (pts) => (c.beginPath(), pts.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * q, y + b * q)), c.closePath());
  if (s === 'rond') return c.beginPath(), c.arc(x, y, q * 0.92, 0, Math.PI * 2), c.closePath();
  if (s === 'carre') return poly([[-0.82, -0.82], [0.82, -0.82], [0.82, 0.82], [-0.82, 0.82]]);
  if (s === 'triangle') return poly([[0, -0.95], [1, 0.8], [-1, 0.8]]);
  if (s === 'losange') return poly([[0, -1], [0.78, 0], [0, 1], [-0.78, 0]]);
  if (s === 'fleche') return poly([[0, -1], [0.85, 0], [0.33, 0], [0.33, 0.95], [-0.33, 0.95], [-0.33, 0], [-0.85, 0]]);
  if (s === 'etoile') return poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.48 : 1.05; return [Math.cos(a) * k, Math.sin(a) * k + 0.06]; }));
  c.beginPath(); // cœur
  c.moveTo(x, y + q * 0.95);
  c.bezierCurveTo(x - q * 1.6, y - q * 0.1, x - q * 0.85, y - q * 1.35, x, y - q * 0.45);
  c.bezierCurveTo(x + q * 0.85, y - q * 1.35, x + q * 1.6, y - q * 0.1, x, y + q * 0.95);
  c.closePath();
}

function one(r, o, x, y, q) {
  const c = r.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(((o.rot ?? 0) * Math.PI) / 180);
  path(c, o.s, 0, 0, q);
  c.lineJoin = 'round';
  c.fillStyle = o.f === 'plein' || !o.f ? INKS[o.c] : '#ffffff';
  c.fill();
  if (o.f === 'raye') {
    c.save();
    c.clip();
    c.beginPath();
    for (let k = -2; k <= 2; k += 0.5) (c.moveTo(-q * 1.2, (k + 0.6) * q), c.lineTo(q * 1.2, (k - 0.6) * q));
    c.strokeStyle = INKS[o.c];
    c.lineWidth = q * 0.2;
    c.stroke();
    c.restore();
    path(c, o.s, 0, 0, q);
  }
  c.strokeStyle = DARK[o.c];
  c.lineWidth = Math.max(0.7, q * (o.f === 'vide' ? 0.2 : 0.12));
  c.stroke();
  c.restore();
  if (o.in) one(r, { ...o.in, rot: 0 }, x, y + (o.s === 'triangle' ? q * 0.25 : o.s === 'coeur' ? -q * 0.05 : 0), q * 0.4);
}

/** Places de 1 à 7 images dans la case. */
const SPOTS = { 1: [[0, 0]], 2: [[-1, 0], [1, 0]], 3: [[0, -1], [-1, 1], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]], 7: [[-1, -1], [0, -1], [1, -1], [-1, 0.2], [1, 0.2], [-0.5, 1.2], [0.5, 1.2]] };

export function drawCell(r, o, x, y, z, { font, color = '#35206b' } = {}) {
  if (!o) return r.text('?', x, y + z * 0.04, { size: z * 0.6, font, bold: true, color: '#ffffff', align: 'center', baseline: 'middle' });
  if (o.v != null) return r.fitText(String(o.v), x, y + z * 0.04, z * 0.92, { size: z * 0.52, font, bold: true, color, align: 'center', baseline: 'middle' });
  if (o.e) return r.text(o.e, x, y + z * 0.06, { size: z * 0.72, font: EMOJI, align: 'center', baseline: 'middle' });
  if (o.poly) return drawPoly(r, o, x, y, z * 0.86);
  const spots = SPOTS[o.n];
  const q = z * (o.n === 1 ? 0.34 : o.n < 5 ? 0.18 : 0.14);
  const gap = z * (o.n < 5 ? 0.22 : 0.29);
  for (const [a, b] of spots) one(r, o, x + a * gap, y + b * gap, q);
}

/** Forme en carrés collés, toujours à la même échelle (4 carrés de large au plus). */
export function drawPoly(r, { poly, c }, x, y, z, cell = z / 4) {
  const w = Math.max(...poly.map((p) => p[0])) + 1, h = Math.max(...poly.map((p) => p[1])) + 1;
  for (const [a, b, mark] of poly) {
    const px = x + (a - w / 2) * cell, py = y + (b - h / 2) * cell;
    roundRect(r, px, py, cell, cell, cell * 0.18, DARK[c]);
    roundRect(r, px + cell * 0.06, py + cell * 0.06, cell * 0.88, cell * 0.8, cell * 0.16, INKS[c]);
    if (mark) drawStar(r, px + cell / 2, py + cell / 2, cell * 0.36, '#ffffff');
  }
}

/** Balance : deux plateaux, un fléau qui penche du côté lourd. */
export function drawScale(r, { l, r: right, tilt }, x, y, w, h, o) {
  const c = r.ctx;
  const cx = x + w / 2, floor = y + h, arm = w * 0.27, dy = tilt * h * 0.1, top = y + h * 0.62;
  roundRect(r, cx - w * 0.1, floor - 3, w * 0.2, 3, 1.5, '#8a6a34');
  roundRect(r, cx - 1.5, top, 3, floor - top - 1, 1, '#a9843f');
  c.lineCap = 'round';
  c.lineWidth = 2.4;
  c.strokeStyle = '#a9843f';
  c.beginPath();
  c.moveTo(cx - arm, top + dy);
  c.lineTo(cx + arm, top - dy);
  c.stroke();
  c.beginPath();
  c.arc(cx, top, 3, 0, Math.PI * 2);
  c.fillStyle = '#8a6a34';
  c.fill();
  [[l, -1, dy], [right, 1, -dy]].forEach(([list, side, d]) => {
    const px = cx + side * arm, py = top + d - 2, pw = w * 0.21;
    roundRect(r, px - pw, py - 1.5, pw * 2, 3.5, 1.7, '#7c5ae0');
    const cols = Math.min(4, list.length);
    const z = Math.min((pw * 2) / Math.max(2, cols), (h * 0.52) / Math.max(1, Math.ceil(list.length / 4)));
    list.forEach((e, i) => {
      const row = Math.floor(i / 4), inRow = Math.min(4, list.length - row * 4);
      drawCell(r, e, px + ((i % 4) - (inRow - 1) / 2) * z, py - 1.5 - z * (0.48 + row), z, o);
    });
  });
}

export { drawHeart, drawStar, roundRect, roundStroke, roundPath, EMOJI };
