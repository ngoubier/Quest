// LE PAPIER : formes découpées aux ciseaux, avec leur tranche blanche, qui se déplient comme dans un livre animé.
import * as THREE from '../vue3d/three.js';
import GLYPHS from './lettres.js';

const { sin, cos, PI, max, min } = Math;
export const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const range = (n) => Array.from({ length: n }, (_, i) => i);
/** Hasard toujours pareil : le livre est imprimé une fois pour toutes. */
export const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ------------------------------------------------------------------ les formes : des listes de points [x, y]
export const oval = (x, y, rx, ry = rx, n = 26) => range(n).map((i) => [x + cos((i / n) * PI * 2) * rx, y + sin((i / n) * PI * 2) * ry]);
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const star = (x, y, R, r, n = 5, a = PI / 2) => range(n * 2).map((i) => { const q = a + (i / n) * PI, l = i % 2 ? r : R; return [x + cos(q) * l, y + sin(q) * l]; });
/** Contour doux qui passe par tous les points. */
export const soft = (pts, k = 5) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5); return c.getPoints(pts.length * k).slice(0, -1).map((v) => [v.x, v.y]); };
export const shift = (pts, x, y, s = 1) => pts.map(([a, b]) => [a * s + x, b * s + y]);
/** Un morceau de papier : couleur, contour, hauteur dans la pile ; `e` = largeur de la tranche blanche (0 : aucune), `h` = trous. */
export const piece = (c, pts, z = 0, { d = 0.16, e = 0.07, h = [], side = 0 } = {}) => ({ c, pts, z, d, e, h, side });

const RIM = new THREE.Color('#fff9ea');
export function cut(parts) {
  const all = parts.map((o) => {
    const s = new THREE.Shape(o.pts.map(([x, y]) => new THREE.Vector2(x, y))); s.holes = o.h.map((q) => new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x, y))));
    const g = new THREE.ExtrudeGeometry(s, { depth: o.d, bevelEnabled: o.e > 0, bevelThickness: 0.03, bevelSize: o.e, bevelOffset: 0, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, o.z);
    const n = g.attributes.position.count, C = new Float32Array(n * 3), face = new THREE.Color(o.c), side = o.side ? RIM.clone().lerp(face, o.side) : o.e > 0 ? RIM : face;
    for (const q of g.groups) { const k = q.materialIndex ? side : face; for (let i = q.start; i < q.start + q.count; i++) C.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.clearGroups(); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < n; i++) uv.setXY(i, p.getX(i) * 0.13, (p.getY(i) + p.getZ(i)) * 0.13); return g;
  });
  const g = all.length > 1 ? THREE.mergeGeometries(all) : all[0]; g.computeBoundingSphere(); return g;
}

/** Des plaques de carton empilées (falaises, marches, pierres) : contour vu de dessus [x, z], de y0 à y1. */
export function slabs(pts, y1, colors, { y0 = 0, step = 0.55, wob = 0.16, seed = 7, shrink = 0 } = {}) {
  const r = dice(seed), n = max(1, Math.round((y1 - y0) / step)), h = (y1 - y0) / n, cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length, parts = [];
  for (let i = 0; i < n; i++) { const top = i === n - 1, k = 1 + shrink * (1 - i / n), ox = top ? 0 : (r() - 0.5) * wob, oz = top ? 0 : (r() - 0.5) * wob; parts.push(piece(top ? colors[0] : colors[1 + (i % (colors.length - 1))], pts.map(([x, z]) => [cx + (x - cx) * k + ox, -(cz + (z - cz) * k + oz)]), y0 + i * h, { d: h - 0.09, e: 0.05, side: top ? 0.35 : 0.72 })); }
  return cut(parts).rotateX(-PI / 2);
}
export const block = (x, z, w, d, r = 0.5) => { const q = [], c = min(r, w / 2, d / 2); for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (const t of [0, 0.5, 1]) { const u = ((a + t) * PI) / 2; q.push([x + sx * (w / 2 - c) + cos(u) * c, z + sz * (d / 2 - c) + sin(u) * c]); } return q; };

// ------------------------------------------------------------------ les lettres
const inside = ([x, y], P) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };
const letters = new Map();
export const INKS = ['#e8412f', '#1f7fd0', '#f08a12', '#2f9e4f', '#a24bc8', '#e0428a', '#0f9aa0'], GOLD = '#ffc21a';
export const inkOf = (ch) => INKS[ch.charCodeAt(0) % INKS.length];
/** Une lettre épaisse, haute de 1, centrée en x, posée sur y = 0. */
export function letter(ch, color = inkOf(ch)) { const id = ch + color; if (!letters.has(id)) { const g = GLYPHS[ch], off = -g.w / 2; letters.set(id, cut(g.o.map((o) => piece(color, shift(o, off, 0), -0.13, { d: 0.26, e: 0.045, h: g.h.filter((q) => inside(q[0], o)).map((q) => shift(q, off, 0)) })))); } return letters.get(id); }
export const known = (ch) => ch in GLYPHS;
export const widthOf = (ch) => GLYPHS[ch]?.w ?? 0.5;

// ------------------------------------------------------------------ la matière
const grain = (() => { const c = document.createElement('canvas'), n = 256; c.width = c.height = n; const x = c.getContext('2d'), r = dice(99); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const v = 205 + r() * 50; x.fillStyle = `rgba(${v},${v - 4},${v - 14},.32)`; x.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); } x.lineWidth = 0.7; for (let i = 0; i < 130; i++) { x.strokeStyle = `rgba(150,130,100,${0.05 + r() * 0.1})`; const a = r() * n, b = r() * n; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + r() * 22 - 11, b + r() * 22 - 11, a + r() * 40 - 20, b + r() * 40 - 20); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
/** `ink` : 1 = en couleurs, 0 = simple dessin au crayon (la page de la Tache). */
export function paperMat({ glow = 0, ink = 1 } = {}) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain, emissive: '#ffffff', emissiveIntensity: glow }); m.ink = { value: ink }; m.onBeforeCompile = (s) => { s.uniforms.ink = m.ink; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float ink;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n float gris = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(vec3(0.42 + 0.5 * gris), diffuseColor.rgb, ink);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;'); }; return m; }
export const PAPER = paperMat(), BRIGHT = paperMat({ glow: 0.55 });

// ------------------------------------------------------------------ ce qui se déplie
const spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * cos(t * 11.5) * (1 - t * 0.2));
/** Un élément de page : couché à plat dans le livre fermé, debout quand la page s'ouvre. `rise` : il monte au lieu de pivoter. */
export class Fold {
  constructor(what, { x = 0, y = 0, z = 0, ry = 0, s = 1, delay = 0, rise = false, sway = 0, mat = PAPER } = {}) {
    this.o = new THREE.Group(); this.hinge = new THREE.Group(); this.o.add(this.hinge); this.o.position.set(x, y, z); this.o.rotation.y = ry; this.o.scale.setScalar(s);
    const m = what.isBufferGeometry ? new THREE.Mesh(what, mat) : what; if (m.isMesh) m.castShadow = m.receiveShadow = true; this.body = m; this.hinge.add(m); Object.assign(this, { delay, rise, sway, t: 0, seed: x * 1.7 + z });
  }
  /** t : secondes depuis l'ouverture ; `flat` de 1 à 0 quand la page se referme. */
  pose(t, flat, time) { const k = spring((t - this.delay) / 0.95) * flat; this.o.visible = k > 0.015; if (this.rise) this.hinge.scale.set(1, max(0.01, k), 1); else this.hinge.rotation.x = -(1 - k) * 1.55 + (this.sway ? sin(time * 1.1 + this.seed) * this.sway : 0); }
}

/** Le même dessin, en petite image pour les indices. */
export function icon(parts, size = 220) { const c = document.createElement('canvas'); let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const o of parts) for (const [u, v] of o.pts) (a = min(a, u)), (b = max(b, u)), (d = min(d, v)), (e = max(e, v)); const k = min((size * 1.7) / (b - a), size / (e - d)); c.width = Math.ceil((b - a) * k + 14); c.height = Math.ceil((e - d) * k + 14); const x = c.getContext('2d'), X = (u) => 7 + (u - a) * k, Y = (v) => 7 + (e - v) * k; x.lineJoin = 'round';
  for (const o of [...parts].sort((p, q) => p.z - q.z)) { x.beginPath(); for (const l of [o.pts, ...o.h]) { l.forEach(([u, v], i) => (i ? x.lineTo(X(u), Y(v)) : x.moveTo(X(u), Y(v)))); x.closePath(); } if (o.e) { x.strokeStyle = '#fff'; x.lineWidth = 7; x.stroke(); } x.fillStyle = o.c; x.fill('evenodd'); } return c.toDataURL(); }
