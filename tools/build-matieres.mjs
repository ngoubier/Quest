// node tools/build-matieres.mjs (avec le paquet sharp) : peint les matières par calcul (aucune photo). Chaque matière se répète sans couture.
// couleur.webp : la couleur, en proportion de la teinte de l'objet (gris moyen = teinte exacte)
// relief.webp : pente u, pente v, creux. Une bande par matière, dans l'ordre de NAMES.
import sharp from 'sharp';
const N = 512, OUT = process.env.OUT ?? 'game/img/matieres';
export const NAMES = ['uni', 'herbe', 'terre', 'roche', 'ecorce', 'bois', 'enduit', 'chaume', 'galets', 'feuillage', 'tuile', 'vagues', 'neige', 'glace'];
const h2 = (x, y, s) => { let v = Math.imul(x + 917 + s * 7919, 0x85ebca6b) ^ Math.imul(y + 313 + s * 104729, 0xc2b2ae35); v = Math.imul(v ^ (v >>> 13), 0x27d4eb2d); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const sm = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Bruit doux, périodique : px × py cases sur la matière. -1..1 */
const noise = (u, v, px, py, s) => {
  const x = u * px, y = v * py, X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
  const g = (a, b) => { const r = h2(mod(X + a, px), mod(Y + b, py), s) * 6.2832; return Math.cos(r) * (fx - a) + Math.sin(r) * (fy - b); };
  return 1.5 * lerp(lerp(g(0, 0), g(1, 0), sm(fx)), lerp(g(0, 1), g(1, 1), sm(fx)), sm(fy));
};
const fbm = (u, v, px, py, s, o = 5) => { let a = 0, k = 0.5; for (let i = 0; i < o; i++) { a += k * noise(u, v, px << i, py << i, s + i); k *= 0.5; } return a; };
const ridge = (u, v, px, py, s, o = 5) => { let a = 0, k = 0.5; for (let i = 0; i < o; i++) { a += k * (1 - Math.abs(noise(u, v, px << i, py << i, s + i)) * 1.6); k *= 0.5; } return a; };
/** Cellules : distance à la plus proche, à la suivante, numéro. */
const cells = (u, v, px, py, s, j = 0.85) => {
  const x = u * px, y = v * py, X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const cx = mod(X + p, px), cy = mod(Y + q, py); const d = Math.hypot(X + p + 0.5 + (h2(cx, cy, s) - 0.5) * j - x, Y + q + 0.5 + (h2(cx, cy, s + 1) - 0.5) * j - y); if (d < a) { b = a; a = d; id = h2(cx, cy, s + 2); } else if (d < b) b = d; }
  return [a, b, id];
};
const each = (f) => { const h = new Float32Array(N * N), c = new Float32Array(N * N * 3); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [z, r, g, b] = f(x / N, y / N); const i = y * N + x; h[i] = z; c[i * 3] = r; c[i * 3 + 1] = g ?? r; c[i * 3 + 2] = b ?? r; } return { h, c }; };
/** Couche de traits (brins, pailles, feuilles) posés les uns sur les autres. */
const strokes = (base, n, s, { len, wide, dir, spread, bend = 0, shade, rise = 0.5, taper = true }) => {
  for (let k = 0; k < n; k++) {
    const r = (i) => h2(k, i, s); const L = lerp(...len, r(1)) * N, W = lerp(...wide, r(2)) * N; let a = dir + (r(3) - 0.5) * spread; const x0 = r(4) * N, y0 = r(5) * N; const col = shade(r(6), r(7)); const lift = (k / n) * rise; let x = x0, y = y0; const da = (r(8) - 0.5) * bend / L;
    for (let t = 0; t < L; t += 0.7) { const q = t / L; const w = W * (taper ? Math.sin(Math.min(1, q * 1.15 + 0.12) * Math.PI) ** 0.7 : 1) || 0; const nx = -Math.sin(a), ny = Math.cos(a);
      for (let o = -w; o <= w; o += 0.6) { const X = mod(Math.round(x + nx * o), N), Y = mod(Math.round(y + ny * o), N), i = Y * N + X; const e = w ? 1 - (o / w) ** 2 : 1; base.h[i] = lift + 0.16 * e; const m = 0.78 + 0.3 * e + 0.14 * q; for (let z = 0; z < 3; z++) base.c[i * 3 + z] = col[z] * m; }
      x += Math.cos(a); y += Math.sin(a); a += da; if (t) t += 0.3; } }
  return base;
};
const M = {
  uni: () => [each((u, v) => { const n = fbm(u, v, 12, 12, 1, 5), b = 1 + n * 0.10 + fbm(u, v, 3, 3, 9, 3) * 0.10; return [n * 0.25, b]; }), 1.2],
  herbe: () => [strokes(each((u, v) => { const n = fbm(u, v, 6, 6, 11); return [n * 0.2, 0.55 + n * 0.3, 0.5 + n * 0.3, 0.45]; }), 9000, 12, { len: [0.03, 0.075], wide: [0.0016, 0.0036], dir: -1.57, spread: 5, bend: 2, rise: 0.4, shade: (a, b) => (b > 0.94 ? [1.65, 1.25, 1.0] : [0.72 + a * 0.55, 0.72 + a * 0.5, 0.6 + a * 0.4]) }), 2.2],
  terre: () => [each((u, v) => { const n = fbm(u, v, 5, 5, 21, 6); const q = fbm(u, v, 24, 24, 29, 3) * 0.022; const [a, b, id] = cells(u + q, v - q * 0.8, 17, 17, 22, 0.95); const [c, , id2] = cells(u, v, 41, 41, 25, 0.95); const big = id > 0.62 ? step(0.42, 0.18, a * (0.8 + id * 0.5)) : 0; const small = id2 > 0.5 ? step(0.4, 0.2, c) : 0; const g = noise(u, v, 128, 128, 28) * 0.1; const k = 0.95 + n * 0.55 + g; const p = 0.95 + id * 0.35 + g; return [n * 0.45 + big * 0.4 + small * 0.13 + g * 0.3, lerp(k + small * 0.1, p, big), lerp(k * 0.98 + small * 0.12, p * 1.05, big), lerp(k * 0.93 + small * 0.14, p * 1.2, big)]; }), 3],
  roche: () => [each((u, v) => { const w = fbm(u, v, 3, 3, 31, 4); const U = u + w * 0.09, V = v + w * 0.12; const [a, b, id] = cells(U, V, 4, 5, 32, 1); const crack = step(0.0, 0.07, b - a); const [a2, b2, i2] = cells(U + 0.3, V, 9, 11, 35, 1); const cr2 = step(0, 0.09, b2 - a2); const r = ridge(U, V, 4, 7, 37, 6); const grain = noise(u, v, 128, 128, 39) * 0.5 + noise(u, v, 60, 60, 40) * 0.5; const h = crack * 0.5 + cr2 * 0.2 + r * 0.55 + id * 0.35 + i2 * 0.14 + grain * 0.05; const k = (0.62 + 0.38 * crack) * (0.8 + 0.2 * cr2) * (0.72 + r * 0.5) * (0.9 + id * 0.22) + grain * 0.10; const wm = fbm(u, v, 4, 4, 44, 3) * 0.11; return [h, k * (1.05 + wm), k * 1.02, k * (0.98 - wm)]; }), 4.2],
  ecorce: () => [each((u, v) => { const w = fbm(u, v, 5, 3, 51, 4) * 0.045; const r = ridge(u + w, v, 11, 2, 52, 5); const [a, b, id] = cells(u + w * 1.4, v, 15, 5, 55, 1); const f = step(0.0, 0.22, b - a); const g = noise(u, v, 128, 40, 58) * 0.1; const h = f * 0.7 + r * 0.4 + g; const k = 0.42 + 0.55 * f * (0.7 + r * 0.45) + id * 0.12 + g; return [h, k * 1.08, k, k * 0.92]; }), 4.5],
  bois: () => [each((u, v) => { const w = fbm(u, v, 3, 2, 61, 4) * 0.07; const kx = Math.min(Math.abs(mod(u - 0.31, 1)), 1 - Math.abs(mod(u - 0.31, 1))), ky = v - 0.42; const kn = Math.exp(-(kx * kx * 900 + ky * ky * 260)); const g = noise(u + w + kn * 0.05, v, 26, 1, 62) * 0.55 + noise(u + w, v, 70, 2, 63) * 0.4 + noise(u, v, 170, 5, 64) * 0.3; const crack = step(0.42, 0.6, noise(u + w, v, 14, 2, 66)); const k = 0.98 + g * 0.42 - crack * 0.35 - kn * 0.5; return [g * 0.32 - crack * 0.4 - kn * 0.15, k * 1.03, k, k * 0.92]; }), 2.4],
  enduit: () => [each((u, v) => { const n = fbm(u, v, 4, 4, 71, 6), t = fbm(u + n * 0.05, v, 9, 5, 74, 3); const [a, b] = cells(u + n * 0.08, v + n * 0.08, 3, 3, 76, 1); const cr = step(0.35, 0.5, noise(u, v, 3, 3, 78)) * step(0.022, 0.004, b - a); const k = 1.0 + n * 0.20 + t * 0.12 - cr * 0.35; const d = Math.max(0, fbm(u, v, 3, 2, 79, 4)) * 0.35; return [t * 0.4 + n * 0.3 - cr * 0.5, k - d * 0.3, k - d * 0.45, k - d * 0.75]; }), 2.2],
  chaume: () => [strokes(each(() => [0, 0.3, 0.27, 0.22]), 7000, 81, { len: [0.12, 0.3], wide: [0.0014, 0.0034], dir: 1.57, spread: 0.34, bend: 0.25, rise: 0.45, taper: false, shade: (a, b) => { const k = 0.62 + a * 0.75; return [k * 1.05, k * (0.97 + b * 0.06), k * (0.78 + b * 0.25)]; } }), 3],
  galets: () => [each((u, v) => { const w = fbm(u, v, 5, 5, 91, 3) * 0.022; const [a, b, id] = cells(u + w, v + w, 6, 8, 92, 0.62); const e = b - a; const st = step(0.03, 0.2, e); const n = fbm(u, v, 14, 14, 95, 5); const dome = Math.sqrt(Math.min(1, e * 1.5)); const g = noise(u, v, 128, 128, 97) * 0.08; const k = lerp(0.50 + n * 0.2, (0.78 + id * 0.45) * (0.9 + n * 0.4), st) + g; const t = (h2(Math.floor(id * 999), 1, 98) - 0.5) * 0.1; return [st * (0.35 + dome * 0.55) + n * 0.16 + g * 0.3, k * (1 + t), k, k * (1 - t)]; }), 4.5],
  feuillage: () => [strokes(each((u, v) => [0, 0.22, 0.25, 0.2]), 2600, 101, { len: [0.035, 0.07], wide: [0.007, 0.0135], dir: 0, spread: 6.28, bend: 1, rise: 0.6, shade: (a, b) => { const k = 0.6 + a * 0.6; return [k * (0.9 + b * 0.35), k, k * 0.75]; } }), 3],
  vagues: () => [each((u, v) => { const n = fbm(u + fbm(u, v, 3, 3, 121, 2) * 0.08, v, 4, 6, 122, 4); return [n * 0.8, 1 + n * 0.2]; }), 14],
  neige: () => [each((u, v) => { const n = fbm(u, v, 5, 5, 131, 5), g = noise(u, v, 128, 128, 134) * 0.5 + noise(u, v, 80, 80, 135) * 0.5, l = fbm(u + n * 0.05, v, 14, 14, 136, 4); return [n * 0.8 + l * 0.3 + g * 0.1, 1 + n * 0.07 + g * 0.09, 1 + n * 0.055 + g * 0.09, 1 + n * 0.03 + g * 0.07]; }), 2.6],
  glace: () => [each((u, v) => { const w = fbm(u, v, 3, 3, 141, 4) * 0.10; const U = u + w, V = v + w * 0.8; const vein = (px, py, s, wide, j = 1) => { const [a, b] = cells(U, V, px, py, s, j); return step(wide, 0, b - a) * (0.45 + 0.55 * step(-0.3, 0.35, noise(u, v, 5, 5, s + 7))); }; const big = vein(3, 3, 142, 0.05), mid = vein(7, 6, 152, 0.045) * step(-0.1, 0.3, noise(u, v, 3, 3, 159)), haze = Math.max(0, fbm(u, v, 4, 4, 162, 5)); const [bub, , id] = cells(u, v, 34, 34, 166, 0.9), dot = id > 0.86 ? step(0.26, 0.12, bub) * step(0, 0.3, noise(u, v, 4, 4, 169)) : 0; const k = 0.80 + haze * 0.75 + big * 0.95 + mid * 0.55 + dot * 0.6; return [big * -0.35 - mid * 0.2 + haze * 0.3, k * 0.97, k, k * 1.02]; }), 2.4],
  tuile: () => [each((u, v) => { const n = fbm(u, v, 5, 5, 111, 6), p = noise(u, v, 90, 90, 114); const li = step(0.18, 0.34, fbm(u, v, 7, 7, 116, 4)); const k = 0.98 + n * 0.45 + p * 0.14; return [n * 0.3 + p * 0.14 + li * 0.1, lerp(k, 0.95, li * 0.5), lerp(k * 0.97, 1.35, li * 0.5), lerp(k * 0.95, 1.2, li * 0.5)]; }), 2],
};
const col = Buffer.alloc(N * N * NAMES.length * 3), rel = Buffer.alloc(N * N * NAMES.length * 3);
const box = (h, r) => { let a = h; for (let p = 0; p < 2; p++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let k = -r; k <= r; k++) t += a[mod(y + k * dy, N) * N + mod(x + k * dx, N)]; o[y * N + x] = t / (2 * r + 1); } a = o; } return a; };
NAMES.forEach((name, L) => {
  const [{ h, c }, force] = M[name](); const s = box(h, 1), b = box(h, 7); const mean = [0, 0, 0];
  for (let i = 0; i < N * N * 3; i++) mean[i % 3] += c[i] / (N * N);
  const m = (mean[0] + mean[1] + mean[2]) / 3;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, o = (L * N * N + i) * 3; const ao = Math.max(0, Math.min(1, 0.82 + (h[i] - b[i]) * 1.1));
    for (let z = 0; z < 3; z++) col[o + z] = Math.max(0, Math.min(255, (c[i * 3 + z] / m) * 127));
    const H = (dx, dy) => (h[mod(y + dy, N) * N + mod(x + dx, N)] + s[mod(y + dy, N) * N + mod(x + dx, N)]) / 2;
    const f = (t) => Math.max(0, Math.min(255, 127.5 + 127 * Math.tanh(t * force)));
    rel[o] = f(H(1, 0) - H(-1, 0)); rel[o + 1] = f(H(0, 1) - H(0, -1)); rel[o + 2] = ao * 255;
  }
});
const raw = { raw: { width: N, height: N * NAMES.length, channels: 3 } };
await sharp(col, raw).webp({ quality: 78 }).toFile(`${OUT}/couleur.webp`); await sharp(rel, raw).webp({ quality: 80 }).toFile(`${OUT}/relief.webp`);
