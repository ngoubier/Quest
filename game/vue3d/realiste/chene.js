// L'intérieur du Grand Chêne en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; parois d'écorce, sol de bois à cernes, trous, échelles ; en haut, la cime feuillue.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, fernImage, heartwood, lampMap, leafImage, leaves, matter, skyEnv } from './matieres.js';
import { OWN, auras, boulder, cliffs, clipped, craft, flatFloor, hash, paint, range, shop, tone, yard, zones } from './atelier.js';
import { thin } from './sobre.js';
import { MINE, fern } from './seve.js';

const { sin, cos, PI, max, min } = Math;
const WALL = /^(oak|leaf)_wall$/, HOLE = /^(oak_hole|branch_bridge)$/;
/** Échelle de branches : montants et barreaux liés. */
const ladder = (p, x0, y0, z0, y1, z1, n) => { const at = (t, s) => [x0 + s * 0.23, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]; p.as(L.bois, () => { for (const s of [-1, 1]) p.tube('#7a5636', [at(0, s), at(0.5, s * 1.04), at(1, s)], 0.04, 0.034); }, 1).as(L.bois, () => { for (const i of range(n)) { const [, y, z] = at((i + 0.6) / n, 0); p.cyl(tone('#8c6844', 0.85 + hash(i, n) * 0.35), x0, y, z, 0.026, 0.03, 0.56, [0, 0, PI / 2 + (hash(i, 3) - 0.5) * 0.08]); } }, 0).as(L.chaume, () => { for (const s of [-1, 1]) for (const i of range(n)) { const [x, y, z] = at((i + 0.6) / n, s); p.ring('#a08a5c', x, y, z, 0.045, 0.014, [0, PI / 2, 0]); } }); };

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.28, 0.2, 0.11], under: [0.1, 0.08, 0.04], low: [0.56, 0.5, 0.32], high: [0.2, 0.26, 0.2], cloud: [0.7, 0.66, 0.42] }), top = view.decor.top; yield;
  const leaf0 = yield* leafImage(); yield; const fern0 = fernImage(); yield;
  const mats = { solid: matter({ town: true }), soil: heartwood(), leaves: leaves(leaf0), fern: leaves(fern0), glow: new THREE.MeshBasicMaterial({ vertexColors: true }), halo: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: 2, depthWrite: false }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root), wall = (x, y) => WALL.test(name(x, y) ?? ''), wood = (x, y) => name(x, y) === 'oak_wall', hole = (x, y) => HOLE.test(name(x, y) ?? ''), down = find(/^ladder_down$/), pit = (x, y) => hole(x, y) || name(x, y) === 'ladder_down';
  const { mask } = yield* zones(W, H, (a, b) => { const w = wall(a, b); return [0, 0, w ? 1 : 0, w ? min(1.5, top[b * W + a]) : 0]; }, [1, 1, 5, 3]); yield;
  add(flatFloor(W, H, (x, y) => !pit(x, y) && [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => name(x + i, y + j) && !wall(x + i, y + j)))), mats.soil, { cast: false }); yield;

  // les parois : du bois vivant, à grosses côtes ; à la cime, un mur de feuilles
  yield* cliffs({ W, H, name, wall: (x, y) => wood(x, y), top, add: (g) => add(g, mats.solid), layer: L.ecorce, color: '#7a5c40', ribs: 1, jag: 0.6 });
  { const l = [[], [], []], dark = shop(); dark.lite = true; for (const [x, y] of find(/^leaf_wall$/)) { const h = top[y * W + x], t = new THREE.Color().setHSL(0.24 + hash(x, y, 5) * 0.05, 0.16, 0.6 + hash(x, y, 6) * 0.2, THREE.SRGBColorSpace).multiplyScalar(1.15); l[Math.floor(hash(x, y, 7) * 3)].push([x + 0.5, 0, y + 0.5, 1.06, h / 0.5, 1.06, 0, 0, 0, t]); dark.as(L.feuillage, () => dark.box('#141f0b', x + 0.5, h / 2 - 0.04, y + 0.5, 1, h - 0.06, 0.96, undefined, 0.02)); }
    for (const [i, s] of l.entries()) if (s.length) yield* many(clipped(mobile ? 110 : 170, i + 1), mats.leaves, s, { cell: 16 }); if (dark.solid.length) add((yield* dark.weave()).solid, mats.solid, { cast: false }); } yield;

  // les trous : le bois coupé descend dans le noir
  const p = shop(); p.lite = true;
  { const cut = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hole(x, y)) { p.as(L.uni, () => p.box('#050302', x + 0.5, -1.5, y + 0.5, 1.02, 0.1, 1.02)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!hole(x + a, y + b)) for (const j of range(6)) for (const u of [0.25, 0.75]) cut.push([a ? x + 0.5 + a * 0.47 : x + u, -0.1 - j * 0.24, b ? y + 0.5 + b * 0.47 : y + u, a ? 0.08 + hash(x + u, y + j) * 0.06 : 0.5, 0.25, b ? 0.08 + hash(x + u, y + j) * 0.06 : 0.5, 0, 0, 0, tone('#7a5230', (0.75 + hash(x + u, j + y, 2) * 0.35) * max(0.05, 0.9 - j * 0.18))]); }
    const q = shop(); q.as(L.ecorce, () => q.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.02), 1); if (cut.length) yield* many(q.geos().solid, mats.solid, cut, { cell: 16 }); } yield;
  for (const [x, y] of down) { p.as(L.ecorce, () => { for (const i of range(12)) { const a = (i / 12) * 2 * PI, r = 0.47 / max(Math.abs(cos(a)), Math.abs(sin(a))) ** 0.6; p.ball(tone('#7a5836', 0.75 + hash(i, x) * 0.4), x + 0.5 + cos(a) * r, 0.02, y + 0.5 + sin(a) * r, 0.15, 0.07, 0.13, [0, -a, 0]); } }).as(L.uni, () => p.box('#060403', x + 0.5, -0.03, y + 0.5, 0.96, 0.06, 0.96)); ladder(p, x + 0.5, -0.02, y + 0.3, 0.5, y + 0.14, 2); }
  for (const [x, y] of find(/^ladder_up$/)) { ladder(p, x + 0.5, 0, y + 0.42, 1.7, y - 0.05, 8); yield; }

  // le pont de branches : prêt d'avance, il se montre quand la nacelle descend
  const spans = []; for (const [c, o] of Object.entries(adv.mapDef.objects ?? {})) if (o.type === 'tileswitch') adv.mapDef.rows.forEach((r, y) => [...r].forEach((k, x) => k === c && spans.push([x, y])));
  { const q = shop(); q.as(L.bois, () => { for (const i of range(5)) q.cyl(tone('#8a6440', 0.8 + hash(i, 4) * 0.4), -0.4 + i * 0.2, -0.05, (hash(i, 5) - 0.5) * 0.05, 0.09, 0.095, 0.94, [PI / 2, 0, 0]); }, 2).as(L.chaume, () => { for (const z of [-0.34, 0.34]) q.box('#a8905c', 0, 0.045, z, 1.02, 0.03, 0.05); }); if (spans.length) yield* many(q.geos().solid, mats.solid, spans.map(([x, y]) => [x + 0.5, 0, y + 0.5, 1, 1, 1, 0, 0, 0, undefined, y * W + x])); }

  // la porte : le jour entre par là
  const lamps = []; for (const [x, y] of find(/^oak_door$/)) { p.as(L.ecorce, () => { for (const s of [-1, 1]) p.tube('#6a4c32', [[x + 0.5 + s * 0.56, -0.1, y - 0.05], [x + 0.5 + s * 0.6, 0.4, y + 0.3], [x + 0.5 + s * 0.62, 0.42, y + 0.8], [x + 0.5 + s * 0.6, -0.1, y + 0.9]], 0.13, 0.1); }, 2); lamps.push([x + 0.5, y + 0.4, 3.6, 0.6]); }

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (/^(fern|moss_rock)$/.test(kind)) continue; const q = shop(); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], q); yield; const { solid, glow } = yield* q.weave(), l = list.map((o) => { const s = place(o); if (/shroom/.test(kind)) s[3] = s[4] = s[5] = 0.88 + hash(o.x, o.y, 2) * 0.22; return s; }); if (solid) yield* many(solid, mats.solid, l, { cell: 16 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 16 }); }
  { const g = boulder(3, !mobile), l = []; for (const o of kinds.moss_rock ?? []) { const [x, , z] = place(o); l.push([x - 0.02, 0.12, z - 0.5, 0.42, 0.38, 0.4, hash(x, z) * 6], [x + 0.32, 0.04, z - 0.28, 0.18, 0.14, 0.17, hash(z, x) * 6]); } yield* many(g, mats.solid, l, { cell: 16 }); }
  { const g = [fern(9, 1), fern(11, 2)], l = [[], []]; for (const o of kinds.fern ?? []) { const [x, , z] = place(o), s = 0.62 + hash(o.x, o.y, 35) * 0.25; l[Math.floor(hash(x, z, 31) * 2)].push([x, 0, z - 0.5, s, s, s, hash(x, z, 32) * 6.28, 0, 0, new THREE.Color().setHSL(0.24, 0.2, 0.7, THREE.SRGBColorSpace).multiplyScalar(1.4)]); } for (const [i, q] of g.entries()) yield* many(q, mats.fern, l[i], { cell: 16 }); }
  // feuilles mortes
  { const q = shop(), l = []; q.lite = true; q.as(L.uni, () => q.cyl('#ffffff', 0, 0, 0, 1, 1, 0.02)); for (const i of range(420)) { const x = hash(i, 4, 21) * W, z = hash(i, 5, 22) * H, a = Math.floor(x), b = Math.floor(z); if (wall(a, b) || pit(a, b)) continue; const s = 0.035 + hash(i, 6) * 0.03; l.push([x, 0.015, z, s * 0.6, 1, s, hash(i, 7) * 6.28, (hash(i, 8) - 0.5) * 0.5, 0, new THREE.Color(['#8a5424', '#a4702c', '#6e4020', '#7c7a26'][i % 4])]); } yield* many(q.geos().solid, mats.solid, l, { cast: false, cell: 16 }); }
  yield* auras(many, mats.halo, (kinds.shrooms_glow ?? []).map((o) => { const [x, , z] = place(o); return [x, z - 0.42, 1.25, '#16483e']; }));
  add((yield* p.weave()).solid, mats.solid); yield;
  const glare = yield* lampMap(W, H, lamps); yield;

  const stamp = new Int32Array(data.length).fill(-1), none = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Suit la partie : le pont de branches. Renvoie false pour tout autre changement. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; if (stamp[i] >= 0 && !tagged[i]) return false; stamp[i] = now[i]; for (const [m, k, at] of tagged[i] ?? []) { m.setMatrixAt(k, set.def(now[i]).name === 'branch_bridge' ? at : none); m.instanceMatrix.needsUpdate = true; } } return true; }; sync(data);
  const thick = [], lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); glare.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#5c5230');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
