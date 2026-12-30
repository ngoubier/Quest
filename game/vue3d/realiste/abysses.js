// Le fond de la mer et l'antre du Kraken en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; récifs, sable sous les filets de soleil, coraux, algues, courants.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, matter, seabed, skyEnv, stream } from './matieres.js';
import { boulder, calm, cliffs, craft, fbm, geometry, hash, jar, range, shop, tone, yard, zones } from './atelier.js';
import { thin } from './sobre.js';

const { sin, cos, PI, floor, max, min } = Math;
const WAYS = { current_up: [0, -1], current_down: [0, 1], current_left: [-1, 0], current_right: [1, 0] };
const CORAL = ['#b0483c', '#b87a34', '#8a4a86'];
/** Corail en buisson : des branches qui se partagent, au bout plus clair. */
const branchy = (p, c, seed, n = 5) => p.as(L.enduit, () => { for (const i of range(n)) { const a = (i / n) * 2 * PI + hash(i, seed), r = 0.1 + hash(i, seed, 2) * 0.09, h = 0.5 + hash(i, seed, 3) * 0.36, x = cos(a) * r, z = sin(a) * r, X = cos(a) * (r + 0.14), Z = sin(a) * (r + 0.12); p.tube(tone(c, 0.7 + hash(i, seed, 4) * 0.3), [[x * 0.4, -0.04, z * 0.4], [x, h * 0.4, z], [X, h, Z]], 0.065, 0.034); for (const s of [-1, 1]) { const b = a + s * 0.9; p.tube(tone(c, 0.95), [[x, h * 0.42, z], [x + cos(b) * 0.1, h * 0.66, z + sin(b) * 0.1], [x + cos(b) * 0.15, h * 0.9, z + sin(b) * 0.13]], 0.042, 0.026).ball(tone(c, 1.9), x + cos(b) * 0.15, h * 0.92, z + sin(b) * 0.13, 0.034); } p.ball(tone(c, 1.9), X, h + 0.015, Z, 0.043); } });
/** Corail cerveau et éponges, bas. */
const brain = (p, c) => { p.as(L.galets, () => p.ball(tone(c, 0.85), -0.12, 0.1, 0.05, 0.27, 0.24, 0.25)).as(L.enduit, () => { for (const [x, z, h, r] of [[0.2, -0.08, 0.42, 0.075], [0.3, 0.1, 0.3, 0.06], [0.13, 0.17, 0.24, 0.055]]) p.lathe('#a8843c', [[0, 0], [r * 0.7, 0], [r, h * 0.8], [r * 0.95, h], [r * 0.6, h * 0.97], [r * 0.5, h * 0.6], [0, h * 0.55]]).solid.at(-1).translate(x, 0, z); }); };
/** Laminaire : des rubans qui ondulent. */
const kelp = (p, seed) => p.as(L.uni, () => { for (const i of range(6)) { const a = hash(i, seed) * 6.28, r = 0.08 + hash(i, seed, 2) * 0.22, x = cos(a) * r, z = sin(a) * r, h = 0.75 + hash(i, seed, 3) * 0.6, P = [], I = [], n = 9; for (const k of range(n + 1)) { const t = k / n, w = 0.075 * sin(min(1, t * 1.15 + 0.12) * PI) ** 0.6 + 0.008, o = sin(t * 7 + i * 2 + seed) * 0.07 * t, q = a + t * 0.8; P.push(x + o - cos(q) * w, t * h, z + o * 0.6 - sin(q) * w, x + o + cos(q) * w, t * h, z + o * 0.6 + sin(q) * w); if (k < n) { const b = k * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } p.put(geometry(P, I), tone(i % 2 ? '#3c6034' : '#5a6c2c', 0.8 + hash(i, seed, 5) * 0.4), [0, -0.02, 0]); } });
const OURS = {
  seagrass: (p) => p.as(L.uni, () => { for (const i of range(13)) { const a = i * 2.4, r = 0.03 + i * 0.016, x = cos(a) * r, z = -0.5 + sin(a) * r, h = 0.24 + hash(i, 3) * 0.3, b = (hash(i, 4) - 0.5) * 0.3; p.put(geometry([x - 0.018, 0, z, x + 0.018, 0, z, x - 0.014 + b * 0.35, h * 0.55, z, x + 0.014 + b * 0.35, h * 0.55, z, x + b, h, z + 0.02], [0, 1, 2, 1, 3, 2, 2, 3, 4]), tone(i % 3 ? '#3c6a40' : '#5a7a38', 0.8 + hash(i, 5) * 0.4), [0, 0, 0]); } }),
  amphora: (p) => { const g = shop(); g.as(L.tuile, () => jar(g, 0, 0, 1.25, '#8c5a3e'), 1); for (const s of g.solid) p.solid.push(s.rotateZ(0.9).translate(0.16, 0.1, -0.5)); },
  coral_fan: (p) => p.as(L.uni, () => { // gorgone : un éventail de fines branches
    const grow = (x, y, a, l, w, k) => { const X = x + sin(a) * l, Y = y + cos(a) * l; p.tube(tone('#96345a', 0.75 + k * 0.12), [[x, y, -0.5], [(x + X) / 2 + 0.01, (y + Y) / 2, -0.49], [X, Y, -0.5 + sin(X * 9) * 0.02]], w, w * 0.7); if (k < 4) for (const s of k ? [-1, 1] : [-1.4, 0, 1.4]) grow(X, Y, a + s * (0.36 - k * 0.03), l * 0.76, w * 0.68, k + 1); }; grow(0, -0.03, 0, 0.26, 0.04, 0); }),
  clam: (p) => p.as(L.enduit, () => { for (const [y, t, s] of [[0.05, 0.25, 1], [0.3, -0.75, 0.98]]) { const P = [], I = [], n = 28, m = 6; for (const j of range(m + 1)) for (const i of range(n + 1)) { const a = (i / n - 0.5) * PI * 1.25, r = (j / m) ** 0.8, w = 1 + 0.07 * cos(i * PI / 2) * r; P.push(sin(a) * r * 0.36 * w * s, (1 - (1 - r) ** 2) * 0.0 + (1 - r * r) * 0.12 + cos(i * PI / 2) * 0.022 * r, cos(a) * r * 0.33 * w * s); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } p.put(geometry(P, I), y < 0.1 ? '#9c8c84' : '#a8968c', [0, y, y < 0.1 ? -0.56 : -0.64], [1, y < 0.1 ? -1 : 1, 1], [t, 0, 0]); } }).as(L.uni, () => p.ball('#c0788c', 0, 0.12, -0.44, 0.24, 0.05, 0.13)).as(L.verre, () => p.ball('#c8c4c0', 0, 0.2, -0.42, 0.075)),
};
const HUES = { anchor: (c) => (c === '#5a6a88' ? [L.enduit, new THREE.Color('#4c3a30')] : c === '#8a6a48' ? [L.bois, new THREE.Color('#5c4a36')] : [L.enduit, new THREE.Color('#8c8874')]), shells: (c) => [L.uni, calm(c, 0.5, 0.78)], starfish: (c) => [L.enduit, new THREE.Color(c === '#ff8a5a' ? '#b0522c' : '#c87c50')] };

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.10, 0.22, 0.28], under: [0.04, 0.12, 0.17], low: [0.18, 0.46, 0.6], high: [0.35, 0.85, 1.0], cloud: [0.6, 1.1, 1.15] }), top = view.decor.top; yield;
  const mats = { solid: matter({ marine: true }), soil: seabed(), stream: stream(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root), wall = (x, y) => name(x, y) === 'reef';
  const { mask, at } = yield* zones(W, H, (a, b) => { const w = wall(a, b); return [WAYS[name(a, b)] ? 1 : 0, 0, w ? 1 : 0, w ? min(1.5, top[b * W + a]) : 0]; }, [2, 1, 6, 4]); yield;
  // le sable, à peine bosselé ; il continue hors de la carte
  const level = (x, z) => fbm(x * 0.7, z * 0.7, 8) * 0.045 * (1 - at(0, x, z));
  { const e = 6, q = 3, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 6 === 5) yield; } add(geometry(p, idx), mats.soil, { cast: false }); } yield;
  yield* cliffs({ W, H, name, wall, top, add: (g) => add(g, mats.solid), color: '#4e6a72', jag: 1.5, N: mobile ? 7 : 8 });

  // les courants : on voit leur sens de loin
  { const P = [], I = [], way = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const w = WAYS[name(x, y)]; if (!w) continue; const k = P.length / 3; P.push(x, 0.07, y, x + 1, 0.07, y, x + 1, 0.07, y + 1, x, 0.07, y + 1); for (let i = 0; i < 4; i++) way.push(...w); I.push(k, k + 2, k + 1, k, k + 3, k + 2); } if (P.length) { const g = geometry(P, I); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 2)); add(g, mats.stream, { cast: false, recv: false }); } } yield;

  // coraux, algues : sur leurs cases, et quelques-uns accrochés aux récifs, là où ils ne cachent rien
  const bush = CORAL.map(() => []), low = [], weed = [[], [], []];
  for (const [x, y] of find(/^coral$/)) bush[floor(hash(x, y, 3) * 3)].push([x + 0.5, 0, y + 0.55, 1.1, 0.95 + hash(x, y, 4) * 0.3, 1.1, hash(x, y, 5) * 6]);
  for (const [x, y] of find(/^algae$/)) weed[floor(hash(x, y, 3) * 3)].push([x + 0.5, 0, y + 0.5, 1.2, 1, 1.2, hash(x, y, 5) * 6]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!wall(x, y) || !wall(x, y + 1) && name(x, y + 1) || hash(x, y, 31) > 0.24) continue; const h = top[y * W + x], q = [x + 0.3 + hash(x, y, 32) * 0.4, h * 0.94, y + 0.3 + hash(x, y, 33) * 0.4], s = 0.5 + hash(x, y, 34) * 0.4, k = floor(hash(x, y, 35) * 5), c = [...q, s, s, s, hash(x, y, 36) * 6]; if (h < 0.7) continue; if (k < 3) bush[k].push(c); else if (k === 3) low.push(c); else weed[x % 3].push([...q, 0.8, 0.45, 0.8, 1]); }
  for (const [i, l] of bush.entries()) if (l.length) { const p = shop(); p.lite = true; branchy(p, CORAL[i], i + 1); yield; yield* many(p.geos().solid, mats.solid, l); } yield;
  { const p = shop(); brain(p, '#8c6a78'); if (low.length) yield* many(p.geos().solid, mats.solid, low); }
  for (const [i, l] of weed.entries()) if (l.length) { const p = shop(); kelp(p, i + 1); yield* many(p.geos().solid, mats.solid, l); } yield;

  // le haut de la corde
  for (const [x, y] of find(/^rope_top$/)) { const p = shop(); p.as(L.chaume, () => { p.tube('#b09a6c', [[x + 0.5, 0.05, y + 0.7], [x + 0.46, 0.7, y + 0.6], [x + 0.54, 1.5, y + 0.4], [x + 0.5, 3.6, y - 0.4]], 0.04); for (const i of range(3)) p.ball('#b09a6c', x + 0.48 + (i % 2) * 0.03, 0.5 + i * 0.5, y + 0.64 - i * 0.1, 0.07); }, 1).as(L.enduit, () => p.cyl('#a83028', x + 0.5, 0.1, y + 0.72, 0.17, 0.2, 0.2).cyl('#c8c0b0', x + 0.5, 0.13, y + 0.72, 0.186, 0.19, 0.06)); add(p.geos().solid, mats.solid); }

  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (kind === 'sand_stones') continue; const p = shop(HUES[kind]); yield* craft(OURS[kind] ?? PROPS[kind], p); yield; const { solid } = yield* p.weave(), l = list.map((o) => { const q = place(o); if (kind === 'seagrass') { q[3] = q[5] = 1.1; q[4] = 0.8 + hash(o.x, o.y, 2) * 0.5; } return q; }); if (solid) yield* many(solid, mats.solid, l); }
  { const g = boulder(2, false), l = [], stone = (x, z, r) => l.push([x, r * 0.25, z, r, r * 0.7, r * 0.9, hash(x, z) * 6]); for (const o of kinds.sand_stones ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.1], [0.12, -0.55, 0.13], [0.2, -0.32, 0.06]]) stone(x + a, z + b, r); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wall(x, y)) for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (name(x + dx, y + dy) === 'seabed') for (const i of range(2)) if (hash(x + i, y - dx, 23) > 0.4) { const o = hash(x + i * 7, y + dx * 3 + dy, 22) - 0.5; stone(x + 0.5 + dx * 0.5 + (dy && o), y + 0.5 + dy * 0.5 + (dx && o), 0.05 + hash(x * 4 + i, y * 4 + dx, 21) ** 2 * 0.13); }
    for (const q of l) q.push(0, 0, tone('#7c8c90', 0.7 + hash(q[0], q[2], 2) * 0.5)); yield* many(g, mats.solid, l); } yield;

  // rayons qui descendent de la surface
  const rays = new THREE.Group(); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, 0, 0.5, 0, 0, -0.42, 0.55, 0, 0, 0.55, 0, 0.42, 0.55, 0, -0.34, 1, 0, 0, 1, 0, 0.34, 1, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 3, 4, 7, 3, 7, 6, 4, 5, 8, 4, 8, 7]); const l = [], n = W > 20 ? 16 : 5; for (const i of range(n)) l.push([(i + 0.2 + hash(i, 1) * 0.6) * W / n, 0, 2 + hash(i, 2) * (H - 3), 1.3 + hash(i, 3), 7, 1, 0, -0.2, 0.32, new THREE.Color('#123c46')]); for (const m of yield* many(g, mats.halo, l, { cast: false })) { m.receiveShadow = false; m.renderOrder = 5; rays.add(m); } root.add(rays); }

  const stamp = data.slice(), sync = (now) => { for (let i = 0; i < now.length; i++) if (now[i] !== stamp[i]) return false; return true; }; // les grilles de corail et les coquillages sont dessinés par la vue
  const thick = [], lighten = () => (rays.visible = false), dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#2c86ac');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
