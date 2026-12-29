// La Forêt des Murmures en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; sous-bois, Grand Chêne, rivière.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, blades, fernImage, leafImage, leaves, matter, pond, skyEnv, soil } from './matieres.js';
import { OWN, PICK, boulder, craft, fbm, flower, foliage, hash, house, paint, range, shop, smooth, tuft, vnoise, weld, yard, zones } from './atelier.js';

const { sin, cos, PI, hypot, floor, min, max, abs } = Math;
const geometry = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

/** Champignon : pied renflé, collerette, lamelles, chapeau ; `warts` : verrues de l'amanite. */
function shroom(p, x, z, s, { cap, stem = '#d9ccb0', gills = '#cdbd9c', warts = null, flat = 0.62, lean = 0, lit = null }) {
  const g = (pts, n = 20) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), n), rot = [lean * 0.5, x * 9, lean];
  p.as(L.uni, () => {
    p.put(g([[0, 0], [0.10, 0.01], [0.115, 0.07], [0.075, 0.18], [0.062, 0.42], [0.07, 0.56]], 12), stem, [x, -0.01, z], [s, s, s], rot);
    if (warts) p.put(g([[0.064, 0.40], [0.115, 0.355], [0.12, 0.345], [0.066, 0.37]], 12), stem, [x, 0, z], [s, s, s], rot);
    p.put(g([[0.06, 0.53], [0.20, 0.515], [0.30, 0.49]], 22), gills, [x, 0, z], [s, s, s], rot);
    const H = 0.30 * flat / 0.62; p.put(g([[0.305, 0.485], [0.32, 0.51], [0.30, 0.51 + H * 0.33], [0.235, 0.51 + H * 0.68], [0.13, 0.51 + H * 0.93], [0, 0.51 + H]], 22), cap, [x, 0, z], [s, s, s], rot);
    if (lit) { for (const i of range(9)) { const a = i * 2.4 + x * 5, q = Math.sqrt((i + 0.5) / 9) * 1.35; p.ball(lit, x + cos(a) * sin(q) * 0.31 * s - lean * 0.55 * s, (0.507 + cos(q) * H) * s, z + sin(a) * sin(q) * 0.31 * s + lean * 0.27 * s, 0.026 * s, 0.012 * s, 0.026 * s, undefined, true); } p.put(g([[0.302, 0.482], [0.322, 0.495], [0.305, 0.51]], 22), lit, [x, 0, z], [s, s, s], rot, true); }
    if (warts) for (const i of range(15)) { const a = i * 2.4 + x * 5, t = Math.sqrt((i + 0.6) / 15) * 0.93, q = t * PI / 2; p.ball(warts, x + cos(a) * sin(q) * 0.31 * s - lean * 0.55 * s, (0.505 + cos(q) * H) * s, z + sin(a) * sin(q) * 0.31 * s + lean * 0.27 * s, (0.018 + hash(i, x) * 0.02) * s, 0.013 * s, (0.018 + hash(i, z) * 0.018) * s); }
  });
}
const AMANITA = { cap: '#a01c12', warts: '#e4dac4' };
const MINE = {
  giant_shroom: (p) => { shroom(p, 0, -0.5, 1.6, { cap: '#6e3f7e', warts: '#cdbcd2', gills: '#bfa8b8', stem: '#d6cab8', flat: 0.56, lean: 0.07 }); shroom(p, 0.5, -0.24, 0.6, { cap: '#7a4c8a', gills: '#bfa8b8', flat: 0.9, lean: -0.12 }); shroom(p, -0.46, -0.42, 0.38, { cap: '#7a4c8a', gills: '#bfa8b8', flat: 1, lean: 0.16 }); },
  shrooms_glow: (p) => { for (const [x, z, s, c] of [[-0.14, -0.5, 0.78, '#46c8b8'], [0.16, -0.42, 0.6, '#6ad8a0'], [0.02, -0.25, 0.42, '#7ab4e4'], [-0.27, -0.33, 0.32, '#46c8b8'], [0.3, -0.62, 0.36, '#6ad8a0']]) shroom(p, x, z, s, { cap: c, stem: '#a9c4bc', gills: '#d8fff0', flat: 0.85, lean: (x + 0.05) * -0.5, lit: '#c8fff0' }); },
  stump: (p) => { OWN.stump(p); shroom(p, 0.36, -0.28, 0.42, { cap: '#a86a30', lean: -0.15 }); shroom(p, 0.27, -0.14, 0.3, { cap: '#b87a3a', lean: 0.12 }); },
  log: (p) => { OWN.log(p); for (const [x, z, s] of [[0.3, -0.2, 0.4], [0.42, -0.24, 0.28], [0.2, -0.17, 0.25]]) shroom(p, x, z, s, { cap: '#b87a3a', lean: (0.3 - x) }); },
  campfire: (p) => { for (const i of range(9)) p.as(L.roche, () => p.ball(new THREE.Color('#7d776c').multiplyScalar(0.8 + hash(i, 2) * 0.4), cos(i * 0.7) * 0.34, 0.06, -0.5 + sin(i * 0.7) * 0.32, 0.11, 0.085, 0.1)); p.as(L.ecorce, () => { for (const a of [0.3, 1.4, 2.5]) p.cyl('#3a2a20', 0, 0.13, -0.5, 0.045, 0.05, 0.52, [PI / 2, 0, a]); }, 1); p.cyl('#e0641a', 0, 0.3, -0.5, 0.005, 0.14, 0.4, undefined, true).cyl('#ffb43a', 0.03, 0.26, -0.47, 0.005, 0.09, 0.28, undefined, true).cyl('#ffe9a0', -0.02, 0.2, -0.45, 0.004, 0.05, 0.16, undefined, true); },
};
/** Fougère : des frondes qui partent du pied et retombent. */
function fern(n, seed) {
  const p = [], no = [], uv = [], col = [], idx = [];
  for (const i of range(n)) { const a = (i / n) * 2 * PI + (hash(i, seed) - 0.5) * 0.5, l = 0.50 + hash(i, seed, 2) * 0.18, up = 0.36 + hash(i, seed, 3) * 0.16, dx = cos(a), dz = sin(a), q = i % 2, k0 = p.length / 3, w = 0.125;
    for (const j of range(5)) { const t = j / 4, o = l * (t * 0.95), y = up * sin(t * PI * 0.72) * 1.05 + 0.01; for (const u of [-1, 1]) { p.push(dx * o - dz * w * u, y - 0.025 * t, dz * o + dx * w * u); no.push(dx * 0.35, 0.9, dz * 0.35); uv.push(q * 0.5 + (u + 1) * 0.25, 1 - t); const g = 0.42 + 0.68 * t; col.push(g, g, g); } if (j < 4) { const k = k0 + j * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', no, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(idx); return g;
}
/** Le tronc du Grand Chêne : remplit son rectangle au sol par ses racines, puis se resserre. Centre (0, 0), demi-tailles a × b. */
function oak(a, b, top, fine) {
  const N = fine ? 200 : 130, R = fine ? 46 : 30, P = [], I = [];
  for (let j = 0; j <= R; j++) { const t = j / R, y = -0.15 + top * t ** 1.5, k = 1 - smooth(0, 1, Math.pow(max(0, y) / 2.6, 0.55)); for (let i = 0; i <= N; i++) { const an = (i % N) / N * 2 * PI, c = cos(an), s = sin(an);
    const e = 2 + 5 * k, box = 1 / ((abs(c) / a) ** e + (abs(s) / b) ** e) ** (1 / e), slim = 1 / hypot(c / (a * 0.56), s / (b * 0.66)); const flare = smooth(top * 0.75, top, y) * 0.35;
    const root = (0.5 + 0.5 * cos(an * 13 + vnoise(c * 2, s * 2, 3) * 3)) ** 1.2, rib = (0.5 - abs(vnoise(c * 7 + 3, s * 7 + y * 0.25, 5))) * 0.34 + fbm(c * 9, s * 9 + y * 0.9, 9) * 0.16;
    let r = slim * (1 + flare) + (box - slim) * k * (0.34 + 0.66 * root) + rib * (0.7 + 0.3 * (1 - k)) + fbm(c * 5, s * 5 + y * 1.6, 13) * 0.3 * k; r = min(r, box * 1.02 + max(0, y - 2.5)); P.push(c * r, y, s * r); if (i < N && j < R) { const q = j * (N + 1) + i; I.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } } }
  return geometry(P, I);
}

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const frame0 = (l) => l.length && { x0: min(...l.map((c) => c[0])), x1: max(...l.map((c) => c[0])) + 1, y0: min(...l.map((c) => c[1])), y1: max(...l.map((c) => c[1])) + 1 };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.36, 0.45, 0.30], under: [0.10, 0.14, 0.05] }), top = view.decor.top; yield;
  const leaf0 = yield* leafImage(); yield; const fern0 = fernImage(); yield;
  const mats = { solid: matter({ forest: true }), soil: soil({ forest: true }), blades: blades({ forest: true }), leaves: leaves(leaf0), fern: leaves(fern0), pond: pond({ shallow: [0.06, 0.128, 0.105], deep: [0.009, 0.046, 0.072] }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root);

  const wet = (n) => n === 'river' || n === 'bridge', oakBox = frame0(find(/^oak_/)), shoe = Float32Array.from(top, (t) => min(1.7, t));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.5);
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b); return [n === 'path' || n === 'oak_door' ? 1 : 0, wet(n) ? 1 : 0, 0, shoe[b * W + a]]; }, [2, 3, 1, 4]); yield;
  const level = (x, z) => -0.55 * smooth(0.3, 0.85, at(1, x, z) + vnoise(x * 2.3, z * 2.3, 5) * 0.09) - 0.03 * smooth(0.35, 0.7, at(0, x, z)) + fbm(x * 0.8, z * 0.8, 8) * 0.035;
  { const e = 7, q = mobile ? 3 : 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } add(geometry(p, idx), mats.soil, { cast: false }); }
  yield;
  { const p = [], idx = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { let n = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n ||= wet(name(a + i, b + j)); if (!n) continue; const k = p.length / 3; p.push(a, -0.1, b, a + 1, -0.1, b, a + 1, -0.1, b + 1, a, -0.1, b + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.pond, { cast: false }); }

  // le Grand Chêne
  const n = mobile ? 54 : 78, balls = [foliage(n, 1), (yield, foliage(n, 2)), (yield, foliage(n, 3))], bl = [[], [], []], hearts = [];
  const green = (x, z, k) => new THREE.Color().setHSL(0.255 + hash(x, z, 51) * 0.06, 0.16, 0.58 + hash(x, z, 52) * 0.2, THREE.SRGBColorSpace).multiplyScalar(1.18 * k);
  const leaf = (x, y, z, rx, ry, k = 1, tint, tag) => { bl[floor(hash(x, z, 53) * 3)].push([x, y, z, rx * 1.06, ry * 1.06, rx * 1.06, hash(x, z, 54) * 6.28, 0, 0, tint ?? green(x, z, k), tag]); hearts.push([x, y, z, rx * 0.66, ry * 0.66, rx * 0.66, 0, 0, 0, undefined, tag]); };
  if (oakBox) { const { x0, x1, y0, y1 } = oakBox, cx = (x0 + x1) / 2, cz = (y0 + y1) / 2, a = (x1 - x0) / 2, b = (y1 - y0) / 2, [door] = find(/^oak_door$/), tall = 5.6; yield;
    const trunk = add(paint(oak(a, b, tall, !mobile), '#6b4f36', L.ecorce, 1), mats.solid); trunk.position.set(cx, 0, cz); yield;
    const p = shop(); p.as(L.ecorce, () => { for (const i of range(9)) { const t = (i / 9) * 2 * PI + 0.3, r = 1.9 + hash(i, 1) * 0.9, y = tall - 0.7 + hash(i, 2) * 0.5; p.tube('#644a32', [[cx + cos(t) * 0.9, y - 0.5, cz - 0.5 + sin(t) * 0.6], [cx + cos(t) * (a * 0.55), y + 0.35, cz - 0.6 + sin(t) * 1.1], [cx + cos(t) * (a * 0.62 + r * 0.6), y + 1.1, cz - 0.8 + sin(t) * 1.7]], 0.42, 0.13); } }, 1); yield; p.as(L.ecorce, () => {
      if (door) { const x = door[0] + 0.5, z = y1 - 0.16; for (const s of [-1, 1]) p.tube('#5a4129', [[x + s * 0.72, -0.05, z + 0.22], [x + s * 0.52, 0.45, z + 0.1], [x + s * 0.42, 0.95, z], [x, 1.32, z - 0.06]], 0.17, 0.14).tube('#5a4129', [[x + s * 0.6, 0, z + 0.1], [x + s * 0.72, 0.8, z - 0.05], [x + s * 0.3, 1.6, z - 0.3], [x + s * 0.5, 2.5, z - 0.75]], 0.16, 0.07); } }, 1);
    if (door) p.as(L.uni, () => p.put(new THREE.SphereGeometry(1, 18, 12), '#070504', [door[0] + 0.5, 0.46, y1 - 0.3], [0.5, 0.82, 0.32]));
    // champignons en étagère
    p.as(L.bois, () => { for (const i of range(7)) { const s = i < 4 ? 1 : -1, x = cx + s * (1.25 + hash(i, 5) * 0.75), y = (i < 4 ? 1.5 + i * 0.3 : 2.1 + (i - 4) * 0.34) + hash(i, 6) * 0.15; p.put(new THREE.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI / 2), '#c08a4a', [x, y, cz + b * (0.86 - y * 0.1)], [0.26, 0.07, 0.2]); } }, 0);
    yield; add((yield* p.weave()).solid, mats.solid);
    // la couronne : assez haute pour ne cacher que le tronc (la caméra regarde depuis le sud)
    for (const i of range(mobile ? 54 : 84)) { const t = i * 2.4, r = Math.sqrt((i + 0.5) / (mobile ? 54 : 84)), y = tall + 0.2 + (1 - r * r) * 1.7 + (hash(i, 7) - 0.5) * 0.9, x = cx + cos(t) * r * (a + 1.2), R = 0.72 + hash(i, 8) * 0.34; leaf(x, y, min(cz - 0.7 + sin(t) * r * (b + 0.8), y * 0.87 + 0.4 - R), R, R * 0.8, 1.02); } }
  yield;

  // la cabane du bûcheron
  { const box = frame0(find(/^(awning|roof_eave|cabin_wall|door)$/)), [door] = find(/^door$/); if (box) { const w = box.x1 - box.x0, cx = (box.x0 + box.x1) / 2, dx = door[0] + 0.5 - cx, p = shop(); yield* house(p, w, 2.85, { roof: '#7d6a3c', thatch: true, logs: true, door: dx / w, windows: [box.x0 + 0.7 - cx, box.x1 - 0.5 - cx].filter((v) => abs(v - dx) > 0.62), sign: true, seed: 11 }); yield* many((yield* p.weave()).solid, mats.solid, [[cx, 0, box.y1, 1, 1, 1]]); } }

  // pont de rondins
  { const box = frame0(find(/^bridge$/)); if (box) { const { x0, x1, y0, y1 } = box, p = shop(), l = y1 - y0 + 0.5, m = Math.round(l / 0.2); p.as(L.bois, () => { for (const s of [0.14, 0.86]) p.cyl('#5a4029', x0 + s * (x1 - x0), -0.08, (y0 + y1) / 2, 0.09, 0.09, l + 0.1, [PI / 2, 0, 0]); }, 2).as(L.bois, () => { for (const i of range(m)) p.cyl(new THREE.Color('#7a5a3a').multiplyScalar(0.8 + hash(i, 4) * 0.45), (x0 + x1) / 2 + (hash(i, 5) - 0.5) * 0.06, -0.02, y0 - 0.25 + (i + 0.5) * (l / m), 0.095, 0.1, x1 - x0 + 0.04, [0, 0, PI / 2]); for (const z of [y0 - 0.15, (y0 + y1) / 2, y1 + 0.15]) for (const s of [-1, 1]) p.cyl('#54402a', (x0 + x1) / 2 + s * ((x1 - x0) / 2 + 0.06), 0.1, z, 0.05, 0.065, 0.8); }, 0).as(L.chaume, () => { for (const s of [-1, 1]) { const x = (x0 + x1) / 2 + s * ((x1 - x0) / 2 + 0.06); p.tube('#b09a6c', [[x, 0.42, y0 - 0.15], [x, 0.33, (y0 * 3 + y1) / 4], [x, 0.42, (y0 + y1) / 2], [x, 0.33, (y0 + y1 * 3) / 4], [x, 0.42, y1 + 0.15]], 0.022); } }); add(p.geos().solid, mats.solid); } }
  yield;

  // objets
  const kinds = {}; for (const o of world.decor) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (/^(flowers|flowers_blue|tuft|pebbles|moss_rock|fern)$/.test(kind)) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(), l = list.map((o) => { const q = place(o); if (/shroom/.test(kind)) q[3] = q[4] = q[5] = 0.9 + hash(o.x, o.y, 2) * 0.2; return q; }); if (solid) yield* many(solid, mats.solid, l, { cell: 10 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 14 }); }
  { const p = shop(); shroom(p, -0.14, -0.6, 0.98, { ...AMANITA, lean: 0.05 }); shroom(p, 0.25, -0.27, 0.68, { ...AMANITA, lean: -0.12 }); shroom(p, -0.3, -0.24, 0.4, { ...AMANITA, flat: 1, lean: 0.12 }); const l = find(/^red_mushroom$/).map(([x, y]) => [x + 0.5, 0, y + 1, 1, 1, 1]); if (l.length) yield* many(p.geos().solid, mats.solid, l); }
  // lueurs au sol, sous les champignons lumineux, les lanternes et le feu
  { const g = new THREE.BufferGeometry(), P = [0, 0, 0], C = [1, 1, 1], I = []; for (const [k, r, v] of [[1, 0.4, 0.36], [2, 0.72, 0.09], [3, 1, 0]]) for (const i of range(20)) { const a = (i / 20) * 2 * PI; P.push(cos(a) * r, 0, sin(a) * r); C.push(v, v, v); const j = (i + 1) % 20, o = 1 + (k - 1) * 20; if (k === 1) I.push(0, o + j, o + i); else I.push(o - 20 + i, o - 20 + j, o + i, o + i, o - 20 + j, o + j); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const l = []; for (const [k, c, r] of [['shrooms_glow', '#1c5a50', 1.0], ['lantern', '#6a4418', 1.7], ['campfire', '#8a4414', 1.9]]) for (const o of kinds[k] ?? []) { const [x, , z] = place(o); l.push([x, 0.07, z - 0.45, r, 1, r, 0, 0, 0, new THREE.Color(c)]); } for (const m of yield* many(g, mats.halo, l, { cast: false })) m.receiveShadow = false; }

  // rochers
  const rocks = []; for (const i of range(6)) { rocks.push(boulder((i % 3) + 1, i > 2)); yield; } const rl = rocks.map(() => []), rock = (x, z, r, flat = 0.75) => rl[floor(hash(x, z, 3) * 3) + (r > 0.15 ? 3 : 0)].push([x, level(x, z) + r * 0.25, z, r, r * flat, r * 0.9, hash(x, z, 4) * 6.28, 0, 0, new THREE.Color().setScalar(0.78 + hash(x, z, 6) * 0.35)]);
  for (const o of kinds.moss_rock ?? []) { const [x, , z] = place(o); rock(x - 0.02, z - 0.5, 0.44, 0.9); rock(x + 0.33, z - 0.28, 0.2); rock(x - 0.32, z - 0.25, 0.13); }
  for (let y = 0; y < H; y++, yield) for (let x = 0; x < W; x++) for (const k of range(5)) { const a = x + hash(x * 5 + k, y, 41), b = y + hash(x, y * 5 + k, 42), m = at(1, a, b); if (abs(a - 23.5) < 0.8 && m > 0.2) continue; if (m > 0.3 && m < 0.54 && hash(a, b, 43) > 0.4) rock(a, b, 0.05 + hash(a, b, 44) ** 3 * 0.24); }
  for (const [i, l] of rl.entries()) yield* many(rocks[i], mats.solid, l);

  // arbres et buissons
  const trunks = [], crown = (x, y) => set.hasCrown(data[y * W + x]), open = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const d = set.def(data[y * W + x]); return !d.solid || !!d.props.cuttable; };
  const tree = (x, y, v, far) => { const r = hash(x, y, 61), cx = x + 0.5 + (hash(x, y, 62) - 0.5) * 0.16, cz = y + 0.55 + (hash(x, y, 63) - 0.5) * 0.12, k = 0.95 + r * 0.3, t = green(x, y, r > 0.82 ? 1.22 : 1); if (r > 0.9) t.lerp(new THREE.Color(1.5, 1.05, 0.55), 0.35); trunks.push([cx, 0, cz, 0.9 + r * 0.4, v * 1.1, 0.9 + r * 0.4, r * 6.28]); leaf(cx, 1.2 * k * v, cz, 0.6 * k, 0.5 * k * v, 1, t); leaf(cx + 0.2, 1.68 * k * v, cz - 0.08, 0.45 * k, 0.42 * k * v, 1, t); leaf(cx - 0.25, 1.5 * k * v, cz + 0.1, 0.4 * k, 0.36 * k * v, 1, t); if (!far && !mobile) leaf(cx + 0.27, 1.05 * k * v, cz + 0.18, 0.34 * k, 0.28 * k * v, 1, t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (crown(x, y)) tree(x, y, y === H - 1 ? 0.4 : open(x, y - 1) ? 0.58 : 1.05); else if (name(x, y) === 'bush') { const t = green(x, y, 1.12), tag = y * W + x || W * H; leaf(x + 0.5, 0.27, y + 0.5, 0.46, 0.38, 1, t, tag); leaf(x + 0.3, 0.2, y + 0.68, 0.3, 0.26, 1, t, tag); } }
  const exit = find(/^path$/).filter(([, y]) => y === H - 1).map(([x]) => x);
  yield;
  for (let y = -4; y < H + 7; y++) for (let x = -4; x < W + 4; x++) if ((x < 0 || y < 0 || x >= W || y >= H) && !(y >= H && exit.some((e) => abs(e - x) < 1)) && hash(x, y, 66) > (y >= H ? 0.03 : 0.14)) tree(x + (hash(x, y, 67) - 0.5) * 0.5, y + (hash(x, y, 68) - 0.5) * 0.4, y >= H ? 0.42 + min(2, y - H) * 0.12 : 1.1, true);
  { const p = shop(); p.lite = true; p.as(L.ecorce, () => { p.tube('#66492f', [[0, -0.05, 0], [0.04, 0.45, 0.02], [-0.03, 0.9, 0], [0.02, 1.35, 0]], 0.14, 0.06); for (const i of range(4)) p.tube('#5e432b', [[cos(i * 1.6) * 0.07, 0.2, sin(i * 1.6) * 0.07], [cos(i * 1.6) * 0.19, 0.05, sin(i * 1.6) * 0.19], [cos(i * 1.6) * 0.36, -0.05, sin(i * 1.6) * 0.34]], 0.075, 0.025); }, 1); yield* many(p.geos().solid, mats.solid, trunks); }
  for (const [i, g] of balls.entries()) yield* many(g, mats.leaves, bl[i]); yield* many(paint(weld(new THREE.IcosahedronGeometry(1, 1)), '#16240d', L.feuillage), mats.solid, hearts, { cast: false });

  // fougères, fleurs, feuilles mortes
  yield;
  const clear = (x, z) => at(1, x, z) < 0.22 && at(0, x, z) < 0.36, ferns = [fern(9, 1), fern(11, 2)], fl = [[], []];
  const frond = (x, z, s) => fl[floor(hash(x, z, 31) * 2)].push([x, level(x, z), z, s, s, s, hash(x, z, 32) * 6.28, 0, 0, new THREE.Color().setHSL(0.23 + hash(x, z, 33) * 0.07, 0.2, 0.66 + hash(x, z, 34) * 0.16, THREE.SRGBColorSpace).multiplyScalar(1.45)]);
  for (const o of kinds.fern ?? []) { const [x, , z] = place(o); frond(x, z - 0.5, 0.86 + hash(o.x, o.y, 35) * 0.3); if (hash(o.x, o.y, 36) > 0.5) frond(x + 0.28, z - 0.28, 0.5); }
  for (const i of range(mobile ? 90 : 160)) { const x = hash(i, 1, 37) * W, z = hash(i, 2, 38) * H, a = floor(x), b = floor(z); if (!clear(x, z) || !name(a, b) || crown(a, b) || top[b * W + a] > 0.1) continue; if ([[1, 0], [-1, 0], [0, -1]].some(([u, v]) => name(a + u, b + v) && crown(a + u, b + v))) frond(x, z, 0.5 + hash(i, 3) * 0.3); }
  for (const [i, g] of ferns.entries()) yield* many(g, mats.fern, fl[i]);
  const PAL = ['#e9e4da', '#6f63b8', '#d9b43a', '#c987a6'], fw = PAL.map(() => []); for (const o of kinds.flowers ?? []) { const [x, , z] = place(o); for (const i of range(8)) { const a = x + sin(i * 2.4) * (0.1 + i * 0.045), b = z - 0.5 + cos(i * 2.4) * (0.08 + i * 0.045); if (clear(a, b)) fw[floor(hash(o.x, o.y, i < 5 ? 1 : i) * 4)].push([a, level(a, b), b, 0.27 + hash(i, o.x) * 0.1, 0.24 + hash(a, b) * 0.1, 0.27, i, 0.25, 0]); } }
  for (const [i, l] of fw.entries()) yield* many(flower(PAL[i], i + 1), mats.solid, l, { cast: false });
  { const g = new THREE.CylinderGeometry(1, 1, 0.02, 5, 1); g.scale(0.62, 1, 1); const l = []; for (const i of range(mobile ? 900 : 1600)) { const x = hash(i, 4, 21) * W, z = hash(i, 5, 22) * H; if (at(1, x, z) > 0.3 || top[floor(z) * W + floor(x)] > 0.1 && !crown(floor(x), floor(z)) || vnoise(x * 0.7, z * 0.7, 23) < -0.15) continue; const s = 0.035 + hash(i, 6) * 0.03; l.push([x, level(x, z) + 0.025, z, s, 1, s, hash(i, 7) * 6.28, (hash(i, 8) - 0.5) * 0.7, (hash(i, 9) - 0.5) * 0.7, new THREE.Color(['#8a5424', '#a4702c', '#6e4020', '#94862e'][i % 4])]); } yield* many(paint(g.toNonIndexed(), '#ffffff', L.uni), mats.solid, l, { cast: false }); }

  // herbe, par plaques
  const lawn = [], per = mobile ? 26 : 44; for (let y = -2; y < H + 2; y++, yield) for (let x = -2; x < W + 2; x++) { const c = x < 0 || y < 0 || x >= W || y >= H; if (!c && /^(oak_.*|awning|roof_eave|cabin_wall|door|bridge)$/.test(name(x, y))) continue; for (const k of range(c || crown(x, y) ? per >> 2 : per)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82); const p = at(0, a, b) + vnoise(a * 5, b * 5, 83) * 0.09; if (p > 0.45 || at(1, a, b) > 0.36 || sin(a * 0.51 + sin(b * 0.36) * 1.7) * sin(b * 0.47 + a * 0.2) > 0.25 && hash(a, b, 89) > 0.35) continue; const s = (0.1 + hash(a, b, 84) * 0.07 + max(0, fbm(a * 0.7, b * 0.7, 85)) * 0.14) * (1 - smooth(0.15, 0.5, p) * 0.5); lawn.push([a, level(a, b) - 0.01, b, 0.95, s, 0.95, hash(a, b, 86) * 6.28, 0, 0, new THREE.Color().setRGB(0.88 + hash(a, b, 87) * 0.26, 0.9 + hash(a, b, 88) * 0.2, 0.85)]); } }
  const lone = []; for (const o of kinds.tuft ?? []) { const [x, , z] = place(o); for (const k of range(5)) lone.push([x + (hash(k, o.x) - 0.5) * 0.3, 0, z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, 0.9, 0.3 + hash(k, o.x + o.y) * 0.12, 0.9, k]); }
  for (let y = 0; y < H; y++, y % 6 || (yield)) for (let x = 0; x < W; x++) for (const k of range(4)) { const a = x + hash(x * 3 + k, y, 91), b = y + hash(x, y * 3 + k, 92), m = at(1, a, b); if (m > 0.34 && m < 0.6 && b < 14 && vnoise(a * 0.9, b * 0.9, 93) > 0.12 && abs(a - 23.5) > 1) lone.push([a, -0.12, b, 1, 0.4 + hash(a, b, 94) * 0.3, 1, k]); }
  for (let i = lawn.length - 1; i > 0; i--) { const j = floor(hash(i, 3, 89) * (i + 1)), o = lawn[i]; lawn[i] = lawn[j]; lawn[j] = o; if (i % 8000 === 0) yield; } yield; // au hasard : alléger en retire un peu partout
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, lawn, { cast: false, cell: 6 }); yield* many(tuft(11), mats.blades, lone, { cast: false });

  // rayons de soleil entre les arbres
  const rays = new THREE.Group(); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, 0, 0.5, 0, 0, -0.42, 0.55, 0, 0, 0.55, 0, 0.42, 0.55, 0, -0.34, 1, 0, 0, 1, 0, 0.34, 1, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 3, 4, 7, 3, 7, 6, 4, 5, 8, 4, 8, 7]); const l = []; for (const [x, z, w0] of [[4, 5, 1.5], [6.2, 9.5, 1.1], [14, 9, 1.4], [27.5, 9.5, 1.6], [34, 6, 1.3], [36.5, 12, 1.1], [5, 19, 1.4], [12.5, 18, 1.2], [27, 18, 1.5], [36, 20, 1.3]]) l.push([x, 0, z, w0, 6.5, 1, 0, -0.22, 0.5, new THREE.Color('#5a4e26')]); const was = root.children.length; for (const m of yield* many(g, mats.halo, l, { cast: false })) m.receiveShadow = false; for (const m of root.children.slice(was)) rays.add(m); rays.renderOrder = 5; root.add(rays); }

  const stamp = data.slice(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Suit la carte : buisson coupé ou repoussé. Renvoie false si la forêt est à refaire. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; const was = set.def(stamp[i]).name, is = set.def(now[i]).name; if (!tagged[i] || (is !== 'bush' && was !== 'bush')) return false; stamp[i] = now[i]; data = now; for (const [m, k, at0] of tagged[i]) { m.setMatrixAt(k, is === 'bush' ? at0 : none); m.instanceMatrix.needsUpdate = true; } } return true; };
  const lighten = () => { rays.visible = false; for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#b9cfa6');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.95; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
