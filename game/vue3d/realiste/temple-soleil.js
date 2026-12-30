// Le temple enfoui du Désert des Mirages en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; murs de grès, dalles gravées, nappes de sable, sables mouvants, torches.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, lampMap, matter, skyEnv, tomb } from './matieres.js';
import { boulder, craft, geometry, hash, range, shop, tone, wallFaces, yard, zones } from './atelier.js';
import { thin } from './sobre.js';
import { torch } from './chateau.js';
import { MINE, sandPit } from './soleil.js';

const { floor, min, max } = Math;
const SAND = '#a87c4c', WALL = /^temple_(wall|top)$/, SOFT = /^(sand|sand_dug)$/;

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.34, 0.22, 0.12], under: [0.14, 0.09, 0.05], low: [0.6, 0.42, 0.26], high: [0.14, 0.13, 0.2], cloud: [0.6, 0.45, 0.3] }), top = view.decor.top; yield;
  const mats = { solid: matter({ tomb: true }), soil: tomb(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root);
  const wall = (x, y) => WALL.test(name(x, y) ?? ''), tall = (x, y) => (wall(x, y) ? top[y * W + x] : 0);
  const { mask } = yield* zones(W, H, (a, b) => { const n = name(a, b); return [n === 'quicksand' ? 1 : 0, SOFT.test(n) ? 1 : 0, wall(a, b) ? 1 : 0, tall(a, b)]; }, [2, 3, 3, 3]); yield;
  { const p = [], idx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!wall(x, y)) { const k = p.length / 3; p.push(x, 0, y, x + 1, 0, y, x + 1, 0, y + 1, x, 0, y + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.soil, { cast: false }); } yield;

  // murs : assises de grès ; sur le mur du fond, une frise peinte
  const stones = [], shade = (x, y, z, k) => tone(SAND, k * (0.62 + hash(x * 3 + y, z + y * 5, 4) * 0.4)).lerp(new THREE.Color('#7c4c30'), hash(x, z + y, 5) * 0.3), stone = (x, y, z, w, h, d, k = 1, c) => stones.push([x, y, z, w, h, d, 0, 0, 0, c ?? shade(x, y, z, k)]);
  for (const [x, z, len, lo, h, side] of wallFaces(W, H, tall)) {
    const rows = Math.round((h - lo) / 0.3), u = (h - lo) / rows, frieze = !side && h > 1 && lo < 0.1;
    for (const j of range(rows)) { if (frieze && j === rows - 2) continue; let t = -hash(j, x + z, 5) * 0.6; while (t < len - 0.01) { const w = 0.5 + hash(t, j + x + z, 6) * 0.42, a = max(0, t), b = min(len, t + w); t += w; if (b - a < 0.09) continue; const c = (a + b) / 2, y = lo + (j + 0.5) * u, o = hash(c + x, y + z, 7) * 0.03; if (side) stone(x + side * (o - 0.07), y, z + c, 0.16, u - 0.01, b - a - 0.012); else stone(x + c, y, z + o - 0.07, b - a - 0.012, u - 0.01, 0.16); } }
    if (frieze) { const y = lo + (rows - 1.5) * u, n = len * 4; stone(x + len / 2, y, z - 0.09, len, u, 0.14, 1, tone('#a8875a', 0.8)); for (const s of [-1, 1]) stone(x + len / 2, y + s * u * 0.42, z - 0.01, len, u * 0.14, 0.04, 1, tone('#7c3a22', 0.9)); for (const i of range(n)) { const c = i % 2 ? '#2c4c5c' : '#8a5428', q = x + (i + 0.5) / 4; if (hash(q, z, 17) < 0.14) continue; stone(q, y - 0.03, z - 0.008, 0.13, u * 0.42, 0.03, 1, tone(c, 0.75 + hash(q, z, 18) * 0.4)); stone(q, y + u * 0.24, z - 0.008, 0.07, u * 0.12, 0.03, 1, tone(c, 0.75 + hash(q, z, 19) * 0.4)); } }
  } yield;
  const core = shop(); core.lite = true;
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const h = tall(x, y); if (!h) continue; stone(x + 0.5, h + 0.02 + hash(x, y, 8) * 0.03, y + 0.5, 0.99, 0.12, 0.99, 0.72); core.as(L.roche, () => core.box('#2c1e12', x + 0.5, h / 2, y + 0.5, 0.9, h - 0.04, 0.9, undefined, 0.001)); } yield; }
  { const p = shop(); p.lite = true; p.as(L.enduit, () => p.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.07)); yield* many(p.geos().solid, mats.solid, stones); const { solid } = yield* core.weave(); if (solid) add(solid, mats.solid); } yield;
  // seuil de la porte : linteaux de pierre de part et d'autre
  for (const [x, y] of find(/^temple_door$/)) { const p = shop(); for (const s of [-1, 1]) p.as(L.enduit, () => p.box('#7c5a38', s * 0.56, 0.34, 0, 0.2, 0.74, 1.04, undefined, 0.08).box('#8c6840', s * 0.56, 0.74, 0, 0.28, 0.1, 1.1, undefined, 0.1)); add(p.geos().solid, mats.solid).position.set(x + 0.5, 0, y + 0.5); }

  // torches sur les murs du fond, lumière du dehors à la porte
  const fires = []; for (let y = 0; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (tall(x, y) > 1 && [-1, 0, 1].every((i) => wall(x + i, y) && name(x + i, y + 1) && !wall(x + i, y + 1)) && (x % 16 === 4 || x % 16 === 11)) fires.push([x + 0.5, 0, y + 1.03, 1.25, 1.25, 1.25]);
  const lamps = [...fires.map(([x, , z]) => [x, z + 0.4, 3.4, 0.55]), ...find(/^temple_door$/).map(([x, y]) => [x + 0.5, y + 0.9, 3.2, 0.5])];
  { const p = shop(); torch(p); const { solid, glow } = p.geos(); yield* many(solid, mats.solid, fires, { cell: 16 }); yield* many(glow, mats.glow, fires, { cast: false, cell: 16 }); } yield;

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (kind === 'sand_stones') continue; const p = shop(); yield* craft(MINE[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(); if (solid) yield* many(solid, mats.solid, list.map(place), { cell: 16 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false, cell: 16 }); }
  { const g = boulder(2, false), l = []; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); for (const o of kinds.sand_stones ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.4, 0.1], [0.12, -0.55, 0.13], [0.2, -0.32, 0.06]]) l.push([x + a, r * 0.25, z + b, r, r * 0.7, r * 0.9, hash(x, z) * 6, 0, 0, tone('#a07c56', 0.9)]); } yield* many(g, mats.solid, l, { cell: 16 }); }
  const glare = yield* lampMap(W, H, lamps); yield;

  // trous creusés à la pelle
  const holes = new THREE.InstancedMesh(sandPit(), mats.solid, W * H), M = new THREE.Matrix4(); holes.count = 0; holes.receiveShadow = true; root.add(holes);
  const dig = () => { let n = 0; for (const [x, y] of find(/^sand_dug$/)) holes.setMatrixAt(n++, M.makeTranslation(x + 0.5, 0, y + 0.5)); holes.count = n; holes.instanceMatrix.needsUpdate = true; holes.computeBoundingSphere(); }; dig();
  const stamp = data.slice();
  /** Suit la partie : sable creusé. Renvoie false pour tout autre changement. */
  const sync = (now) => { let moved = false; for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; if (!SOFT.test(set.def(now[i]).name) || !SOFT.test(set.def(stamp[i]).name)) return false; stamp[i] = now[i]; moved = true; } if (moved) (data = now), dig(); return true; };
  const thick = [], lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); glare.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#33200f');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
