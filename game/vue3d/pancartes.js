// Les pancartes de toit en 3D : planches, dessin et lettres en vrai relief (noms et places : game/data/pancartes.js).
// Décor réaliste : dans la matière des maisons (`hang`, appelé par le décor du lieu). Décor simple : `simpleSigns`.
import * as THREE from './three.js';
import { Kit } from './kit.js';
import { lit } from './light.js';
import { ICONS } from '../art/pancartes.js';
import { ROOF_SIGNS } from '../data/pancartes.js';
import { LETTRES } from './lettres.js';

const { atan2, cos, sin, PI } = Math;
const upto = (n) => Array.from({ length: n }, (_, i) => i);
const hash = (x, y, s = 0) => { const v = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

// Où poser le milieu d'une pancarte : hauteur, profondeur (depuis le bas de la façade), pente du toit, épaisseur dessous.
// Mesures reprises de `house` et `igloo` (atelier.js), du beffroi (aurore.js) et de `buildDecor` (decor.js).
const pitched = (h, front, rise, half, t, lift) => ({ y: h + rise * t, z: front - half * t, tilt: atan2(rise, half), lift });
const dome = (() => { const a = 0.87, ry = 1.8, rz = 1.6; return { y: ry * sin(a), z: -1.5 + rz * cos(a), tilt: atan2(cos(a) / rz, sin(a) / ry), lift: 0.17 }; })(); // tilt : pente de la surface à cet endroit
const REALIST = { tuile: pitched(1.65, 0.16, 0.8845, 1.585, 0.47, 0.16), chaume: pitched(1.65, 0.16, 0.8845, 1.585, 0.47, 0.26), beffroi: pitched(3.43, 0, 2, 2.1, 0.27, 0.16), igloo: dome };
const SIMPLE = { tuile: pitched(1.15 - 0.22, -0.03, 1.545, 1.545, 0.5, 0.1), chaume: pitched(1.15 - 0.22, -0.03, 1.545, 1.545, 0.5, 0.1), beffroi: { y: 2.6, z: -1, tilt: 0.5, lift: 0.3 }, igloo: dome };

/** Fait passer les dessins ci-dessus pour des morceaux de bois découpés, posés les uns sur les autres. */
class Carver {
  constructor() { this.parts = []; this.p = new THREE.Shape(); this.lineWidth = 1; }
  add(shape) { this.parts.push([this.fillStyle, shape]); }
  beginPath() { this.p = new THREE.Shape(); this.pen = null; }
  moveTo(x, y) { this.p = new THREE.Shape(); this.p.moveTo(x, y); this.pen = [x, y]; }
  lineTo(x, y) { if (!this.pen) return this.moveTo(x, y); this.p.lineTo(x, y); this.last = [...this.pen, x, y]; this.pen = [x, y]; }
  quadraticCurveTo(...a) { this.p.quadraticCurveTo(...a); } bezierCurveTo(...a) { this.p.bezierCurveTo(...a); }
  arc(x, y, r) { this.p.absarc(x, y, r, 0, Math.PI * 2, false); } ellipse(x, y, a, b) { this.p.absellipse(x, y, a, b, 0, Math.PI * 2, false, 0); }
  roundRect(x, y, w, h) { this._rect(x, y, w, h); } fillRect(x, y, w, h) { this._rect(x, y, w, h); this.fill(); }
  _rect(x, y, w, h) { const s = (this.p = new THREE.Shape()); s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + h); s.lineTo(x, y + h); }
  fill() { this.add(this.p); }
  stroke() { const [a, b, c, d] = this.last, l = Math.hypot(c - a, d - b) || 1, u = (-(d - b) / l) * this.lineWidth / 2, v = ((c - a) / l) * this.lineWidth / 2, s = new THREE.Shape(); s.moveTo(a + u, b + v); s.lineTo(c + u, d + v); s.lineTo(c - u, d - v); s.lineTo(a - u, b - v); this.parts.push([this.strokeStyle, s]); }
}
const solid = (shape, depth, bevel, steps = 5) => { const g = new THREE.ExtrudeGeometry(shape, { depth, curveSegments: steps, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 1 }); g.clearGroups(); return g; };
const widthOf = (name) => [...name].reduce((s, c) => s + LETTRES[c][0], 0);

/** Une pancarte de toit, à plat dans son repère : x vers la droite, y vers le haut du toit, z vers l'extérieur. */
export function* board(p, s, i, L = {}) {
  const T = Math.min(0.66, (s.w - 0.42) / (widthOf(s.name) + 1.05)), pic = T * 0.94, w = widthOf(s.name) * T + pic + T * 0.13 + 0.36, h = 0.86, r = (k, q = 0) => hash(k, i + 3, q) - 0.5;
  // deux traverses, puis trois planches jamais tout à fait pareilles
  p.as(L.bois, () => { for (const v of [-1, 1]) p.box('#3d2a1b', v * (w / 2 - 0.3), 0, -0.05, 0.13, h + 0.2, 0.1, undefined, 0.2); }, 1);
  p.as(L.bois, () => { for (const j of upto(3)) p.box(new THREE.Color('#4f3420').multiplyScalar(0.86 + hash(j, i, 2) * 0.3), r(j) * 0.05, (j - 1) * (h / 3), 0.035 + r(j, 1) * 0.012, w + r(j, 4) * 0.12, h / 3 - 0.018, 0.09, [0, 0, r(j, 5) * 0.012], 0.18); }, 0);
  p.as(L.uni, () => { for (const v of [-1, 1]) for (const j of upto(3)) p.ball('#26232a', v * (w / 2 - 0.11), (j - 1) * (h / 3) + 0.02, 0.085, 0.026, 0.026, 0.018); });
  yield;
  // le dessin, puis les lettres, en bois peint
  const c = new Carver(); ICONS[s.icon](c); const x0 = -w / 2 + 0.17, k = pic / 100;
  c.parts.forEach(([col, shape], n) => p.as(L.bois, () => { const g = solid(shape, 3, 0, p.lite ? 4 : 6); g.applyMatrix4(new THREE.Matrix4().makeScale(k, -k, k)); // image vers le bas : on retourne
    const ix = g.index ? g.index.array : null, P = g.attributes.position; if (ix) for (let q = 0; q < ix.length; q += 3) [ix[q], ix[q + 1]] = [ix[q + 1], ix[q]]; else for (let q = 0; q < P.count; q += 3) for (const e of [0, 1, 2]) { const a = P.array[q * 3 + e]; P.array[q * 3 + e] = P.array[q * 3 + 3 + e]; P.array[q * 3 + 3 + e] = a; }
    g.computeVertexNormals(); p.put(g, new THREE.Color(col).multiplyScalar(0.9), [x0, pic / 2, 0.085 + Math.min(n, 5) * 0.012]); }, 0));
  yield; let x = x0 + pic + T * 0.13; for (const [q, ch] of [...s.name].entries()) { const [adv, ops] = LETTRES[ch], path = new THREE.ShapePath();
    for (const [o, ...a] of ops) o === 'M' ? path.moveTo(...a) : o === 'L' ? path.lineTo(...a) : o === 'Q' ? path.quadraticCurveTo(...a) : path.bezierCurveTo(...a);
    p.as(L.bois, () => { for (const shape of path.toShapes()) p.put(solid(shape, 0.05, p.lite ? 0 : 0.012, p.lite ? 2 : 3), new THREE.Color('#f3dfae').multiplyScalar(0.94 + hash(q, i, 6) * 0.12), [x, -0.235 * T / 0.66 + r(q, 7) * 0.012, 0.075], [T, T, 1]); }, 0); x += adv * T; yield; }
  // ce qui la tient : crochets de fer sur les tuiles, cordes sur le chaume, neige sur l'igloo
  if (s.on === 'chaume') p.as(L.chaume, () => { for (const v of [-1, 1]) { const a = v * (w / 2 - 0.3); for (const e of [-0.035, 0.035]) p.tube('#c2a468', [[a + e, h / 2 - 0.12, 0.1], [a + e, h / 2 + 0.06, 0.09], [a + e * 0.6, h / 2 + 0.3, -0.02], [a + e * 0.3, h / 2 + 0.52, -0.05]], 0.02, 0.016); } }, 1);
  else if (s.on !== 'igloo') p.as(L.uni, () => { for (const v of [-1, 1]) { const a = v * (w / 2 - 0.3); p.box('#2a272d', a, h / 2 + 0.16, -0.03, 0.055, 0.36, 0.025, undefined, 0.2).box('#2a272d', a, h / 2 - 0.03, 0.09, 0.055, 0.12, 0.025, undefined, 0.2).box('#2a272d', a, -h / 2 - 0.02, 0.03, 0.055, 0.06, 0.16, undefined, 0.2); } });
  if (s.on === 'igloo') p.as(L.neige, () => { const n = 15; for (const j of upto(n)) { const a = -w / 2 + ((j + 0.5) / n) * w; p.ball('#eef4fc', a, h / 2 + 0.02 + r(j, 8) * 0.03, 0.03, 0.14, 0.055 + hash(j, 9) * 0.04, 0.11); p.ball('#e6eef9', a, -h / 2 - 0.04, -0.06, 0.16, 0.1, 0.14 + hash(j, 4) * 0.05); } for (const v of [-1, 1]) for (const j of upto(6)) p.ball('#e6eef9', v * (w / 2 + 0.02), -h / 2 + (j / 5) * h, -0.1, 0.13, 0.13, 0.14); });
}

const hung = (geo, mat, s, { y, z, tilt, lift }) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  m.rotation.x = tilt - PI / 2;
  m.position.set(s.x, y + cos(tilt) * lift, s.z + z + sin(tilt) * lift);
  return m;
};

/** Décor réaliste : pose les pancartes du lieu dans `root`, petit à petit. `shop`, `L` : l'atelier et ses matières. */
export function* hang(mapId, root, mat, shop, L) {
  for (const [i, s] of (ROOF_SIGNS[mapId] ?? []).entries()) {
    const p = shop();
    yield* board(p, s, i, L);
    root.add(hung((yield* p.weave()).solid, mat, s, REALIST[s.on ?? 'tuile']));
    yield;
  }
}

/** Décor simple : les mêmes, en couleurs unies. */
export function simpleSigns(mapId) {
  const list = ROOF_SIGNS[mapId] ?? [];
  if (!list.length) return [];
  const mat = lit(new THREE.MeshLambertMaterial({ vertexColors: true }));
  return list.map((s, i) => {
    const p = new Kit({ lite: true }).part('a');
    p.as = (layer, f) => { f(); return p; };
    for (const _ of board(p, s, i));
    return hung(THREE.mergeGeometries(p.solid), mat, s, SIMPLE[s.on ?? 'tuile']);
  });
}
