// Le Mont Givré en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; neige, glace, roche et sapins ont de vraies matières.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { hang } from '../pancartes.js';
import { G, L, blades, firImage, icefield, leaves, matter, pond, skyEnv, snowfield } from './matieres.js';
import { OWN, boulder, calm, craft, fbm, guess, hash, range, shop, smooth, tuft, vnoise } from './atelier.js';
import { rarer, thin } from './sobre.js';

const { sin, cos, PI, hypot, floor, min, max, abs } = Math;
const SNOW = '#ccd6e5', ICE = '#6fb2d6';
const PEAK = /^peak$/;

/** Bloc de neige taillé, posé sur un dôme (rayons a, b, c) : de l'angle t0 à t1 autour, p0 à p1 en hauteur. */
function block(t0, t1, p0, p1, [a, b, c]) {
  const at = (t, p, k) => [cos(t) * cos(p) * a * k, sin(p) * b * k, sin(t) * cos(p) * c * k];
  const nx = 4, ny = 2, P = [], I = [], cut = 0.035, dt = min(0.03 / max(0.25, cos(p1)), (t1 - t0) * 0.2), dp = 0.028; const grid = [];
  // la face, puis son bord biseauté
  for (let j = 0; j <= ny + 2; j++) for (let i = 0; i <= nx + 2; i++) {
    const rim = i === 0 || j === 0 || i === nx + 2 || j === ny + 2, u = max(0, min(1, (i - 1) / nx)), v = max(0, min(1, (j - 1) / ny)); let t = t0 + dt + (t1 - t0 - 2 * dt) * u, p = p0 + dp + (p1 - p0 - 2 * dp) * v;
    if (i === 0) t = t0 + dt * 0.25; if (i === nx + 2) t = t1 - dt * 0.25; if (j === 0) p = p0 + dp * 0.25; if (j === ny + 2) p = p1 - dp * 0.25;
    grid.push(P.length / 3); P.push(...at(t, p, rim ? 1 - cut * 1.7 : 1 + vnoise(t * 9, p * 11, 3) * 0.008));
    if (i && j) { const k = j * (nx + 3) + i, q = nx + 3; I.push(k - q - 1, k - 1, k - q, k - q, k - 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Igloo : assises de blocs décalées, neige soufflée au pied, tunnel d'entrée. */
function* igloo(p, w, d, door, seed) {
  const R = [w / 2, min(1.9, w * 0.45), d / 2 + 0.1], rows = w > 3 ? 7 : 6;
  p.as(L.neige, () => p.put(new THREE.SphereGeometry(1, 28, 10, 0, PI * 2, 0, PI / 2), '#8fa9cc', [0, 0, 0], R.map((r) => r * 0.945)));
  for (const j of range(rows)) {
    p.as(L.neige, () => { const p0 = (j / rows) * 1.42, p1 = ((j + 1) / rows) * 1.42, n = max(5, Math.round((2 * PI * w / 2 * cos((p0 + p1) / 2)) / (w > 3 ? 0.78 : 0.68)));
      for (const i of range(n)) { const o = (j % 2) * 0.5 + hash(j, seed, 1) * 0.3, t = (k) => ((k + o + (hash(k % n, j, seed) - 0.5) * 0.16) / n) * 2 * PI; p.put(block(t(i), i === n - 1 ? t(0) + 2 * PI : t(i + 1), p0, p1, R), new THREE.Color(SNOW).multiplyScalar(1.05 + hash(i, j, seed + 2) * 0.13), [0, 0, 0]); } });
    yield;
  }
  p.as(L.neige, () => {
    p.put(new THREE.SphereGeometry(1, 14, 6, 0, PI * 2, 0, PI / 2), SNOW, [0, R[1] * 0.975, 0], [R[0] * 0.17, R[1] * 0.045, R[2] * 0.17]);
    // congère au pied
    { const N = 64, Z = 6, P = [], I = []; for (let i = 0; i <= N; i++) { const a = (i / N) * 2 * PI, near = door == null ? 1 : smooth(0.3, 0.62, abs(((a - PI / 2 + 3 * PI) % (2 * PI)) - PI)), c = cos(a), q = sin(a), e = (0.42 + vnoise(c * 2.2 + seed, q * 2.2, 6) * 0.2) * near + 0.02, u = (0.2 + vnoise(c * 3.1, q * 3.1 + seed, 7) * 0.12) * near + 0.01; for (let k = 0; k <= Z; k++) { const t = k / Z; P.push(c * (R[0] * 0.965 + e * t), u * (1 - t) ** 1.8 + 0.05 * (1 - t) - 0.05 * t * t, q * (R[2] * 0.965 + e * t)); if (i < N && k < Z) { const m = i * (Z + 1) + k; I.push(m, m + Z + 1, m + 1, m + 1, m + Z + 1, m + Z + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); p.put(g, SNOW, [0, 0, 0]); }
    if (door == null) return;
    const z0 = d / 2 - 0.42, len = 0.72; for (const q of [0, 1]) for (const i of range(7)) { const a = (i / 7) * PI, b = ((i + 1) / 7) * PI, m = (a + b) / 2; p.box(new THREE.Color(SNOW).multiplyScalar(0.88 + hash(i, q, seed + 9) * 0.14), door + cos(m) * 0.54, sin(m) * 0.6, z0 + (q + 0.5) * len / 2, 0.17, 0.3 + (i === 3 ? 0.02 : 0), len / 2 - 0.015, [0, 0, m], 0.25); }
  });
  if (door != null) p.as(L.uni, () => p.put(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 18, 1, false, -PI / 2, PI).rotateX(-PI / 2).scale(1, 1.1, 1), '#0a1018', [door, 0, d / 2 + 0.13]));
}
/** Cristal de glace à six pans, pointe taillée. */
export const shard = (p, x, z, h, r, lean = 0, turn = 0, c = ICE) => p.as(L.glace, () => { const g = new THREE.CylinderGeometry(r * 0.78, r, h * 0.8, 6, 1).toNonIndexed(); g.computeVertexNormals(); const t = new THREE.ConeGeometry(r * 0.78, h * 0.26, 6, 1).translate(r * 0.12, h * 0.53, 0).toNonIndexed(); t.computeVertexNormals(); for (const [q, k] of [[g, 1], [t, 1.25]]) p.put(q.translate(0, h * 0.4, 0), new THREE.Color(c).multiplyScalar(k), [x, -0.03, z], [1, 1, 1], [lean * 0.5 * cos(turn), turn, -lean]); });
/** Sapin : verticilles de branches enneigées qui retombent. Unité : hauteur 2. */
function fir(seed, dense) {
  const p = [], no = [], uv = [], col = [], idx = [], v = new THREE.Vector3(), T = dense ? 13 : 10; let k = 0;
  for (const j of range(T - 1)) { const t = j / (T - 1), y = 0.34 + t * 1.58, R = 0.70 * (1 - t) ** 0.8 + 0.07, n = max(4, Math.round((dense ? 10 : 8) * (1 - t * 0.55)));
    for (const i of range(n)) { const a = ((i + (j % 2) * 0.5 + (hash(i, j, seed) - 0.5) * 0.5) / n) * 2 * PI, r = R * (0.84 + hash(j, i, seed + 1) * 0.3), W = r * 0.46 + (t > 0.9 ? 0.0 : 0.05), drop = 0.36 + 0.24 * (1 - t) - (t > 0.9 ? 0.9 : 0), q = floor(hash(i, j, seed + 2) * 4), dx = cos(a), dz = sin(a), s = 0.72 + 0.28 * t;
      for (const [f, e] of [[0, 0], [0.55, 0.42], [1, 1]]) for (const u of [-1, 1]) { const o = f * r, hh = y - e * drop * r + (t > 0.9 ? f * 0.14 : 0) - abs(u) * 0.05 * f; p.push(dx * o - dz * W * u, hh, dz * o + dx * W * u); v.set(dx * 0.75, 0.75, dz * 0.75).normalize(); no.push(v.x, v.y, v.z); uv.push((q % 2) * 0.5 + (u + 1) * 0.25, (q >> 1) * 0.5 + 0.5 - f * 0.5); const g = (0.34 + 0.72 * f) * s; col.push(g, g, g * 1.04); }
      for (const b of [0, 2]) idx.push(k + b, k + b + 1, k + b + 2, k + b + 2, k + b + 1, k + b + 3); k += 6; } }
  for (const i of range(3)) { const a = (i / 3) * PI, dx = cos(a), dz = sin(a); for (const [f, y] of [[0, 1.62], [1, 2.06]]) for (const u of [-1, 1]) { p.push(dx * u * 0.13, y, dz * u * 0.13); no.push(0, 1, 0.3); uv.push((u + 1) * 0.25, 0.5 - f * 0.5); const g = 0.7 + 0.3 * f; col.push(g, g, g); } idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); k += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const white = (c) => (/^#f+$/i.test(c) ? [L.neige, new THREE.Color(SNOW)] : guess(c));
const lamp = (p) => OWN.lantern(p);
export const MINE = {
  lantern: lamp, log: OWN.log,
  ice_crystals: (p) => { shard(p, 0, -0.54, 0.9, 0.15, 0.04, 0.3); shard(p, -0.2, -0.42, 0.56, 0.11, -0.36, 0.9); shard(p, 0.21, -0.42, 0.64, 0.11, 0.32, 0.2); shard(p, 0.05, -0.28, 0.32, 0.075, 0.12, 1.2); shard(p, -0.1, -0.68, 0.45, 0.09, -0.2, 0.5); },
  woodpile: (p) => { for (const [x, y] of [[-0.42, 0.14], [-0.14, 0.14], [0.14, 0.14], [0.42, 0.14], [-0.28, 0.38], [0, 0.38], [0.28, 0.38], [-0.14, 0.61], [0.14, 0.61]]) { const z = -0.5 + (hash(x, y) - 0.5) * 0.07; p.as(L.ecorce, () => p.cyl('#6a4e34', x, y, z, 0.135, 0.135, 0.72, [PI / 2, 0, 0]), 2).as(L.bois, () => p.cyl('#c09a68', x, y, z + 0.362, 0.118, 0.118, 0.012, [PI / 2, 0, 0]), 0); } },
  snowman: (p) => { p.as(L.neige, () => { for (const [y, r] of [[0.27, 0.35], [0.73, 0.25], [1.06, 0.185]]) { const g = new THREE.SphereGeometry(1, 20, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + fbm(P.getX(i) * 2 + y * 9, P.getZ(i) * 2 + P.getY(i) * 1.7, 5) * 0.09; P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } g.computeVertexNormals(); p.put(g, SNOW, [0, y, -0.5], [r, r * 0.92, r]); } p.ball(SNOW, 0.05, 0, -0.45, 0.5, 0.07, 0.42); });
    p.as(L.uni, () => { p.cyl('#c8641e', 0, 1.05, -0.23, 0.006, 0.036, 0.22, [PI / 2 + 0.1, 0, 0.05]); for (const x of [-0.07, 0.07]) p.ball('#101014', x, 1.12, -0.33, 0.024); for (const [y, z] of [[0.82, -0.255], [0.7, -0.25], [0.58, -0.265]]) p.ball('#18181c', 0, y, z, 0.022); p.ring('#8c2030', 0, 0.91, -0.5, 0.185, 0.05, [PI / 2, 0, 0]).box('#8c2030', 0.12, 0.78, -0.27, 0.09, 0.27, 0.04, [0.12, 0, 0.1]); p.cyl('#22242e', 0, 1.215, -0.5, 0.2, 0.21, 0.025).cyl('#262833', 0, 1.32, -0.5, 0.125, 0.13, 0.2).cyl('#8c2030', 0, 1.25, -0.5, 0.133, 0.133, 0.04); });
    p.as(L.ecorce, () => { for (const s of [-1, 1]) p.tube('#4e3a28', [[s * 0.2, 0.76, -0.5], [s * 0.36, 0.86, -0.48], [s * 0.52, 0.94, -0.5]], 0.018, 0.01).tube('#4e3a28', [[s * 0.43, 0.9, -0.49], [s * 0.47, 1.0, -0.47], [s * 0.49, 1.05, -0.47]], 0.011, 0.007); }); },
};

/** Même contrat que `buildVillage` (prebois.js) : un générateur, dont la valeur finale est { root, sync, lighten, frame, dispose }. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name);
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.85, 0.92, 1.0], under: [0.62, 0.7, 0.82] }), top = view.decor.top; yield;
  const twigs = yield* firImage(); yield;
  const mats = { solid: matter({ snow: true }), snow: snowfield(), ice: icefield(), pond: pond({ shallow: [0.046, 0.164, 0.246], deep: [0.008, 0.05, 0.122] }), fir: leaves(twigs), straw: blades({ straw: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), steps: new THREE.MeshBasicMaterial({ color: '#7c95bd', transparent: true, opacity: 0.38, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const add = (geo, mat, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  const V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), WHITE = new THREE.Color('#fff');
  const many = function* (geo, mat, list, { cast = true, cell = 9 } = {}) { const by = {}, made = []; let c = 0; for (const o of list) { (by[`${floor(o[0] / cell)},${floor(o[2] / cell)}`] ??= []).push(o); if (++c % 4000 === 0) yield; } for (const l of Object.values(by)) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, tint], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); m.setColorAt(i, tint ?? WHITE); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); made.push(m); yield; } return made; };

  // zones : chemin tassé, eau, glace, hauteur de ce qui est à côté
  const K = 8, w = W * K, h = H * K, ch = [0, 1, 2, 3].map(() => new Float32Array(w * h)), shoe = Float32Array.from(top, (t, i) => (/^igloo/.test(name(i % W, floor(i / W))) ? 0 : min(1.7, t)));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.45);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (name(x, y) === 'pine') shoe[y * W + x] = 0.8;
  const frozen = (n) => n === 'ice' || n === 'ice_pillar';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = floor(x / K), b = floor(y / K), n = name(a, b), i = y * w + x; ch[0][i] = n === 'snow_path' ? 1 : 0; ch[1][i] = n === 'ice_water' ? 1 : 0; ch[2][i] = frozen(n) ? 1 : 0; ch[3][i] = shoe[b * W + a]; }
  const blur = function* (s, r) { for (let q = 0; q < 2; q++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = s.slice(); for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { let t = 0; for (let k = -r; k <= r; k++) t += o[min(h - 1, max(0, y + k * dy)) * w + min(w - 1, max(0, x + k * dx))]; s[y * w + x] = t / (2 * r + 1); } if (y % 32 === 31) yield; } } };
  yield; yield* blur(ch[0], 2); yield* blur(ch[1], 3); yield* blur(ch[2], 2); yield* blur(ch[3], 4);
  const px = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) for (let k = 0; k < 4; k++) px[i * 4 + k] = min(255, ch[k][i] * (k === 3 ? 85 : 255)); const mask = new THREE.DataTexture(px, w, h); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const at = (k, x, z) => { const u = max(0, min(w - 1.001, x * K - 0.5)), v = max(0, min(h - 1.001, z * K - 0.5)), X = floor(u), Y = floor(v), a = u - X, b = v - Y, s = ch[k], i = Y * w + X; return (s[i] * (1 - a) + s[i + 1] * a) * (1 - b) + (s[i + w] * (1 - a) + s[i + w + 1] * a) * b; };
  const level = (x, z) => { const ice = at(2, x, z), path = at(0, x, z), wob = vnoise(x * 2.3, z * 2.3, 5) * 0.09; const pool = at(1, x, z) + wob; return -0.5 * smooth(0.42, 0.72, pool) + 0.06 * smooth(0.12, 0.36, pool) - 0.22 * smooth(0.48, 0.72, ice + wob) - 0.05 * smooth(0.3, 0.7, path) + (0.035 + fbm(x * 0.55, z * 0.55, 8) * 0.075 + (0.5 - abs(vnoise(x * 0.8 + z * 0.5, z * 1.7 - x * 0.3, 12))) * 0.05) * (1 - smooth(0.1, 0.5, path + ice)) + 0.05 * smooth(0.12, 0.45, ice) * (1 - smooth(0.45, 0.6, ice)) + 0.05 * smooth(0.15, 0.4, path) * (1 - smooth(0.4, 0.6, path)); };
  yield;
  { const e = 7, q = mobile ? 4 : 5, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = new Float32Array((nx + 1) * (nz + 1) * 3), idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.set([x, level(x, z), z], (j * (nx + 1) + i) * 3); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mats.snow, { cast: false }); }
  yield;
  const sheet = (is, y, mat) => { const p = [], idx = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { let n = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n ||= is(name(a + i, b + j)); if (!n) continue; const k = p.length / 3; p.push(a, y, b, a + 1, y, b, a + 1, y, b + 1, a, y, b + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(g, mat, { cast: false }); };
  sheet(frozen, -0.025, mats.ice); sheet((n) => n === 'ice_water', -0.1, mats.pond); yield;

  // montagnes : un seul relief creusé autour du plateau, bas au sud pour ne cacher personne
  { const e = 6, tall = (a, b) => { if (b >= H) return a === 19 || a === 20 && b < H ? -1 : 0.55 + min(1.4, (b - H) * 0.35); if (a < 0 || a >= W || b < 0) return 2.2 + 0.4 * max(-a, a - W + 1, -b, 0) + hash(a, b, 5) * 0.6; if (!PEAK.test(name(a, b))) return /^(ice_brick|temple_door)$/.test(name(a, b)) && b < 2 ? 0.2 : -1; if (b === H - 1) return 0.5; const north = name(a, b - 1); return north && !PEAK.test(north) && north !== 'ice_brick' ? 0.55 : 1.25 + hash(a, b, 6) * 0.95; };
    const q = mobile ? 6 : 9, nx = (W + e * 2) * q, nz = (H + e * 2) * q, y = new Float32Array((nx + 1) * (nz + 1)), p = [], idx = [], use = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
    for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q, a = x + fbm(x * 1.5, z * 1.5, 11) * 0.3, b = z + fbm(x * 1.5, z * 1.5, 15) * 0.26; const u = a - 0.5, v = b - 0.5, X = floor(u), Y = floor(v), s = smooth(0, 1, u - X), t = smooth(0, 1, v - Y); let hh = (tall(X, Y) * (1 - s) + tall(X + 1, Y) * s) * (1 - t) + (tall(X, Y + 1) * (1 - s) + tall(X + 1, Y + 1) * s) * t;
      if (hh > -0.3) { const k = min(1, max(0, hh + 0.2)); hh += k * ((0.5 - abs(vnoise(x * 0.95, z * 0.95, 21))) * 1.15 + (0.5 - abs(vnoise(x * 2.3, z * 2.3, 23))) * 0.45 + fbm(x * 4.5, z * 4.5, 25) * 0.14 - 0.5); } if (z > H - 1.2) hh = min(hh, 0.62 + max(0, z - H) * 0.35); y[j * (nx + 1) + i] = max(-0.5, hh); } if (j % 3 === 2) yield; }
    const vert = (k) => { if (use[k] < 0) { use[k] = p.length / 3; const i = k % (nx + 1), j = floor(k / (nx + 1)); p.push(-e + i / q + vnoise(i, j, 31) * 0.03, y[k], -e + j / q + vnoise(i, j, 33) * 0.03); } return use[k]; };
    yield; for (let j = 0; j < nz; j++, j % 12 || (yield)) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, l = k + nx + 1; if (max(y[k], y[k + 1], y[l], y[l + 1]) < -0.12) continue; const [a, b, c, d] = [k, k + 1, l, l + 1].map(vert); idx.push(a, c, b, b, c, d); }
    yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); yield; g.computeVertexNormals(); yield; const n = p.length / 3, col = new Float32Array(n * 3), m = new Float32Array(n * 2), c = new THREE.Color('#6d7484'); for (let i = 0; i < n; i++) (col.set([c.r, c.g, c.b], i * 3), m.set([L.roche, 1], i * 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.BufferAttribute(m, 2)); add(g, mats.solid); }
  yield;

  // temple de glace : gros blocs en gradins, linteau et piliers à l'entrée, stalactites
  { let x0 = 99, x1 = 0, y1 = 0, door = null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = name(x, y); if (n === 'ice_brick') (x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y1 = max(y1, y + 1)); if (n === 'temple_door') door = x; }
    if (x1) { const p = shop(), brick = (x, y, z, a, b, c, s) => p.box(new THREE.Color(ICE).multiplyScalar(0.78 + hash(x * 3, y * 5 + z, 3) * 0.42), x, y, z, a - 0.02, b - 0.018, c, [(hash(x, y, 7) - 0.5) * 0.012, (hash(x, z + y, 8) - 0.5) * 0.02, 0], 0.12);
      for (const [r, h0, h1] of [[0, 0, 1.2], [1, 1.0, 1.5], [2, 1.3, 1.85]]) { const z = y1 - r, rows = Math.round((h1 - h0) / 0.3); for (const j of range(rows)) { p.as(L.glace, () => { const hh = (h1 - h0) / rows; let x = x0, i = 0; while (x < x1 - 0.01) { let a = min(x1 - x, 0.72 + hash(i, j + r * 7, 1) * 0.5 - (i === 0 && j % 2 ? 0.35 : 0)); if (x1 - x - a < 0.35) a = x1 - x; const c = x + a / 2; const gap = r === 0 && door != null && h0 + j * hh < 0.85; if (!gap || c + a / 2 < door + 0.02 || c - a / 2 > door + 0.98) brick(c, h0 + (j + 0.5) * hh, z - 0.52 + (hash(c, j, 4) - 0.5) * 0.05, a, hh, 1.0); else { if (x < door) brick((x + door) / 2, h0 + (j + 0.5) * hh, z - 0.52, door - x, hh, 1); if (x + a > door + 1) brick((x + a + door + 1) / 2, h0 + (j + 0.5) * hh, z - 0.52, x + a - door - 1, hh, 1); } x += a; i++; } }); yield; } }
      p.as(L.glace, () => {
        if (door != null) { for (const s of [-1, 1]) p.box('#8cc8e4', door + 0.5 + s * 0.52, 0.55, y1 - 0.02, 0.2, 1.1, 0.24, undefined, 0.2); p.box('#8cc8e4', door + 0.5, 1.18, y1 - 0.02, 1.42, 0.24, 0.3, undefined, 0.2); }
        for (const i of range(floor((x1 - x0) * 3.2))) { const x = x0 + 0.1 + i / 3.2 + hash(i, 1, 5) * 0.2, l = 0.08 + hash(i, 2, 5) ** 2 * 0.3; if (door != null && abs(x - door - 0.5) < 0.75) continue; p.cyl('#a8d8ec', x, 1.19 - l / 2, y1 + 0.0, 0.03, 0.004, l); }
      });
      yield; for (const i of range(5)) { yield; const x = x0 + ((i + 0.5) / 5) * (x1 - x0), m = i === 2 ? 1.5 : 1; shard(p, x, y1 - 2.5, 2.35 * m ** 0.4, 0.2 * m, (hash(i, 3) - 0.5) * 0.12, i); shard(p, x + 0.3, y1 - 2.35, 2.05, 0.13, 0.16, i + 1); shard(p, x - 0.28, y1 - 2.4, 2.1, 0.12, -0.14, i + 2); }
      if (door != null) { p.as(L.uni, () => p.box('#04070c', door + 0.5, 0.5, y1 - 0.4, 0.98, 1.02, 0.3)); for (const s of [-1, 1]) shard(p, door + 0.5 + s * 0.42, y1 - 0.02, 0.62, 0.1, s * 0.12, 0.4, '#9ad2ea'); }
      yield; add((yield* p.weave()).solid, mats.solid); } }
  yield;

  // igloos : un groupe de tuiles = un dôme
  { const seen = new Set(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!/^igloo/.test(name(x, y) ?? '') || seen.has(y * W + x)) continue; let x1 = x, y1 = y, door = null; while (/^igloo/.test(name(x1 + 1, y) ?? '')) x1++; while (/^igloo/.test(name(x, y1 + 1) ?? '')) y1++; for (let b = y; b <= y1; b++) for (let a = x; a <= x1; a++) { seen.add(b * W + a); if (name(a, b) === 'igloo_door') door = a; }
    const p = shop(), iw = x1 - x + 1, id = y1 - y + 1, cx = x + iw / 2; yield* igloo(p, iw, id, door == null ? null : door + 0.5 - cx, x + y); const m = add((yield* p.weave()).solid, mats.solid); m.position.set(cx, 0, y + id / 2); yield; } }

  // objets
  yield* hang('givre', root, mats.solid, shop, L); // les pancartes des toits
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0.01, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (/^(snow_tuft|snow_stones|snow_bush)$/.test(kind)) continue; const p = shop(white); yield* craft(MINE[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(); if (solid) yield* many(solid, mats.solid, list.map(place), { cell: 10 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false, cell: 14 }); }
  { const p = shop(), l = []; shard(p, 0, 0, 1.3, 0.34, 0.03, 0.3); shard(p, -0.24, 0.16, 0.78, 0.18, -0.2, 0.8); shard(p, 0.26, 0.12, 0.92, 0.19, 0.2, 0.1); shard(p, 0.04, 0.3, 0.45, 0.13, 0.05, 1.1); p.as(L.neige, () => p.ball(SNOW, 0, -0.03, 0.06, 0.56, 0.12, 0.5)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (name(x, y) === 'ice_pillar') l.push([x + 0.5, 0, y + 0.5, 1, 0.88 + hash(x, y) * 0.22, 1, (hash(x, y, 2) - 0.5) * 1.4]); if (l.length) yield* many(p.geos().solid, mats.solid, l); }

  // rochers
  const rocks = []; for (const i of range(6)) { rocks.push(boulder((i % 3) + 1, i > 2)); yield; } const rl = rocks.map(() => []), rock = (x, z, r) => rl[floor(hash(x, z, 3) * 3) + (r > 0.13 ? 3 : 0)].push([x, level(x, z) + r * 0.25, z, r, r * 0.75, r * 0.9, hash(x, z, 4) * 6.28, 0, 0, new THREE.Color('#aab4d0').multiplyScalar(1 + hash(x, z, 6) * 0.4)]);
  for (const o of kinds.snow_stones ?? []) { const [x, , z] = place(o); rock(x - 0.15, z - 0.45, 0.17); rock(x + 0.17, z - 0.55, 0.13); rock(x + 0.05, z - 0.3, 0.07); }
  for (let y = 0; y < H; y++, yield) for (let x = 0; x < W; x++) for (const k of range(4)) { const a = x + hash(x * 5 + k, y, 41), b = y + hash(x, y * 5 + k, 42), m = at(1, a, b); if (m > 0.2 && m < 0.45 && hash(a, b, 43) > rarer(0.5)) rock(a, b, 0.05 + hash(a, b, 44) ** 3 * 0.18); }
  for (const [i, l] of rl.entries()) yield* many(rocks[i], mats.solid, l);

  // sapins : ceux du jeu, puis une lisière au-delà de la carte
  { const firs = [fir(1, true), (yield, fir(2, true)), (yield, fir(3, !mobile))], fl = [[], [], []], trunks = [], plant = (x, z, y, k) => { const r = hash(x, z, 61); fl[floor(hash(x, z, 53) * 3)].push([x, y, z, k * (0.95 + r * 0.15), k * (0.95 + r * 0.2), k * (0.95 + r * 0.15), r * 6.28, 0, 0, new THREE.Color().setScalar(1.0 + r * 0.2)]); trunks.push([x, y, z, k, k, k]); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (name(x, y) === 'pine') plant(x + 0.5, y + 0.55, 0, 1);
    for (const o of kinds.snow_bush ?? []) { const [x, , z] = place(o); plant(x - 0.05, z - 0.5, -0.12, 0.42); plant(x + 0.24, z - 0.36, -0.1, 0.3); }
    for (const [i, g] of firs.entries()) if (fl[i].length) yield* many(g, mats.fir, fl[i]); const p = shop(); p.lite = true; p.as(L.ecorce, () => p.cyl('#5c4632', 0, 0.9, 0, 0.02, 0.1, 1.9), 1); yield* many(p.geos().solid, mats.solid, trunks); }

  // herbes sèches qui percent la neige
  const lone = []; for (const o of kinds.snow_tuft ?? []) { const [x, , z] = place(o); for (const k of range(o.x * 7 % 3 + 1)) { const a = x + (hash(k, o.x) - 0.5) * 0.3, b = z - 0.5 + (hash(k, o.y) - 0.5) * 0.3; lone.push([a, level(a, b) - 0.02, b, 0.95, 0.24 + hash(k, o.x + o.y) * 0.12, 0.95, k * 2, 0, 0, new THREE.Color().setScalar(0.85 + hash(a, b) * 0.4)]); } }
  const thick = yield* many(tuft(mobile ? 9 : 12, 1.15), mats.straw, lone, { cast: false });

  // traces de pas : du village au lac, au trou de pêche et au temple
  { const l = [], g = new THREE.CylinderGeometry(1, 1, 0.001, 10); for (const [i, pts] of [[[4.6, 12.3], [7.4, 13.6], [9.6, 15.6]], [[10.6, 17.2], [8.4, 18.6], [6.6, 19.5]], [[4.4, 17.3], [5.6, 18.6], [5.9, 19.6]], [[12.4, 11.8], [13.2, 9.4], [16.2, 7.6], [18.8, 5.6]], [[20.2, 12.4], [23, 11.6], [25.6, 11.2]], [[20.3, 16.2], [24, 18.4], [29, 19.4], [35.6, 20.4]]].entries()) { let s = 0; for (let q = 1; q < pts.length; q++) { const [a, b] = [pts[q - 1], pts[q]], d = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; for (let t = 0; t < d; t += 0.27, s++) { const side = s % 2 ? 0.075 : -0.075, wob = vnoise(s * 0.3, i, 9) * 0.12, x = a[0] + ux * t - uz * (side + wob), z = a[1] + uz * t + ux * (side + wob); if (top[floor(z) * W + floor(x)] > 0.1 || at(0, x, z) > 0.3 || at(2, x, z) > 0.4 || at(1, x, z) > 0.2) continue; l.push([x, level(x, z) + 0.012, z, 0.048, 1, 0.088, Math.atan2(ux, uz)]); } } } if (l.length) yield* many(g, mats.steps, l, { cast: false }); }

  const stamp = data.slice();
  /** Rien ne change ici en cours de partie : si une case change, on refait tout. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) if (now[i] !== stamp[i]) return false; return true; };
  const lighten = () => { for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#cfdff2');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.8; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
