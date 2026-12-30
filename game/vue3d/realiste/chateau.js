// Le château de Morgor en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; murs de blocs noirs, dalles polies, bassins de lave, tapis rouge, torches.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, hall, lampMap, lava, matter, skyEnv } from './matieres.js';
import { boulder, brokenColumn, column, craft, geometry, hash, range, shop, tone, vnoise, yard, zones } from './atelier.js';
import { thin } from './sobre.js';
import { MINE as BURNT, ashHeap, brick } from './volcan.js';

const { sin, cos, PI, floor, min, max } = Math;
const IRON = '#26242a', DARK = '#5c5258';
const MINE = { ...BURNT, column: (p) => column(p, DARK), column_broken: (p) => brokenColumn(p, DARK) };
const SOLID = /^(castle_block|cracked_block|secret_wall)$/, HOT = /^(lava|cooled_lava|magma)$/;

/** Torche au mur : bras de fer, coupe, flamme. Le mur est derrière, en z = 0. */
export const torch = (p) => { p.as(L.uni, () => p.box(IRON, 0, 0.62, 0.02, 0.15, 0.34, 0.04, undefined, 0.2).tube(IRON, [[0, 0.56, 0.03], [0, 0.54, 0.17], [0, 0.7, 0.22]], 0.026).cyl(IRON, 0, 0.76, 0.22, 0.105, 0.05, 0.15)); p.cyl('#ff5a10', 0, 1.0, 0.22, 0.006, 0.095, 0.42, undefined, true).cyl('#ffb040', 0.01, 0.94, 0.25, 0.004, 0.056, 0.27, undefined, true); };
/** Bannière de Morgor, sur un mur en z = 0. */
const banner = (p) => p.as(L.uni, () => { const P = [], I = []; for (const j of range(9)) for (const i of range(5)) { const u = i / 4, v = j / 8; P.push((u - 0.5) * 0.62, 1.1 - v * 0.88 - (j === 8 ? (1 - Math.abs(u * 2 - 1)) * 0.13 : 0), 0.05 + sin(u * PI * 2 + v * 4) * 0.018); if (j < 8 && i < 4) { const k = j * 5 + i; I.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); } } p.put(geometry(P, I), '#7c1a16', [0, 0, 0]); p.ball('#1a1012', 0, 0.68, 0.075, 0.1, 0.115, 0.014).cyl(IRON, 0, 1.11, 0.05, 0.02, 0.02, 0.74, [0, 0, PI / 2]); for (const s of [-1, 1]) p.tube('#1a1012', [[s * 0.06, 0.76, 0.08], [s * 0.16, 0.82, 0.08], [s * 0.16, 0.94, 0.08]], 0.027, 0.005); }).ball('#ff5a1c', -0.04, 0.7, 0.092, 0.02, 0.014, 0.008, undefined, true).ball('#ff5a1c', 0.04, 0.7, 0.092, 0.02, 0.014, 0.008, undefined, true);

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; }, cell = ([x, y]) => y * W + x;
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.3, 0.11, 0.06], under: [0.1, 0.04, 0.03], low: [0.55, 0.26, 0.2], high: [0.12, 0.11, 0.2], cloud: [0.6, 0.3, 0.2] }), top = view.decor.top; yield;
  const mats = { solid: matter({ ash: true }), soil: hall(), pond: lava(), magma: lava({ magma: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many, tagged } = yard(root);
  const hot = (n) => HOT.test(n ?? ''), wall = (n) => SOLID.test(n ?? ''), dark = new Set((adv.mapDef.darkRooms ?? []).map(([a, b]) => `${a},${b}`)), dim = (x, y) => dark.has(`${floor(x / 16)},${floor(y / 11)}`);
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b), v = hot(n) ? 1 : 0; return [n === 'carpet' ? 1 : 0, v, v, v ? 0 : min(1.5, top[b * W + a])]; }, [6, 1, 8, 3]); yield;

  // sol plat, creusé d'un coup sous la lave
  const sheet = (cells, y, mat) => { const p = [], idx = []; for (const [a, b] of cells) { const k = p.length / 3; p.push(a, y, b, a + 1, y, b, a + 1, y, b + 1, a, y, b + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } if (p.length) add(geometry(p, idx), mat, { cast: false, recv: mat === mats.soil }); };
  const flat = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!hot(name(x, y)) && name(x, y) !== 'castle_block') flat.push([x, y]); sheet(flat, 0, mats.soil); sheet(find(/^(lava|cooled_lava)$/), -0.14, mats.pond); sheet(find(/^magma$/), -0.14, mats.magma); yield;

  // murs : des assises de blocs sur chaque face visible, de larges dalles dessus ; margelles autour des bassins
  const block = brick(), stones = [], p0 = shop(), tint = (x, y, z, k) => tone('#4c434a', k * (0.6 + hash(x * 3 + y, z + y * 5, 4) * 0.6)).lerp(new THREE.Color('#5a3a34'), hash(x, z + y, 5) * 0.3);
  const stone = (x, y, z, w, h, d, k = 1, tag) => stones.push([x, y, z, w, h, d, 0, 0, 0, tint(x, y, z, k), tag]);
  /** Mur qui peut disparaître : ses pierres sont liées à sa case (`gone` : celles qui n'apparaissent qu'ensuite). */
  const moving = (x, y) => (/^(cracked_block|secret_wall)$/.test(name(x, y) ?? '') ? cell([x, y]) : undefined), N = W * H, tall = (x, y) => (wall(name(x, y)) ? top[y * W + x] : 0);
  /** Une face, de (x, z) sur `len` cases, entre les hauteurs `lo` et `h` ; `side` : ±1 pour un mur vu de profil, 0 pour une face au sud. */
  const face = (x, z, len, lo, h, side) => {
    const rows = Math.round((h - lo) / 0.3), u = (h - lo) / rows;
    for (const j of range(rows)) { let t = -hash(j, x + z, 5) * 0.6; while (t < len - 0.01) {
      const w = 0.5 + hash(t, j + x + z, 6) * 0.42, a = max(0, t), b = min(len, t + w); t += w; if (b - a < 0.05) continue;
      const y = lo + (j + 0.5) * u, o = hash((a + b) / 2 + x, y + z, 7) * 0.03, at = (q) => (side ? moving(x - (side > 0 ? 1 : 0), floor(z + q)) : moving(floor(x + q), z - 1)), m = floor(b - 0.001) > floor(a) ? floor(b - 0.001) : 0;
      const lay = (a, b, k, tag) => { const c = (a + b) / 2; if (b - a < 0.03) return; if (side) stone(x + side * (o - 0.07), y, z + c, 0.16, u - 0.012, b - a - 0.014, k, tag); else stone(x + c, y, z + o - 0.07, b - a - 0.014, u - 0.012, 0.16, k, tag); };
      const A = at(a + 0.001), B = at(b - 0.001), pale = (q) => (q !== undefined && set.def(data[q]).name === 'cracked_block' ? 1.35 : 1);
      if (A === B) lay(a, b, pale(A), A);
      else if (pale(A) !== pale(B)) { lay(a, m, pale(A), A); lay(m, b, pale(B), B); }
      else { lay(a, b, 1, A ?? B); if (A === undefined) lay(a, m, 1, B + N); else lay(m, b, 1, A + N); } // passage secret : aucun joint ne le trahit
    } }
  };
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const h = tall(x, y); if (!h) continue; const tag = moving(x, y), k = name(x, y) === 'cracked_block' ? 1.35 : 1;
      /** Longueur de la face commencée ici, 0 si elle continue celle d'avant ou si rien n'est visible. */
      const run = (dx, dy, sx, sy) => { const like = (a, b) => tall(a, b) === h && tall(a + dx, b + dy) === low, low = tall(x + dx, y + dy); if (low >= h - 0.1 || x + dx < 0 || x + dx >= W || like(x - sx, y - sy)) return [0]; let n = 1; while (x + n * sx < W && y + n * sy < H && like(x + n * sx, y + n * sy)) n++; return [n, low]; };
      { const [n, lo] = run(0, 1, 1, 0); if (n) face(x, y + 1, n, lo, h, 0); } for (const s of [-1, 1]) { const [n, lo] = run(s, 0, 0, 1); if (n) face(x + (s > 0 ? 1 : 0), y, n, lo, h, s); }
      stone(x + 0.5, h + 0.02 + hash(x, y, 8) * 0.03, y + 0.5, 0.99, 0.12, 0.99, k * 0.62, tag); if (tag === undefined) p0.as(L.roche, () => p0.box('#1c181c', x + 0.5, h / 2, y + 0.5, 0.9, h - 0.04, 0.9, undefined, 0.001)); else stones.push([x + 0.5, h / 2, y + 0.5, 0.99, h - 0.04, 0.9, 0, 0, 0, new THREE.Color('#1c181c'), tag]); } yield; }
  for (const [x, y] of find(HOT)) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const n = name(x + dx, y + dy); if (hot(n)) continue; for (const i of range(2)) { if (wall(n)) { const o = (i - 0.5) * 0.5; stone(x + 0.5 + dx * 0.52 + (dy && o), -0.02, y + 0.5 + dy * 0.52 + (dx && o), dx ? 0.17 : 0.485, 0.26, dx ? 0.485 : 0.17); continue; } const o = (i - 0.5) * 0.5; if (dx) stone(x + 0.5 + dx * 0.56, -0.05, y + 0.5 + o, 0.17, 0.24, 0.485, 1.35); else stone(x + 0.5 + o, -0.05, y + 0.5 + dy * 0.56, 0.485, 0.24, 0.17, 1.35); } } yield;
  { const melt = find(/^(lava|cooled_lava)$/); for (const c of melt) stones.push([c[0] + 0.5, -0.09, c[1] + 0.5, 0.97, 0.18, 0.97, 0, 0, 0, tone('#5e5456', 0.8 + hash(...c) * 0.4), cell(c)]); }
  yield* many(block, mats.solid, stones); { const { solid } = yield* p0.weave(); if (solid) add(solid, mats.solid); } yield;
  // le mur fissuré : de grandes lézardes et des gravats au pied
  { const l = find(/^cracked_block$/); if (l.length) { const p = shop(); for (const s of [-1, 1]) p.as(L.uni, () => { const z = s * 0.535; for (const q of [[[-0.1, 1.2], [0.06, 0.92], [-0.12, 0.66], [0.05, 0.4], [-0.08, 0.05]], [[0.06, 0.92], [0.3, 0.75], [0.4, 0.52]], [[-0.12, 0.66], [-0.36, 0.5], [-0.42, 0.24]], [[0.05, 0.4], [0.26, 0.22]]]) p.tube('#060404', q.map(([a, b]) => [a, b, z]), 0.03, 0.012); }); p.as(L.uni, () => { for (const q of [[[-0.1, 0.53], [0.12, 0.22], [-0.14, -0.08], [0.06, -0.3], [-0.04, -0.53]], [[0.12, 0.22], [0.36, 0.12], [0.5, 0.2]], [[-0.14, -0.08], [-0.36, 0.04], [-0.5, -0.06]], [[0.06, -0.3], [0.34, -0.36]]]) p.tube('#060404', q.map(([a, b]) => [a, 1.29, b]), 0.045, 0.016); }); for (const [x, z, r] of [[-0.3, 0.68, 0.1], [0.1, 0.72, 0.13], [0.34, 0.64, 0.08]]) p.as(L.roche, () => p.put(boulder(3, false).deleteAttribute('mat'), '#7a6a68', [x, r * 0.4, z], [r, r * 0.7, r])); yield* many(p.geos().solid, mats.solid, l.map((c) => [c[0] + 0.5, 0.005, c[1] + 0.5, 1, (tall(...c) + 0.12) / 1.29, 1, 0, 0, 0, undefined, cell(c)])); } }
  yield* many(ashHeap(), mats.solid, find(/^ash_pile$/).map((c) => [c[0] + 0.5, 0.01, c[1] + 0.5, 0.86, 1, 0.86, floor(hash(...c) * 4) * PI / 2, 0, 0, undefined, cell(c)]));

  // le tapis : laine rouge, galon doré, quelques plis
  for (const [x, y] of find(/^carpet$/)) { if (name(x, y - 1) === 'carpet') continue; let y1 = y; while (name(x, y1) === 'carpet') y1++; const p = shop(), len = y1 - y, n = len * 5, strip = (x0, x1, up, c) => { const P = [], I = []; for (const j of range(n + 1)) for (const [i, u] of [x0, x1].entries()) { const z = (j / n) * len; P.push(u + vnoise(z * 1.1, 3, 5) * 0.02, up + 0.014 + max(0, vnoise(u * 1.5, z * 1.7, 6)) * 0.03, z); if (j < n && !i) { const k = j * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } p.put(geometry(P, I), c, [0, 0, 0]); };
    p.as(L.chaume, () => { strip(-0.48, 0.48, 0, '#5a1210'); for (const s of [-1, 1]) (strip(...(s > 0 ? [0.36, 0.42] : [-0.42, -0.36]), 0.006, '#8a6228'), strip(...(s > 0 ? [0.455, 0.485] : [-0.485, -0.455]), 0.006, '#6e4c20')); }, 2).as(L.uni, () => { for (const j of range(floor(len))) p.put(geometry([0, 0, -0.13, 0.1, 0, 0, 0, 0, 0.13, -0.1, 0, 0], [0, 2, 1, 0, 3, 2]), '#86602a', [0, 0.05, j + 0.5]); }); add(p.geos().solid, mats.solid, { cast: false }).position.set(x + 0.5, 0, y); yield; }

  // torches et bannières sur les murs du fond de chaque salle (pas dans l'aile sombre : c'est la Pierre d'Aurore qui l'éclaire)
  const lamps = [], fires = [], flags = [];
  for (let y = 0; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const back = (a) => name(a, y) === 'castle_block' && tall(a, y) > 1 && !wall(name(a, y + 1)); if (!back(x) || !back(x - 1) || !back(x + 1) || dim(x, y + 1)) continue; const q = x % 16; if (q === 3 || q === 12) (fires.push([x + 0.5, 0, y + 1.03, 1, 1, 1]), lamps.push([x + 0.5, y + 1.5, 2.6, 0.45])); else if (y === 0 && x > 16 && x < 32 && (q === 5 || q === 10)) flags.push([x + 0.5, 0, y + 1.03, 1, 1, 1]); }
  for (const [make, l] of [[torch, fires], [banner, flags]]) { if (!l.length) continue; const p = shop(); make(p); const { solid, glow } = p.geos(); yield; yield* many(solid, mats.solid, l, { cell: 16 }); yield* many(glow, mats.glow, l, { cast: false, cell: 16 }); }

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0.01, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { if (kind === 'ash_stones') continue; const p = shop(); yield* craft(MINE[kind] ?? PROPS[kind], p); yield; const { solid: a, glow } = yield* p.weave(); if (a) yield* many(a, mats.solid, list.map(place), { cell: 16 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false, cell: 16 }); if (kind === 'fire_crystals') for (const o of list) { const [x, , z] = place(o); if (!dim(x, z)) lamps.push([x, z - 0.4, 1.7, 0.3]); } }
  { const small = []; for (const o of kinds.ash_stones ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.17, -0.42, 0.1], [0.14, -0.54, 0.13], [0.2, -0.28, 0.06]]) small.push([x + a, r * 0.3, z + b, r, r * 0.75, r * 0.9, hash(x, z) * 6, 0, 0, tone('#8a7c80', 0.9)]); } if (small.length) yield* many(boulder(3, false), mats.solid, small, { cell: 16 }); }
  const glare = yield* lampMap(W, H, lamps, (x, z) => at(2, x, z) * 0.24); yield;

  const stamp = data.slice(), none = new THREE.Matrix4().makeScale(0, 0, 0), show = (i, on) => { for (const [m, k, at0] of tagged[i] ?? []) { m.setMatrixAt(k, on ? at0 : none); m.instanceMatrix.needsUpdate = true; } };
  for (const c of find(/^lava$/)) show(cell(c), false); for (const c of find(/^secret_wall$/)) show(cell(c) + N, false);
  /** Suit la partie : mur brisé, passage révélé, cendre creusée, lave refroidie. Renvoie false pour tout autre changement. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; const is = set.def(now[i]).name; if (!tagged[i] || !/^(castle_floor|ash_pile|cracked_block|secret_wall|lava|cooled_lava)$/.test(is)) return false; stamp[i] = now[i]; show(i, is !== 'castle_floor' && is !== 'lava'); show(i + N, is === 'castle_floor'); } return true; };
  const lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); glare.dispose(); env.dispose(); }, thick = [];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#2a1418');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.0; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
