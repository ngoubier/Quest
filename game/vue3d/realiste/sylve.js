// Sylvelune en réaliste : la forêt des elfes. Feuillages de toutes les couleurs, arbres-maisons, tour du sorcier, ponts de lianes, lucioles.
// Même façon de faire que la Forêt des Murmures (seve.js). Les étincelles des sorts sont à part : ../etincelles.js.
import * as THREE from '../three.js';
import { PROPS, crookedWillow, witchHut } from '../props.js';
import { glowDots } from '../etincelles.js';
import { G, L, blades, fernImage, leafImage, leaves, matter, pond, skyEnv, soil } from './matieres.js';
import { OWN, PICK, boulder, craft, fbm, flower, foliage, hash, paint, range, shop, smooth, tuft, vnoise, weld, yard, zones } from './atelier.js';
import { treeCaps } from './voir.js';
import { fewer, mow, rarer, thin } from './sobre.js';
import { inAir, isles } from './iles.js'; // étape 4
import { MINE as WOODS, fern, oak } from './seve.js';

const { sin, cos, PI, hypot, floor, min, max, abs } = Math;
const geometry = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

const gem = (p, x, z, h, r, c, lean = 0) => p.cyl(c, x, h * 0.4, z, r * 0.85, r, h * 0.8, [0, 0, lean]).cyl('#e8f8ff', x - sin(lean) * h * 0.52, h * 0.4 + cos(lean) * h * 0.52, z, 0.004, r * 0.85, h * 0.26, [0, 0, lean], true);
/** Ce qui change d'un lieu à l'autre : la forêt des elfes, et le marais (étape 3). */
const FOREST = {
  hues: ['#6f9a4c', '#4a9484', '#5a8c5a', '#8f7cc4', '#d58fb4', '#7fa2cf'], haze: '#b8aedc', expo: 0.95, heart: '#2c2a3c', pond: { shallow: [0.07, 0.15, 0.17], deep: [0.03, 0.055, 0.14] },
  env: { near: [0.42, 0.40, 0.46], under: [0.10, 0.12, 0.10], low: [1.0, 0.82, 0.95], high: [0.34, 0.32, 0.8], cloud: [1.6, 1.3, 1.6] },
  fly: ['#ffe9a0', '#a8f0ff'], ray: '#4a3a4e', rays: [[11, 4, 1.6], [5, 10, 1.4], [14, 12, 1.5], [21, 13, 1.2], [27, 12, 1.4], [38, 13, 1.4], [16, 25, 1.4], [30, 26, 1.5], [37, 24, 1.2], [23, 24, 1.3]],
};
const MARSH = {
  hues: ['#5f7a44', '#4a7066', '#6e7c46', '#4f6c58', '#66703e', '#4f6478'], haze: '#7f9c96', expo: 0.92, heart: '#1c2624', pond: { shallow: [0.06, 0.12, 0.09], deep: [0.02, 0.05, 0.055] },
  env: { near: [0.30, 0.36, 0.34], under: [0.07, 0.09, 0.07], low: [0.78, 0.86, 0.74], high: [0.26, 0.38, 0.46], cloud: [1.1, 1.2, 1.1] },
  fly: ['#d8ff9a', '#8af0d8'], ray: '#33402e', rays: [[6, 8, 1.5], [10, 18, 1.4], [23, 13, 1.4], [35, 12, 1.5], [25, 3, 1.2], [30, 23, 1.3]],
};
const ISLES = {
  hues: ['#7fa852', '#5f9a6a', '#86ad5c', '#e0a8bc', '#efd98a', '#9ab8dc'], haze: '#bcdaf4', expo: 0.98, heart: '#2c3a34', pond: FOREST.pond,
  env: { near: [0.62, 0.66, 0.74], under: [0.4, 0.46, 0.56], low: [1.1, 1.05, 1.0], high: [0.36, 0.56, 1.0], cloud: [1.7, 1.7, 1.75] },
  fly: ['#ffe9a0', '#ffffff'], ray: '#4a4a3e', rays: [], air: true,
};
const STORM = { ...ISLES, hues: ['#6f8a5c', '#5a7a74', '#7a8a66', '#a08ab4', '#8a8ac0', '#8f9ac4'], haze: '#9aa2d4', expo: 0.92, env: { near: [0.44, 0.44, 0.6], under: [0.26, 0.26, 0.4], low: [0.95, 0.82, 1.0], high: [0.3, 0.32, 0.72], cloud: [1.1, 1.05, 1.35] }, fly: ['#c8b8ff', '#ffffff'], nest: true };
const moodOf = (mapId) => (/^sylve_ma/.test(mapId) ? MARSH : mapId === 'sylve_iles' ? ISLES : mapId === 'sylve_nid' ? STORM : FOREST);

export const MAGIC_PROPS = {
  hutte_sorciere: (p) => p.as(L.bois, () => witchHut(p, (f) => p.as(L.chaume ?? L.feuillage, f))),
  saule_tordu: (p) => p.as(L.ecorce, () => crookedWillow(p, (f) => p.as(L.feuillage, f))),
  cristaux_lune: (p) => p.as(L.verre, () => { gem(p, 0, -0.52, 1.05, 0.15, '#8fa4f0'); gem(p, -0.24, -0.42, 0.62, 0.11, '#b49af0', 0.35); gem(p, 0.24, -0.4, 0.74, 0.11, '#7ad0e8', -0.3); gem(p, 0.08, -0.22, 0.4, 0.08, '#b49af0', -0.12); }),
  lampe_elfe: (p) => { p.as(L.ecorce, () => p.tube('#8a6a4a', [[0, -0.05, -0.5], [-0.05, 0.5, -0.5], [0.02, 1.0, -0.5], [0.16, 1.3, -0.48], [0.32, 1.32, -0.44], [0.36, 1.2, -0.42]], 0.07, 0.025)).as(L.uni, () => { p.ball('#4a8a4a', 0.1, 1.29, -0.49, 0.1, 0.03, 0.06, [0, 0, 0.5]).cyl('#d8b860', 0.36, 1.16, -0.42, 0.015, 0.075, 0.06); }); p.ball('#ffe6a0', 0.36, 1.02, -0.42, 0.11, 0.14, 0.11, undefined, true); },
  table_potions: (p) => { p.as(L.bois, () => { p.box('#7a5636', 0, 0.55, -0.5, 1.8, 0.09, 0.72, undefined, 0.2); for (const x of [-0.75, 0.75]) for (const z of [-0.75, -0.25]) p.cyl('#5a3e26', x, 0.27, z, 0.05, 0.06, 0.54); }); for (const [x, z, c, s] of [[-0.62, -0.42, '#ff7ac8', 1], [-0.3, -0.6, '#7ae0ff', 1.25], [0.02, -0.4, '#b8f06a', 0.85], [0.66, -0.55, '#c89aff', 1.1]]) p.ball(c, x, 0.6 + 0.13 * s, z, 0.12 * s, 0.13 * s, 0.12 * s, undefined, true).as(L.uni, () => p.cyl('#dfe8f0', x, 0.6 + 0.29 * s, z, 0.04 * s, 0.045 * s, 0.13 * s).cyl('#8a6238', x, 0.6 + 0.38 * s, z, 0.045 * s, 0.04 * s, 0.05 * s)); p.as(L.uni, () => p.box('#7a2a4a', 0.34, 0.62, -0.42, 0.36, 0.05, 0.3, [0, 0.2, 0]).box('#f0e4c4', 0.34, 0.655, -0.42, 0.32, 0.03, 0.27, [0, 0.2, 0]).cyl('#f4ecd8', 0.86, 0.7, -0.35, 0.035, 0.04, 0.2)); p.ball('#ffcf6a', 0.86, 0.85, -0.35, 0.025, 0.05, 0.025, undefined, true); },
  /** Tour ronde en pierre, un peu penchée, toit pointu bleu, fenêtres allumées. */
  tour_sorcier: function* (p) {
    const z = -1.45, R = (y) => 1.32 - 0.34 * Math.min(1, y / 2.6) + (y > 2.9 ? 0.3 : 0);
    p.as(L.galets, () => p.lathe('#a49aa8', [[1.42, -0.1], [1.4, 0.2], [1.3, 0.35], [1.12, 1.4], [0.98, 2.6], [1.0, 2.9], [1.24, 3.15], [1.26, 4.0], [0, 4.0]], z)); yield;
    p.as(L.bois, () => { for (const y of [2.98, 3.98]) p.ring('#5a4030', 0, y + 0.12, z, y > 3.5 ? 1.27 : 1.2, 0.07, [PI / 2, 0, 0]); for (const i of range(10)) { const a = i * PI / 5; p.cyl('#5a4030', sin(a) * 1.27, 3.58, z + cos(a) * 1.27, 0.05, 0.05, 0.86); } }); yield;
    p.as(L.tuile, () => p.lathe('#3f4f98', [[1.62, 3.92], [1.3, 4.3], [0.86, 5.0], [0.48, 5.75], [0.2, 6.35], [0.001, 6.8]], z)); yield;
    p.as(L.uni, () => p.cyl('#e8c860', 0, 6.85, z, 0.02, 0.03, 0.5)); p.ball('#ffe88a', 0, 7.12, z, 0.12, 0.12, 0.12, undefined, true);
    const win = (a, y, w, h) => { const r = R(y) + 0.01, x = sin(a) * r, d = z + cos(a) * r; p.ball('#ffd98a', x, y, d, w, h, 0.05, [0, a, 0], true); p.as(L.bois, () => p.ring('#5a4030', x, y, d + 0.01, (w + h) / 2, 0.045, [0, a, 0]).box('#5a4030', x, y, d + 0.04, 0.035, h * 2, 0.03, [0, a, 0]).box('#5a4030', x, y, d + 0.04, w * 2, 0.035, 0.03, [0, a, 0])); };
    win(-0.5, 1.9, 0.22, 0.24); win(0.55, 2.4, 0.18, 0.2); win(-0.55, 3.56, 0.24, 0.25); win(0.15, 3.56, 0.24, 0.25); win(0.85, 3.56, 0.24, 0.25); yield;
    const d = z + 1.3; p.as(L.bois, () => p.box('#6a4a30', 0.1, 0.52, d + 0.03, 0.78, 1.04, 0.1, undefined, 0.1).cyl('#6a4a30', 0.1, 1.04, d + 0.03, 0.39, 0.39, 0.1, [PI / 2, 0, 0])).as(L.roche, () => { for (const i of range(9)) { const a = (i / 8) * PI; p.box(new THREE.Color('#b8aebc').multiplyScalar(0.85 + hash(i, 4) * 0.3), 0.1 + cos(a) * 0.5, 1.04 + sin(a) * 0.5, d + 0.05, 0.19, 0.14, 0.18, [0, 0, a + PI / 2], 0.3); } for (const s of [-1, 1]) for (const i of range(4)) p.box('#b0a6b6', 0.1 + s * 0.5, 0.14 + i * 0.26, d + 0.05, 0.19, 0.24, 0.18, undefined, 0.3); p.box('#b8aebc', 0.1, 0.03, d + 0.3, 1.0, 0.12, 0.4, undefined, 0.2); }).as(L.uni, () => p.ball('#e8c860', 0.36, 0.6, d + 0.1, 0.04)); yield;
    // lierre
    p.as(L.feuillage, () => { for (const i of range(26)) { const a = 1.0 + (hash(i, 1) - 0.5) * 0.7, y = hash(i, 2) * 2.7, r = R(y) + 0.02; p.ball(new THREE.Color('#4a7a44').multiplyScalar(0.7 + hash(i, 3) * 0.6), sin(a) * r, y, z + cos(a) * r, 0.17, 0.14, 0.07, [0, a, hash(i, 5)]); } });
  },
};
const MINE = { ...WOODS, ...MAGIC_PROPS };

/** Pont de lianes sur `w` cases de large et `n` de long, de z = 0 (la graine) à z = -n. Sert aussi à la tour (tour.js). */
export function* weaveVines(p, w, n) {
  const h = w / 2 - 0.02, k8 = n * 4, zAt = (k) => 0.3 - (k / k8) * (n + 0.6);
  p.as(L.ecorce, () => { for (const i of range(w * 9 >> 1)) { const x = -h + 0.12 + i * 0.22; p.tube(new THREE.Color('#5a8a42').multiplyScalar(0.75 + hash(i, 2) * 0.5), range(k8 + 1).map((k) => [x + sin(k * 1.5 + i * 2) * 0.13, 0.02 + sin(k * 1.9 + i) * 0.05 + (k === 0 || k === k8 ? -0.08 : 0.02), zAt(k)]), 0.13, 0.12); } }, 2); yield;
  p.as(L.ecorce, () => { for (const s of [-1, 1]) for (const j of [0, 1]) p.tube('#6a9a4a', range(k8 + 1).map((k) => [s * h + sin(k * 2 + j * 3) * 0.08, 0.34 + sin((k / k8) * PI) * 0.12 + j * 0.1, zAt(k)]), 0.05, 0.04); }, 2); yield;
  p.as(L.feuillage, () => { for (const i of range(n * 28)) { const x = (i % 2 ? h : -h) + (hash(i, 1) - 0.5) * 0.28; p.ball(new THREE.Color('#7ab84e').multiplyScalar(0.7 + hash(i, 3) * 0.6), x, 0.3 + hash(i, 4) * 0.28, 0.3 - hash(i, 2) * (n + 0.6), 0.13, 0.03, 0.075, [hash(i, 5) - 0.5, hash(i, 6) * 6, hash(i, 7) - 0.5]); } });
  for (const i of range(n * 5)) p.ball(i % 2 ? '#ffd0f0' : '#fff0a8', i % 2 ? h : -h, 0.52 + hash(i, 8) * 0.12, 0.2 - (i / (n * 5)) * (n + 0.4), 0.06, 0.05, 0.06, undefined, true); yield;
}

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const mood = moodOf(adv.mapId);
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const frame0 = (l) => l.length && { x0: min(...l.map((c) => c[0])), x1: max(...l.map((c) => c[0])) + 1, y0: min(...l.map((c) => c[1])), y1: max(...l.map((c) => c[1])) + 1 };
  const root = new THREE.Group(), env = skyEnv(view.gl, mood.env), top = view.decor.top; yield;
  const leaf0 = yield* leafImage(); yield; { const d = leaf0.image.data; for (let i = 0; i < d.length; i += 4) { const v = Math.min(255, Math.max(d[i], d[i + 1]) * 1.5); d[i] = d[i + 1] = d[i + 2] = v; } leaf0.needsUpdate = true; } yield; const fern0 = fernImage(); yield;
  const mats = { solid: matter({ forest: true }), soil: soil({ forest: true }), blades: blades({ forest: true }), leaves: leaves(leaf0), fern: leaves(fern0), pond: pond(mood.pond), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root);

  const wet = (n) => n === 'river' || n === 'vine_bridge' || n === 'lily', mire = (n) => n === 'bog', homes = world.decor.filter((o) => o.kind === 'grand_arbre' || o.kind === 'maison_elfe'), shoe = Float32Array.from(top, (t) => min(1.7, t));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.5);
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b); return [n === 'path' || n === 'oak_door' ? 1 : 0, wet(n) || mire(n) || inAir(n) ? 1 : 0, mire(n) ? 1 : 0, shoe[b * W + a]]; }, [2, 3, 1, 4]); yield;
  const level = (x, z) => (mood.air ? 0 : -0.55) * smooth(0.3, 0.85, at(1, x, z) + vnoise(x * 2.3, z * 2.3, 5) * 0.09) - 0.03 * smooth(0.35, 0.7, at(0, x, z)) + fbm(x * 0.8, z * 0.8, 8) * 0.035;
  const sky = mood.air ? yield* isles({ W, H, name, at, level, mats, env, add, many, tagged, world, root, mobile, nest: mood.nest }) : null;
  if (!sky) { const e = 7, q = mobile ? 3 : 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } add(geometry(p, idx), mats.soil, { cast: false }); }
  yield;
  { const p = [], idx = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { let n = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n ||= wet(name(a + i, b + j)); if (!n) continue; const k = p.length / 3; p.push(a, -0.1, b, a + 1, -0.1, b, a + 1, -0.1, b + 1, a, -0.1, b + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.pond, { cast: false }); }

  // la vase : une nappe brune et luisante, des croûtes, des bulles qui gonflent et éclatent
  const bubbles = [], bogs = find(/^bog$/); let pop = null;
  if (bogs.length) {
    const p = [], idx = [], c = [], col = new THREE.Color(), q = 4; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { if (![-1, 0, 1].some((j) => [-1, 0, 1].some((i) => mire(name(a + i, b + j))))) continue; const k0 = p.length / 3; for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++) { const x = a + i / q, z = b + j / q, v = fbm(x * 1.3, z * 1.3, 61), w = vnoise(x * 0.6, z * 0.6, 62); p.push(x, -0.085 + v * 0.05, z); col.setRGB(0.115 + v * 0.05 + w * 0.03, 0.08 + v * 0.035 + w * 0.024, 0.035 + v * 0.012); c.push(col.r, col.g, col.b); } for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const k = k0 + j * (q + 1) + i; idx.push(k, k + q + 1, k + 1, k + 1, k + q + 1, k + q + 2); } }
    const g = geometry(p, idx); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); mats.bog = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, envMap: env, envMapIntensity: 0.9 }); add(g, mats.bog, { cast: false }); yield;
    const crust = []; for (const [a, b] of bogs) for (const i of range(3)) { const x = a + hash(a * 3 + i, b, 63), z = b + hash(a, b * 3 + i, 64); if (hash(x, z, 65) > 0.55) crust.push([x, -0.07, z, 0.12 + hash(x, z, 66) * 0.2, 0.035, 0.09 + hash(x, z, 67) * 0.13, hash(x, z, 68) * 6.28, 0, 0, new THREE.Color().setScalar(0.8 + hash(x, z, 69) * 0.5)]); } yield* many(paint(new THREE.SphereGeometry(1, 9, 6), '#5c4a2c', L.terre ?? L.uni), mats.solid, crust, { cast: false });
    for (const [a, b] of bogs) if (hash(a, b, 70) > 0.45) bubbles.push([a + 0.2 + hash(a, b, 71) * 0.6, b + 0.2 + hash(a, b, 72) * 0.6, hash(a, b, 73) * 6, 0.07 + hash(a, b, 74) * 0.09]);
    mats.bubble = new THREE.MeshStandardMaterial({ color: '#7a6236', roughness: 0.16, envMap: env }); pop = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mats.bubble, bubbles.length); pop.frustumCulled = false; root.add(pop); yield;
  }
  // nénuphars : de grandes feuilles fendues, posées sur l'eau, une fleur ici et là
  { const cut = 0.5, leafy = [0, 1].map((v) => { const P = [0, 0.012, 0], C = [0.75, 0.85, 0.6], I = [], n = 26; for (const [ring, r, y, c0] of [[1, 0.55, 0.004, 0.95], [2, 0.94, 0.02, 1], [3, 1, 0.055, 0.72]]) for (let i = 0; i <= n; i++) { const a = cut / 2 + (i / n) * (2 * PI - cut), e = r * (1 + 0.025 * sin(i * 2.1 + v * 3)), m = i % 3 === 0 ? 1.22 : 1; P.push(cos(a) * e, y, sin(a) * e); C.push(c0 * m, c0 * m, c0 * m); const o = 1 + (ring - 1) * (n + 1) + i; if (i < n) { if (ring === 1) I.push(0, o + 1, o); else I.push(o - n - 1, o - n, o, o, o - n, o + 1); } } const g = geometry(P, I); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; });
    const pads = [[], []], blooms = []; for (const [a, b] of find(/^lily$/)) { let i = 0; for (const [u, w, r] of [[0.36, 0.38, 0.4], [0.72, 0.7, 0.33], [0.8, 0.2, 0.2], [0.2, 0.82, 0.21]]) { const x = a + u + (hash(a, b * 5 + i, 75) - 0.5) * 0.12, z = b + w + (hash(a * 5 + i, b, 76) - 0.5) * 0.12, h = hash(x, z, 77); pads[i % 2].push([x, -0.082 + i * 0.006, z, r * (0.95 + h * 0.2), 1, r * (0.95 + h * 0.2), h * 6.28, 0, 0, new THREE.Color(['#4f8a3e', '#5f9a48', '#3f7a44', '#76994a'][floor(hash(a + i, b, 78) * 4)])]); i++; } if (hash(a, b, 79) > 0.72) blooms.push([a + 0.78, -0.05, b + 0.24, 0.55, 0.5, 0.55, hash(a, b, 80) * 6]); }
    if (pads[0].length) { mats.pads = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.7 }); for (const i of [0, 1]) yield* many(leafy[i], mats.pads, pads[i]); yield* many(flower('#e8a8c8', 5), mats.solid, blooms, { cast: false }); } }
  yield;

  // le Grand Chêne
  const n = mobile ? 54 : 78, balls = [foliage(n, 1), (yield, foliage(n, 2)), (yield, foliage(n, 3))], bl = [[], [], []], hearts = [];
  // couleurs par bosquets : vert, turquoise, lilas, rose
  const HUES = mood.hues.map((c) => new THREE.Color(c));
  const green = (x, z, k) => { const v = vnoise(x * 0.17 + 5, z * 0.2, 77) * 0.5 + 0.5 + (hash(x, z, 51) - 0.5) * 0.3, i = max(0, min(5, floor(v * 7 - 0.5))); return HUES[i].clone().multiplyScalar((0.88 + hash(x, z, 52) * 0.36) * k * 1.25); };
  const leaf = (x, y, z, rx, ry, k = 1, tint, tag) => { bl[floor(hash(x, z, 53) * 3)].push([x, y, z, rx * 1.06, ry * 1.06, rx * 1.06, hash(x, z, 54) * 6.28, 0, 0, tint ?? green(x, z, k), tag]); hearts.push([x, y, z, rx * 0.66, ry * 0.66, rx * 0.66, 0, 0, 0, undefined, tag]); };
  // les arbres-maisons des elfes : un vieux tronc, une porte ronde, des fenêtres allumées, une couronne de feuilles
  for (const [q, o] of homes.entries()) { const grand = o.kind === 'grand_arbre', cx = o.x + o.w / 2, cz = o.y + o.h / 2, a = o.w / 2, b = o.h / 2, y1 = o.y + o.h, tall = grand ? 3.5 : 2.5; yield;
    const trunk = add(paint(oak(a, b, tall, !mobile), grand ? '#9a8a86' : '#86684c', L.ecorce, 1), mats.solid); trunk.position.set(cx, 0, cz); yield;
    const p = shop(), z = y1 - 0.12; p.as(L.ecorce, () => { for (const i of range(7)) { const t = (i / 7) * 2 * PI + 0.3, y = tall - 0.6 + hash(i, q) * 0.4; p.tube(grand ? '#8f7f7c' : '#7a5e44', [[cx + cos(t) * 0.5, y - 0.4, cz - 0.4 + sin(t) * 0.4], [cx + cos(t) * a * 0.6, y + 0.3, cz - 0.5 + sin(t) * 0.8], [cx + cos(t) * a * 1.1, y + 0.9, cz - 0.7 + sin(t) * 1.2]], 0.3, 0.1); } for (const s of [-1, 1]) p.tube('#6a4e36', [[cx + s * 0.6, -0.05, z + 0.14], [cx + s * 0.52, 0.55, z + 0.04], [cx + s * 0.38, 1.0, z - 0.04], [cx, 1.24, z - 0.08]], 0.13, 0.1); }, 1); yield;
    p.as(L.bois, () => p.put(new THREE.SphereGeometry(1, 20, 12), '#a8743e', [cx, 0.52, z - 0.14], [0.46, 0.72, 0.18])).as(L.uni, () => p.ball('#e8c860', cx + 0.22, 0.52, z + 0.05, 0.045));
    const wins = grand ? [[-0.95, 1.8, 0.24], [0.95, 2.0, 0.21], [0.05, 2.5, 0.27]] : [[-0.72, 1.55, 0.2], [0.66, 1.75, 0.18], [0, 2.15, 0.2]];
    for (const [x, y, r] of wins) { const zz = cz + b * 0.66 * Math.sqrt(max(0.1, 1 - (x / (a * 0.62)) ** 2)) + 0.13 + (y < 1.8 ? 0.16 : 0); p.ball('#ffd890', cx + x, y, zz, r, r * 1.1, 0.06, undefined, true); p.as(L.bois, () => p.ring('#5a3e28', cx + x, y, zz + 0.02, r * 1.05, 0.05).box('#5a3e28', cx + x, y, zz + 0.06, 0.03, r * 2, 0.03).box('#5a3e28', cx + x, y, zz + 0.06, r * 2, 0.03, 0.03)); }
    // champignons en marches autour du tronc
    p.as(L.bois, () => { for (const i of range(grand ? 8 : 5)) { const t = 0.35 + i * 0.27, y = 0.8 + i * 0.3, rx = a * 0.62, rz = b * 0.72; p.put(new THREE.SphereGeometry(1, 14, 6, 0, PI * 2, 0, PI / 2), i % 2 ? '#c88a9a' : '#d0a06a', [cx + cos(t) * rx * 1.05, y, cz + sin(t) * rz * 1.15], [0.27, 0.08, 0.22]); } }, 0); yield;
    const g = yield* p.weave(); add(g.solid, mats.solid); if (g.glow) add(g.glow, mats.glow, { cast: false });
    const m = grand ? (mobile ? 40 : 60) : (mobile ? 22 : 32), base = grand ? new THREE.Color('#e0a4c8') : HUES[q % 2 ? 3 : 1]; for (const i of range(m)) { const t = i * 2.4, r = Math.sqrt((i + 0.5) / m), y = tall + 0.2 + (1 - r * r) * (grand ? 1 : 1.2) + (hash(i, 7 + q) - 0.5) * 0.7, R = 0.6 + hash(i, 8 + q) * 0.3; leaf(cx + cos(t) * r * (a + 0.7), y, cz - 0.6 + sin(t) * r * (b + 0.5), R, R * 0.8, 1, base.clone().multiplyScalar(1.05 + hash(i, q) * 0.35)); } }
  yield;

  // les ponts de lianes (un par graine) : cachés, ils poussent de la rive vers l'autre bord quand la graine se réveille.
  // Fabriqués debout, de z = 0 (la graine) à z = -n, sur w cases de large, puis tournés dans leur sens.
  const vines = [];
  for (const { props, cx, cy } of world.entities.filter((e) => e.props?.to === 'vine_bridge')) {
    const xs = props.tiles.map((c) => c[0]), ys = props.tiles.map((c) => c[1]), box = { x0: min(...xs), x1: max(...xs) + 1, y0: min(...ys), y1: max(...ys) + 1 }, up = box.x1 - box.x0 <= box.y1 - box.y0 && (cy / 16 < box.y0 || cy / 16 > box.y1);
    const w = up ? box.x1 - box.x0 : box.y1 - box.y0, n = up ? box.y1 - box.y0 : box.x1 - box.x0, far = up ? cy / 16 < box.y0 : cx / 16 < box.x0, p = shop();
    yield* weaveVines(p, w, n);
    const g = yield* p.weave(), solid = new THREE.Mesh(g.solid, mats.solid), group = new THREE.Group(); solid.castShadow = solid.receiveShadow = true; group.add(solid, new THREE.Mesh(g.glow, mats.glow));
    group.position.set(up ? (box.x0 + box.x1) / 2 : far ? box.x0 : box.x1, 0, up ? (far ? box.y0 : box.y1) : (box.y0 + box.y1) / 2); group.rotation.y = up ? (far ? PI : 0) : far ? -PI / 2 : PI / 2;
    root.add(group); const [x, y] = props.tiles[0]; vines.push({ group, box, grown: () => name(x, y) === 'vine_bridge', grow: name(x, y) === 'vine_bridge' ? 1 : 0 }); yield;
  }

  // objets
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (/^(flowers|flowers_blue|tuft|pebbles|moss_rock|fern|grand_arbre|maison_elfe)$/.test(kind)) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(), l = list.map((o) => { const q = place(o); if (/shroom/.test(kind)) q[3] = q[4] = q[5] = 0.9 + hash(o.x, o.y, 2) * 0.2; return q; }); if (solid) yield* many(solid, mats.solid, l, { cell: 10 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 14 }); }
  // lueurs au sol, sous les champignons lumineux, les lanternes et le feu
  { const g = new THREE.BufferGeometry(), P = [0, 0, 0], C = [1, 1, 1], I = []; for (const [k, r, v] of [[1, 0.4, 0.36], [2, 0.72, 0.09], [3, 1, 0]]) for (const i of range(20)) { const a = (i / 20) * 2 * PI; P.push(cos(a) * r, 0, sin(a) * r); C.push(v, v, v); const j = (i + 1) % 20, o = 1 + (k - 1) * 20; if (k === 1) I.push(0, o + j, o + i); else I.push(o - 20 + i, o - 20 + j, o + i, o + i, o - 20 + j, o + j); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const l = []; for (const [k, c, r] of [['shrooms_glow', '#1c5a50', 1.0], ['lampe_elfe', '#7a5420', 1.9], ['cristaux_lune', '#2c3a86', 1.4], ['tour_sorcier', '#6a4418', 2.6], ['maison_elfe', '#5a3c18', 2.4], ['hutte_sorciere', '#3c5a18', 2.6], ['grand_arbre', '#6a3c50', 3.2]]) for (const o of kinds[k] ?? []) { const [x, , z] = place(o); l.push([x, 0.07, z - 0.45, r * (sky ? 0.6 : 1), 1, r * (sky ? 0.6 : 1), 0, 0, 0, new THREE.Color(c)]); } for (const m of yield* many(g, mats.halo, l, { cast: false })) m.receiveShadow = false; }

  // rochers
  const rocks = []; for (const i of range(6)) { rocks.push(boulder((i % 3) + 1, i > 2)); yield; } const rl = rocks.map(() => []), rock = (x, z, r, flat = 0.75) => rl[floor(hash(x, z, 3) * 3) + (r > 0.15 ? 3 : 0)].push([x, level(x, z) + r * 0.25, z, r, r * flat, r * 0.9, hash(x, z, 4) * 6.28, 0, 0, new THREE.Color().setScalar(0.78 + hash(x, z, 6) * 0.35)]);
  for (const o of kinds.moss_rock ?? []) { const [x, , z] = place(o); rock(x - 0.02, z - 0.5, 0.44, 0.9); rock(x + 0.33, z - 0.28, 0.2); rock(x - 0.32, z - 0.25, 0.13); }
  for (let y = 0; y < H; y++, yield) for (let x = 0; x < W; x++) for (const k of range(5)) { const a = x + hash(x * 5 + k, y, 41), b = y + hash(x, y * 5 + k, 42), m = at(1, a, b); if (m > 0.2 && vines.some(({ box }) => a > box.x0 - 0.4 && a < box.x1 + 0.4 && b > box.y0 - 0.4 && b < box.y1 + 0.4)) continue; if (m > 0.3 && m < 0.54 && hash(a, b, 43) > rarer(sky ? 0.88 : 0.4)) rock(a, b, 0.05 + hash(a, b, 44) ** 3 * 0.24); }
  for (const [i, l] of rl.entries()) yield* many(rocks[i], mats.solid, l);

  // arbres et buissons
  const trunks = [], crown = (x, y) => set.hasCrown(data[y * W + x]), open = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const d = set.def(data[y * W + x]); return !d.solid || !!d.props.cuttable; };
  const tree = (x, y, v, far) => { const r = hash(x, y, 61), cx = x + 0.5 + (hash(x, y, 62) - 0.5) * 0.16, cz = y + 0.55 + (hash(x, y, 63) - 0.5) * 0.12, k = 0.95 + r * 0.3, t = green(x, y, r > 0.82 ? 1.22 : 1); if (r > 0.9) t.lerp(new THREE.Color(1.5, 1.05, 0.55), mood === FOREST ? 0.35 : 0.1); trunks.push([cx, 0, cz, 0.9 + r * 0.4, v * 1.1, 0.9 + r * 0.4, r * 6.28]); leaf(cx, 1.2 * k * v, cz, 0.6 * k, 0.5 * k * v, 1, t); leaf(cx + 0.2, 1.68 * k * v, cz - 0.08, 0.45 * k, 0.42 * k * v, 1, t); leaf(cx - 0.25, 1.5 * k * v, cz + 0.1, 0.4 * k, 0.36 * k * v, 1, t); if (!far && !mobile) leaf(cx + 0.27, 1.05 * k * v, cz + 0.18, 0.34 * k, 0.28 * k * v, 1, t); };
  const low = treeCaps(world.entities);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (crown(x, y)) tree(x, y, low(x, y, y === H - 1 ? 0.4 : open(x, y - 1) ? 0.58 : 1.05)); else if (name(x, y) === 'bush') { const t = green(x, y, 1.12), tag = y * W + x || W * H; leaf(x + 0.5, 0.27, y + 0.5, 0.46, 0.38, 1, t, tag); leaf(x + 0.3, 0.2, y + 0.68, 0.3, 0.26, 1, t, tag); } }
  const exit = range(W).filter((x) => open(x, H - 1));
  yield;
  if (!sky) for (let y = -4; y < H + 7; y++) for (let x = -4; x < W + 4; x++) if ((x < 0 || y < 0 || x >= W || y >= H) && !(y >= H && exit.some((e) => abs(e - x) < 1)) && hash(x, y, 66) > (y >= H ? 0.03 : 0.14)) tree(x + (hash(x, y, 67) - 0.5) * 0.5, y + (hash(x, y, 68) - 0.5) * 0.4, y >= H ? 0.42 + min(2, y - H) * 0.12 : 1.1, true);
  { const p = shop(); p.lite = true; p.as(L.ecorce, () => { p.tube('#66492f', [[0, -0.05, 0], [0.04, 0.45, 0.02], [-0.03, 0.9, 0], [0.02, 1.35, 0]], 0.14, 0.06); for (const i of range(4)) p.tube('#5e432b', [[cos(i * 1.6) * 0.07, 0.2, sin(i * 1.6) * 0.07], [cos(i * 1.6) * 0.19, 0.05, sin(i * 1.6) * 0.19], [cos(i * 1.6) * 0.36, -0.05, sin(i * 1.6) * 0.34]], 0.075, 0.025); }, 1); yield* many(p.geos().solid, mats.solid, trunks); }
  for (const [i, g] of balls.entries()) yield* many(g, mats.leaves, bl[i]); yield* many(paint(weld(new THREE.IcosahedronGeometry(1, 1)), mood.heart, L.feuillage), mats.solid, hearts, { cast: false });

  // fougères, fleurs, feuilles mortes
  yield;
  const clear = (x, z) => at(1, x, z) < 0.22 && at(0, x, z) < 0.36, ferns = [fern(9, 1), fern(11, 2)], fl = [[], []];
  const frond = (x, z, s) => fl[floor(hash(x, z, 31) * 2)].push([x, level(x, z), z, s, s, s, hash(x, z, 32) * 6.28, 0, 0, new THREE.Color().setHSL(0.23 + hash(x, z, 33) * 0.07, 0.2, 0.66 + hash(x, z, 34) * 0.16, THREE.SRGBColorSpace).multiplyScalar(1.45)]);
  for (const o of kinds.fern ?? []) { const [x, , z] = place(o); frond(x, z - 0.5, 0.86 + hash(o.x, o.y, 35) * 0.3); if (hash(o.x, o.y, 36) > 0.5) frond(x + 0.28, z - 0.28, 0.5); }
  for (const i of range(fewer(mobile ? 90 : 160))) { const x = hash(i, 1, 37) * W, z = hash(i, 2, 38) * H, a = floor(x), b = floor(z); if (!clear(x, z) || !name(a, b) || crown(a, b) || top[b * W + a] > 0.1) continue; if ([[1, 0], [-1, 0], [0, -1]].some(([u, v]) => name(a + u, b + v) && crown(a + u, b + v))) frond(x, z, 0.5 + hash(i, 3) * 0.3); }
  for (const [i, g] of ferns.entries()) yield* many(g, mats.fern, fl[i]);
  const PAL = ['#e9e4da', '#6f63b8', '#d9b43a', '#c987a6'], fw = PAL.map(() => []); for (const o of kinds.flowers ?? []) { const [x, , z] = place(o); for (const i of range(8)) { const a = x + sin(i * 2.4) * (0.1 + i * 0.045), b = z - 0.5 + cos(i * 2.4) * (0.08 + i * 0.045); if (clear(a, b)) fw[floor(hash(o.x, o.y, i < 5 ? 1 : i) * 4)].push([a, level(a, b), b, 0.27 + hash(i, o.x) * 0.1, 0.24 + hash(a, b) * 0.1, 0.27, i, 0.25, 0]); } }
  for (const [i, l] of fw.entries()) yield* many(flower(PAL[i], i + 1), mats.solid, l, { cast: false });
  { const g = new THREE.CylinderGeometry(1, 1, 0.02, 5, 1); g.scale(0.62, 1, 1); const l = []; for (const i of range(fewer(mobile ? 900 : 1600))) { const x = hash(i, 4, 21) * W, z = hash(i, 5, 22) * H; if (at(1, x, z) > 0.3 || top[floor(z) * W + floor(x)] > 0.1 && !crown(floor(x), floor(z)) || vnoise(x * 0.7, z * 0.7, 23) < -0.15) continue; const s = 0.035 + hash(i, 6) * 0.03; l.push([x, level(x, z) + 0.025, z, s, 1, s, hash(i, 7) * 6.28, (hash(i, 8) - 0.5) * 0.7, (hash(i, 9) - 0.5) * 0.7, new THREE.Color(['#8a5424', '#a4702c', '#6e4020', '#94862e'][i % 4])]); } yield* many(paint(g.toNonIndexed(), '#ffffff', L.uni), mats.solid, l, { cast: false }); }

  // herbe, par plaques
  const lawn = [], per = mobile ? 26 : 44; for (let y = -2; y < H + 2; y++, yield) for (let x = -2; x < W + 2; x++) { const c = x < 0 || y < 0 || x >= W || y >= H; if (c && sky) continue; if (!c && homes.some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) continue; for (const k of range(c || crown(x, y) ? per >> 2 : per)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82); const p = at(0, a, b) + vnoise(a * 5, b * 5, 83) * 0.09; if (p > 0.45 || at(1, a, b) > 0.36 || sin(a * 0.51 + sin(b * 0.36) * 1.7) * sin(b * 0.47 + a * 0.2) > 0.25 && hash(a, b, 89) > 0.35) continue; const s = (0.1 + hash(a, b, 84) * 0.07 + max(0, fbm(a * 0.7, b * 0.7, 85)) * 0.14) * (1 - smooth(0.15, 0.5, p) * 0.5); lawn.push([a, level(a, b) - 0.01, b, 0.95, s, 0.95, hash(a, b, 86) * 6.28, 0, 0, new THREE.Color().setRGB(0.88 + hash(a, b, 87) * 0.26, 0.9 + hash(a, b, 88) * 0.2, 0.85)]); } }
  const lone = []; for (const o of kinds.tuft ?? []) { const [x, , z] = place(o); for (const k of range(5)) lone.push([x + (hash(k, o.x) - 0.5) * 0.3, 0, z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, 0.9, 0.3 + hash(k, o.x + o.y) * 0.12, 0.9, k]); }
  for (let y = 0; y < H; y++, y % 6 || (yield)) for (let x = 0; x < W; x++) for (const k of range(4)) { const a = x + hash(x * 3 + k, y, 91), b = y + hash(x, y * 3 + k, 92), m = at(1, a, b); if (!sky && m > 0.34 && m < 0.6 && vnoise(a * 0.9, b * 0.9, 93) > 0.12 && (mood !== FOREST || abs(a - 28) > 1.4) && at(2, a, b) < 0.5 && name(floor(a), floor(b)) !== 'lily') lone.push([a, -0.12, b, 1, 0.4 + hash(a, b, 94) * 0.3, 1, k]); }
  for (let i = lawn.length - 1; i > 0; i--) { const j = floor(hash(i, 3, 89) * (i + 1)), o = lawn[i]; lawn[i] = lawn[j]; lawn[j] = o; if (i % 8000 === 0) yield; } yield; // au hasard : alléger en retire un peu partout
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, mow(lawn), { cast: false, cell: 6 }); yield* many(tuft(11), mats.blades, lone, { cast: false });

  // rayons de soleil entre les arbres
  const rays = new THREE.Group(); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, 0, 0.5, 0, 0, -0.42, 0.55, 0, 0, 0.55, 0, 0.42, 0.55, 0, -0.34, 1, 0, 0, 1, 0, 0.34, 1, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 3, 4, 7, 3, 7, 6, 4, 5, 8, 4, 8, 7]); const l = []; for (const [x, z, w0] of mood.rays.filter((r) => r[0] < W && r[1] < H)) l.push([x, 0, z, w0, 6.5, 1, 0, -0.22, 0.5, new THREE.Color(mood.ray)]); const was = root.children.length; for (const m of yield* many(g, mats.halo, l, { cast: false })) m.receiveShadow = false; for (const m of root.children.slice(was)) rays.add(m); rays.renderOrder = 5; root.add(rays); }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // lucioles : un seul nuage de points
  const FLY = mobile ? 40 : 70, dots = new THREE.BufferGeometry(), dp = new Float32Array(FLY * 3), dc = new Float32Array(FLY * 3); dots.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dots.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  mats.dots = glowDots(0.24); const cloud = new THREE.Points(dots, mats.dots); cloud.frustumCulled = false; cloud.renderOrder = 6; root.add(cloud);
  const flyC = mood.fly.map((c) => new THREE.Color(c)); let last = 0;
  const bub = new THREE.Matrix4(), at0 = new THREE.Vector3(), turn0 = new THREE.Quaternion(), size0 = new THREE.Vector3();
  const twinkle = (time) => {
    const dt = min(0.1, max(0, time - last)); last = time;
    for (let i = 0; i < FLY; i++) { const x = hash(i, 1, 71) * W, z = hash(i, 2, 72) * H, ph = hash(i, 3, 73) * 6.28, t = still ? 0 : time, k = 0.35 + 0.35 * sin(t * 1.3 + ph), c = flyC[i % 2]; dp.set([x + sin(t * 0.3 + ph) * 0.8, 0.6 + hash(i, 4) * 1.3 + sin(t * 0.5 + ph * 2) * 0.25, z + cos(t * 0.24 + ph) * 0.8], i * 3); dc.set([c.r * k, c.g * k, c.b * k], i * 3); }
    dots.attributes.position.needsUpdate = dots.attributes.color.needsUpdate = true;
    if (pop) { for (const [i, [x, z, ph, r]] of bubbles.entries()) { const q = ((still ? 2 : time) * 0.32 + ph) % 1.6, s = q < 1 ? r * (0.25 + 0.75 * q) : 0; bub.compose(at0.set(x, -0.08, z), turn0, size0.set(s, s * 0.8, s)); pop.setMatrixAt(i, bub); } pop.instanceMatrix.needsUpdate = true; }
    sky?.tick(time, dt, still);
    for (const v of vines) { if (v.grow < 1 && v.grown()) v.grow = min(1, v.grow + dt * 0.8); const e = smooth(0, 1, v.grow); v.group.visible = v.grow > 0; v.group.scale.set(1, 0.3 + 0.7 * e, max(0.01, e)); }
  };

  const stamp = data.slice(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Suit la carte : buisson coupé ou repoussé. Renvoie false si la forêt est à refaire. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; const was = set.def(stamp[i]).name, is = set.def(now[i]).name; if (is === 'vine_bridge' || (is === 'cloud' && sky?.blow(i))) { stamp[i] = now[i]; data = now; continue; } if (!tagged[i] || (is !== 'bush' && was !== 'bush')) return false; stamp[i] = now[i]; data = now; for (const [m, k, at0] of tagged[i]) { m.setMatrixAt(k, is === 'bush' ? at0 : none); m.instanceMatrix.needsUpdate = true; } } return true; };
  const lighten = () => { rays.visible = false; for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); env.dispose(); };
  const haze = new THREE.Color(mood.haze);
  const frame = (time, look, far, sun) => { twinkle(time); G.tMask.value = mask; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = mood.expo; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
