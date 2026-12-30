// Les égouts de Bourg-Lanterne en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; briques humides, dalles moussues, bassins verts, gros tuyaux.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, lampMap, matter, pond, skyEnv, street } from './matieres.js';
import { OWN, auras, boulder, craft, flatFloor, hash, range, shop, tone, wallFaces, yard, zones } from './atelier.js';
import { thin } from './sobre.js';
import { MINE } from './grotte.js';

const { sin, cos, PI, floor, max, min } = Math;
const BRICK = '#5c5a50', RUST = '#5a4030';
const crate = (p, x, y, z, s, a) => { const c = cos(a), n = sin(a), at = (u, v) => [x + (u * c + v * n) * s, z + (v * c - u * n) * s], b = (u, h, v, w, t, d, k, g) => { const [q, r] = at(u, v); p.as(L.bois, () => p.box(tone('#6e5236', k), q, y + h * s, r, w * s, t * s, d * s, [0, a, 0], 0.08), g); }; b(0, 0.24, 0, 0.44, 0.44, 0.44, 0.5, 0); for (const i of range(4)) { b(0, 0.07 + i * 0.115, 0.23, 0.48, 0.1, 0.03, 0.8 + hash(i, x) * 0.4, 0); b(-0.18 + i * 0.12, 0.475, 0, 0.11, 0.03, 0.48, 0.85 + hash(i, z) * 0.4, 2); b(0.23, 0.07 + i * 0.115, 0, 0.03, 0.1, 0.48, 0.7 + hash(i, x + z) * 0.4, 2); } for (const u of [-0.21, 0.21]) b(u, 0.24, 0.25, 0.07, 0.48, 0.03, 0.7, 1); };
const OURS = { barrel: MINE.barrel, bones: MINE.bones, shrooms_glow: MINE.shrooms_glow, crates: (p) => { crate(p, -0.18, 0, -0.52, 1.05, 0.1); crate(p, 0.32, 0, -0.44, 0.8, -0.25); crate(p, -0.12, 0.51, -0.54, 0.75, 0.5); } };
/** Gros tuyau de fonte qui sort du mur, avec son filet d'eau. Le mur est en z = 0. */
const pipe = (p) => { p.as(L.uni, () => { p.cyl(RUST, 0, 0.66, 0.1, 0.24, 0.24, 0.3, [PI / 2, 0, 0]).ring('#6a4a36', 0, 0.66, 0.24, 0.235, 0.045).cyl('#050706', 0, 0.66, 0.253, 0.2, 0.2, 0.01, [PI / 2, 0, 0]); for (const i of range(8)) p.ball('#7a5a44', cos(i * PI / 4) * 0.235, 0.66 + sin(i * PI / 4) * 0.235, 0.285, 0.022); p.ring('#4c3628', 0, 0.66, 0.02, 0.27, 0.05); }).as(L.verre, () => p.tube('#2c4c3a', [[0, 0.5, 0.24], [0, 0.44, 0.31], [0.01, 0.2, 0.34], [0, 0.0, 0.35]], 0.055, 0.035)).as(L.herbe, () => { for (const i of range(5)) p.ball('#33461c', -0.1 + i * 0.05, 0.47 - hash(i, 2) * 0.06, 0.27, 0.05, 0.07, 0.03); }); };

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.12, 0.16, 0.13], under: [0.05, 0.06, 0.05], low: [0.3, 0.42, 0.36], high: [0.1, 0.17, 0.17], cloud: [0.36, 0.5, 0.42] }), top = view.decor.top; yield;
  const mats = { solid: matter({ cave: true }), soil: street({ damp: true }), pond: pond({ shallow: [0.030, 0.085, 0.050], deep: [0.008, 0.036, 0.026], town: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root), wall = (x, y) => name(x, y) === 'sewer_wall', tall = (x, y) => (wall(x, y) ? top[y * W + x] : 0), wet = (x, y) => name(x, y) === 'sewer_water';
  const { mask } = yield* zones(W, H, (a, b) => [0, wet(a, b) ? 1 : 0, 1, tall(a, b)], [1, 2, 1, 3]); yield;
  add(flatFloor(W, H, (x, y) => !wet(x, y) && [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => name(x + i, y + j) && !wall(x + i, y + j)))), mats.soil, { cast: false });
  { const g = flatFloor(W, H, wet); g.translate(0, -0.16, 0); add(g, mats.pond, { cast: false }); } yield;

  // briques : une rangée après l'autre, certaines rongées ; une assise de pierre claire en haut
  const bricks = [], put = (side, x, z, c, y, o, w, h, d, col) => bricks.push(side ? [x + side * o, y, z + c, d, h, w, 0, 0, 0, col] : [x + c, y, z + o, w, h, d, 0, 0, 0, col]);
  const tint = (a, b, y) => tone(BRICK, (0.62 + hash(a * 3, b + y * 7, 4) * 0.55) * (0.72 + 0.3 * min(1, max(0, y + 0.3)))).lerp(new THREE.Color('#3c4a2a'), max(0, 0.45 - y) * hash(a, b, 6)).lerp(new THREE.Color('#6c4634'), hash(b, a + y, 7) > 0.8 ? 0.4 : 0);
  for (const [x, z, len, lo, h, side] of wallFaces(W, H, tall)) { const rows = max(1, Math.round((h - lo - 0.1) / 0.125)), u = (h - lo - 0.1) / rows;
    for (const j of range(rows)) { let t = -((j % 2) * 0.16 + hash(j, x + z) * 0.03); while (t < len) { const a = max(0, t), b = min(len, t + 0.32); t += 0.32; if (b - a < 0.05) continue; const c = (a + b) / 2, r = hash(c + x, z + j, 8); put(side, x, z, c, lo + (j + 0.5) * u, r > 0.95 ? -0.09 : -0.055 + r * 0.02, b - a - 0.014, u - 0.013, 0.12, tint(x + c, z, lo + j * u)); } }
    for (let t = 0; t < len; t += 0.5) put(side, x, z, t + 0.25, h - 0.05, -0.04, 0.486, 0.12, 0.2, tone('#787668', 0.75 + hash(x + t, z, 9) * 0.35)); } yield;
  // margelle des bassins : pierres larges, puis le mur qui plonge
  for (const [x, y] of find(/^sewer_water$/)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (wet(x + a, y + b) || !name(x + a, y + b)) continue; const c = (u) => (a ? [x + 0.5 + a * 0.56, y + u] : [x + u, y + 0.5 + b * 0.56]); for (const u of [0.25, 0.75]) { const [q, r] = c(u); bricks.push([q, 0.02, r, a ? 0.2 : 0.486, 0.09, b ? 0.2 : 0.486, 0, 0, 0, tone('#6c6a5e', 0.8 + hash(q, r, 3) * 0.4)]); for (const j of [0, 1]) bricks.push([q - a * 0.09, -0.08 - j * 0.12, r - b * 0.09, a ? 0.1 : 0.486, 0.115, b ? 0.1 : 0.486, 0, 0, 0, tone('#3c4430', 0.7 + hash(q, r, j) * 0.4)]); } }
  yield; const p = shop(); p.lite = true;
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const h = tall(x, y); if (!h) continue; p.as(L.uni, () => p.box('#171a16', x + 0.5, h / 2 - 0.04, y + 0.5, 0.9, h, 0.9, undefined, 0.001)); for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) bricks.push([x + a, h - 0.005 + hash(x + a, y + b) * 0.02, y + b, 0.488, 0.09, 0.488, 0, 0, 0, tone('#4c4c42', 0.65 + hash(x + a, y + b, 2) * 0.4)]); } yield; }
  { const q = shop(); q.lite = true; q.as(L.enduit, () => q.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.02)); yield* many(q.geos().solid, mats.solid, bricks, { cell: 16 }); }

  // tuyaux et flaques de jour
  const spots = []; for (let y = 0; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (tall(x, y) > 1 && [-1, 0, 1].every((i) => wall(x + i, y) && !wall(x + i, y + 1)) && (x % 16 === 3 || x % 16 === 11)) spots.push([x + 0.5, 0, y + 1, 1, 1, 1]);
  { const q = shop(); pipe(q); if (spots.length) yield* many(q.geos().solid, mats.solid, spots, { cell: 16 }); }
  const lamps = []; for (const [x, y] of find(/^stairs_down$/)) { p.as(L.roche, () => { for (const j of range(4)) p.box(tone('#8c897c', 0.8 + j * 0.1), x + 0.5, -0.06 + j * 0.07, y + 0.12 + j * 0.25, 1, 0.14, 0.26, undefined, 0.15); }); lamps.push([x + 0.5, y + 0.4, 4, 0.65]); }
  for (const [x, , z] of spots) lamps.push([x, z + 0.8, 2.6, 0.12]);

  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (kind === 'pebbles') continue; const q = shop(); yield* craft(OURS[kind] ?? OWN[kind] ?? PROPS[kind], q); yield; const { solid, glow } = yield* q.weave(), l = list.map(place); if (solid) yield* many(solid, mats.solid, l, { cell: 16 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 16 }); }
  { const g = boulder(2, false), l = []; for (const o of kinds.pebbles ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.09], [0.12, -0.55, 0.12], [0.2, -0.32, 0.055]]) l.push([x + a, r * 0.25, z + b, r, r * 0.7, r * 0.9, hash(x, z) * 6]); } yield* many(g, mats.solid, l, { cell: 16 }); }
  yield* auras(many, mats.halo, (kinds.shrooms_glow ?? []).map((o) => { const [x, , z] = place(o); return [x, z - 0.42, 1.5, '#123c3a']; }));
  add((yield* p.weave()).solid, mats.solid); yield;
  const glare = yield* lampMap(W, H, lamps); yield;

  const stamp = data.slice(), sync = (now) => { for (let i = 0; i < now.length; i++) if (now[i] !== stamp[i]) return false; return true; }; // les grilles et les leviers sont dessinés par la vue
  const thick = [], lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); glare.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#14302a');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
