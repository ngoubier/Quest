// LES RÈGLES : une flamme, des jouets, un mur. L'ombre est calculée par simple projection depuis la flamme ;
// le même contour sert à dessiner l'ombre et à marcher dessus, donc ce qu'on voit est toujours ce qui porte.
const { max, min, abs, hypot } = Math;
export const FLOOR = -3, FLAME = FLOOR + 0.8, RISE = 2.3;   // sol de la scène, hauteur de la flamme, hauteur d'un saut
const box = (x0, x1, y0, y1, z = 0.18, c, o) => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, c, ...o });
const poly = (pts, z, c, o) => ({ pts, z, c, ...o });
const RED = '#d8402f', BLUE = '#3a7fd0', WOOD = '#c98a4a', DARK = '#8a5630', CREAM = '#f3e2bd', GOLD = '#f0b83a', GREEN = '#4aa564', FUR = '#8d94ad';
/** Une pile de livres, pour surélever un jouet. */
const books = (w, h, n = 3) => Array.from({ length: n }, (_, i) => box(-w / 2 + (i % 2) * 0.05, w / 2 - ((i + 1) % 2) * 0.06, (h * i) / n, (h * (i + 1)) / n, 0.42, [BLUE, RED, GREEN, GOLD][i % 4], { book: true }));

// ------------------------------------------------------------------ les salles, de gauche à droite
// g : hauteur du passage [x de début, hauteur], null = un trou. lamp : où la lanterne peut aller. key : où la poser pour réussir.
const FIN = 0.1;   // des jouets en bois découpé, tout plats : leur ombre garde des bords nets
const H = { x: 135.2, y: 3.5, r: 1.9, L: [131.6, 7.6] };
export const ROOMS = [
  { name: 'La chaise', x0: 0, x1: 20, tint: '#6a55b8', g: [[0, 0], [11, 3.7], [15.5, 0]], lamp: { x: [7.4, 13.4], z: [6.67, 6.67], at: [12.9, 6.67] }, key: () => [8.7, 6.67], her: 13.4,
    toys: [{ id: 'chaise', x: 9, z: 4, pieces: [...books(1.35, 1.0), box(-0.5, -0.38, 1, 2.02, 0.4, WOOD), box(0.38, 0.5, 1, 2.02, 0.4, WOOD), box(-0.5, 0.5, 1.98, 2.13, 0.42, WOOD), box(0.24, 0.5, 2.1, 2.68, 0.42, WOOD)] }], stars: [[3, 3.4], [6.6, 4.9], [14.7, 5]] },
  { name: 'Le pont', x0: 20, x1: 44, tint: '#2f86a0', g: [[20, 0], [27, null], [37, 0]], lamp: { x: [28.8, 34.8], z: [5.4, 11], at: [30.6, 10.6] }, key: () => [32, 5.8], her: 40,
    toys: [{ id: 'table', x: 32, z: 4, pieces: [box(-0.78, 0.78, 1.28, 1.44, 0.4, RED), box(-0.68, -0.56, 0, 1.3, 0.34, WOOD), box(0.56, 0.68, 0, 1.3, 0.34, WOOD)] }], stars: [[28.9, 2.9], [32, 3.6], [35.4, 2.9]] },
  { name: 'Le bateau', x0: 44, x1: 74, tint: '#3c62b8', g: [[44, 0], [49.5, null], [67, 0]], lamp: { x: [51.6, 64.4], z: [6, 8.5], at: [57, 7.4] }, key: (S) => (S.x < 49.6 ? [63, 6.67] : [53, 6.67]), her: 70,
    toys: [{ id: 'bateau', x: 58, z: 4, pieces: [...books(1, 0.9), poly([[-0.62, 0.9], [0.62, 0.9], [0.92, 1.64], [-0.92, 1.64]], 0.34, RED), box(0.0, 0.07, 1.6, 2.95, 0.05, DARK, { thin: true }), poly([[0.09, 1.86], [0.62, 1.86], [0.09, 2.85]], 0.03, CREAM)] }], stars: [[54, 2.8], [58.4, 4.1], [62.8, 2.8]] },
  { name: 'Le loup', x0: 74, x1: 100, tint: '#8a3f7c', g: [[74, 0], [92, 4.6], [96, 0]], lamp: { x: [82, 88], z: [5.6, 11], at: [85.6, 6] }, key: (S) => (S.friend ? [84.9, 6] : [85.6, 10.8]), her: 94,
    toys: [{ id: 'loup', x: 86, z: 4, wolf: true, pieces: [...books(1.6, 0.9), box(-0.62, -0.46, 0.9, 1.6, 0.26, FUR), box(-0.36, -0.24, 0.9, 1.6, 0.2, FUR), box(0.26, 0.38, 0.9, 1.6, 0.2, FUR), box(0.46, 0.62, 0.9, 1.6, 0.26, FUR), poly([[-0.7, 1.52], [0.66, 1.52], [0.7, 2.0], [-0.7, 2.06]], 0.3, FUR), poly([[-0.72, 1.86], [-0.6, 2.06], [-1.02, 2.2], [-1.12, 2.08]], 0.1, FUR), poly([[0.4, 1.7], [0.72, 1.7], [0.86, 2.2], [0.45, 2.3]], 0.22, FUR), poly([[0.5, 2.14], [0.9, 2.12], [0.9, 2.55], [0.5, 2.55]], 0.26, FUR), poly([[0.86, 2.14], [1.2, 2.16], [1.18, 2.3], [0.86, 2.42]], 0.16, FUR), poly([[0.52, 2.5], [0.62, 2.5], [0.53, 2.78]], 0.24, FUR)] }], stars: [[80, 2.9], [89, 5], [95.2, 6.2]] },
  { name: 'La tour', x0: 100, x1: 122, tint: '#3f8a6a', g: [[100, 0], [112, 5.4], [116, 0]], lamp: { x: [103.5, 111], z: [6.2, 11], at: [104.6, 10.4] }, key: () => [108, 7], her: 114,
    toys: [{ id: 'tambour', x: 107.5, z: 2.6, pieces: [...books(1.5, 1.5, 4), box(-0.75, 0.75, 1.5, 3.0, 0.45, BLUE)] }, { id: 'chateau', x: 108.75, z: 4.6, pieces: [...books(1.5, 0.8, 2), box(-0.72, 0.02, 0.8, 2.48, 0.3, CREAM), box(0, 0.62, 0.8, 3.0, 0.3, CREAM)] }], stars: [[106.9, 3.2], [109.4, 5.2], [115.2, 6.8]] },
  { name: 'Le cœur', x0: 122, x1: 146, tint: '#a8456a', g: [[122, 0]], lamp: { x: [126, 138], z: [6.3, 11], at: [136.6, 10] }, key: () => H.L, her: 139.4, heart: H, toys: [], stars: [[126, 2.7], [131, 2.7]] },
];
// Les deux moitiés du cœur sont fabriquées à l'envers : on part de l'ombre voulue et on revient vers la flamme.
for (const r of ROOMS) for (const t of r.toys) for (const p of t.pieces) if (!p.book) p.z = min(p.z, FIN);
{ const r = ROOMS[5], half = (s) => { const top = [], N = 9; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI; top.push([0.5 - Math.cos(a) * 0.5, 0.28 + Math.sin(a) * 0.5]); } const all = [[0, -1], [0.5, -0.42], [0.86, -0.02], [1, 0.28]]; return [[[0, 0.28], ...all].map(([x, y]) => [s * x, y]), top.map(([x, y]) => [s * x, y])]; };
  for (const [s, z] of [[-1, 2.8], [1, 4.9]]) { const k = H.L[1] / (H.L[1] - z), back = (x, y) => [H.L[0] + (H.x + x * H.r - H.L[0]) / k, FLAME + (H.y + y * H.r - FLAME) / k - FLOOR], X = back(s * 0.5, 0)[0]; r.toys.push({ id: s < 0 ? 'moitié gauche' : 'moitié droite', x: X, z, half: s, pieces: [...half(s).map((p) => poly(p.map(([x, y]) => { const q = back(x, y); return [q[0] - X, q[1]]; }), 0.03, RED, { soft: true })), box(-0.03, 0.03, 0.2, back(s * 0.5, -0.4)[1], 0.03, DARK, { soft: true }), box(-0.4, 0.4, 0, 0.2, 0.3, DARK, { book: true })] }); } }
export const START = 1.6, END = ROOMS.at(-1).x1;
export const roomAt = (x) => max(0, ROOMS.findIndex((r) => x < r.x1) < 0 ? ROOMS.length - 1 : ROOMS.findIndex((r) => x < r.x1));
/** Hauteur du passage en x (−99 : un trou). */
export const ground = (x) => { const r = ROOMS[roomAt(x)]; let y = 0; for (const [a, h] of r.g) if (x >= a) y = h; return y ?? -99; };

// ------------------------------------------------------------------ la projection
export const zoom = (z, lz) => lz / (lz - z);
export const cast = (x, y, z, L) => { const k = zoom(z, L.z); return [L.x + (x - L.x) * k, FLAME + (y - FLAME) * k]; };
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const hull = (p) => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const lo = [], up = []; for (const q of p) { while (lo.length > 1 && cross(lo.at(-2), lo.at(-1), q) <= 1e-9) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cross(up.at(-2), up.at(-1), q) <= 1e-9) up.pop(); up.push(q); } lo.pop(); up.pop(); return lo.concat(up); };
/** Les ombres d'une salle : un contour convexe par morceau de jouet. `flip` retourne le jouet (−1 : il regarde à gauche). */
export function shadows(room, L, flip = 1) {
  const out = []; for (const t of room.toys) for (const [i, p] of t.pieces.entries()) { const f = t.wolf ? flip : 1, q = []; for (const z of [t.z - p.z, t.z + p.z]) for (const [x, y] of p.pts) q.push(cast(t.x + x * f, FLOOR + y, z, L)); const h = hull(q); let x0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of h) (x0 = min(x0, x)), (x1 = max(x1, x)), (y1 = max(y1, y)); out.push({ id: t.id + i, toy: t, thin: p.thin, book: p.book, soft: p.soft, h, x0, x1, y1 }); }
  return out; }
/** Le dessus d'un contour en x : hauteur et pente, ou null. */
export function top(s, x) { if (x < s.x0 || x > s.x1) return null; let best = null; const h = s.h; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], w = b[0] - a[0]; if (abs(w) < 1e-6) continue; const t = (x - a[0]) / w; if (t < -1e-6 || t > 1 + 1e-6) continue; const y = a[1] + (b[1] - a[1]) * t; if (!best || y > best.y) best = { y, slope: (b[1] - a[1]) / w }; } return best; }
const inside = (s, x, y) => { if (x <= s.x0 + 0.02 || x >= s.x1 - 0.02) return false; const h = s.h; for (let i = 0; i < h.length; i++) if (cross(h[i], h[(i + 1) % h.length], [x, y]) < 0.02) return false; return true; };
/** Peut-on se tenir là ? Bord supérieur, pas trop pentu, pas caché dans une autre ombre ni dans la pierre. */
export function edge(list, s, x) { const t = s.thin || s.book || s.soft ? null : top(s, x); if (!t || abs(t.slope) > 0.8 || t.y < FLOOR + 0.6 || ground(x) > t.y - 0.02) return null; for (const o of list) if (o !== s && !o.thin && inside(o, x, t.y + 0.01)) return null; return t.y; }
const STEP = 0.1, WIDE = 0.4;
/** Les bords solides : les seuls qui brillent, les seuls qui portent. Trop étroits, ils ne comptent pas. */
export function ledges(list) { const out = []; for (const s of list) { let run = null; const end = () => { if (run && run.p.at(-1)[0] - run.p[0][0] >= WIDE) out.push(run); run = null; }; const n = Math.ceil((s.x1 - s.x0) / STEP); for (let i = 0; i <= n; i++) { const x = min(s.x1 - 1e-4, s.x0 + 1e-4 + i * STEP), y = edge(list, s, x); if (y == null) { end(); continue; } run ??= { s, id: s.id, p: [] }; run.p.push([x, y]); } end(); } for (const r of out) (r.x0 = r.p[0][0]), (r.x1 = r.p.at(-1)[0]); return out; }
export const onLedge = (l, x, slack = 0) => { if (x < l.x0 - slack || x > l.x1 + slack) return null; const p = l.p; if (x <= l.x0) return p[0][1]; if (x >= l.x1) return p.at(-1)[1]; let i = 1; while (p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); };
export const wolfBig = (L) => cast(0, FLOOR + 2.55, 4.26, L)[1] > 1.75;
/** À quel point le cœur est entier : 0 = parfait. */
export const heartGap = (L) => { const [a, b] = ROOMS[5].toys, p = (t, i, j) => { const q = t.pieces[i].pts[j]; return cast(t.x + q[0], FLOOR + q[1], t.z, L); }; const d = (u, v) => hypot(u[0] - v[0], u[1] - v[1]); return max(d(p(a, 0, 0), p(b, 0, 0)), d(p(a, 0, 1), p(b, 0, 1))); };
/** Les étoiles à ramasser, de toutes les salles. */
export const allStars = () => ROOMS.flatMap((r, i) => r.stars.map(([x, y]) => ({ x, y, room: i })));
/** Trois étoiles pour 13 ramassées sur 17, deux pour 7, une pour l'ombre retrouvée. */
export const starsFor = (n) => (n >= 13 ? 3 : n >= 7 ? 2 : 1);
