// La grotte du Roi Gluant en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; vraies parois de roche, sol usé, torches, champignons lumineux.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, den, lampMap, matter, skyEnv } from './matieres.js';
import { auras, boulder, cliffs, craft, geometry, hash, range, shop, tone, yard, zones } from './atelier.js';
import { thin } from './sobre.js';
import { torch } from './chateau.js';
import { shroom } from './seve.js';
import { MINE as BURNT, shard } from './volcan.js';

const { min, max, hypot } = Math;
const WALL = /^(cave_wall|cave_torch)$/;
const turned = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(max(r, 0.001), y)), 14);
const spike = (p, x, z, h, r, s, y = 0) => { const n = 9, l = []; for (const i of range(n + 1)) { const t = i / n; l.push([r * (1 - t) ** 0.75 * (0.86 + hash(i, s, 3) * 0.26) + (i === n ? 0 : 0.008), t * h]); } p.as(L.enduit, () => p.put(turned(l), tone('#7c7280', 0.8 + hash(s, 4) * 0.35), [x, y - 0.03, z], [1, 1, 1], [(hash(s, 5) - 0.5) * 0.12, s, (hash(s, 6) - 0.5) * 0.14])); };
export const MINE = {
  bones: BURNT.bones,
  stalagmite: (p) => { spike(p, 0, -0.5, 0.86, 0.2, 1); spike(p, -0.23, -0.36, 0.42, 0.12, 2); spike(p, 0.22, -0.42, 0.55, 0.13, 3); spike(p, 0.06, -0.26, 0.2, 0.08, 4); p.as(L.roche, () => p.ball('#5c5460', 0, 0, -0.45, 0.4, 0.07, 0.28)); },
  cave_crystals: (p) => { shard(p, 0, -0.52, 0.86, 0.13, 0.04, 0.3, '#7a4ad8'); shard(p, -0.2, -0.42, 0.5, 0.095, -0.36, 0.9, '#9268e0'); shard(p, 0.21, -0.42, 0.62, 0.1, 0.32, 0.2, '#6a3cc8'); shard(p, 0.05, -0.27, 0.3, 0.07, 0.12, 1.2, '#9268e0'); for (const [x, z] of [[-0.1, -0.3], [0.15, -0.6]]) p.ball('#a070ff', x, 0.02, z, 0.05, 0.025, 0.04, undefined, true); },
  shrooms_glow: (p) => { for (const [x, z, s, c] of [[-0.14, -0.5, 0.78, '#3cc4c0'], [0.16, -0.42, 0.6, '#5cd4a4'], [0.02, -0.25, 0.42, '#6cb0e4'], [-0.27, -0.33, 0.32, '#3cc4c0']]) shroom(p, x, z, s, { cap: c, stem: '#9cc0bc', gills: '#d8fff0', flat: 0.85, lean: (x + 0.05) * -0.5, lit: '#c8fff0' }); },
  barrel: (p) => { p.as(L.bois, () => { p.put(turned([[0.001, 0], [0.2, 0], [0.235, 0.1], [0.265, 0.3], [0.235, 0.52], [0.2, 0.62], [0.18, 0.62], [0.18, 0.585], [0.001, 0.585]]), '#6e4a2c', [-0.05, 0, -0.5]); }).as(L.uni, () => { for (const [y, r] of [[0.1, 0.238], [0.2, 0.256], [0.42, 0.256], [0.53, 0.236]]) p.cyl('#2c2a30', -0.05, y, -0.5, r, r, 0.035); }); },
};

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.16, 0.13, 0.12], under: [0.05, 0.05, 0.07], low: [0.34, 0.3, 0.42], high: [0.1, 0.12, 0.22], cloud: [0.4, 0.34, 0.4] }), top = view.decor.top; yield;
  const mats = { solid: matter({ cave: true }), soil: den(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root);
  const wall = (x, y) => WALL.test(name(x, y) ?? ''), exits = find(/^cave_exit$/);
  const { mask } = yield* zones(W, H, (a, b) => { const w = wall(a, b), day = max(0, ...exits.map(([x, y]) => 1 - hypot(a - x, (b - y) * 0.8) / 2.3)); return [w ? 0 : day * 0.55, 0, w ? 1 : 0, min(1.5, top[b * W + a])]; }, [7, 6, 5, 3]); yield;

  { const p = [], idx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ([-1, 0, 1].some((i) => [-1, 0, 1].some((j) => name(x + i, y + j) && !wall(x + i, y + j)))) { const k = p.length / 3, z = y + (y === H - 1 && wall(x, y) ? 0.5 : 1); p.push(x, 0, y, x + 1, 0, y, x + 1, 0, z, x, 0, z); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.soil, { cast: false }); } yield;

  // parois : un relief d'une seule pièce par salle
  yield* cliffs({ W, H, name, wall, top, add: (geo) => add(geo, mats.solid) });

  // éboulis au pied des parois, galets, gros rochers solides, pointes de roche sur les murs du fond
  const stones = [], kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!wall(x, y)) continue; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { if (name(x + dx, y + dy) !== 'cave_floor') continue; for (const i of range(2)) { const r = 0.05 + hash(x * 4 + i, y * 4 + dx, 21) ** 2 * 0.13, o = hash(x + i * 7, y + dx * 3 + dy, 22) - 0.5; if (hash(x + i, y - dx, 23) < 0.35) continue; stones.push([x + 0.5 + dx * (0.5 - r * 0.3) + (dy && o), r * 0.3, y + 0.5 + dy * (0.5 - r * 0.3) + (dx && o), r * 1.2, r * 0.9, r, hash(x, y, i) * 6, 0, 0, tone('#6f6672', 0.7 + hash(x, i, y) * 0.5)]); } } }
  for (const o of kinds.pebbles ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.09], [0.12, -0.55, 0.12], [0.2, -0.32, 0.055]]) stones.push([x + a, r * 0.25, z + b, r, r * 0.7, r * 0.9, hash(x, z) * 6, 0, 0, tone('#857b86', 0.9)]); }
  { const g = boulder(2, false); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); yield* many(g, mats.solid, stones, { cell: 16 }); } yield;
  { const g = boulder(4, true), l = []; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); for (const [x, y] of find(/^cave_rock$/)) { const r = hash(x, y); l.push([x + 0.5, 0.26, y + 0.52, 0.48, 0.5, 0.46, r * 6, 0, 0, tone('#7a707e', 0.95 + r * 0.2)], [x + 0.14, 0.05, y + 0.84, 0.15, 0.12, 0.13, r * 9, 0, 0, tone('#7a707e', 0.85)], [x + 0.88, 0.04, y + 0.7, 0.1, 0.08, 0.1, r * 4, 0, 0, tone('#7a707e', 1)]); } yield* many(g, mats.solid, l, { cell: 16 }); } yield;

  // torches
  const fires = find(/^cave_torch$/).filter(([x, y]) => !wall(x, y + 1)), lamps = fires.map(([x, y]) => [x + 0.5, y + 1.4, 3.6, 0.62]);
  { const p = shop(); torch(p); p.as(L.uni, () => p.box('#26242a', 0, 0.62, -0.13, 0.05, 0.05, 0.34)); const { solid, glow } = p.geos(), l = fires.map(([x, y]) => [x + 0.5, -0.12, y + 0.98, 1.45, 1.45, 1.45]); yield* many(solid, mats.solid, l, { cell: 16 }); yield* many(glow, mats.glow, l, { cast: false, cell: 16 }); } yield;

  for (const [kind, list] of Object.entries(kinds)) { if (kind === 'pebbles') continue; const p = shop(); yield* craft(MINE[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(), l = list.map((o) => { const q = place(o); if (/shroom|stalag/.test(kind)) q[3] = q[4] = q[5] = 0.85 + hash(o.x, o.y, 2) * 0.25; return q; }); if (solid) yield* many(solid, mats.solid, l, { cell: 16 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 16 }); }
  // lueur bleue des champignons, mauve des cristaux
  yield* auras(many, mats.halo, [['shrooms_glow', '#123c3a', 1.5], ['cave_crystals', '#26164c', 1.45]].flatMap(([k, c, r]) => (kinds[k] ?? []).map((o) => { const [x, , z] = place(o); return [x, z - 0.42, r, c]; })));
  const glare = yield* lampMap(W, H, lamps); yield;

  const stamp = data.slice();
  /** Rien ne change dans les cases de la grotte : le bloc, la grille et les coffres sont dessinés par la vue. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) if (now[i] !== stamp[i]) return false; return true; };
  const thick = [], lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); glare.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#1c1a2c');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
