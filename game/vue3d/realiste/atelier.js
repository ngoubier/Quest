// L'atelier du décor réaliste : ce que tous les lieux partagent (formes, maisons, rochers, feuillages, brins, fleurs).
import * as THREE from '../three.js';
import { Kit } from '../kit.js';
import { PROPS } from '../props.js';
import { L } from './matieres.js';

const { sin, cos, PI, hypot, floor, min, max, abs } = Math;
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const hash = (x, y, s = 0) => { let v = Math.imul(floor(x * 97) + 917 + s * 7919, 0x85ebca6b) ^ Math.imul(floor(y * 89) + 313 + s * 131, 0xc2b2ae35); v = Math.imul(v ^ (v >>> 13), 0x27d4eb2d); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const vnoise = (x, y, s = 0) => { const X = floor(x), Y = floor(y), u = smooth(0, 1, x - X), v = smooth(0, 1, y - Y); const h = (a, b) => hash(a * 1.0001, b * 1.0001, s) * 2 - 1; return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
export const fbm = (x, y, s = 0) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 1) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 2) * 0.15;

// ------------------------------------------------------------------ assembler : les formes du jeu, avec une matière par morceau
/** Matière d'un morceau d'après sa couleur d'origine. */
export function guess(hex) {
  const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace);
  if (h.s < 0.2 && h.l < 0.9) return [L.galets, null];
  if (h.h > 0.045 && h.h < 0.125 && h.s < 0.62 && h.l < 0.78) return [L.bois, null];
  if (h.h > 0.2 && h.h < 0.42) return [L.feuillage, null];
  return [L.uni, null];
}
export const calm = (hex, k = 0.82, l = 0.94) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * k, h.l * l, THREE.SRGBColorSpace); };
/** Un atelier : les mêmes outils que Kit (box, ball, cyl…), chaque morceau reçoit sa matière et le sens de son fil. */
export function shop(pick) {
  const k = new Kit(), p = k.part('a'), put = p.put; p.now = null;
  p.put = function (geo, color, pos, scale, rot, glow) {
    const [layer, over] = p.now ?? (glow ? [L.uni] : (pick?.(color) ?? guess(color)));
    put.call(this, geo, over ?? (p.now ? color : calm(color)), pos, scale, rot, glow);
    geo.computeBoundingBox(); const b = geo.boundingBox, d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; const g = p.grain ?? d.indexOf(max(...d)); const n = geo.attributes.position.count; const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) (a[i * 2] = layer), (a[i * 2 + 1] = g); geo.setAttribute('mat', new THREE.BufferAttribute(a, 2)); return this;
  };
  p.as = (layer, f, grain) => { const was = [p.now, p.grain]; p.now = [layer]; p.grain = grain; f(p); [p.now, p.grain] = was; return p; };
  p.geos = () => ({ solid: p.solid.length ? THREE.mergeGeometries(p.solid) : null, glow: p.glow.length ? THREE.mergeGeometries(p.glow) : null });
  /** Comme `geos`, en plusieurs fois : une grosse maison compte plus de mille morceaux. */
  p.weave = function* () { const out = {}; for (const k of ['solid', 'glow']) { const l = []; for (let i = 0; i < p[k].length; i += 100) { l.push(THREE.mergeGeometries(p[k].slice(i, i + 100))); yield; } out[k] = l.length > 1 ? THREE.mergeGeometries(l) : l[0] ?? null; if (l.length > 1) yield; } return out; };
  return p;
}
export const prism = (w, h, d) => { const g = new THREE.BufferGeometry(); const [x, z] = [w / 2, d / 2]; const v = [[-x, 0, z], [-x, 0, -z], [-x, h, 0], [x, 0, -z], [x, 0, z], [x, h, 0]]; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap((i) => (i < 3 ? [v[1], v[0], v[2]][i] : [v[4], v[3], v[5]][i - 3])), 3)); g.setIndex([0, 1, 2, 3, 4, 5]); g.computeVertexNormals(); return g; };

/** Fabrique un objet, d'un coup ou petit à petit (les grosses maisons rendent la main avec `yield`). */
export function* craft(make, p) { const work = make(p); if (work?.next) yield* work; }

/** Maison à colombages : soubassement de pierre, enduit, poutres, vitres, vrai toit de tuiles ou de chaume. Mêmes dimensions que dans le jeu. */
export function* house(p, w, d, { wall = '#e9dcc0', roof = '#a4452f', door = 0.2, h = 1.65, thatch = false, windows, sign = false, logs = false, lit = false, paint: tint = '#6b4527', seed = 1 } = {}) { // `door: null` : pas de porte ; `lit` : fenêtres éclairées ; `paint` : couleur de la porte
  const r = (i) => hash(i, seed, 5) - 0.5, z = -d / 2, front = z + d / 2 - 0.12, W = w - 0.3, D = d - 0.25, beam = '#4b3420';
  p.as(L.galets, () => p.box('#a39a8c', 0, 0.13, z, W + 0.12, 0.3, D + 0.12, undefined, 0.2));
  if (logs) p.as(L.ecorce, () => { const n = 7, u = (h - 0.05) / n; for (const q of range(n)) { const y = 0.1 + (q + 0.5) * u, c = new THREE.Color('#7a5636').multiplyScalar(0.8 + hash(q, seed, 3) * 0.4); p.cyl(c, 0, y, front - 0.08, u * 0.54, u * 0.54, W + 0.24 + r(q) * 0.1, [0, 0, PI / 2]); } }, 0).as(L.ecorce, () => { const n = 7, u = (h - 0.05) / n; for (const q of range(n)) for (const s of [-1, 1]) p.cyl(new THREE.Color('#6e4e32').multiplyScalar(0.8 + hash(q, seed + s, 4) * 0.4), s * (W / 2 - 0.06), 0.1 + q * u + u, z, u * 0.54, u * 0.54, D + 0.2, [PI / 2, 0, 0]); }, 2);
  p.as(L.enduit, () => { p.box(wall, 0, h / 2 + 0.05, z, W, h - 0.1, D, undefined, 0.02); });
  const rise = 0.4 + d * 0.17, over = 0.2, half = d / 2 + 0.16, ang = Math.atan2(rise, half), len = hypot(rise, half);
  p.as(L.enduit, () => p.put(prism(W, rise - 0.02, D), wall, [0, h - 0.02, z]));
  const log = (x, y, zz, a, b, c, rot) => p.box(new THREE.Color(beam).multiplyScalar(0.85 + hash(x, y, seed) * 0.4), x + r(x * 9) * 0.015, y, zz, a, b, c, rot, 0.18);
  yield; if (!logs) p.as(L.bois, () => {
    for (const s of [-1, 1]) { log(s * (W / 2 - 0.04), h / 2 + 0.1, front, 0.13, h - 0.25, 0.1); log(s * (W / 2 - 0.2), h * 0.62, front - 0.005, 0.08, 0.62, 0.07, [0, 0, s * 0.55]); for (const q of [-0.42, 0, 0.42]) log(s * (W / 2 - 0.01), h / 2 + 0.1, z + q * D, 0.09, h - 0.25, 0.12); log(s * (W / 2), h - 0.08, z, 0.1, 0.13, D); log(s * (W / 2), h * 0.55, z, 0.08, 0.1, D); log(s * (W / 2 + 0.005), h + rise * 0.45, z, 0.08, rise * 0.8, 0.11); }
  }); yield; if (!logs) p.as(L.bois, () => {
    log(0, h - 0.08, front + 0.01, W + 0.1, 0.13, 0.11); log(0, 0.32, front + 0.005, W, 0.1, 0.09);
    for (const x of range(Math.round(w / 0.95) - 1).map((i) => -W / 2 + ((i + 1) * W) / Math.round(w / 0.95))) if (door === null || abs(x - w * door) > 0.42) log(x, h / 2 + 0.1, front - 0.01, 0.09, h - 0.3, 0.08);
  });
  yield;
  // porte : planches, ferrures, marche usée
  const x = w * (door ?? 0);
  if (door !== null) {
  p.as(L.bois, () => { for (const s of [-1, 1]) log(x + s * 0.3, 0.52, front + 0.05, 0.09, 1.02, 0.1); log(x, 1.04, front + 0.05, 0.74, 0.11, 0.11); for (const i of range(4)) p.box(new THREE.Color(tint).multiplyScalar(0.8 + hash(i, seed, 8) * 0.5), x - 0.195 + i * 0.13, 0.51, front + 0.05 + r(i) * 0.012, 0.122, 0.94, 0.05, undefined, 0.2); });
  yield; p.as(L.uni, () => { for (const y of [0.25, 0.78]) p.box('#26242a', x - 0.08, y, front + 0.085, 0.34, 0.04, 0.015); p.ring('#2a282c', x + 0.17, 0.5, front + 0.095, 0.035, 0.009); });
  p.as(L.roche, () => p.box('#a8a096', x, 0.03, front + 0.2, 0.72, 0.09, 0.32, [0, 0.03, 0], 0.35));
  }
  for (const [i, q] of (windows ?? (w > 3 ? [-w * 0.32, -w * 0.06] : [door > 0 ? -w * 0.24 : w * 0.2])).entries()) {
    if (lit && hash(i, seed, 12) > 0.2) p.box('#c86a1e', q, 0.84, front + 0.012, 0.5, 0.5, 0.03, undefined, 0, true).box('#ffb95e', q, 0.8, front + 0.016, 0.34, 0.36, 0.03, undefined, 0, true); else p.as(L.verre, () => p.box('#2b3038', q, 0.84, front + 0.012, 0.5, 0.5, 0.03));
    p.as(L.bois, () => { for (const s of [-1, 1]) { log(q + s * 0.27, 0.84, front + 0.05, 0.06, 0.6, 0.07); log(q, 0.84 + s * 0.27, front + 0.05, 0.6, 0.06, 0.08); } p.box('#cdbf9f', q, 0.84, front + 0.04, 0.03, 0.48, 0.03).box('#cdbf9f', q, 0.84, front + 0.04, 0.48, 0.03, 0.03); p.box('#7a5230', q, 0.49, front + 0.15, 0.62, 0.12, 0.17, undefined, 0.12); });
    if (!sign) for (const s of [-1, 1]) p.as(L.bois, () => { for (const j of [0, 1]) p.box(calm(roof === 'x' ? '#6f8a72' : '#54705f').multiplyScalar(0.8 + j * 0.25), q + s * (0.36 + j * 0.095), 0.84, front + 0.055, 0.09, 0.54, 0.035, undefined, 0.2); });
    yield; p.as(L.feuillage, () => { for (const j of range(6)) p.ball('#4c6a28', q - 0.26 + j * 0.105, 0.57 + r(j + i * 9) * 0.03, front + 0.16 + r(j) * 0.05, 0.075, 0.06, 0.075); });
    p.as(L.uni, () => { for (const j of range(12)) p.ball(['#b8283a', '#d8527a', '#e8dcd0'][j % 3], q - 0.28 + j * 0.05, 0.6 + hash(j, i, 3) * 0.05, front + 0.15 + hash(j, i, 4) * 0.1, 0.026, 0.022, 0.026); });
    yield;
  }
  // toit
  const slope = (s, t, up = 0) => [h + rise * t + up * cos(ang), z + s * (half * (1 - t) + up * sin(ang))];
  if (thatch) for (const s of [1, -1]) {
    const c = new THREE.BoxGeometry(w + 0.24, 0.24, len + 0.12, 40, 3, 14).toNonIndexed(); c.deleteAttribute('uv'); const g = THREE.mergeGeometries([c]); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const [a, b, q] = [P.getX(i), P.getY(i), P.getZ(i)]; const e = max(smooth(w / 2 - 0.12, w / 2 + 0.12, abs(a)), smooth(len / 2 - 0.12, len / 2 + 0.06, q)); P.setXYZ(i, a + vnoise(a * 9, q * 9, 3) * 0.02, b - (b > 0 ? e * 0.09 : 0) + vnoise(a * 5, q * 4, 6) * 0.03, q + (q > len / 2 - 0.05 ? vnoise(a * 14, b * 9, 7) * 0.05 : 0)); }
    // sommets recollés pour des ombres douces
    g.computeVertexNormals(); const [y, zz] = slope(s, 0.5, 0.08); p.as(L.chaume, () => p.put(g, roof, [0, y, zz], [1, 1, 1], [s * ang, s < 0 ? PI : 0, 0]), 2);
    yield;
  } else {
    p.as(L.bois, () => { for (const s of [1, -1]) { const [y, zz] = slope(s, 0.5, -0.01); p.box('#4a3524', 0, y, zz, w + 0.02, 0.06, len, [s * ang, 0, 0], 0.1); } });
    const step = 0.155, cols = Math.ceil((w + 0.2) / step), rows = Math.ceil(len / 0.2), base = new THREE.Color(roof);
    for (const s of [1, -1]) for (const j of range(rows)) { p.as(L.tuile, () => { for (const i of range(cols)) {
      const n = i * 31 + j * 7 + (s > 0 ? 0 : 500), t = (j + 0.42) / rows; const [y, zz] = slope(s, t, 0.035 + hash(n, seed, 1) * 0.012); const g = new THREE.CylinderGeometry(0.066, 0.086, 0.27, 6, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateX(0.07);
      const v = 0.62 + hash(n, seed, 2) * 0.62; const c = base.clone().multiplyScalar(v).lerp(new THREE.Color('#5c4a3a'), hash(n, seed, 4) * 0.45);
      p.put(g, c, [-(cols * step) / 2 + (i + 0.5) * step + (hash(n, seed, 6) - 0.5) * 0.012, y, zz], [1, 1, 1], [s * ang, s < 0 ? PI : 0, 0], false); } }, 2); yield; }
    for (const i of range(Math.ceil((w + 0.2) / 0.27))) p.as(L.tuile, () => p.put(new THREE.CylinderGeometry(0.11, 0.125, 0.32, 8, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateY(PI / 2), base.clone().multiplyScalar(0.6 + hash(i, seed, 9) * 0.45), [-(w + 0.2) / 2 + (i + 0.5) * 0.27, h + rise + 0.02, z], [1, 1, 1], [0, 0, 0]), 0);
  }
  if (thatch) p.as(L.chaume, () => { p.cyl(new THREE.Color(roof).multiplyScalar(0.72), 0, h + rise + 0.09, z, 0.13, 0.13, w + 0.26, [0, 0, PI / 2]); }, 2).as(L.bois, () => { for (const i of range(Math.round(w * 2.2))) for (const s of [-1, 1]) log(-w / 2 + (i + 0.5) / 2.2, h + rise + 0.1, z + s * 0.12, 0.035, 0.34, 0.035, [s * 0.75, 0, s * 0.35]); });
  const cx = -w * 0.3; p.as(L.galets, () => p.box('#9c9184', cx, h + rise * 0.8, z - 0.2, 0.34, 0.95, 0.34, undefined, 0.12).box('#857b70', cx, h + rise * 0.8 + 0.48, z - 0.2, 0.42, 0.09, 0.42, undefined, 0.3)); p.as(L.uni, () => p.cyl('#1a1614', cx, h + rise * 0.8 + 0.53, z - 0.2, 0.1, 0.1, 0.02));
}
export const OWN = {
  house_elder: (p) => house(p, 4, 3, { roof: '#8f4a2e', seed: 2 }),
  house_red: (p) => house(p, 3, 2, { roof: '#8c3a26', seed: 3 }),
  house_blue: (p) => house(p, 3, 2, { roof: '#4a6484', wall: '#e4e0d4', door: -0.22, seed: 4 }),
  house_straw: (p) => house(p, 3, 2, { roof: '#957a42', wall: '#d9c59c', thatch: true, seed: 5 }),
  well: function* (p) { p.as(L.galets, () => { p.cyl('#a29a90', 0, 0.3, -1, 0.62, 0.66, 0.62); for (const i of range(11)) { const a = (i / 11) * 2 * PI; p.box(new THREE.Color('#aaa195').multiplyScalar(0.8 + hash(i, 3) * 0.35), sin(a) * 0.6, 0.64, -1 + cos(a) * 0.6, 0.33, 0.12, 0.22, [0, a, 0], 0.35); } }).as(L.verre, () => p.cyl('#0d1c22', 0, 0.62, -1, 0.5, 0.5, 0.02)); yield; p.as(L.bois, () => { for (const s of [-1, 1]) p.box('#5b402a', s * 0.6, 1, -1, 0.1, 1.15, 0.1); p.cyl('#76553a', 0, 1.12, -1, 0.05, 0.05, 1.2, [0, 0, PI / 2]).cyl('#7a5a3c', 0.05, 0.85, -1, 0.13, 0.1, 0.2); }); for (const s of [-1, 1]) for (const j of range(4)) { yield; p.as(L.bois, () => { for (const i of range(9)) p.box(new THREE.Color('#7d4a34').multiplyScalar(0.7 + hash(i + j * 9, s + 2) * 0.55), -0.72 + i * 0.18, 1.78 - j * 0.115 + (hash(i, j, 7) - 0.5) * 0.01, -1 + s * (0.1 + j * 0.15), 0.172, 0.03, 0.23, [s * 0.62, 0, 0], 0.3); }); } p.as(L.chaume, () => p.cyl('#b8a070', 0.05, 1.0, -1, 0.014, 0.014, 0.24)); },
  fence: (p) => p.as(L.bois, () => { for (const [i, x] of [-0.36, 0, 0.36].entries()) p.box(new THREE.Color('#a08c70').multiplyScalar(0.85 + i * 0.12), x, 0.24 + i * 0.012, -0.5, 0.12, 0.5, 0.05, [0, 0, (i - 1) * 0.03], 0.2).cyl('#a08c70', x, 0.52 + i * 0.012, -0.5, 0.005, 0.06, 0.08, [0, PI / 4, 0]); p.box('#8d7a60', 0, 0.36, -0.535, 1.02, 0.07, 0.04, [0, 0, 0.012]).box('#94816a', 0, 0.17, -0.535, 1.02, 0.07, 0.04, [0, 0, -0.01]); }),
  stump: (p) => { p.as(L.ecorce, () => { p.cyl('#6a4e34', 0, 0.16, -0.5, 0.26, 0.34, 0.32); for (const i of range(5)) p.tube('#644a32', [[cos(i * 1.26) * 0.2, 0.16, -0.5 + sin(i * 1.26) * 0.2], [cos(i * 1.26) * 0.34, 0.05, -0.5 + sin(i * 1.26) * 0.34], [cos(i * 1.26) * 0.48, -0.03, -0.5 + sin(i * 1.26) * 0.46]], 0.08, 0.03); }, 1).as(L.bois, () => p.cyl('#b08a5c', 0, 0.325, -0.5, 0.235, 0.235, 0.03)); },
  log: (p) => { p.as(L.ecorce, () => p.cyl('#6a4e34', -0.05, 0.2, -0.5, 0.2, 0.23, 1.4, [0, 0, PI / 2]).cyl('#5e442e', -0.3, 0.42, -0.36, 0.045, 0.06, 0.3, [0.7, 0, 0.4]), 0).as(L.bois, () => p.cyl('#b08a5c', 0.652, 0.2, -0.5, 0.18, 0.18, 0.02, [0, 0, PI / 2]), 1).as(L.herbe, () => p.ball('#56682a', -0.25, 0.36, -0.52, 0.34, 0.08, 0.18)); },
  hay: (p) => { p.as(L.chaume, () => { p.cyl('#a88c4c', 0, 0.36, -0.5, 0.36, 0.36, 0.72, [0, 0, PI / 2]); }, 2).as(L.chaume, () => { for (const x of [-0.2, 0.2]) p.ring('#8a7040', x, 0.36, -0.5, 0.362, 0.012, [0, PI / 2, 0]); p.cyl('#b39a60', 0.365, 0.36, -0.5, 0.3, 0.3, 0.015, [0, 0, PI / 2]); }, 1); },
  beehive: (p) => { PROPS.beehive(p); },
  garden: function* (p) { p.as(L.terre, () => { p.box('#4a3322', 0, 0.02, -1, 1.8, 0.12, 1.7, undefined, 0.4); for (const r of range(3)) p.cyl('#513826', 0, 0.05, -1.55 + r * 0.55, 0.13, 0.13, 1.7, [0, 0, PI / 2]); }); for (const r of range(3)) for (const i of range(4)) { yield; const x = -0.63 + i * 0.42, z = -1.55 + r * 0.55; if (r === 1) { p.as(L.uni, () => p.cyl('#c8641e', x, 0.18, z, 0.05, 0.03, 0.08)); p.as(L.feuillage, () => { for (const k of range(7)) p.tube(k % 2 ? '#4c7a2c' : '#5d8a36', [[x, 0.2, z], [x + cos(k * 0.9) * 0.06, 0.34, z + sin(k * 0.9) * 0.06], [x + cos(k * 0.9) * 0.15, 0.36, z + sin(k * 0.9) * 0.13]], 0.012, 0.018); }); } else { p.as(L.uni, () => { p.ball('#8fae5e', x, 0.2, z, 0.085); for (const k of range(9)) { const a = k * 0.7 + i, o = k < 5 ? 1 : 0.65; const g = new THREE.SphereGeometry(1, 9, 5, 0, PI * 2, 0, PI * 0.42); p.put(g, k % 3 ? '#6d9444' : '#7ea552', [x + cos(a) * 0.09 * o, 0.12 + (1 - o) * 0.1, z + sin(a) * 0.09 * o], [0.11, 0.035, 0.09], [sin(a) * -0.75, -a, cos(a) * 0.75]); } }); } } },
  lantern: (p) => { p.as(L.bois, () => p.cyl('#4c3826', 0, 0.55, -0.5, 0.045, 0.065, 1.1)).as(L.uni, () => { p.cyl('#232228', 0, 1.09, -0.5, 0.1, 0.07, 0.03).cyl('#232228', 0, 1.38, -0.5, 0.02, 0.15, 0.12); for (const i of range(4)) p.cyl('#232228', cos(i * PI / 2 + 0.78) * 0.1, 1.21, -0.5 + sin(i * PI / 2 + 0.78) * 0.1, 0.009, 0.009, 0.24); }).ball('#ffd890', 0, 1.19, -0.5, 0.055, 0.075, 0.055, undefined, true).as(L.roche, () => p.cyl('#8a8278', 0, 0.03, -0.5, 0.13, 0.17, 0.12)); },
  windmill: (p) => { PROPS.windmill(p); },
};
/** La statue du cheval, en pierre et en bronze. */
export function statue(p) { p.as(L.roche, () => p.box('#8f8994', 0, 0.09, -0.5, 0.8, 0.18, 0.74, undefined, 0.12).box('#9b95a0', 0, 0.27, -0.5, 0.64, 0.2, 0.58, undefined, 0.1)); const put = p.put; p.put = function (g, c, ...o) { return put.call(this, g, /ffd35a/i.test(c) ? '#a8843a' : /a8a4bc|c4c0d4/.test(c) ? '#8f8994' : '#9d9799', ...o); }; p.as(L.enduit, () => PROPS.statue(p)); p.put = put; }
export const SHROOM = (c) => (c === '#e5394e' ? [L.uni, new THREE.Color('#9c1c16')] : c === '#f0a040' ? [L.uni, new THREE.Color('#a8622a')] : [L.uni, calm(c, 0.6, 0.93)]);
export const PICK = { shrooms: SHROOM, windmill: (c) => (c === '#f4e8d0' ? [L.enduit, new THREE.Color('#ddd0b4')] : c === '#c9b8a0' ? [L.galets, new THREE.Color('#9c9184')] : c === '#d9564a' ? [L.chaume, new THREE.Color('#8a6a3c')] : null), beehive: (c) => (/^#(f0c04a|e0a830)$/.test(c) ? [L.chaume, new THREE.Color(c === '#f0c04a' ? '#c09a4c' : '#a8843c')] : null), laundry: (c) => (/8a5a34/.test(c) ? null : [L.uni, calm(c, 0.55, 0.9)]), flowerpots: (c) => (c === '#c8683a' ? [L.tuile, new THREE.Color('#a85a36')] : null), rowboat: (c) => (c === '#e8604a' ? [L.bois, new THREE.Color('#8c3a2a')] : c === '#f4ead6' ? [L.bois, new THREE.Color('#b0a080')] : null) };

// ------------------------------------------------------------------ rochers, feuillages, fleurs, brins
export function boulder(seed, fine) {
  const g = new THREE.IcosahedronGeometry(1, fine ? 4 : 1); const P = g.attributes.position, v = new THREE.Vector3();
  const cut = range(9).map((i) => new THREE.Vector4(hash(i, seed, 1) * 2 - 1, hash(i, seed, 2) * 1.6 - 0.6, hash(i, seed, 3) * 2 - 1, 0.66 + hash(i, seed, 4) * 0.2)).map((q) => { const l = hypot(q.x, q.y, q.z); return new THREE.Vector4(q.x / l, q.y / l, q.z / l, q.w); });
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const c of cut) { const d = v.x * c.x + v.y * c.y + v.z * c.z - c.w; if (d > 0) v.addScaledVector(c, -d * 0.9); } const n = fbm(v.x * 2.2 + seed * 7 + v.y, v.z * 2.2 + v.y * 1.7, seed); v.multiplyScalar(1 + n * 0.14); P.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); const m = weld(g); return paint(m, '#77705f', L.roche, 1);
}
export function weld(g) { const P = g.attributes.position, at = new Map(), idx = [], p = []; const src = g.index ? Array.from(g.index.array) : range(P.count); for (const i of src) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; if (!at.has(k)) { at.set(k, p.length / 3); p.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(at.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(idx); o.computeVertexNormals(); return o; }
export function paint(g, color, layer, grain = 1) { const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3), m = new Float32Array(n * 2); for (let i = 0; i < n; i++) (a.set([c.r, c.g, c.b], i * 3), m.set([layer, grain], i * 2)); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('mat', new THREE.BufferAttribute(m, 2)); return g; }
/** Une boule de feuillage : des bouquets de feuilles orientés vers l'extérieur, plus sombres au cœur et dessous. */
export function foliage(n, seed) {
  const p = [], no = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), f = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), t = i * 2.39996; const R = 0.62 + hash(i, seed, 1) * 0.36; v.set(cos(t) * r, y, sin(t) * r);
    f.copy(v).add(a.set(hash(i, seed, 2) - 0.5, hash(i, seed, 3) - 0.3, hash(i, seed, 4) - 0.5).multiplyScalar(1.1)).normalize(); a.set(-f.z, 0, f.x).normalize(); if (!isFinite(a.x) || a.length() < 0.5) a.set(1, 0, 0); b.crossVectors(f, a); const s = 0.42 + hash(i, seed, 5) * 0.16, rot = hash(i, seed, 6) * 6.28, qx = (i % 2) * 0.5, qy = ((i >> 1) % 2) * 0.5, k = p.length / 3;
    for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [c, d] = [u * cos(rot) - w * sin(rot), u * sin(rot) + w * cos(rot)]; q.copy(v).multiplyScalar(R).addScaledVector(a, c * s).addScaledVector(b, d * s); p.push(q.x, q.y, q.z); const l = min(1, q.length()); q.y += 0.25; q.normalize(); no.push(q.x, q.y, q.z); uv.push(qx + (u + 1) * 0.25, qy + (w + 1) * 0.25); const g = (0.34 + 0.66 * smooth(-0.9, 0.9, p[p.length - 2])) * (0.55 + 0.5 * l); col.push(g, g, g); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
/** Une case de haie taillée : des bouquets de feuilles à plat sur un bloc (1 × `h` × 1, posé au sol). */
export function clipped(n, seed, h = 0.5) {
  const p = [], no = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), f = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const face = i % 10, u = (hash(i, seed, 1) - 0.5) * 1.0, w = hash(i, seed, 2), out = 0.47 + hash(i, seed, 7) * 0.04;
    if (face < 5) (v.set(u, h - 0.03 + hash(i, seed, 7) * 0.04, w - 0.5), f.set(0, 1, 0)); else if (face < 8) (v.set(u, w * h, out), f.set(0, 0.25, 1)); else (v.set(face === 8 ? out : -out, w * h, u), f.set(face === 8 ? 1 : -1, 0.25, 0));
    const up = f.clone().normalize(); f.add(a.set(hash(i, seed, 3) - 0.5, hash(i, seed, 4) - 0.5, hash(i, seed, 5) - 0.5).multiplyScalar(0.7)).normalize(); a.set(f.y, -f.x, 0.01).normalize(); b.crossVectors(f, a).normalize(); const s = 0.14 + hash(i, seed, 6) * 0.05, r = hash(i, seed, 8) * 6.28, k = p.length / 3, qx = (i % 2) * 0.5, qy = ((i >> 1) % 2) * 0.5, g = 0.45 + 0.55 * smooth(0, h, v.y);
    for (const [c, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = (c * cos(r) - d * sin(r)) * s, y = (c * sin(r) + d * cos(r)) * s; p.push(v.x + a.x * x + b.x * y, v.y + a.y * x + b.y * y, v.z + a.z * x + b.z * y); no.push(up.x, up.y, up.z); uv.push(qx + (c + 1) * 0.25, qy + (d + 1) * 0.25); col.push(g, g, g); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
export function tuft(n, fat = 1) {
  const p = [], no = [], idx = [];
  for (let i = 0; i < n; i++) { const a = hash(i, 1) * 6.28, d = Math.sqrt(hash(i, 2)) * 0.15, t = hash(i, 3) * 6.28, H = 0.55 + hash(i, 4) * 0.45, le = 0.25 + hash(i, 5) * 0.55, w = (0.011 + hash(i, 6) * 0.007) * fat; const x = cos(a) * d, z = sin(a) * d, dx = cos(t), dz = sin(t), k = p.length / 3;
    for (const [y, W] of [[0, 1], [0.55, 0.8], [1, 0]]) for (const s of W ? [-1, 1] : [0]) { const o = le * y * y * 0.16; p.push(x + dx * o - dz * w * W * s, y * H, z + dz * o + dx * w * W * s); no.push(-dx * 0.6 - dz * s * 0.5, 0.5, -dz * 0.6 + dx * s * 0.5); }
    idx.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setIndex(idx); return g;
}
export function flower(color, kind) {
  const p = shop(); p.as(L.uni, () => {
    p.lite = true; p.cyl('#4e7030', 0, 0.45, 0, 0.012, 0.016, 0.9);
    const n = kind === 3 ? 5 : kind === 0 ? 4 : 8; for (const i of range(n)) { const a = (i / n) * 2 * PI, wide = kind === 0 ? 0.24 : kind === 3 ? 0.15 : 0.1, len = kind === 0 ? 0.22 : 0.2; const g = new THREE.PlaneGeometry(1, 1, 1, 2); const P = g.attributes.position; for (let j = 0; j < P.count; j++) { const v = P.getY(j) + 0.5, u = P.getX(j); P.setXYZ(j, u * wide * (v === 0 ? 0.5 : v === 1 ? 0.65 : 1.15), (kind === 0 ? 0.09 : 0.03) * v * v, v * len); } g.computeVertexNormals(); p.put(g, new THREE.Color(color).multiplyScalar(0.88 + (i % 3) * 0.1), [0, 0.9, 0], [1, 1, 1], [0, a, 0]); }
    p.ball(kind === 0 ? '#1c1418' : '#d8a020', 0, 0.915, 0, 0.065, 0.045, 0.065);
  }); return p.geos().solid;
}

// ------------------------------------------------------------------ pierre taillée : colonnes, ruines ; feu de camp
export const MARBLE = '#a59c90', tone = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
/** Fût cannelé, de (x, y0, z) à y1. */
export const shaft = (p, x, z, y0, y1, r0, r1, c = MARBLE) => { const N = 48, g = new THREE.CylinderGeometry(r1, r0, y1 - y0, N, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 - 0.1 * abs(sin(a * 6)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); p.put(g, c, [x, (y0 + y1) / 2, z]); };
export const column = (p, stone = MARBLE, ball = '#a87a30') => { p.as(L.enduit, () => { p.box(tone(stone, 0.9), 0, 0.07, -0.5, 0.64, 0.15, 0.64, undefined, 0.12).ring(stone, 0, 0.18, -0.5, 0.235, 0.05, [PI / 2, 0, 0]); shaft(p, 0, -0.5, 0.18, 1.3, 0.225, 0.19, stone); p.ring(stone, 0, 1.28, -0.5, 0.19, 0.025, [PI / 2, 0, 0]).box(stone, 0, 1.44, -0.5, 0.56, 0.08, 0.56, undefined, 0.2); for (const s of [-1, 1]) p.cyl(stone, s * 0.23, 1.35, -0.5, 0.085, 0.085, 0.44, [PI / 2, 0, 0]); }).as(L.uni, () => p.ball(ball, 0, 1.6, -0.5, 0.13).ring(tone(ball, 0.74), 0, 1.6, -0.5, 0.135, 0.012, [PI / 2, 0, 0])); };
export const brokenColumn = (p, stone = MARBLE) => p.as(L.enduit, () => { p.box(tone(stone, 0.85), -0.12, 0.07, -0.55, 0.6, 0.15, 0.58, undefined, 0.12); shaft(p, -0.12, -0.55, 0.14, 0.62, 0.22, 0.21, stone); p.put(boulder(5, false).deleteAttribute('mat'), stone, [-0.13, 0.6, -0.56], [0.2, 0.13, 0.2]); const g = shop(); shaft(g, 0, 0, -0.18, 0.18, 0.18, 0.18); p.put(g.solid[0], tone(stone, 0.92), [0.28, 0.15, -0.26], [1, 1, 1], [0.3, 0.4, PI / 2]); for (const [x, z, r] of [[0.1, -0.12, 0.07], [0.42, -0.5, 0.05]]) p.ball(stone, x, 0.03, z, r, r * 0.7, r); });
export const campfire = (p) => { for (const i of range(9)) p.as(L.roche, () => p.ball(new THREE.Color('#7d776c').multiplyScalar(0.8 + hash(i, 2) * 0.4), cos(i * 0.7) * 0.34, 0.06, -0.5 + sin(i * 0.7) * 0.32, 0.11, 0.085, 0.1)); p.as(L.ecorce, () => { for (const a of [0.3, 1.4, 2.5]) p.cyl('#3a2a20', 0, 0.13, -0.5, 0.045, 0.05, 0.52, [PI / 2, 0, a]); }, 1); p.cyl('#e0641a', 0, 0.3, -0.5, 0.005, 0.14, 0.4, undefined, true).cyl('#ffb43a', 0.03, 0.26, -0.47, 0.005, 0.09, 0.28, undefined, true).cyl('#ffe9a0', -0.02, 0.2, -0.45, 0.004, 0.05, 0.16, undefined, true); };

// ------------------------------------------------------------------ chantier : ce que chaque lieu fait de la même façon
const V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), WHITE = new THREE.Color('#fff');
/** `add` pose un objet, `many` des copies par blocs de terrain (seuls les blocs visibles sont dessinés). `tagged` : case → ses copies. */
export function yard(root) {
  const tagged = {};
  const add = (geo, mat, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  const many = function* (geo, mat, list, { cast = true, cell = 9 } = {}) {
    const by = {}, made = []; let c = 0; for (const o of list) { (by[`${floor(o[0] / cell)},${floor(o[2] / cell)}`] ??= []).push(o); if (++c % 4000 === 0) yield; }
    for (const l of Object.values(by)) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, tint, tag], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); m.setColorAt(i, tint ?? WHITE); if (tag) (tagged[tag] ??= []).push([m, i, M.clone()]); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); made.push(m); yield; }
    return made;
  };
  return { add, many, tagged };
}
/** Carte des zones (8 points par case) : `cell(a, b)` donne les 4 valeurs d'une case, `soft` le flou de chacune. */
export function* zones(W, H, cell, soft) {
  const K = 8, w = W * K, h = H * K, ch = soft.map(() => new Float32Array(w * h));
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const v = cell(a, b); for (let y = b * K; y < (b + 1) * K; y++) for (let x = a * K; x < (a + 1) * K; x++) for (const k of [0, 1, 2, 3]) ch[k][y * w + x] = v[k]; } yield;
  for (const [k, s] of ch.entries()) { const r = soft[k]; for (let q = 0; q < 2; q++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = s.slice(); for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { let t = 0; for (let i = -r; i <= r; i++) t += o[min(h - 1, max(0, y + i * dy)) * w + min(w - 1, max(0, x + i * dx))]; s[y * w + x] = t / (2 * r + 1); } if (y % 32 === 31) yield; } } }
  const px = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) for (let k = 0; k < 4; k++) px[i * 4 + k] = min(255, ch[k][i] * (k === 3 ? 85 : 255));
  const mask = new THREE.DataTexture(px, w, h); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const at = (k, x, z) => { const u = max(0, min(w - 1.001, x * K - 0.5)), v = max(0, min(h - 1.001, z * K - 0.5)), X = floor(u), Y = floor(v), a = u - X, b = v - Y, s = ch[k], i = Y * w + X; return (s[i] * (1 - a) + s[i + 1] * a) * (1 - b) + (s[i + w] * (1 - a) + s[i + w + 1] * a) * b; };
  return { mask, at };
}

// ------------------------------------------------------------------ bord de l’eau et pays chauds : palmiers, barque, poterie
export const geometry = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
export const jar = (p, x, z, s, c) => { p.lathe(c, [[0, 0], [0.09, 0], [0.13, 0.05], [0.235, 0.24], [0.225, 0.34], [0.12, 0.44], [0.095, 0.5], [0.14, 0.55], [0.13, 0.57], [0.075, 0.52], [0, 0.42]].map(([r, y]) => [r * s, y * s])); const g = p.solid.at(-1); g.translate(x, 0, z); p.ring(tone(c, 1.5), x, 0.3 * s, z, 0.236 * s, 0.008, [PI / 2, 0, 0]).ring(tone(c, 0.5), x, 0.26 * s, z, 0.236 * s, 0.01, [PI / 2, 0, 0]); for (const k of [-1, 1]) p.tube(tone(c, 0.9), [[x + k * 0.1 * s, 0.5 * s, z], [x + k * 0.2 * s, 0.47 * s, z], [x + k * 0.21 * s, 0.35 * s, z]], 0.016 * s); };
/** Palme : nervure arquée, folioles découpées (image `fernImage`), pliée en V. */
const frond = (() => { const p = [], no = [], uv = [], col = [], idx = [], n = 7; for (const s of [-1, 1]) { const b = p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, x = t * 1.02, y = 0.24 * sin(t * 2.1) - t * t * 0.62; for (const e of [0, 1]) { p.push(x, y + (e ? 0.05 - t * 0.12 : 0), s * e * 0.19); no.push(-0.2 + t * 0.7, 0.9, s * 0.35); uv.push(0.25 + s * e * 0.24, t); const v = 0.5 + 0.5 * t; col.push(v, v, v); } if (i < n) { const k = b + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; });
/** Palmiers posés au centre des cases de `list`. */
export function* palms(many, mats, list, mobile) {
  const p = shop(), leaf = []; p.as(L.ecorce, () => { p.tube('#7c6046', [[0, -0.05, 0], [0.05, 0.5, 0], [0.06, 1.05, 0], [0, 1.62, 0]], 0.12, 0.075); for (const i of range(11)) { const t = (i + 0.5) / 11, x = sin(t * PI) * 0.055; p.cyl(tone('#8a6c4c', 0.8 + (i % 2) * 0.3), x, t * 1.6, 0, 0.125 - t * 0.04, 0.1 - t * 0.035, 0.07); } }, 1).as(L.uni, () => { for (const i of range(5)) p.ball('#6a4a22', cos(i * 1.26) * 0.1, 1.5, sin(i * 1.26) * 0.1, 0.06, 0.07, 0.06); });
  yield* many(p.geos().solid, mats.solid, list.map(([x, y]) => [x + 0.5, 0, y + 0.55, 1, 1.06, 1, hash(x, y) * 6.28]));
  for (const [x, y] of list) for (const i of range(mobile ? 15 : 19)) { const a = i * 2.4 + hash(x, y) * 6, k = 0.88 + hash(i, x + y, 3) * 0.28, up = i < 6 ? 0.45 : i < 12 ? 0.12 : -0.28; leaf.push([x + 0.5, 1.66, y + 0.55, k, k, k * 1.15, a, 0, up, new THREE.Color().setRGB(0.92, 0.7, 0.55).multiplyScalar(0.7 + hash(i, x, 5) * 0.4)]); }
  yield* many(frond(), mats.leaves, leaf);
}
export const rowboat = (p) => { const hull = (r, y, c) => { const P = [], I = [], n = 20; for (const [i, k] of [[0, 1], [1, 0.8], [2, 0.35]]) for (let j = 0; j <= n; j++) { const a = (j / n) * 2 * PI, x = cos(a), z = sin(a); P.push(x * r * k, y - i * 0.13 + (i ? 0 : x * x * 0.12), -0.5 + Math.sign(z) * abs(z) ** 0.8 * 0.37 * k * (r / 0.88)); if (i < 2 && j < n) { const q = i * (n + 1) + j; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } p.put(geometry(P, I), c, [0, 0, 0]); }; p.as(L.bois, () => { hull(0.88, 0.34, '#7c4a32'); hull(0.8, 0.35, '#5a3c28'); p.box('#6a4a30', 0, 0.14, -0.5, 1.1, 0.04, 0.4, undefined, 0.2); for (const x of [-0.3, 0.28]) p.box('#9a7a54', x, 0.31, -0.5, 0.16, 0.035, 0.66, undefined, 0.2); p.cyl('#94744c', 0.05, 0.42, -0.34, 0.022, 0.026, 1.35, [0, 0.35, PI / 2 - 0.1]).box('#94744c', 0.7, 0.5, -0.12, 0.26, 0.02, 0.11, [0, 0.35, 0.1]); }, 0); };
/** Faces visibles des murs d'un intérieur, longueur par longueur : [x, z, longueur, bas, haut, côté]. `tall(x, y)` : hauteur du mur de la case, 0 sinon. Côté : ±1 pour un mur vu de profil, 0 pour une face au sud. */
export function wallFaces(W, H, tall) {
  const out = [], run = (x, y, dx, dy, sx, sy, h) => { const low = tall(x + dx, y + dy), like = (a, b) => tall(a, b) === h && tall(a + dx, b + dy) === low; if (low >= h - 0.1 || x + dx < 0 || x + dx >= W || like(x - sx, y - sy)) return [0]; let n = 1; while (x + n * sx < W && y + n * sy < H && like(x + n * sx, y + n * sy)) n++; return [n, low]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = tall(x, y); if (!h) continue; { const [n, lo] = run(x, y, 0, 1, 1, 0, h); if (n) out.push([x, y + 1, n, lo, h, 0]); } for (const s of [-1, 1]) { const [n, lo] = run(x, y, s, 0, 0, 1, h); if (n) out.push([x + (s > 0 ? 1 : 0), y, n, lo, h, s]); } }
  return out;
}
/**
 * Parois d'un seul tenant (roche, écorce, récif), une pièce par salle de 16 × 11. Elles reculent dans les cases de mur, elles n'avancent jamais sur le sol.
 * `N` : points par case. `layer`, `color` : la matière. `ribs` : force des côtes verticales (écorce). `jag` : force des bosses du dessus.
 */
export function* cliffs({ W, H, name, wall, top, add, N = 9, layer = L.roche, color = '#6f6672', ribs = 0, jag = 1 }) {
  const tall = (x, y) => (wall(x, y) ? top[y * W + x] : 0), base = new THREE.Color(color);
  /** Distance au sol le plus proche (dans la roche), et au bord de la carte. */
  const depth = (x, z) => { const a = min(W - 1, floor(x)), b = min(H - 1, floor(z)); let d = 1.4; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (name(a + i, b + j) && !wall(a + i, b + j)) d = min(d, hypot(max(a + i - x, 0, x - a - i - 1), max(b + j - z, 0, z - b - j - 1))); return d; };
  const level = (x, z) => { const u = x - 0.5, v = z - 0.5, a = floor(u), b = floor(v); let s = 0, w = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = min(W - 1, max(0, a + i)), Y = min(H - 1, max(0, b + j)), h = tall(X, Y); if (!h) continue; const f = (i ? u - a : 1 - u + a) * (j ? v - b : 1 - v + b) + 1e-4; s += h * f; w += f; } return w ? s / w : 0; };
  const rise = (x, z, d) => { if (d <= 0) return -0.05; const h = level(x, z), r = fbm(x * 1.7, z * 1.7, 5) * jag, q = d - 0.02 - max(0, vnoise(x * 2.1, z * 2.1, 7) * 0.5 + 0.42) * 0.17 - max(0, vnoise(x * 6.3, z * 6.3, 9)) * 0.06 - ribs * abs(vnoise(x * 3.7, z * 3.7, 10)) * 0.22, e = min(z > H - 1 ? (H - z) : 9, 1);
    const ledge = smooth(0, 0.07, q) * 0.34 + smooth(0.07 + r * 0.05, 0.15 + r * 0.06, q) * 0.36 + smooth(0.17 + r * 0.09, 0.30 + r * 0.1, q) * 0.3; return max(-0.05, h * ledge + (r * 0.2 + vnoise(x * 5.3, z * 5.3, 8) * 0.07) * smooth(0.05, 0.4, q) * min(1, h)) - (e < 0.16 ? (0.16 - e) * 6 : 0); };
  for (let B = 0; B < H; B += 11) for (let A = 0; A < W; A += 16) { const w = min(16, W - A) * N, h = min(11, H - B) * N, id = new Int32Array((w + 1) * (h + 1)).fill(-1), P = [], C = [], I = [], c = new THREE.Color();
    const put = (i, j) => { const k = j * (w + 1) + i; if (id[k] < 0) { const x = A + i / N, z = B + j / N, d = depth(x, z), y = rise(x, z, d); id[k] = P.length / 3; P.push(x + (d > 0.02 ? vnoise(x * 4.1, z * 4.1 + y * 3, 11) * 0.05 : 0), y, z + (d > 0.02 ? vnoise(x * 4.1, z * 4.1 + y * 3, 12) * 0.05 : 0)); c.copy(base).multiplyScalar((0.62 + 0.3 * min(1, max(0, y)) + fbm(x * 0.9, z * 0.9 + y, 13) * 0.4 + vnoise(y * 9, x * 0.6, 14) * 0.16) * (1 - 0.55 * smooth(0.35, 1.3, d))); C.push(c.r, c.g, c.b); } return id[k]; };
    for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { if (!wall(A + floor(i / N), B + floor(j / N))) continue; const a = put(i, j), b = put(i + 1, j), e = put(i, j + 1), f = put(i + 1, j + 1); I.push(a, e, b, b, e, f); } if (j % 6 === 5) yield; }
    if (!I.length) continue; const g = geometry(P, I); paint(g, '#ffffff', layer, 1); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); add(g); yield; }
}
/** Lueurs au sol, additionnées : [x, z, rayon, couleur]. */
export function* auras(many, halo, list) {
  const P = [0, 0, 0], C = [1, 1, 1], I = [], n = 24; for (const [k, r, v] of [[1, 0.18, 0.55], [2, 0.36, 0.27], [3, 0.56, 0.1], [4, 0.78, 0.025], [5, 1, 0]]) for (const i of range(n)) { const a = (i / n) * 2 * PI, j = (i + 1) % n, o = 1 + (k - 1) * n; P.push(cos(a) * r, 0, sin(a) * r); C.push(v, v, v); if (k === 1) I.push(0, o + j, o + i); else I.push(o - n + i, o - n + j, o + i, o + i, o - n + j, o + j); }
  const g = geometry(P, I); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); for (const m of yield* many(g, halo, list.map(([x, z, r, c]) => [x, 0.05, z, r, 1, r, 0, 0, 0, new THREE.Color(c)]), { cast: false, cell: 16 })) m.receiveShadow = false;
}
/** Sol plat : les cases voulues, en un seul morceau. */
export const flatFloor = (W, H, want) => { const p = [], idx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (want(x, y)) { const k = p.length / 3; p.push(x, 0, y, x + 1, 0, y, x + 1, 0, y + 1, x, 0, y + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } return geometry(p, idx); };
