// Prébois en semi-réaliste : mêmes cases, mêmes objets, mêmes hauteurs que dans le jeu ; seules les formes et les matières changent.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { hang } from '../pancartes.js';
import { G, L, matter, soil, blades, leafImage, leaves, pond, skyEnv } from './matieres.js';
import { OWN, PICK, boulder, craft, fbm, flower, foliage, hash, house, paint, range, shop, smooth, tuft, vnoise, weld } from './atelier.js';
import { treeCaps } from './voir.js';
import { fewer, mow, rarer, thin } from './sobre.js';

const { sin, cos, hypot, floor, min, max, abs } = Math;
const POPPY = ['#b8202a', '#e9e4da', '#e2b224', '#6f63b8', '#d889a6'];

// ------------------------------------------------------------------ tout le village
/**
 * Fabrique le village petit à petit : chaque `yield` rend la main au jeu (voir View3D). Valeur finale :
 * { root, sync(data), lighten(), dispose() }.
 */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name); const crown = (x, y) => set.hasCrown(data[y * W + x]);
  const root = new THREE.Group(); const env = skyEnv(view.gl); const top = view.decor.top; yield;
  const leaf0 = yield* leafImage(); yield; const mats = { solid: matter(), soil: soil(), blades: blades(), leaves: leaves(leaf0), pond: pond(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) }; for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env;
  const add = (geo, mat, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  const V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), C = new THREE.Color();
  /** Pose n copies, par blocs de terrain : seuls les blocs visibles sont dessinés. */
  const tagged = {}; // case → ses feuilles, pour un buisson coupé
  const many = function* (geo, mat, list, { cast = true, cell = 9 } = {}) { const by = {}, made = []; let c = 0; for (const o of list) { (by[`${floor(o[0] / cell)},${floor(o[2] / cell)}`] ??= []).push(o); if (++c % 4000 === 0) yield; } for (const l of Object.values(by)) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, tint, tag], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); m.setColorAt(i, tint ?? C.set('#fff')); if (tag) (tagged[tag] ??= []).push([m, i, M.clone()]); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); made.push(m); yield; } return made; };

  // carte des zones : chemin, eau, potager, hauteur (coins sombres)
  const K = 8, w = W * K, h = H * K, ch = [0, 1, 2, 3].map(() => new Float32Array(w * h)); const shoe = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) shoe[i] = min(1.7, top[i]); for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], /^(house|windmill)/.test(o.kind) ? 1.5 : 0.55);
  const wet = (n) => /^(water|bridge_broken|bridge)$/.test(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = floor(x / K), b = floor(y / K), n = name(a, b), i = y * w + x; ch[0][i] = /^path/.test(n) || n === 'cave_mouth' ? 1 : 0; ch[1][i] = wet(n) ? 1 : 0; ch[3][i] = shoe[b * W + a]; }
  for (const o of world.decor) if (o.kind === 'garden') for (let y = floor((o.y + 0.1) * K); y < (o.y + o.h) * K; y++) for (let x = o.x * K; x < (o.x + o.w) * K; x++) ch[2][y * w + x] = 1;
  const blur = function* (s, r) { for (let q = 0; q < 2; q++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = s.slice(); for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { let t = 0; for (let k = -r; k <= r; k++) t += o[min(h - 1, max(0, y + k * dy)) * w + min(w - 1, max(0, x + k * dx))]; s[y * w + x] = t / (2 * r + 1); } if (y % 32 === 31) yield; } } };
  yield; yield* blur(ch[0], 2); yield* blur(ch[1], 3); yield* blur(ch[2], 1); yield* blur(ch[3], 4);
  const px = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) for (let k = 0; k < 4; k++) px[i * 4 + k] = min(255, ch[k][i] * (k === 3 ? 85 : 255)); const mask = new THREE.DataTexture(px, w, h); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const at = (k, x, z) => { const u = max(0, min(w - 1.001, x * K - 0.5)), v = max(0, min(h - 1.001, z * K - 0.5)), X = floor(u), Y = floor(v), a = u - X, b = v - Y, s = ch[k], i = Y * w + X; return (s[i] * (1 - a) + s[i + 1] * a) * (1 - b) + (s[i + w] * (1 - a) + s[i + w + 1] * a) * b; };
  const level = (x, z) => -0.55 * smooth(0.3, 0.85, at(1, x, z) + vnoise(x * 2.3, z * 2.3, 5) * 0.07) - 0.028 * smooth(0.35, 0.7, at(0, x, z)) + fbm(x * 0.8, z * 0.8, 8) * 0.02;

  yield;
  // terrain
  { const e = 7, q = mobile ? 3 : 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = new Float32Array((nx + 1) * (nz + 1) * 3), idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.set([x, level(x, z), z], (j * (nx + 1) + i) * 3); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mats.soil, { cast: false }); }
  yield;
  // eau
  { const cells = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n ||= wet(name(x + a, y + b)); if (n && name(x, y) !== 'cave_mouth') cells.push([x, y]); } const p = [], idx = []; cells.forEach(([x, y], i) => { p.push(x, -0.1, y, x + 1, -0.1, y, x + 1, -0.1, y + 1, x, -0.1, y + 1); idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mats.pond, { cast: false }); }

  // maisons, objets
  yield* hang('overworld', root, mats.solid, shop, L); // les pancartes des toits
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  const SKIP = /^(flowers|flowers_blue|tuft|pebbles|moss_rock|apple_tree)$/;
  for (const [kind, list] of Object.entries(kinds)) { if (SKIP.test(kind)) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(OWN[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(); if (solid) yield* many(solid, mats.solid, list.map(place), { cell: 10 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false, cell: 14 }); }
  { let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (/^(awning|roof_eave|shopfront|shop_entrance)$/.test(name(x, y))) (x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y0 = min(y0, y)), (y1 = max(y1, y)); let q = x0; while (name(q, y1) !== 'shop_entrance') q++;
    const p = shop(), ww = x1 - x0, cx = (x0 + x1) / 2; yield* house(p, ww, 2.85, { roof: '#8f733e', wall: '#e2d2ae', thatch: true, door: (q + 0.5 - cx) / ww, windows: [x0 + 0.62 - cx, x0 + 1.4 - cx, x1 - 0.6 - cx].filter((v) => abs(v - (q + 0.5 - cx)) > 0.6), sign: true, seed: 7 }); p.as(L.bois, () => { p.box('#3e2c1c', q + 0.5 - cx, 1.42, 0.02, 0.9, 0.3, 0.06, undefined, 0.2); }).as(L.uni, () => { p.ball('#c89a3a', q + 0.5 - cx, 1.42, 0.06, 0.1, 0.1, 0.03).ball('#b03a30', q + 0.26 - cx, 1.42, 0.06, 0.07, 0.08, 0.03).ball('#54708a', q + 0.74 - cx, 1.42, 0.06, 0.07, 0.08, 0.03); }); yield* many((yield* p.weave()).solid, mats.solid, [[cx, 0, y1 + 0.82, 1, 1, 1]]); }

  yield;
  // falaise : un vrai relief creusé, avec l'entrée de la grotte étayée
  { const cl = (x, y) => (name(x, y) === 'cliff' ? top[y * W + x] : 0); let x0 = 99, y0 = 99, x1 = 0, y1 = 0, mouth = null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (name(x, y) === 'cliff') (x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y0 = min(y0, y)), (y1 = max(y1, y + 1)); if (name(x, y) === 'cave_mouth') mouth = [x, y]; }
    const q = mobile ? 9 : 12, nx = (x1 - x0 + 1) * q, nz = (y1 - y0 + 1) * q, p = [], idx = []; for (let j = 0; j <= nz; j++, j % 3 || (yield)) for (let i = 0; i <= nx; i++) { const x = x0 - 0.5 + i / q, z = y0 - 0.5 + j / q; const near = mouth ? smooth(0.55, 1.6, hypot((x - mouth[0] - 0.5) * 1.0, max(0, abs(z - mouth[1] - 0.3) - 0.2))) : 1; const a = x + fbm(x * 1.7, z * 1.7, 11) * 0.42 * near, b = z + fbm(x * 1.7, z * 1.7, 15) * 0.36 * near - 0.05; let hh = cl(floor(a), floor(b)); if (hh > 0) { const s = 0.22; hh = (hh * 2 + [[s, 0], [-s, 0], [0, s], [0, -s]].reduce((t, [u, v]) => t + (cl(floor(a + u), floor(b + v)) || hh * 0.72), 0)) / 6; hh = max(0.12, hh * 1.06 + (0.5 - abs(vnoise(x * 1.9, z * 1.9, 21))) * 0.34 * min(1, hh) - 0.1 + fbm(x * 4, z * 4, 25) * 0.12); } else hh = -0.35; p.push(x + vnoise(x * 6, z * 6, 31) * 0.03, hh, z + vnoise(x * 6, z * 6, 33) * 0.03); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } }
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
  const rocks = []; for (const i of range(6)) { rocks.push(boulder((i % 3) + 1, i > 2)); yield; } const rl = [[], [], [], [], [], []]; const rock = (x, z, r, i = 0, flat = 0.75) => rl[floor(hash(x, z, 3) * 3) + (r > 0.15 ? 3 : 0)].push([x, level(x, z) + r * 0.25, z, r, r * flat, r * 0.9, hash(x, z, 4) * 6.28, 0, 0, new THREE.Color().setScalar(0.82 + hash(x, z, 6) * 0.35)]);
  for (const o of kinds.moss_rock ?? []) { const [x, , z] = place(o); rock(x - 0.02, z - 0.5, 0.42, 0, 0.9); rock(x + 0.33, z - 0.28, 0.18); rock(x - 0.32, z - 0.25, 0.12); }
  for (const o of kinds.pebbles ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.11], [0.12, -0.55, 0.14], [0.2, -0.32, 0.08], [-0.02, -0.25, 0.05]]) rock(x + a, z + b, r); }
  for (let y = 0; y < H; y++, yield) for (let x = 0; x < W; x++) for (const k of range(5)) { const a = x + hash(x * 5 + k, y, 41), b = y + hash(x, y * 5 + k, 42), m = at(1, a, b), pm = at(0, a, b); if (m > 0.3 && m < 0.52 && hash(a, b, 43) > rarer(0.35)) rock(a, b, 0.05 + hash(a, b, 44) ** 3 * 0.2); else if (pm > 0.25 && pm < 0.5 && hash(a, b, 45) > rarer(0.75)) rock(a, b, 0.03 + hash(a, b, 46) * 0.05); }
  for (const [i, l] of rl.entries()) yield* many(rocks[i], mats.solid, l);

  // arbres, buissons
  const n = mobile ? 54 : 78, balls = [foliage(n, 1), (yield, foliage(n, 2)), (yield, foliage(n, 3))], bl = [[], [], []], trunks = [], apples = [], hearts = []; const heart = paint(weld(new THREE.IcosahedronGeometry(1, 1)), '#1c2a0e', L.feuillage);
  const green = (x, z, k) => new THREE.Color().setHSL(0.235 + hash(x, z, 51) * 0.05, 0.12, 0.62 + hash(x, z, 52) * 0.2, THREE.SRGBColorSpace).multiplyScalar(1.38 * k); const leaf = (x, y, z, rx, ry, k = 1, tint, tag) => { const i = floor(hash(x, z, 53) * 3); bl[i].push([x, y, z, rx * 1.06, ry * 1.06, rx * 1.06, hash(x, z, 54) * 6.28, 0, 0, tint ?? green(x, z, k), tag]); hearts.push([x, y, z, rx * 0.66, ry * 0.66, rx * 0.66, 0, 0, 0, undefined, tag]); };
  const open = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const d = set.def(data[y * W + x]); return !d.solid || !!d.props.cuttable; };
  const tree = (x, y, v, far) => { const r = hash(x, y, 61), cx = x + 0.5 + (hash(x, y, 62) - 0.5) * 0.12, cz = y + 0.55 + (hash(x, y, 63) - 0.5) * 0.1, k = 0.92 + r * 0.25, t = green(x, y, 1); trunks.push([cx, 0, cz, 1, v, 1, r * 6.28]); leaf(cx, 1.12 * k * v, cz, 0.6 * k, 0.55 * k * v, 1, t); leaf(cx + 0.2, 1.55 * k * v, cz - 0.08, 0.44 * k, 0.42 * k * v, 1, t); leaf(cx - 0.24, 1.42 * k * v, cz + 0.12, 0.4 * k, 0.36 * k * v, 1, t); if (!far && !mobile) leaf(cx + 0.27, 0.98 * k * v, cz + 0.2, 0.34 * k, 0.3 * k * v, 1, t); };
  const low = treeCaps(world.entities);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (crown(x, y)) tree(x, y, low(x, y, open(x, y - 1) ? 0.62 : 1)); else if (name(x, y) === 'bush') { const t = green(x, y, 1.05), tag = y * W + x || W * H; leaf(x + 0.5, 0.27, y + 0.5, 0.46, 0.38, 1, t, tag); leaf(x + 0.3, 0.2, y + 0.68, 0.3, 0.26, 1, t, tag); } }
  yield;
  for (let y = -4; y < H + 3; y++) for (let x = -4; x < W + 4; x++) if ((x < 0 || y < 0 || x >= W || y >= H) && !(x < 0 && abs(y - 6) < 2) && hash(x, y, 66) > 0.12) tree(x + (hash(x, y, 67) - 0.5) * 0.5, y + (hash(x, y, 68) - 0.5) * 0.4, y >= H ? 0.8 : 1.05, true);
  const apple = (p) => p.as(L.ecorce, () => { p.tube('#6a4e36', [[0, -0.05, 0], [0.03, 0.4, 0], [-0.02, 0.75, 0.02], [0.02, 1.1, 0]], 0.13, 0.05); p.tube('#6a4e36', [[0, 0.6, 0], [0.18, 0.85, 0.04], [0.3, 1.1, 0.02]], 0.055, 0.025); p.tube('#6a4e36', [[0, 0.55, 0], [-0.17, 0.8, 0.02], [-0.3, 1.02, 0.05]], 0.05, 0.025); for (const i of range(5)) p.tube('#644a32', [[cos(i * 1.26) * 0.07, 0.16, sin(i * 1.26) * 0.07], [cos(i * 1.26) * 0.16, 0.03, sin(i * 1.26) * 0.16], [cos(i * 1.26) * 0.28, -0.05, sin(i * 1.26) * 0.28]], 0.06, 0.02); }, 1); const tp = shop(); tp.lite = true; apple(tp);
  for (const o of kinds.apple_tree ?? []) { const [x, , z] = place(o), t = green(x, z, 1.05); trunks.push([x, 0, z - 0.5, 1.15, 1, 1.15, hash(x, z) * 6.28]); for (const [a, b, c, r, q] of [[0, 1.3, -0.5, 0.58, 0.48], [-0.32, 1.15, -0.35, 0.38, 0.33], [0.36, 1.2, -0.45, 0.37, 0.33], [0.05, 1.62, -0.45, 0.38, 0.28]]) leaf(x + a, b, z + c, r, q, 1, t); for (const [a, b, c] of [[-0.36, 1.12, 0.06], [0.05, 1.3, 0.12], [0.42, 1.18, -0.04], [-0.12, 1.66, -0.06], [0.28, 1.58, -0.08], [-0.55, 1.28, -0.1], [0.18, 1.04, 0.08]]) apples.push([x + a, b, z + c, 0.062, 0.058, 0.062, a * 9]); }
  yield* many(tp.geos().solid, mats.solid, trunks.filter((t) => t[3] > 1)); { const p = shop(); p.lite = true; p.as(L.ecorce, () => p.cyl('#6a4e36', 0, 0.5, 0, 0.07, 0.13, 1.1).cyl('#644a32', 0, 0.03, 0, 0.12, 0.24, 0.18), 1); yield* many(p.geos().solid, mats.solid, trunks.filter((t) => t[3] === 1)); } for (const [i, g] of balls.entries()) yield* many(g, mats.leaves, bl[i]); yield* many(heart, mats.solid, hearts, { cast: false });
  { const p = shop(); p.as(L.uni, () => { p.ball('#a8231c', 0, 0, 0, 1).cyl('#4a3420', 0, 1.1, 0, 0.06, 0.08, 0.5); }); yield* many(p.geos().solid, mats.solid, apples); }

  // fleurs : aux mêmes endroits que dans le jeu
  const fl = POPPY.map(() => []); const bloom = (x, z, i, s) => { if (at(1, x, z) > 0.25 || at(0, x, z) > 0.42) return; fl[i].push([x, level(x, z), z, s, s * (0.8 + hash(x, z, 71) * 0.4), s, hash(x, z, 72) * 6.28, 0.25 + (hash(x, z, 73) - 0.5) * 0.4, (hash(x, z, 74) - 0.5) * 0.4, new THREE.Color().setScalar(0.9 + hash(x, z, 75) * 0.2)]); };
  for (const [k, pal] of [['flowers', [4, 1, 2, 0]], ['flowers_blue', [3, 3, 1]]]) for (const o of kinds[k] ?? []) { const [x, , z] = place(o); for (const i of range(9)) bloom(x + sin(i * 2.4) * (0.1 + i * 0.045), z - 0.5 + cos(i * 2.4) * (0.08 + i * 0.045), pal[floor(hash(o.x, o.y, i < 6 ? 1 : i) * pal.length)], 0.3 + hash(i, o.x, 76) * 0.1); }
  for (const i of range(fewer(110))) { const x = 1 + hash(i, 1, 77) * (W - 2), z = 1 + hash(i, 2, 78) * (H - 2); if (top[floor(z) * W + floor(x)] < 0.1) bloom(x, z, [1, 2, 2][i % 3], 0.2 + hash(i, 3) * 0.06); }
  for (const [i, l] of fl.entries()) yield* many(flower(POPPY[i], i), mats.solid, l, { cast: false });

  // herbe : des touffes de vrais brins, plus hautes là où le jeu dessine une touffe
  const lawn = [], per = mobile ? 30 : 50; for (let y = -2; y < H + 2; y++, yield) for (let x = -2; x < W + 2; x++) { const c = x < 0 || y < 0 || x >= W || y >= H; if (!c && /^(cliff|awning|roof_eave|shopfront|shop_entrance|cave_mouth|bridge.*)$/.test(name(x, y))) continue; const N = c || crown(x, y) ? per >> 2 : per; for (const k of range(N)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82); const p = at(0, a, b) + vnoise(a * 5, b * 5, 83) * 0.09; if (p > 0.47 || at(1, a, b) > 0.36 || at(2, a, b) > 0.3) continue; const s = (0.1 + hash(a, b, 84) * 0.06 + max(0, fbm(a * 0.7, b * 0.7, 85)) * 0.12) * (1 - smooth(0.15, 0.5, p) * 0.55); lawn.push([a, level(a, b) - 0.01, b, 0.95, s, 0.95, hash(a, b, 86) * 6.28, 0, 0, new THREE.Color().setRGB(0.88 + hash(a, b, 87) * 0.26, 0.9 + hash(a, b, 88) * 0.2, 0.85)]); } }
  const lone = []; for (const o of kinds.tuft ?? []) { const [x, , z] = place(o); for (const k of range(5)) lone.push([x + (hash(k, o.x) - 0.5) * 0.3, 0, z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, 0.9, 0.3 + hash(k, o.x + o.y) * 0.12, 0.9, k, 0, 0, new THREE.Color(1.05, 1.0, 0.8)]); }
  // roseaux au bord de l'étang
  for (let y = 0; y < 6; y++) for (let x = 24; x < 40; x++) for (const k of range(6)) { const a = x + hash(x * 3 + k, y, 91), b = y + hash(x, y * 3 + k, 92), m = at(1, a, b); if (m > 0.34 && m < 0.6 && vnoise(a * 0.9, b * 0.9, 93) > 0.05) lone.push([a, -0.12, b, 1, 0.45 + hash(a, b, 94) * 0.3, 1, k, 0, 0, new THREE.Color(0.95, 1.0, 0.9)]); }
  for (let i = lawn.length - 1; i > 0; i--) { const j = floor(hash(i, 3, 89) * (i + 1)), o = lawn[i]; lawn[i] = lawn[j]; lawn[j] = o; if (i % 8000 === 0) yield; } yield; // au hasard : alléger en retire un peu partout
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, mow(lawn), { cast: false, cell: 6 }); yield* many(tuft(11), mats.blades, lone, { cast: false });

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
  const haze = new THREE.Color('#c4d6e2');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.92; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
