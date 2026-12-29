// Le temple de glace du Mont Givré en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; murs de blocs de glace, dalles gelées, congères, piliers et cristaux.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, matter, rink, skyEnv } from './matieres.js';
import { boulder, craft, geometry, hash, range, shop, tone, yard, zones } from './atelier.js';
import { MINE as SNOWY, shard } from './givre.js';

const { sin, cos, PI, floor, min, max, hypot } = Math;
const ICE = '#6fb2d6', SNOW = '#ccd6e5';

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.5, 0.62, 0.85], under: [0.3, 0.42, 0.6], low: [0.75, 0.88, 1.1], high: [0.16, 0.3, 0.6], cloud: [1.2, 1.3, 1.5] }), top = view.decor.top; yield;
  const mats = { solid: matter({ snow: true }), soil: rink(), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root);
  const wall = (x, y) => name(x, y) === 'ice_brick', tall = (x, y) => (wall(x, y) ? top[y * W + x] : 0), doors = find(/^temple_door$/);
  const { mask } = yield* zones(W, H, (a, b) => { const w = wall(a, b); return [w ? 0 : max(0, ...doors.map(([x, y]) => 1 - hypot(a - x, (b - y) * 0.8) / 2.3)) * 0.6, 0, w ? 1 : 0, w ? tall(a, b) : name(a, b) === 'ice_pillar' ? 0.7 : 0]; }, [7, 1, 3, 3]); yield;
  { const p = [], idx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!wall(x, y)) { const k = p.length / 3; p.push(x, 0, y, x + 1, 0, y, x + 1, 0, y + 1, x, 0, y + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.soil, { cast: false }); } yield;

  // murs : gros blocs de glace taillés, décalés d'une assise à l'autre, dalle et neige dessus
  const cubes = [], cube = (x, y, z, w, h, d, k) => cubes.push([x, y, z, w, h, d, 0, 0, 0, tone('#5a9cc4', k * (0.62 + hash(x * 3 + y, z + y * 5, 4) * 0.42))]);
  const face = (x, z, len, lo, h, side) => { const rows = max(1, Math.round((h - lo) / 0.4)), u = (h - lo) / rows; for (const j of range(rows)) { let t = -hash(j, x + z, 5) * 0.7; while (t < len - 0.01) { const w = 0.72 + hash(t, j + x + z, 6) * 0.4, a = max(0, t), b = min(len, t + w); t += w; if (b - a < 0.12) continue; const c = (a + b) / 2, y = lo + (j + 0.5) * u, o = hash(c + x, y + z, 7) * 0.05; if (side) cube(x + side * (o - 0.1), y, z + c, 0.24, u - 0.012, b - a - 0.014, 1); else cube(x + c, y, z + o - 0.1, b - a - 0.014, u - 0.012, 0.24, 1); } } };
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const h = tall(x, y); if (!h) continue;
      const run = (dx, dy, sx, sy) => { const low = tall(x + dx, y + dy), like = (a, b) => tall(a, b) === h && tall(a + dx, b + dy) === low; if (low >= h - 0.1 || x + dx < 0 || x + dx >= W || like(x - sx, y - sy)) return [0]; let n = 1; while (x + n * sx < W && y + n * sy < H && like(x + n * sx, y + n * sy)) n++; return [n, low]; };
      { const [n, lo] = run(0, 1, 1, 0); if (n) face(x, y + 1, n, lo, h, 0); } for (const s of [-1, 1]) { const [n, lo] = run(s, 0, 0, 1); if (n) face(x + (s > 0 ? 1 : 0), y, n, lo, h, s); }
      cube(x + 0.5, h / 2 + 0.02, y + 0.5, 1.03, h + 0.02 + hash(x, y, 8) * 0.03, 1.03, 0.8); } yield; }
  { const p = shop(); p.lite = true; p.as(L.glace, () => p.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.07)); yield* many(p.geos().solid, mats.solid, cubes); } yield;

  // piliers : un fût de glace à pans, son socle, son chapiteau. Ce sont des repères pour le bloc qui glisse.
  { const p = shop(); p.as(L.glace, () => { for (const [y, r, h, k] of [[0.07, 0.46, 0.14, 0.8], [0.19, 0.38, 0.1, 1.1], [1.12, 0.36, 0.1, 1.1], [1.22, 0.43, 0.12, 0.85]]) p.put(new THREE.CylinderGeometry(r * 0.97, r, h, 8, 1).toNonIndexed(), tone(ICE, k), [0, y, 0]); for (const i of range(8)) { const a = (i / 8) * 2 * PI; p.put(new THREE.CylinderGeometry(0.1, 0.11, 0.86, 6, 1), tone(ICE, 0.95 + (i % 2) * 0.25), [cos(a) * 0.2, 0.65, sin(a) * 0.2]); } }); for (const [x, z, h] of [[-0.42, 0.3, 0.3], [-0.36, 0.42, 0.18], [0.44, 0.25, 0.22]]) shard(p, x, z, h, 0.06, (x > 0 ? 1 : -1) * 0.25, 0.5);
    yield* many(p.geos().solid, mats.solid, find(/^ice_pillar$/).map(([x, y]) => [x + 0.5, 0, y + 0.5, 1, 1, 1]), { cell: 16 }); } yield;

  // objets du décor : cristaux, buissons gelés, boules de neige
  const kinds = {}; for (const o of world.decor) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (/^(snow_stones|snow_bush)$/.test(kind)) continue; const p = shop(); yield* craft(SNOWY[kind] ?? PROPS[kind], p); yield; const { solid } = yield* p.weave(); if (solid) yield* many(solid, mats.solid, list.map(place), { cell: 16 }); }
  { const g = boulder(2, false), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); for (let i = 0; i < n; i++) g.attributes.mat.setXY(i, L.neige, g.attributes.mat.getY(i)); const l = [], ball = (x, z, r, f = 0.62) => l.push([x, r * f * 0.4, z, r, r * f, r * 0.92, hash(x, z) * 6, 0, 0, tone(SNOW, 0.92 + hash(z, x) * 0.12)]);
    for (const o of kinds.snow_stones ?? []) { const [x, , z] = place(o); if (hash(o.x, o.y, 9) > 0.6) continue; ball(x - 0.16, z - 0.42, 0.13); ball(x + 0.14, z - 0.52, 0.17); ball(x + 0.2, z - 0.3, 0.07); }
    for (const o of kinds.snow_bush ?? []) { const [x, , z] = place(o); ball(x, z - 0.5, 0.42, 0.75); ball(x - 0.3, z - 0.32, 0.22); ball(x + 0.28, z - 0.3, 0.19); }
    yield* many(g, mats.solid, l, { cell: 16 }); }
  // glaçons au bord des murs du fond
  { const p = shop(); p.as(L.glace, () => p.put(new THREE.ConeGeometry(0.045, 1, 6, 1).rotateX(PI).translate(0, -0.5, 0), tone(ICE, 1.35), [0, 0, 0])); const l = []; for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) if (tall(x, y) > 1 && !wall(x, y + 1) && name(x, y + 1)) for (const i of range(4)) if (hash(x * 4 + i, y, 31) > 0.4) l.push([x + (i + 0.5) / 4 + (hash(i, x, y) - 0.5) * 0.12, 1.16, y + 1.06, 0.8 + hash(x, i, 33) * 0.6, 0.12 + hash(x * 3 + i, y, 32) ** 2 * 0.42, 1]); yield* many(p.geos().solid, mats.solid, l, { cell: 16 }); }
  // lueur bleue des cristaux
  { const P = [0, 0, 0], C = [1, 1, 1], I = [], n = 24; for (const [k, r, v] of [[1, 0.18, 0.55], [2, 0.36, 0.27], [3, 0.56, 0.1], [4, 0.78, 0.025], [5, 1, 0]]) for (const i of range(n)) { const a = (i / n) * 2 * PI, j = (i + 1) % n, o = 1 + (k - 1) * n; P.push(cos(a) * r, 0, sin(a) * r); C.push(v, v, v); if (k === 1) I.push(0, o + j, o + i); else I.push(o - n + i, o - n + j, o + i, o + i, o - n + j, o + j); } const g = geometry(P, I); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); for (const m of yield* many(g, mats.halo, (kinds.ice_crystals ?? []).map((o) => { const [x, , z] = place(o); return [x, 0.03, z - 0.45, 1.3, 1, 1.3, 0, 0, 0, new THREE.Color('#123c58')]; }), { cast: false, cell: 16 })) m.receiveShadow = false; } yield;

  const stamp = data.slice();
  /** Rien ne change dans les cases du temple : bloc, grille, murs de glace à fondre et coffres sont dessinés par la vue. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) if (now[i] !== stamp[i]) return false; return true; };
  const thick = [], lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#6f94c8');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.85; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
