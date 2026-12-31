// LE CORPS DU GÉANT DORMONT : une seule fonction dit à quelle distance de lui se trouve un point.
// Elle sert à tout : à sculpter son image, à marcher dessus, à grimper dans sa barbe, à tenir la caméra dehors.
// Il est adossé à la montagne, les pieds vers +z, la tête vers -z. Une unité vaut à peu près 80 cm : le héros mesure 1,7, le géant 90.
const { sin, cos, min, max, abs, hypot, sqrt, exp, PI } = Math;
export const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), range = (n) => Array.from({ length: n }, (_, i) => i);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);

// ------------------------------------------------------------------ la tête, dans son propre repère (x à droite de l'image, y vers le bonnet, z vers le nez)
export const HEAD = [0, 62, -48], TILT = 0.54, ROLL = 0.2;
const ct = cos(TILT), st = sin(TILT), cr = cos(ROLL), sr = sin(ROLL);
/** Les trois axes de la tête, vus du monde. */
export const AX = [[cr, sr * ct, -sr * st], [-sr, cr * ct, -cr * st], [0, st, ct]];
export const fromHead = (x, y, z) => range(3).map((i) => HEAD[i] + AX[0][i] * x + AX[1][i] * y + AX[2][i] * z);
export const toHead = (x, y, z) => { const a = x - HEAD[0], b = y - HEAD[1], c = z - HEAD[2]; return AX.map((v) => v[0] * a + v[1] * b + v[2] * c); };

// ------------------------------------------------------------------ les formes
const egg = (x, y, z, a, b = a, c = a) => [0, x, y, z, a, b, c];
const rod = (x, y, z, x2, y2, z2, r, r2 = r) => { const a = x2 - x, b = y2 - y, c = z2 - z; return [1, x, y, z, a, b, c, r, r2 - r, 1 / (a * a + b * b + c * c)]; };
const slab = (x, y, z, a, b, c) => [2, x, y, z, a, b, c];
const far = (s, x, y, z) => {
  const a = x - s[1], b = y - s[2], c = z - s[3];
  if (s[0] === 0) { const u = a / s[4], v = b / s[5], w = c / s[6], k = hypot(u, v, w), q = hypot(u / s[4], v / s[5], w / s[6]); return q < 1e-6 ? -min(s[4], s[5], s[6]) : (k * (k - 1)) / q; }
  if (s[0] === 1) { const h = clamp((a * s[4] + b * s[5] + c * s[6]) * s[9], 0, 1); return hypot(a - s[4] * h, b - s[5] * h, c - s[6] * h) - s[7] - s[8] * h; }
  const u = abs(a) - s[4], v = abs(b) - s[5], w = abs(c) - s[6]; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - 0.15;
};
const both = (f) => [f(1), f(-1)].flat();

/** Les matières. `prise` : on peut y grimper (ce qui est poilu ou tricoté). */
export const SKIN = 0, HAIR = 1, FUZZ = 2, WOOL = 3, CLOTH = 4, BOOT = 5, ROPE = 6, EARTH = 7;
export const HOLD = [false, true, true, true, false, false, true, false];
const legs = both((s) => [rod(s * 11, 7, 44, s * 11, 15, 20, 5.2, 6.6), rod(s * 11, 15, 20, s * 9, 11, -2, 6.8, 9)]);
const boots = both((s) => [egg(s * 11, 10.5, 50.5, 5.4, 9.6, 4.6), egg(s * 11, 5.5, 47, 5.2, 5.6, 7.5), rod(s * 11, 7.4, 43.5, s * 11, 9.6, 36.5, 6, 6.7)]);
const wool = [egg(0, 16, -8, 22, 19, 20), egg(0, 27, -30, 20, 17, 16), ...both((s) => [egg(s * 18, 38, -37, 9, 9, 9), rod(s * 21, 36, -35, s * 28, 22, -16, 7.4, 6.3), rod(s * 28, 22, -16, s * 13.5, 34.6, -6, 6, 4.2)])];
const hands = both((s) => [egg(s * 7.5, 36, -5.4, 5.4, 2.7, 4.3), rod(s * 7, 37.4, -9.4, s * 2.4, 39.6, -9.6, 1.35, 1.1)]).concat(range(4).map((i) => rod(6.8, 37.2, -8.4 + i * 2.7, -3.6, 37.9, -8 + i * 2.6, 1.4, 1.2)), range(3).map((i) => rod(-6.8, 37, -7 + i * 2.7, 1, 37.2, -6.7 + i * 2.6, 1.4, 1.15)));
const beard = [egg(0, 52.5, -35, 13.5, 8, 7), egg(0, 46.5, -28.5, 11.8, 8, 7), egg(0, 40.6, -21.5, 9.3, 6.6, 7), egg(0, 37, -15, 6.2, 4.4, 5.4), egg(0, 36, -11.6, 2.8, 2.4, 2.6)];
const face = [egg(0, 3, -2, 14.5, 16.5, 14), egg(0, -9, 3, 11, 8, 9), egg(0, 9.5, 8, 10.5, 4.6, 4.6), rod(0, 5.5, 12.2, 0, -1, 16.4, 2.4, 3.2), egg(0, -2, 17.2, 3.8), ...both((s) => [egg(s * 7.6, -2.6, 8.4, 5, 4.6, 4.8), egg(s * 3, -2.9, 14.8, 2.4)])];
const ears = both((s) => [egg(s * 16.3, 0.2, -1.4, 2.7, 7, 5)]), bowls = both((s) => [egg(s * 19, 0.5, -0.8, 3, 5, 3.4)]);
const eyes = both((s) => [egg(s * 6, 4.1, 10.1, 3.5)]);
const tash = both((s) => [rod(s * 1.4, -5.8, 15.4, s * 7, -7.4, 12.6, 2.3, 2), rod(s * 7, -7.4, 12.6, s * 12, -5, 9.6, 2, 0.9), rod(s * 2.8, 8.9, 12.7, s * 7, 10.4, 11.4, 1.6, 1.8), rod(s * 7, 10.4, 11.4, s * 11.2, 8.4, 8.4, 1.8, 1.4), rod(s * 11.2, 8.4, 8.4, s * 14, 2.4, 3.6, 1.5, 2.2), egg(s * 12.8, -5, 3.6, 2.7, 7.4, 4.4)]), patch = [egg(0, -10, 11.4, 8.2, 4.6, 4.4), rod(0, -11.5, 10.5, 0, -6.6, 15.8, 2.8, 2.5)];
const cap = [egg(0, 16, -3.6, 14, 8.6, 13.4), rod(-1, 20, -5, -12, 24.5, -8, 8.6, 6.4), rod(-12, 24.5, -8, -21, 18, -6, 6.4, 4), rod(-21, 18, -6, -25.4, 8, -3, 4, 2.4)], pompon = egg(-25.8, 4, -2.4, 3.2);
export const POMPON = [-25.8, 0.2, -2.4], EYES = [[6, 4.1, 10.1], [-6, 4.1, 10.1]], EAR = [18.6, 0.4, -0.8];
const ladder = slab(11, 9.4, 53.3, 1.5, 9.8, 2.25);
const all = (l, x, y, z, k) => { let d = 1e9; for (const s of l) d = smin(d, far(s, x, y, z), k); return d; };

let what = 0;
/** Distance au géant (négative dedans). `what` : la matière la plus proche. `ghost` : compte aussi le sol et l'échelle, qui ont leur propre image. */
export function dist(x, y, z, ghost = true) {
  let d = 1e9, best = 1e9; what = EARTH; const add = (v, m, k = 0.7) => { if (v < best) (best = v), (what = m); d = smin(d, v, k); };
  if (z > -14) { add(all(legs, x, y, z, 3), CLOTH); if (z > 25) add(all(boots, x, y, z, 2.4), BOOT, 0.5); }
  if (z < 26) add(all(wool, x, y, z, 5), WOOL);
  if (z < 14 && y > 26) add(all(hands, x, y, z, 0.45), SKIN, 0.5);
  if (z < 6 && y > 26) add(all(beard, x, y, z, 4) , HAIR, 0.9);
  const a = x - HEAD[0], b = y - HEAD[1] - 2, c = z - HEAD[2], r = hypot(a, b, c);
  if (r > 42) d = min(d, r - 34); else {
    const X = cr * a + sr * ct * (b + 2) - sr * st * c, Y = -sr * a + cr * ct * (b + 2) - cr * st * c, Z = st * (b + 2) + ct * c;
    let f = smin(all(face, X, Y, Z, 2.2), all(ears, X, Y, Z, 1), 1.4); f = smax(f, -min(far(bowls[0], X, Y, Z), far(bowls[1], X, Y, Z)), 0.8); add(f, SKIN, 1);
    if (ghost) add(min(far(eyes[0], X, Y, Z), far(eyes[1], X, Y, Z)), SKIN, 0.6);
    add(smin(all(tash, X, Y, Z, 0.9), all(patch, X, Y, Z, 2), 2.6), FUZZ, 0.7); const band = hypot(hypot(X, Z + 2.8) - 12.4, (Y - 14.2) * 0.9) - 2.3; add(min(smin(all(cap, X, Y, Z, 3), 1e3, 1), band, far(pompon, X, Y, Z)), WOOL, 0.5); }
  if (ghost) { add(far(ladder, x, y, z), ROPE, 0.1); add(y, EARTH, 0.1); }
  return d;
}
export const stuff = (x, y, z, ghost = true) => { dist(x, y, z, ghost); return what; };
/** La pente : la direction qui s'éloigne de la peau. */
export const normal = (x, y, z, out = [0, 0, 0], ghost = true, e = 0.12) => { const a = dist(x + e, y, z, ghost) - dist(x - e, y, z, ghost), b = dist(x, y + e, z, ghost) - dist(x, y - e, z, ghost), c = dist(x, y, z + e, ghost) - dist(x, y, z - e, ghost), l = hypot(a, b, c) || 1; out[0] = a / l; out[1] = b / l; out[2] = c / l; return out; };
/** Ramène un point sur la peau. */
export const stick = (p, times = 4) => { for (let i = 0; i < times; i++) { const d = dist(p[0], p[1], p[2]); if (abs(d) < 0.004) break; const n = normal(p[0], p[1], p[2]); for (let k = 0; k < 3; k++) p[k] -= n[k] * d; } return p; };

/** La respiration : le ventre se soulève, la tête suit un peu. `b` de 0 (vide) à 1 (plein). Le même calcul est fait par la carte graphique. */
export const breathe = (x, y, z, b) => { const dy = y - 27, dz = z + 10; const w = exp(-(x * x + dy * dy + dz * dz) / 620) * b; return [0, w * 3 + b * 0.35 * smooth(44, 58, y) * smooth(-14, -30, z), w * 0.9]; };
export const BREATHE = `uniform float uB; vec3 breathe(vec3 p){ vec3 q = p - vec3(0.0, 27.0, -10.0); float w = exp(-dot(q, q) / 620.0) * uB; return p + vec3(0.0, w * 3.0 + uB * 0.35 * smoothstep(44.0, 58.0, p.y) * (1.0 - smoothstep(-30.0, -14.0, p.z)), w * 0.9); }\n`;
