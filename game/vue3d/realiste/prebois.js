// Prébois en semi-réaliste : mêmes cases, mêmes objets, mêmes hauteurs que dans le jeu ; seules les formes et les matières changent.
import * as THREE from '../three.js';
import { Kit } from '../kit.js';
import { PROPS } from '../props.js';
import { G, L, matter, soil, blades, leaves, pond, skyEnv } from './matieres.js';

const { sin, cos, PI, hypot, floor, min, max, abs } = Math;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const hash = (x, y, s = 0) => { let v = Math.imul(floor(x * 97) + 917 + s * 7919, 0x85ebca6b) ^ Math.imul(floor(y * 89) + 313 + s * 131, 0xc2b2ae35); v = Math.imul(v ^ (v >>> 13), 0x27d4eb2d); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vnoise = (x, y, s = 0) => { const X = floor(x), Y = floor(y), u = smooth(0, 1, x - X), v = smooth(0, 1, y - Y); const h = (a, b) => hash(a * 1.0001, b * 1.0001, s) * 2 - 1; return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
const fbm = (x, y, s = 0) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 1) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 2) * 0.15;

// ------------------------------------------------------------------ assembler : les formes du jeu, avec une matière par morceau
/** Matière d'un morceau d'après sa couleur d'origine. */
function guess(hex) {
  const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace);
  if (h.s < 0.2 && h.l < 0.9) return [L.galets, null];
  if (h.h > 0.045 && h.h < 0.125 && h.s < 0.62 && h.l < 0.78) return [L.bois, null];
  if (h.h > 0.2 && h.h < 0.42) return [L.feuillage, null];
  return [L.uni, null];
}
const calm = (hex, k = 0.82, l = 0.94) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h, THREE.SRGBColorSpace); return new THREE.Color().setHSL(h.h, h.s * k, h.l * l, THREE.SRGBColorSpace); };
/** Un atelier : les mêmes outils que Kit (box, ball, cyl…), chaque morceau reçoit sa matière et le sens de son fil. */
function shop(pick) {
  const k = new Kit(), p = k.part('a'), put = p.put; p.now = null;
  p.put = function (geo, color, pos, scale, rot, glow) {
    const [layer, over] = p.now ?? (glow ? [L.uni] : (pick?.(color) ?? guess(color)));
    put.call(this, geo, over ?? (p.now ? color : calm(color)), pos, scale, rot, glow);
    geo.computeBoundingBox(); const b = geo.boundingBox, d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; const g = p.grain ?? d.indexOf(max(...d)); const n = geo.attributes.position.count; const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) (a[i * 2] = layer), (a[i * 2 + 1] = g); geo.setAttribute('mat', new THREE.BufferAttribute(a, 2)); return this;
  };
  p.as = (layer, f, grain) => { const was = [p.now, p.grain]; p.now = [layer]; p.grain = grain; f(p); [p.now, p.grain] = was; return p; };
  p.geos = () => ({ solid: p.solid.length ? THREE.mergeGeometries(p.solid) : null, glow: p.glow.length ? THREE.mergeGeometries(p.glow) : null });
  return p;
}
const prism = (w, h, d) => { const g = new THREE.BufferGeometry(); const [x, z] = [w / 2, d / 2]; const v = [[-x, 0, z], [-x, 0, -z], [-x, h, 0], [x, 0, -z], [x, 0, z], [x, h, 0]]; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap((i) => (i < 3 ? [v[1], v[0], v[2]][i] : [v[4], v[3], v[5]][i - 3])), 3)); g.setIndex([0, 1, 2, 3, 4, 5]); g.computeVertexNormals(); return g; };

/** Maison à colombages : soubassement de pierre, enduit, poutres, vitres, vrai toit de tuiles ou de chaume. Mêmes dimensions que dans le jeu. */
function house(p, w, d, { wall = '#e9dcc0', roof = '#a4452f', door = 0.2, h = 1.65, thatch = false, windows, sign = false, seed = 1 } = {}) {
  const r = (i) => hash(i, seed, 5) - 0.5, z = -d / 2, front = z + d / 2 - 0.12, W = w - 0.3, D = d - 0.25, beam = '#4b3420';
  p.as(L.galets, () => p.box('#a39a8c', 0, 0.13, z, W + 0.12, 0.3, D + 0.12, undefined, 0.2));
  p.as(L.enduit, () => { p.box(wall, 0, h / 2 + 0.05, z, W, h - 0.1, D, undefined, 0.02); });
  const rise = 0.4 + d * 0.17, over = 0.2, half = d / 2 + 0.16, ang = Math.atan2(rise, half), len = hypot(rise, half);
  p.as(L.enduit, () => p.put(prism(W, rise - 0.02, D), wall, [0, h - 0.02, z]));
  const log = (x, y, zz, a, b, c, rot) => p.box(new THREE.Color(beam).multiplyScalar(0.85 + hash(x, y, seed) * 0.4), x + r(x * 9) * 0.015, y, zz, a, b, c, rot, 0.18);
  p.as(L.bois, () => {
    for (const s of [-1, 1]) { log(s * (W / 2 - 0.04), h / 2 + 0.1, front, 0.13, h - 0.25, 0.1); log(s * (W / 2 - 0.2), h * 0.62, front - 0.005, 0.08, 0.62, 0.07, [0, 0, s * 0.55]); for (const q of [-0.42, 0, 0.42]) log(s * (W / 2 - 0.01), h / 2 + 0.1, z + q * D, 0.09, h - 0.25, 0.12); log(s * (W / 2), h - 0.08, z, 0.1, 0.13, D); log(s * (W / 2), h * 0.55, z, 0.08, 0.1, D); log(s * (W / 2 + 0.005), h + rise * 0.45, z, 0.08, rise * 0.8, 0.11); }
    log(0, h - 0.08, front + 0.01, W + 0.1, 0.13, 0.11); log(0, 0.32, front + 0.005, W, 0.1, 0.09);
    for (const x of range(Math.round(w / 0.95) - 1).map((i) => -W / 2 + ((i + 1) * W) / Math.round(w / 0.95))) if (abs(x - w * door) > 0.42) log(x, h / 2 + 0.1, front - 0.01, 0.09, h - 0.3, 0.08);
  });
  // porte : planches, ferrures, marche usée
  const x = w * door;
  p.as(L.bois, () => { for (const s of [-1, 1]) log(x + s * 0.3, 0.52, front + 0.05, 0.09, 1.02, 0.1); log(x, 1.04, front + 0.05, 0.74, 0.11, 0.11); for (const i of range(4)) p.box(new THREE.Color('#6b4527').multiplyScalar(0.8 + hash(i, seed, 8) * 0.5), x - 0.195 + i * 0.13, 0.51, front + 0.05 + r(i) * 0.012, 0.122, 0.94, 0.05, undefined, 0.2); });
  p.as(L.uni, () => { for (const y of [0.25, 0.78]) p.box('#26242a', x - 0.08, y, front + 0.085, 0.34, 0.04, 0.015); p.ring('#2a282c', x + 0.17, 0.5, front + 0.095, 0.035, 0.009); });
  p.as(L.roche, () => p.box('#a8a096', x, 0.03, front + 0.2, 0.72, 0.09, 0.32, [0, 0.03, 0], 0.35));
  for (const [i, q] of (windows ?? (w > 3 ? [-w * 0.32, -w * 0.06] : [door > 0 ? -w * 0.24 : w * 0.2])).entries()) {
    p.as(L.verre, () => p.box('#2b3038', q, 0.84, front + 0.012, 0.5, 0.5, 0.03));
    p.as(L.bois, () => { for (const s of [-1, 1]) { log(q + s * 0.27, 0.84, front + 0.05, 0.06, 0.6, 0.07); log(q, 0.84 + s * 0.27, front + 0.05, 0.6, 0.06, 0.08); } p.box('#cdbf9f', q, 0.84, front + 0.04, 0.03, 0.48, 0.03).box('#cdbf9f', q, 0.84, front + 0.04, 0.48, 0.03, 0.03); p.box('#7a5230', q, 0.49, front + 0.15, 0.62, 0.12, 0.17, undefined, 0.12); });
    if (!sign) for (const s of [-1, 1]) p.as(L.bois, () => { for (const j of [0, 1]) p.box(calm(roof === 'x' ? '#6f8a72' : '#54705f').multiplyScalar(0.8 + j * 0.25), q + s * (0.36 + j * 0.095), 0.84, front + 0.055, 0.09, 0.54, 0.035, undefined, 0.2); });
    p.as(L.feuillage, () => { for (const j of range(6)) p.ball('#4c6a28', q - 0.26 + j * 0.105, 0.57 + r(j + i * 9) * 0.03, front + 0.16 + r(j) * 0.05, 0.075, 0.06, 0.075); });
    p.as(L.uni, () => { for (const j of range(12)) p.ball(['#b8283a', '#d8527a', '#e8dcd0'][j % 3], q - 0.28 + j * 0.05, 0.6 + hash(j, i, 3) * 0.05, front + 0.15 + hash(j, i, 4) * 0.1, 0.026, 0.022, 0.026); });
  }
  // toit
  const slope = (s, t, up = 0) => [h + rise * t + up * cos(ang), z + s * (half * (1 - t) + up * sin(ang))];
  if (thatch) for (const s of [1, -1]) {
    const c = new THREE.BoxGeometry(w + 0.24, 0.24, len + 0.12, 40, 3, 14).toNonIndexed(); c.deleteAttribute('uv'); const g = THREE.mergeGeometries([c]); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const [a, b, q] = [P.getX(i), P.getY(i), P.getZ(i)]; const e = max(smooth(w / 2 - 0.12, w / 2 + 0.12, abs(a)), smooth(len / 2 - 0.12, len / 2 + 0.06, q)); P.setXYZ(i, a + vnoise(a * 9, q * 9, 3) * 0.02, b - (b > 0 ? e * 0.09 : 0) + vnoise(a * 5, q * 4, 6) * 0.03, q + (q > len / 2 - 0.05 ? vnoise(a * 14, b * 9, 7) * 0.05 : 0)); }
    // sommets recollés pour des ombres douces
    g.computeVertexNormals(); const [y, zz] = slope(s, 0.5, 0.08); p.as(L.chaume, () => p.put(g, roof, [0, y, zz], [1, 1, 1], [s * ang, s < 0 ? PI : 0, 0]), 2);
  } else {
    p.as(L.bois, () => { for (const s of [1, -1]) { const [y, zz] = slope(s, 0.5, -0.01); p.box('#4a3524', 0, y, zz, w + 0.02, 0.06, len, [s * ang, 0, 0], 0.1); } });
    const step = 0.155, cols = Math.ceil((w + 0.2) / step), rows = Math.ceil(len / 0.2), base = new THREE.Color(roof);
    p.as(L.tuile, () => { for (const s of [1, -1]) for (const j of range(rows)) for (const i of range(cols)) {
      const n = i * 31 + j * 7 + (s > 0 ? 0 : 500), t = (j + 0.42) / rows; const [y, zz] = slope(s, t, 0.035 + hash(n, seed, 1) * 0.012); const g = new THREE.CylinderGeometry(0.066, 0.086, 0.27, 6, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateX(0.07);
      const v = 0.62 + hash(n, seed, 2) * 0.62; const c = base.clone().multiplyScalar(v).lerp(new THREE.Color('#5c4a3a'), hash(n, seed, 4) * 0.45);
      p.put(g, c, [-(cols * step) / 2 + (i + 0.5) * step + (hash(n, seed, 6) - 0.5) * 0.012, y, zz], [1, 1, 1], [s * ang, s < 0 ? PI : 0, 0], false); } }, 2);
    for (const i of range(Math.ceil((w + 0.2) / 0.27))) p.as(L.tuile, () => p.put(new THREE.CylinderGeometry(0.11, 0.125, 0.32, 8, 1, true, -PI / 2, PI).rotateX(-PI / 2).rotateY(PI / 2), base.clone().multiplyScalar(0.6 + hash(i, seed, 9) * 0.45), [-(w + 0.2) / 2 + (i + 0.5) * 0.27, h + rise + 0.02, z], [1, 1, 1], [0, 0, 0]), 0);
  }
  if (thatch) p.as(L.chaume, () => { p.cyl(new THREE.Color(roof).multiplyScalar(0.72), 0, h + rise + 0.09, z, 0.13, 0.13, w + 0.26, [0, 0, PI / 2]); }, 2).as(L.bois, () => { for (const i of range(Math.round(w * 2.2))) for (const s of [-1, 1]) log(-w / 2 + (i + 0.5) / 2.2, h + rise + 0.1, z + s * 0.12, 0.035, 0.34, 0.035, [s * 0.75, 0, s * 0.35]); });
  const cx = -w * 0.3; p.as(L.galets, () => p.box('#9c9184', cx, h + rise * 0.8, z - 0.2, 0.34, 0.95, 0.34, undefined, 0.12).box('#857b70', cx, h + rise * 0.8 + 0.48, z - 0.2, 0.42, 0.09, 0.42, undefined, 0.3)); p.as(L.uni, () => p.cyl('#1a1614', cx, h + rise * 0.8 + 0.53, z - 0.2, 0.1, 0.1, 0.02));
}
const POPPY = ['#b8202a', '#e9e4da', '#e2b224', '#6f63b8', '#d889a6'];
const wood = (c) => () => [L.bois, new THREE.Color(c)];
const OWN = {
  house_elder: (p) => house(p, 4, 3, { roof: '#8f4a2e', seed: 2 }),
  house_red: (p) => house(p, 3, 2, { roof: '#8c3a26', seed: 3 }),
  house_blue: (p) => house(p, 3, 2, { roof: '#4a6484', wall: '#e4e0d4', door: -0.22, seed: 4 }),
  house_straw: (p) => house(p, 3, 2, { roof: '#957a42', wall: '#d9c59c', thatch: true, seed: 5 }),
  well: (p) => { p.as(L.galets, () => { p.cyl('#a29a90', 0, 0.3, -1, 0.62, 0.66, 0.62); for (const i of range(11)) { const a = (i / 11) * 2 * PI; p.box(new THREE.Color('#aaa195').multiplyScalar(0.8 + hash(i, 3) * 0.35), sin(a) * 0.6, 0.64, -1 + cos(a) * 0.6, 0.33, 0.12, 0.22, [0, a, 0], 0.35); } }).as(L.verre, () => p.cyl('#0d1c22', 0, 0.62, -1, 0.5, 0.5, 0.02)); p.as(L.bois, () => { for (const s of [-1, 1]) p.box('#5b402a', s * 0.6, 1, -1, 0.1, 1.15, 0.1); p.cyl('#76553a', 0, 1.12, -1, 0.05, 0.05, 1.2, [0, 0, PI / 2]).cyl('#7a5a3c', 0.05, 0.85, -1, 0.13, 0.1, 0.2); for (const s of [-1, 1]) for (const j of range(4)) for (const i of range(9)) p.box(new THREE.Color('#7d4a34').multiplyScalar(0.7 + hash(i + j * 9, s + 2) * 0.55), -0.72 + i * 0.18, 1.78 - j * 0.115 + (hash(i, j, 7) - 0.5) * 0.01, -1 + s * (0.1 + j * 0.15), 0.172, 0.03, 0.23, [s * 0.62, 0, 0], 0.3); }).as(L.chaume, () => p.cyl('#b8a070', 0.05, 1.0, -1, 0.014, 0.014, 0.24)); },
  fence: (p) => p.as(L.bois, () => { for (const [i, x] of [-0.36, 0, 0.36].entries()) p.box(new THREE.Color('#a08c70').multiplyScalar(0.85 + i * 0.12), x, 0.24 + i * 0.012, -0.5, 0.12, 0.5, 0.05, [0, 0, (i - 1) * 0.03], 0.2).cyl('#a08c70', x, 0.52 + i * 0.012, -0.5, 0.005, 0.06, 0.08, [0, PI / 4, 0]); p.box('#8d7a60', 0, 0.36, -0.535, 1.02, 0.07, 0.04, [0, 0, 0.012]).box('#94816a', 0, 0.17, -0.535, 1.02, 0.07, 0.04, [0, 0, -0.01]); }),
  stump: (p) => { p.as(L.ecorce, () => { p.cyl('#6a4e34', 0, 0.16, -0.5, 0.26, 0.34, 0.32); for (const i of range(5)) p.tube('#644a32', [[cos(i * 1.26) * 0.2, 0.16, -0.5 + sin(i * 1.26) * 0.2], [cos(i * 1.26) * 0.34, 0.05, -0.5 + sin(i * 1.26) * 0.34], [cos(i * 1.26) * 0.48, -0.03, -0.5 + sin(i * 1.26) * 0.46]], 0.08, 0.03); }, 1).as(L.bois, () => p.cyl('#b08a5c', 0, 0.325, -0.5, 0.235, 0.235, 0.03)); },
  log: (p) => { p.as(L.ecorce, () => p.cyl('#6a4e34', -0.05, 0.2, -0.5, 0.2, 0.23, 1.4, [0, 0, PI / 2]).cyl('#5e442e', -0.3, 0.42, -0.36, 0.045, 0.06, 0.3, [0.7, 0, 0.4]), 0).as(L.bois, () => p.cyl('#b08a5c', 0.652, 0.2, -0.5, 0.18, 0.18, 0.02, [0, 0, PI / 2]), 1).as(L.herbe, () => p.ball('#56682a', -0.25, 0.36, -0.52, 0.34, 0.08, 0.18)); },
  hay: (p) => { p.as(L.chaume, () => { p.cyl('#a88c4c', 0, 0.36, -0.5, 0.36, 0.36, 0.72, [0, 0, PI / 2]); }, 2).as(L.chaume, () => { for (const x of [-0.2, 0.2]) p.ring('#8a7040', x, 0.36, -0.5, 0.362, 0.012, [0, PI / 2, 0]); p.cyl('#b39a60', 0.365, 0.36, -0.5, 0.3, 0.3, 0.015, [0, 0, PI / 2]); }, 1); },
  beehive: (p) => { PROPS.beehive(p); },
  garden: (p) => { p.as(L.terre, () => { p.box('#4a3322', 0, 0.02, -1, 1.8, 0.12, 1.7, undefined, 0.4); for (const r of range(3)) p.cyl('#513826', 0, 0.05, -1.55 + r * 0.55, 0.13, 0.13, 1.7, [0, 0, PI / 2]); }); for (const r of range(3)) for (const i of range(4)) { const x = -0.63 + i * 0.42, z = -1.55 + r * 0.55; if (r === 1) { p.as(L.uni, () => p.cyl('#c8641e', x, 0.18, z, 0.05, 0.03, 0.08)); p.as(L.feuillage, () => { for (const k of range(7)) p.tube(k % 2 ? '#4c7a2c' : '#5d8a36', [[x, 0.2, z], [x + cos(k * 0.9) * 0.06, 0.34, z + sin(k * 0.9) * 0.06], [x + cos(k * 0.9) * 0.15, 0.36, z + sin(k * 0.9) * 0.13]], 0.012, 0.018); }); } else { p.as(L.uni, () => { p.ball('#8fae5e', x, 0.2, z, 0.085); for (const k of range(9)) { const a = k * 0.7 + i, o = k < 5 ? 1 : 0.65; const g = new THREE.SphereGeometry(1, 9, 5, 0, PI * 2, 0, PI * 0.42); p.put(g, k % 3 ? '#6d9444' : '#7ea552', [x + cos(a) * 0.09 * o, 0.12 + (1 - o) * 0.1, z + sin(a) * 0.09 * o], [0.11, 0.035, 0.09], [sin(a) * -0.75, -a, cos(a) * 0.75]); } }); } } },
  lantern: (p) => { p.as(L.bois, () => p.cyl('#4c3826', 0, 0.55, -0.5, 0.045, 0.065, 1.1)).as(L.uni, () => { p.cyl('#232228', 0, 1.09, -0.5, 0.1, 0.07, 0.03).cyl('#232228', 0, 1.38, -0.5, 0.02, 0.15, 0.12); for (const i of range(4)) p.cyl('#232228', cos(i * PI / 2 + 0.78) * 0.1, 1.21, -0.5 + sin(i * PI / 2 + 0.78) * 0.1, 0.009, 0.009, 0.24); }).ball('#ffd890', 0, 1.19, -0.5, 0.055, 0.075, 0.055, undefined, true).as(L.roche, () => p.cyl('#8a8278', 0, 0.03, -0.5, 0.13, 0.17, 0.12)); },
  windmill: (p) => { PROPS.windmill(p); },
};
const SHROOM = (c) => (c === '#e5394e' ? [L.uni, new THREE.Color('#9c1c16')] : c === '#f0a040' ? [L.uni, new THREE.Color('#a8622a')] : [L.uni, calm(c, 0.6, 0.93)]);
const PICK = { shrooms: SHROOM, windmill: (c) => (c === '#f4e8d0' ? [L.enduit, new THREE.Color('#ddd0b4')] : c === '#c9b8a0' ? [L.galets, new THREE.Color('#9c9184')] : c === '#d9564a' ? [L.chaume, new THREE.Color('#8a6a3c')] : null), beehive: (c) => (/^#(f0c04a|e0a830)$/.test(c) ? [L.chaume, new THREE.Color(c === '#f0c04a' ? '#c09a4c' : '#a8843c')] : null), laundry: (c) => (/8a5a34/.test(c) ? null : [L.uni, calm(c, 0.55, 0.9)]), flowerpots: (c) => (c === '#c8683a' ? [L.tuile, new THREE.Color('#a85a36')] : null), rowboat: (c) => (c === '#e8604a' ? [L.bois, new THREE.Color('#8c3a2a')] : c === '#f4ead6' ? [L.bois, new THREE.Color('#b0a080')] : null) };

// ------------------------------------------------------------------ rochers, feuillages, fleurs, brins
function boulder(seed, fine) {
  const g = new THREE.IcosahedronGeometry(1, fine ? 4 : 1); const P = g.attributes.position, v = new THREE.Vector3();
  const cut = range(9).map((i) => new THREE.Vector4(hash(i, seed, 1) * 2 - 1, hash(i, seed, 2) * 1.6 - 0.6, hash(i, seed, 3) * 2 - 1, 0.66 + hash(i, seed, 4) * 0.2)).map((q) => { const l = hypot(q.x, q.y, q.z); return new THREE.Vector4(q.x / l, q.y / l, q.z / l, q.w); });
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const c of cut) { const d = v.x * c.x + v.y * c.y + v.z * c.z - c.w; if (d > 0) v.addScaledVector(c, -d * 0.9); } const n = fbm(v.x * 2.2 + seed * 7 + v.y, v.z * 2.2 + v.y * 1.7, seed); v.multiplyScalar(1 + n * 0.14); P.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); const m = weld(g); return paint(m, '#77705f', L.roche, 1);
}
function weld(g) { const P = g.attributes.position, at = new Map(), idx = [], p = []; const src = g.index ? Array.from(g.index.array) : range(P.count); for (const i of src) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; if (!at.has(k)) { at.set(k, p.length / 3); p.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(at.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(idx); o.computeVertexNormals(); return o; }
function paint(g, color, layer, grain = 1) { const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3), m = new Float32Array(n * 2); for (let i = 0; i < n; i++) (a.set([c.r, c.g, c.b], i * 3), m.set([layer, grain], i * 2)); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('mat', new THREE.BufferAttribute(m, 2)); return g; }
/** Une boule de feuillage : des bouquets de feuilles orientés vers l'extérieur, plus sombres au cœur et dessous. */
function foliage(n, seed) {
  const p = [], no = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(), f = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), t = i * 2.39996; const R = 0.62 + hash(i, seed, 1) * 0.36; v.set(cos(t) * r, y, sin(t) * r);
    f.copy(v).add(a.set(hash(i, seed, 2) - 0.5, hash(i, seed, 3) - 0.3, hash(i, seed, 4) - 0.5).multiplyScalar(1.1)).normalize(); a.set(-f.z, 0, f.x).normalize(); if (!isFinite(a.x) || a.length() < 0.5) a.set(1, 0, 0); b.crossVectors(f, a); const s = 0.42 + hash(i, seed, 5) * 0.16, rot = hash(i, seed, 6) * 6.28, qx = (i % 2) * 0.5, qy = ((i >> 1) % 2) * 0.5, k = p.length / 3;
    for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [c, d] = [u * cos(rot) - w * sin(rot), u * sin(rot) + w * cos(rot)]; q.copy(v).multiplyScalar(R).addScaledVector(a, c * s).addScaledVector(b, d * s); p.push(q.x, q.y, q.z); const l = min(1, q.length()); q.y += 0.25; q.normalize(); no.push(q.x, q.y, q.z); uv.push(qx + (u + 1) * 0.25, qy + (w + 1) * 0.25); const g = (0.34 + 0.66 * smooth(-0.9, 0.9, p[p.length - 2])) * (0.55 + 0.5 * l); col.push(g, g, g); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function tuft(n, fat = 1) {
  const p = [], no = [], idx = [];
  for (let i = 0; i < n; i++) { const a = hash(i, 1) * 6.28, d = Math.sqrt(hash(i, 2)) * 0.15, t = hash(i, 3) * 6.28, H = 0.55 + hash(i, 4) * 0.45, le = 0.25 + hash(i, 5) * 0.55, w = (0.011 + hash(i, 6) * 0.007) * fat; const x = cos(a) * d, z = sin(a) * d, dx = cos(t), dz = sin(t), k = p.length / 3;
    for (const [y, W] of [[0, 1], [0.55, 0.8], [1, 0]]) for (const s of W ? [-1, 1] : [0]) { const o = le * y * y * 0.16; p.push(x + dx * o - dz * w * W * s, y * H, z + dz * o + dx * w * W * s); no.push(-dx * 0.6 - dz * s * 0.5, 0.5, -dz * 0.6 + dx * s * 0.5); }
    idx.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setIndex(idx); return g;
}
function flower(color, kind) {
  const p = shop(); p.as(L.uni, () => {
    p.lite = true; p.cyl('#4e7030', 0, 0.45, 0, 0.012, 0.016, 0.9);
    const n = kind === 3 ? 5 : kind === 0 ? 4 : 8; for (const i of range(n)) { const a = (i / n) * 2 * PI, wide = kind === 0 ? 0.24 : kind === 3 ? 0.15 : 0.1, len = kind === 0 ? 0.22 : 0.2; const g = new THREE.PlaneGeometry(1, 1, 1, 2); const P = g.attributes.position; for (let j = 0; j < P.count; j++) { const v = P.getY(j) + 0.5, u = P.getX(j); P.setXYZ(j, u * wide * (v === 0 ? 0.5 : v === 1 ? 0.65 : 1.15), (kind === 0 ? 0.09 : 0.03) * v * v, v * len); } g.computeVertexNormals(); p.put(g, new THREE.Color(color).multiplyScalar(0.88 + (i % 3) * 0.1), [0, 0.9, 0], [1, 1, 1], [0, a, 0]); }
    p.ball(kind === 0 ? '#1c1418' : '#d8a020', 0, 0.915, 0, 0.065, 0.045, 0.065);
  }); return p.geos().solid;
}

// ------------------------------------------------------------------ tout le village
/**
 * Fabrique le village petit à petit : chaque `yield` rend la main au jeu (voir View3D). Valeur finale :
 * { root, sync(data), lighten(), dispose() }.
 */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name); const crown = (x, y) => set.hasCrown(data[y * W + x]);
  const root = new THREE.Group(); const env = skyEnv(view.gl); const top = view.decor.top; yield;
  const mats = { solid: matter(), soil: soil(), blades: blades(), leaves: leaves(), pond: pond(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) }; for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env;
  const add = (geo, mat, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  const V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), C = new THREE.Color();
  /** Pose n copies, par blocs de terrain : seuls les blocs visibles sont dessinés. */
  const tagged = {}; // case → ses feuilles, pour un buisson coupé
  const many = function* (geo, mat, list, { cast = true, cell = 9 } = {}) { const by = {}, made = []; for (const o of list) (by[`${floor(o[0] / cell)},${floor(o[2] / cell)}`] ??= []).push(o); for (const l of Object.values(by)) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, tint, tag], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); m.setColorAt(i, tint ?? C.set('#fff')); if (tag) (tagged[tag] ??= []).push([m, i, M.clone()]); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); made.push(m); yield; } return made; };

  // carte des zones : chemin, eau, potager, hauteur (coins sombres)
  const K = 8, w = W * K, h = H * K, ch = [0, 1, 2, 3].map(() => new Float32Array(w * h)); const shoe = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) shoe[i] = min(1.7, top[i]); for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], /^(house|windmill)/.test(o.kind) ? 1.5 : 0.55);
  const wet = (n) => /^(water|bridge_broken|bridge)$/.test(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = floor(x / K), b = floor(y / K), n = name(a, b), i = y * w + x; ch[0][i] = /^path/.test(n) || n === 'cave_mouth' ? 1 : 0; ch[1][i] = wet(n) ? 1 : 0; ch[3][i] = shoe[b * W + a]; }
  for (const o of world.decor) if (o.kind === 'garden') for (let y = floor((o.y + 0.1) * K); y < (o.y + o.h) * K; y++) for (let x = o.x * K; x < (o.x + o.w) * K; x++) ch[2][y * w + x] = 1;
  const blur = (s, r) => { for (let q = 0; q < 2; q++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = s.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let k = -r; k <= r; k++) t += o[min(h - 1, max(0, y + k * dy)) * w + min(w - 1, max(0, x + k * dx))]; s[y * w + x] = t / (2 * r + 1); } } };
  blur(ch[0], 2); blur(ch[1], 3); blur(ch[2], 1); blur(ch[3], 4);
  const px = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) for (let k = 0; k < 4; k++) px[i * 4 + k] = min(255, ch[k][i] * (k === 3 ? 85 : 255)); const mask = new THREE.DataTexture(px, w, h); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true; G.tMask.value = mask; G.gSize.value.set(W, H);
  const at = (k, x, z) => { const u = max(0, min(w - 1.001, x * K - 0.5)), v = max(0, min(h - 1.001, z * K - 0.5)), X = floor(u), Y = floor(v), a = u - X, b = v - Y, s = ch[k], i = Y * w + X; return (s[i] * (1 - a) + s[i + 1] * a) * (1 - b) + (s[i + w] * (1 - a) + s[i + w + 1] * a) * b; };
  const level = (x, z) => -0.55 * smooth(0.3, 0.85, at(1, x, z) + vnoise(x * 2.3, z * 2.3, 5) * 0.07) - 0.028 * smooth(0.35, 0.7, at(0, x, z)) + fbm(x * 0.8, z * 0.8, 8) * 0.02;

  yield;
  // terrain
  { const e = 7, q = mobile ? 3 : 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = new Float32Array((nx + 1) * (nz + 1) * 3), idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.set([x, level(x, z), z], (j * (nx + 1) + i) * 3); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mats.soil, { cast: false }); }
  yield;
  // eau
  { const cells = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n ||= wet(name(x + a, y + b)); if (n && name(x, y) !== 'cave_mouth') cells.push([x, y]); } const p = [], idx = []; cells.forEach(([x, y], i) => { p.push(x, -0.1, y, x + 1, -0.1, y, x + 1, -0.1, y + 1, x, -0.1, y + 1); idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mats.pond, { cast: false }); }

  // maisons, objets
  const kinds = {}; for (const o of world.decor) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  const SKIP = /^(flowers|flowers_blue|tuft|pebbles|moss_rock|apple_tree)$/;
  for (const [kind, list] of Object.entries(kinds)) { if (SKIP.test(kind)) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); (OWN[kind] ?? PROPS[kind])(p); yield; const { solid, glow } = p.geos(); if (solid) yield* many(solid, mats.solid, list.map(place), { cell: 10 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false, cell: 14 }); }
  { let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (/^(awning|roof_eave|shopfront|shop_entrance)$/.test(name(x, y))) (x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y0 = min(y0, y)), (y1 = max(y1, y)); let q = x0; while (name(q, y1) !== 'shop_entrance') q++;
    const p = shop(), ww = x1 - x0, cx = (x0 + x1) / 2; house(p, ww, 2.85, { roof: '#8f733e', wall: '#e2d2ae', thatch: true, door: (q + 0.5 - cx) / ww, windows: [x0 + 0.62 - cx, x0 + 1.4 - cx, x1 - 0.6 - cx].filter((v) => abs(v - (q + 0.5 - cx)) > 0.6), sign: true, seed: 7 }); p.as(L.bois, () => { p.box('#3e2c1c', q + 0.5 - cx, 1.42, 0.02, 0.9, 0.3, 0.06, undefined, 0.2); }).as(L.uni, () => { p.ball('#c89a3a', q + 0.5 - cx, 1.42, 0.06, 0.1, 0.1, 0.03).ball('#b03a30', q + 0.26 - cx, 1.42, 0.06, 0.07, 0.08, 0.03).ball('#54708a', q + 0.74 - cx, 1.42, 0.06, 0.07, 0.08, 0.03); }); yield* many(p.geos().solid, mats.solid, [[cx, 0, y1 + 0.82, 1, 1, 1]]); }

  yield;
  // falaise : un vrai relief creusé, avec l'entrée de la grotte étayée
  { const cl = (x, y) => (name(x, y) === 'cliff' ? top[y * W + x] : 0); let x0 = 99, y0 = 99, x1 = 0, y1 = 0, mouth = null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (name(x, y) === 'cliff') (x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y0 = min(y0, y)), (y1 = max(y1, y + 1)); if (name(x, y) === 'cave_mouth') mouth = [x, y]; }
    const q = mobile ? 9 : 12, nx = (x1 - x0 + 1) * q, nz = (y1 - y0 + 1) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 - 0.5 + i / q, z = y0 - 0.5 + j / q; const near = mouth ? smooth(0.55, 1.6, hypot((x - mouth[0] - 0.5) * 1.0, max(0, abs(z - mouth[1] - 0.3) - 0.2))) : 1; const a = x + fbm(x * 1.7, z * 1.7, 11) * 0.42 * near, b = z + fbm(x * 1.7, z * 1.7, 15) * 0.36 * near - 0.05; let hh = cl(floor(a), floor(b)); if (hh > 0) { const s = 0.22; hh = (hh * 2 + [[s, 0], [-s, 0], [0, s], [0, -s]].reduce((t, [u, v]) => t + (cl(floor(a + u), floor(b + v)) || hh * 0.72), 0)) / 6; hh = max(0.12, hh * 1.06 + (0.5 - abs(vnoise(x * 1.9, z * 1.9, 21))) * 0.34 * min(1, hh) - 0.1 + fbm(x * 4, z * 4, 25) * 0.12); } else hh = -0.35; p.push(x + vnoise(x * 6, z * 6, 31) * 0.03, hh, z + vnoise(x * 6, z * 6, 33) * 0.03); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); add(paint(g, '#7a7263', L.roche), mats.solid);
    yield;
    if (mouth) { const [mx, my] = mouth, k = shop(); k.as(L.uni, () => k.box('#050405', mx + 0.5, 0.5, my + 0.2, 0.86, 1.02, 0.3)).as(L.bois, () => { for (const s of [-1, 1]) k.box('#5a4029', mx + 0.5 + s * 0.42, 0.52, my + 0.36, 0.14, 1.08, 0.16, [0, 0, -s * 0.04], 0.2); k.box('#64482f', mx + 0.5, 1.1, my + 0.37, 1.16, 0.17, 0.2, [0, 0, 0.02], 0.2); }).as(L.roche, () => { for (const [x, z, r] of [[-0.12, 0.35, 0.16], [1.12, 0.5, 0.13]]) k.ball('#7a7263', mx + x, r * 0.4, my + z, r * 1.2, r, r); }); add(k.geos().solid, mats.solid); } }
  // pont : cassé, puis réparé
  let span = null;
  const bridge = () => {
    if (span) { root.remove(span); span.geometry.dispose(); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (/^bridge/.test(name(x, y))) {
      const broken = name(x, y) === 'bridge_broken', k = shop();
      const planks = broken ? [[0.04, 0, 0.94], [0.2, 0.04, 0.9], [0.4, -0.22, 0.5], [0.96, 0, 0.94], [0.8, -0.05, 0.8]] : range(7).map((i) => [0.04 + i * 0.155, (i % 3 - 1) * 0.015, 0.94]);
      k.as(L.bois, () => {
        for (const s of [-1, 1]) { for (const [z, d] of broken ? [[0.15, 0.5], [0.88, 0.3]] : [[0.5, 1.1]]) k.box('#5a4029', x + 0.5 + s * 0.4, 0, y + z, 0.1, 0.1, d, undefined, 0.2); for (const z of [0, 1]) k.cyl('#4e3824', x + 0.5 + s * 0.46, 0.12, y + z, 0.05, 0.06, 0.6); }
        for (const [z, r, l] of planks) k.box(new THREE.Color('#8a6a48').multiplyScalar(0.8 + z * 0.3), x + 0.5 - (0.94 - l) / 2, 0.05, y + z, l, 0.045, 0.14, [0, r, broken ? r * 0.4 : 0], 0.2);
      });
      span = add(k.geos().solid, mats.solid);
    }
  };
  bridge(); yield;

  // rochers et cailloux
  const rocks = [1, 2, 3, 1, 2, 3].map((q, i) => boulder(q, i > 2)), rl = [[], [], [], [], [], []]; const rock = (x, z, r, i = 0, flat = 0.75) => rl[floor(hash(x, z, 3) * 3) + (r > 0.15 ? 3 : 0)].push([x, level(x, z) + r * 0.25, z, r, r * flat, r * 0.9, hash(x, z, 4) * 6.28, 0, 0, new THREE.Color().setScalar(0.82 + hash(x, z, 6) * 0.35)]);
  for (const o of kinds.moss_rock ?? []) { const [x, , z] = place(o); rock(x - 0.02, z - 0.5, 0.42, 0, 0.9); rock(x + 0.33, z - 0.28, 0.18); rock(x - 0.32, z - 0.25, 0.12); }
  for (const o of kinds.pebbles ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.11], [0.12, -0.55, 0.14], [0.2, -0.32, 0.08], [-0.02, -0.25, 0.05]]) rock(x + a, z + b, r); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const k of range(5)) { const a = x + hash(x * 5 + k, y, 41), b = y + hash(x, y * 5 + k, 42), m = at(1, a, b), pm = at(0, a, b); if (m > 0.3 && m < 0.52 && hash(a, b, 43) > 0.35) rock(a, b, 0.05 + hash(a, b, 44) ** 3 * 0.2); else if (pm > 0.25 && pm < 0.5 && hash(a, b, 45) > 0.75) rock(a, b, 0.03 + hash(a, b, 46) * 0.05); }
  for (const [i, l] of rl.entries()) yield* many(rocks[i], mats.solid, l);

  // arbres, buissons
  const n = mobile ? 54 : 78, balls = [foliage(n, 1), foliage(n, 2), foliage(n, 3)], bl = [[], [], []], trunks = [], apples = [], hearts = []; const heart = paint(weld(new THREE.IcosahedronGeometry(1, 1)), '#1c2a0e', L.feuillage);
  const green = (x, z, k) => new THREE.Color().setHSL(0.235 + hash(x, z, 51) * 0.05, 0.12, 0.62 + hash(x, z, 52) * 0.2, THREE.SRGBColorSpace).multiplyScalar(1.38 * k); const leaf = (x, y, z, rx, ry, k = 1, tint, tag) => { const i = floor(hash(x, z, 53) * 3); bl[i].push([x, y, z, rx * 1.06, ry * 1.06, rx * 1.06, hash(x, z, 54) * 6.28, 0, 0, tint ?? green(x, z, k), tag]); hearts.push([x, y, z, rx * 0.66, ry * 0.66, rx * 0.66, 0, 0, 0, undefined, tag]); };
  const open = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const d = set.def(data[y * W + x]); return !d.solid || !!d.props.cuttable; };
  const tree = (x, y, v, far) => { const r = hash(x, y, 61), cx = x + 0.5 + (hash(x, y, 62) - 0.5) * 0.12, cz = y + 0.55 + (hash(x, y, 63) - 0.5) * 0.1, k = 0.92 + r * 0.25, t = green(x, y, 1); trunks.push([cx, 0, cz, 1, v, 1, r * 6.28]); leaf(cx, 1.12 * k * v, cz, 0.6 * k, 0.55 * k * v, 1, t); leaf(cx + 0.2, 1.55 * k * v, cz - 0.08, 0.44 * k, 0.42 * k * v, 1, t); leaf(cx - 0.24, 1.42 * k * v, cz + 0.12, 0.4 * k, 0.36 * k * v, 1, t); if (!far && !mobile) leaf(cx + 0.27, 0.98 * k * v, cz + 0.2, 0.34 * k, 0.3 * k * v, 1, t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (crown(x, y)) tree(x, y, open(x, y - 1) ? 0.62 : 1); else if (name(x, y) === 'bush') { const t = green(x, y, 1.05), tag = y * W + x || W * H; leaf(x + 0.5, 0.27, y + 0.5, 0.46, 0.38, 1, t, tag); leaf(x + 0.3, 0.2, y + 0.68, 0.3, 0.26, 1, t, tag); } }
  for (let y = -4; y < H + 3; y++) for (let x = -4; x < W + 4; x++) if ((x < 0 || y < 0 || x >= W || y >= H) && !(x < 0 && abs(y - 6) < 2) && hash(x, y, 66) > 0.12) tree(x + (hash(x, y, 67) - 0.5) * 0.5, y + (hash(x, y, 68) - 0.5) * 0.4, y >= H ? 0.8 : 1.05, true);
  const apple = (p) => p.as(L.ecorce, () => { p.tube('#6a4e36', [[0, -0.05, 0], [0.03, 0.4, 0], [-0.02, 0.75, 0.02], [0.02, 1.1, 0]], 0.13, 0.05); p.tube('#6a4e36', [[0, 0.6, 0], [0.18, 0.85, 0.04], [0.3, 1.1, 0.02]], 0.055, 0.025); p.tube('#6a4e36', [[0, 0.55, 0], [-0.17, 0.8, 0.02], [-0.3, 1.02, 0.05]], 0.05, 0.025); for (const i of range(5)) p.tube('#644a32', [[cos(i * 1.26) * 0.07, 0.16, sin(i * 1.26) * 0.07], [cos(i * 1.26) * 0.16, 0.03, sin(i * 1.26) * 0.16], [cos(i * 1.26) * 0.28, -0.05, sin(i * 1.26) * 0.28]], 0.06, 0.02); }, 1); const tp = shop(); tp.lite = true; apple(tp);
  for (const o of kinds.apple_tree ?? []) { const [x, , z] = place(o), t = green(x, z, 1.05); trunks.push([x, 0, z - 0.5, 1.15, 1, 1.15, hash(x, z) * 6.28]); for (const [a, b, c, r, q] of [[0, 1.3, -0.5, 0.58, 0.48], [-0.32, 1.15, -0.35, 0.38, 0.33], [0.36, 1.2, -0.45, 0.37, 0.33], [0.05, 1.62, -0.45, 0.38, 0.28]]) leaf(x + a, b, z + c, r, q, 1, t); for (const [a, b, c] of [[-0.36, 1.12, 0.06], [0.05, 1.3, 0.12], [0.42, 1.18, -0.04], [-0.12, 1.66, -0.06], [0.28, 1.58, -0.08], [-0.55, 1.28, -0.1], [0.18, 1.04, 0.08]]) apples.push([x + a, b, z + c, 0.062, 0.058, 0.062, a * 9]); }
  yield* many(tp.geos().solid, mats.solid, trunks.filter((t) => t[3] > 1)); { const p = shop(); p.lite = true; p.as(L.ecorce, () => p.cyl('#6a4e36', 0, 0.5, 0, 0.07, 0.13, 1.1).cyl('#644a32', 0, 0.03, 0, 0.12, 0.24, 0.18), 1); yield* many(p.geos().solid, mats.solid, trunks.filter((t) => t[3] === 1)); } for (const [i, g] of balls.entries()) yield* many(g, mats.leaves, bl[i]); yield* many(heart, mats.solid, hearts, { cast: false });
  { const p = shop(); p.as(L.uni, () => { p.ball('#a8231c', 0, 0, 0, 1).cyl('#4a3420', 0, 1.1, 0, 0.06, 0.08, 0.5); }); yield* many(p.geos().solid, mats.solid, apples); }

  // fleurs : aux mêmes endroits que dans le jeu
  const fl = POPPY.map(() => []); const bloom = (x, z, i, s) => { if (at(1, x, z) > 0.25 || at(0, x, z) > 0.42) return; fl[i].push([x, level(x, z), z, s, s * (0.8 + hash(x, z, 71) * 0.4), s, hash(x, z, 72) * 6.28, 0.25 + (hash(x, z, 73) - 0.5) * 0.4, (hash(x, z, 74) - 0.5) * 0.4, new THREE.Color().setScalar(0.9 + hash(x, z, 75) * 0.2)]); };
  for (const [k, pal] of [['flowers', [4, 1, 2, 0]], ['flowers_blue', [3, 3, 1]]]) for (const o of kinds[k] ?? []) { const [x, , z] = place(o); for (const i of range(9)) bloom(x + sin(i * 2.4) * (0.1 + i * 0.045), z - 0.5 + cos(i * 2.4) * (0.08 + i * 0.045), pal[floor(hash(o.x, o.y, i < 6 ? 1 : i) * pal.length)], 0.3 + hash(i, o.x, 76) * 0.1); }
  for (const i of range(260)) { const x = 1 + hash(i, 1, 77) * (W - 2), z = 1 + hash(i, 2, 78) * (H - 2); if (top[floor(z) * W + floor(x)] < 0.1) bloom(x, z, [1, 2, 2][i % 3], 0.2 + hash(i, 3) * 0.06); }
  for (const [i, l] of fl.entries()) yield* many(flower(POPPY[i], i), mats.solid, l, { cast: false });

  // herbe : des touffes de vrais brins, plus hautes là où le jeu dessine une touffe
  const lawn = [], per = mobile ? 30 : 50; for (let y = -2; y < H + 2; y++, yield) for (let x = -2; x < W + 2; x++) { const c = x < 0 || y < 0 || x >= W || y >= H; if (!c && /^(cliff|awning|roof_eave|shopfront|shop_entrance|cave_mouth|bridge.*)$/.test(name(x, y))) continue; const N = c || crown(x, y) ? per >> 2 : per; for (const k of range(N)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82); const p = at(0, a, b) + vnoise(a * 5, b * 5, 83) * 0.09; if (p > 0.47 || at(1, a, b) > 0.36 || at(2, a, b) > 0.3) continue; const s = (0.1 + hash(a, b, 84) * 0.06 + max(0, fbm(a * 0.7, b * 0.7, 85)) * 0.12) * (1 - smooth(0.15, 0.5, p) * 0.55); lawn.push([a, level(a, b) - 0.01, b, 0.95, s, 0.95, hash(a, b, 86) * 6.28, 0, 0, new THREE.Color().setRGB(0.88 + hash(a, b, 87) * 0.26, 0.9 + hash(a, b, 88) * 0.2, 0.85)]); } }
  const lone = []; for (const o of kinds.tuft ?? []) { const [x, , z] = place(o); for (const k of range(5)) lone.push([x + (hash(k, o.x) - 0.5) * 0.3, 0, z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, 0.9, 0.3 + hash(k, o.x + o.y) * 0.12, 0.9, k, 0, 0, new THREE.Color(1.05, 1.0, 0.8)]); }
  // roseaux au bord de l'étang
  for (let y = 0; y < 6; y++) for (let x = 24; x < 40; x++) for (const k of range(6)) { const a = x + hash(x * 3 + k, y, 91), b = y + hash(x, y * 3 + k, 92), m = at(1, a, b); if (m > 0.34 && m < 0.6 && vnoise(a * 0.9, b * 0.9, 93) > 0.05) lone.push([a, -0.12, b, 1, 0.45 + hash(a, b, 94) * 0.3, 1, k, 0, 0, new THREE.Color(0.95, 1.0, 0.9)]); }
  lawn.sort((a, b) => a[6] - b[6]); yield; // au hasard : alléger en retire un peu partout
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, lawn, { cast: false, cell: 6 }); yield* many(tuft(11), mats.blades, lone, { cast: false });

  const stamp = data.slice(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Suit la carte : buisson coupé ou repoussé, pont réparé. Renvoie false si le village est à refaire. */
  const sync = (now) => {
    for (let i = 0; i < now.length; i++) {
      if (now[i] === stamp[i]) continue;
      const was = set.def(stamp[i]).name, is = set.def(now[i]).name; stamp[i] = now[i]; data = now;
      if (/^bridge/.test(is)) bridge();
      else if (tagged[i] && (is === 'bush' || was === 'bush')) for (const [m, k, at0] of tagged[i]) { m.setMatrixAt(k, is === 'bush' ? at0 : none); m.instanceMatrix.needsUpdate = true; }
      else if (is === 'bush') return false;
    }
    return true;
  };
  /** Appareil qui peine : moitié moins de brins d'herbe. */
  const lighten = () => { for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = (time, look, far, sun) => { G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
