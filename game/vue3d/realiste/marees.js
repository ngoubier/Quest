// La Plage des Marées en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; vagues qui montent sur le sable, rochers mouillés, ponton et voilier.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, beach, blades, fernImage, leaves, matter, sea, skyEnv } from './matieres.js';
import { OWN, PICK, boulder, calm, craft, fbm, geometry, hash, jar, palms, range, rowboat, shop, smooth, tone, tuft, vnoise, yard, zones } from './atelier.js';
import { thin } from './sobre.js';

const { sin, cos, PI, floor, min, max, abs, hypot } = Math;
const SAND = '#b99463', IRON = '#3d3a3a', OLD = '#85715a';

/** Le voilier du capitaine : coque bordée de planches, pont, mât, grand-voile à bande rouge. Trois cases sur deux, comme dans le jeu. */
function* ship(p) {
  const X = 1.46, Z = -1, wide = (x) => 0.84 * max(0, 1 - abs(x / X) ** 2.7) ** 0.62, rim = (x) => 0.6 + 0.26 * (x / X) ** 2, n = 30, m = 9;
  const skin = (s, t, x) => { const k = 1 - t ** 2.4 * 0.62; return [x * (1 - t * 0.1), rim(x) * (1 - t) - 0.34 * t, Z + s * wide(x) * k]; };
  for (const s of [-1, 1]) { for (const j of range(m)) p.as(j === 0 ? L.uni : L.bois, () => { const P = [], I = []; for (const i of range(n + 1)) { const x = -X + (2 * X * i) / n; for (const q of [0, 1]) { const a = skin(s, (j + q * 0.97) / m, x); a[2] += s * (q ? 0.008 : 0); P.push(...a); } if (i < n) { const k = i * 2; I.push(...(s > 0 ? [k, k + 1, k + 2, k + 2, k + 1, k + 3] : [k, k + 2, k + 1, k + 2, k + 3, k + 1])); } } p.put(geometry(P, I), j === 0 ? '#8c2f24' : j === 1 ? '#c9b893' : tone('#7a4c30', 0.8 + hash(j, 2) * 0.35), [0, 0, 0]); }, 0); yield; }
  p.as(L.bois, () => { // pont et plats-bords
    for (const i of range(13)) { const z = -0.72 + i * 0.12, half = X * max(0, 1 - ((abs(z) + 0.075) / 0.83) ** 1.61) ** 0.37; if (half > 0.2) p.box(tone('#a07b50', 0.82 + hash(i, 4) * 0.3), 0, 0.47, Z + z, half * 1.92, 0.04, 0.112, undefined, 0.15); }
    for (const s of [-1, 1]) p.tube('#94683e', range(15).map((i) => { const x = -X + (2 * X * i) / 14; return [x, rim(x) + 0.015, Z + s * wide(x)]; }), 0.034);
  }, 0); yield;
  p.as(L.bois, () => { p.cyl('#6a4a30', 0.1, 1.62, Z, 0.04, 0.062, 2.4).tube('#6a4a30', [[X - 0.12, 0.84, Z], [X + 0.3, 1.05, Z]], 0.035, 0.02); p.box('#7d5a38', -0.72, 0.62, Z, 0.42, 0.3, 0.62, undefined, 0.1).box('#5c4028', -0.72, 0.79, Z, 0.5, 0.05, 0.7, undefined, 0.3); }, 1).as(L.bois, () => p.cyl('#6a4a30', 0.1, 2.5, Z + 0.05, 0.026, 0.026, 1.42, [0, 0, PI / 2]).cyl('#6a4a30', 0.1, 1.16, Z + 0.09, 0.026, 0.026, 1.5, [0, 0, PI / 2]), 0);
  // la voile, gonflée, en laizes cousues
  const w = 1.36, C = ['#d9cdb2', '#d9cdb2', '#a02c26', '#d9cdb2', '#d9cdb2'];
  for (const [j, c] of C.entries()) p.as(L.uni, () => { const P = [], I = [], a = 12, b = 4; for (const v of range(b + 1)) for (const u of range(a + 1)) { const t = (j + v / b) / C.length, s = u / a; P.push(0.1 + (s - 0.5) * w * (1 - 0.07 * sin(t * PI)), 1.18 + t * 1.3, Z + 0.09 + sin(s * PI) ** 0.7 * sin(t * PI) ** 0.8 * 0.3 + sin(s * PI * 7) * 0.006); if (u < a && v < b) { const k = v * (a + 1) + u; I.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); } } p.put(geometry(P, I), tone(c, 0.94 + (j % 2) * 0.08), [0, 0, 0]); }); yield;
  p.as(L.uni, () => { for (const s of [-1, 1]) { for (const x of [-0.35, 0, 0.35]) p.tube('#4a3c2c', [[0.1, 2.7, Z], [0.1 + x, rim(x) + 0.02, Z + s * wide(0.1 + x)]], 0.008); p.tube('#4a3c2c', [[0.1, 2.78, Z], [s > 0 ? X + 0.28 : -X + 0.06, s > 0 ? 1.04 : 0.86, Z]], 0.008); }
    p.put(geometry([0, 0, 0, 0, 0.2, 0, 0.2, 0.17, 0.03, 0.2, 0.02, 0.03, 0.4, 0.1, -0.01], [0, 1, 2, 0, 2, 3, 3, 2, 4]), '#a02c26', [0.12, 2.66, Z]); for (const i of range(3)) p.ring('#b59a6a', 0.62, 0.52 + i * 0.03, Z + 0.3, 0.13 - i * 0.012, 0.02, [PI / 2, 0, 0]); });
  p.as(L.bois, () => p.cyl('#94683e', 0.8, 0.66, Z - 0.22, 0.13, 0.13, 0.32), 1).as(L.uni, () => { for (const y of [0.57, 0.75]) p.ring(IRON, 0.8, y, Z - 0.22, 0.132, 0.01, [PI / 2, 0, 0]); });
}

const MINE = {
  rowboat,
  amphora: (p) => { p.as(L.enduit, () => p.ball(SAND, 0, 0, -0.48, 0.44, 0.07, 0.36)); const g = shop(); g.as(L.tuile, () => jar(g, 0, 0, 1.25, '#a4603a'), 1); for (const s of g.solid) p.solid.push(s.rotateZ(0.42).translate(0.1, -0.03, -0.5)); },
  // toile à huit pans, un peu passée, sur une serviette rayée
  parasol: (p) => { p.as(L.chaume, () => { p.box('#b9b2a0', 0.35, 0.03, -0.45, 0.86, 0.02, 0.62, [0, 0.05, 0.01], 0.3); for (const i of range(4)) p.box('#2f5f86', 0.07 + i * 0.2, 0.034, -0.45, 0.09, 0.02, 0.625, [0, 0.05, 0.01], 0.2); }, 2).as(L.uni, () => p.box('#d8d0bc', 0.72, 0.075, -0.45, 0.17, 0.08, 0.4, [0, 0.05, 0.05], 0.5)).as(L.bois, () => p.tube('#b7a27c', [[-0.38, -0.05, -0.5], [-0.51, 1.36, -0.5]], 0.022), 1);
    for (const i of range(8)) p.as(L.uni, () => { const P = [], I = [], a = 4, b = 5; for (const v of range(b + 1)) for (const u of range(a + 1)) { const t = v / b, s = u / a, g = (i + s) * PI / 4, r = 0.62 * t * (1 - 0.05 * sin(s * PI) * t); P.push(cos(g) * r, 1.36 - t * t * 0.27 - (1 - sin(s * PI)) * 0.0 + sin(s * PI) * 0.03 * t, sin(g) * r); if (u < a && v < b) { const k = v * (a + 1) + u; I.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); } } const k = P.length / 3; for (const u of range(a + 1)) { const s = u / a, g = (i + s) * PI / 4; P.push(cos(g) * 0.625, 1.09 - 0.055 - sin(s * PI) * 0.04, sin(g) * 0.625); if (u < a) I.push(k - a - 1 + u, k - a + u, k + u, k - a + u, k + u + 1, k + u); } p.put(geometry(P, I), i % 2 ? '#d6ccb6' : '#a83028', [-0.51, 0, -0.5], [1, 1, 1], [0, 0, 0.09]); });
    p.as(L.bois, () => p.ball('#94683e', -0.63, 1.37, -0.5, 0.035)); },
  sandcastle: (p) => p.as(L.terre, () => { const c = '#c79c66'; p.ball(c, 0, -0.02, -0.5, 0.56, 0.1, 0.48).box(c, 0, 0.12, -0.5, 0.56, 0.24, 0.46, undefined, 0.12); for (const [x, z, r, h] of [[-0.28, -0.28, 0.12, 0.42], [0.28, -0.28, 0.12, 0.4], [-0.28, -0.72, 0.12, 0.43], [0.28, -0.72, 0.12, 0.41], [0, -0.5, 0.17, 0.62]]) { p.cyl(tone(c, 1.05), x, h / 2, z, r * 0.88, r * 1.12, h); for (const i of range(6)) p.box(tone(c, 1.1), x + cos(i * 1.05) * r * 0.72, h + 0.025, z + sin(i * 1.05) * r * 0.72, 0.055, 0.06, 0.055, [0, -i * 1.05, 0], 0.2); } }).as(L.uni, () => p.cyl('#5c4028', 0, 0.76, -0.5, 0.009, 0.009, 0.32).put(geometry([0, 0, 0, 0, 0.12, 0, 0.18, 0.06, 0.02], [0, 2, 1]), '#a83028', [0, 0.79, -0.5]).box('#3a2618', 0, 0.1, -0.262, 0.12, 0.16, 0.02, undefined, 0.2)),
  driftwood: (p) => p.as(L.ecorce, () => p.tube('#8f8272', [[-0.78, 0.06, -0.4], [-0.45, 0.1, -0.5], [-0.05, 0.12, -0.55], [0.35, 0.1, -0.46], [0.78, 0.3, -0.6]], 0.115, 0.04).tube('#837666', [[0.02, 0.12, -0.52], [0.16, 0.34, -0.42], [0.34, 0.44, -0.3]], 0.05, 0.016).tube('#837666', [[-0.45, 0.1, -0.5], [-0.56, 0.24, -0.62], [-0.72, 0.3, -0.66]], 0.045, 0.014), 0),
  // filet qui sèche : mailles en losange, flotteurs de liège
  fishnet: (p) => { p.as(L.ecorce, () => { for (const s of [-1, 1]) p.cyl(OLD, s * 0.8, 0.45, -0.5, 0.036, 0.05, 1.0, [0, 0, s * -0.05]); }, 1).as(L.uni, () => { const at = (u, v) => [(u - 0.5) * 1.58, 0.86 - v * 0.62 - sin(u * PI) * (0.13 + v * 0.05), -0.5 + sin(u * PI * 3) * 0.025 * v]; p.tube('#8c7a58', range(9).map((i) => at(i / 8, 0)), 0.013); for (const s of [0, 1]) for (const i of range(20)) { const q = []; for (const j of range(6)) { const u = (i - 5 + (s ? j : 5 - j)) / 14; if (u >= 0 && u <= 1) q.push(at(u, j / 5)); } if (q.length > 1) p.tube('#8c7a58', q, 0.0055); } }).as(L.ecorce, () => { for (const i of range(6)) { const u = 0.12 + i * 0.152; p.ball(i % 3 ? '#a87c4c' : '#a83a28', (u - 0.5) * 1.58, 0.85 - sin(u * PI) * 0.13, -0.49, 0.055, 0.042, 0.042); } }); },
};
const HUES = { // teintes d'origine → matière et couleur
  anchor: (c) => (c === '#5a6a88' ? [L.enduit, new THREE.Color('#4a3a34')] : c === '#8a6a48' ? [L.bois, new THREE.Color(OLD)] : [L.enduit, new THREE.Color(SAND)]),
  shells: (c) => [L.uni, calm(c, 0.5, 0.78)], starfish: (c) => [L.enduit, new THREE.Color(c === '#ff8a5a' ? '#b0522c' : '#c87c50')],
};

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false, extra = {}, hazy = '#cfe4ee' } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset, data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.62, 0.6, 0.5], under: [0.35, 0.3, 0.2], low: [0.95, 1.1, 1.2], high: [0.12, 0.36, 0.85], cloud: [1.0, 1.15, 1.3] }), top = view.decor.top; yield;
  const fern0 = fernImage(); yield;
  const mats = { solid: matter({ dry: true }), soil: beach(), straw: blades({ straw: true }), blades: blades(), leaves: leaves(fern0), pond: sea(), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root);

  const wet = (n) => /^(sea|pier|boat)$/.test(n ?? ''), shoe = Float32Array.from(top, (t, i) => (wet(set.def(data[i]).name) ? 0 : min(1.6, t)));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.35);
  const { mask, at } = yield* zones(W, H, (a, b) => { const v = wet(name(a, b)) ? 1 : 0; return [v, v, 0, shoe[b * W + a]]; }, [13, 5, 0, 3]); yield;
  const shoal = (x, z) => 1 - (1 - at(1, x, z)) * (1 - smooth(-0.25, 1.1, max(-x, x - W, z - H) + vnoise(x * 0.8, z * 0.8, 3) * 0.12)); // le fond descend aussi hors de la carte
  const level = (x, z) => fbm(x * 0.7, z * 0.7, 8) * 0.04 * (1 - smooth(0.2, 0.4, shoal(x, z))) - 0.16 * smooth(0.36, 0.54, shoal(x, z)) - 0.6 * smooth(0.5, 0.95, shoal(x, z));
  { const e = 8, q = 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 5 === 4) yield; } const g = geometry(p, idx); yield; add(g, mats.soil, { cast: false }); }
  { const y = -0.09, e = 26, p = [], idx = []; for (const [a, b, c, d] of [[-e, -e, W + e, 10], [-e, 10, 1.2, H + e], [W - 1.2, 10, W + e, H + e], [1.2, H - 1, W - 1.2, H + e]]) { const k = p.length / 3; p.push(a, y, b, c, y, b, c, y, d, a, y, d); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.pond, { cast: false }); }
  yield;

  // ponton : planches usées, pieux mouillés
  { const deck = find(/^pier$/); if (deck.length) { const p = shop(), x = deck[0][0] + 0.5, y0 = deck[0][1], y1 = deck.at(-1)[1] + 1, n = Math.round((y1 + 0.35 - y0) / 0.155);
    p.as(L.bois, () => { for (const i of range(n)) p.box(tone('#94795a', 0.72 + hash(i, 3) * 0.42), x + (hash(i, 5) - 0.5) * 0.035, -0.012 + hash(i, 6) * 0.01, y0 + (i + 0.5) * 0.155, 0.9 + (hash(i, 7) - 0.5) * 0.05, 0.05, 0.142, [0, (hash(i, 8) - 0.5) * 0.03, 0], 0.2); }, 0); yield;
    p.as(L.bois, () => { for (const s of [-1, 1]) p.box('#5c4832', x + s * 0.3, -0.09, (y0 + y1) / 2, 0.1, 0.1, y1 - y0, undefined, 0.1); }, 2).as(L.ecorce, () => { for (let z = y0 + 0.12; z < y1; z += 1.45) for (const s of [-1, 1]) { const h = 0.24 + hash(z, s, 4) * 0.12; p.cyl('#6e5940', x + s * 0.5, h / 2 - 0.35, z, 0.06, 0.07, h + 0.7).cyl('#33302a', x + s * 0.5, -0.16, z, 0.075, 0.08, 0.3); } }, 1).as(L.uni, () => { for (const [z, s] of [[y0 + 0.12, 1], [y0 + 3.02, 1]]) for (const i of range(3)) p.ring('#a89468', x + s * 0.5, 0.08 + i * 0.035, z, 0.073, 0.016, [PI / 2, 0, 0]); });
    add((yield* p.weave()).solid, mats.solid); yield; } }
  { const hull = find(/^boat$/); if (hull.length) { const p = shop(); yield* ship(p); const m = add((yield* p.weave()).solid, mats.solid); m.position.set(hull[0][0] + 1.5, -0.06, hull.at(-1)[1] + 1); yield; } }

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => { const x = o.x + o.w / 2 + o.dx, z = o.y + o.h + o.dy; return [x, 0.01, z, 1, 1, 1]; };
  const few = { shells: 0.35, starfish: 0.5 }; // moins de petits objets que dans la vue simple
  for (const [kind, list] of Object.entries(kinds)) { if (/^(dry_grass|sand_stones)$/.test(kind)) continue; const l = list.filter((o) => hash(o.x, o.y, 76) < (few[kind] ?? 1)).map((o) => { const a = place(o); if (few[kind]) a[3] = a[4] = a[5] = 0.8; return a; }); if (!l.length) continue; const hue = HUES[kind] ?? PICK[kind], p = shop(hue ? (c) => hue(c) : null); yield* craft(extra[kind] ?? MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid: a, glow } = yield* p.weave(); if (a) yield* many(a, mats.solid, l, { cell: 10 }); if (glow) yield* many(glow, mats.glow, l, { cast: false }); }
  yield* palms(many, mats, find(/^palm$/), mobile);

  // rochers du rivage : gros blocs serrés, socle mouillé, éclats au pied ; bas au sud pour voir derrière
  { const big = [[], []], low = [], small = []; for (const [x, y] of find(/^sea_rock$/)) { const r = hash(x, y, 12), s = hash(x, y, 13), k = y === H - 1 ? 0.62 : 1, c = new THREE.Color('#fff').multiplyScalar(0.6 + hash(x, y, 18) * 0.55); big[r > 0.5 ? 1 : 0].push([x + 0.5 + (s - 0.5) * 0.14, 0.16, y + 0.52, 0.52 + s * 0.16, (0.44 + hash(x, y, 17) * 0.52) * k, 0.48 + r * 0.12, r * 6.28, 0, 0, c]); low.push([x + 0.5, -0.02, y + 0.58, 0.66, 0.24, 0.6, s * 6.28, 0, 0, new THREE.Color('#5c5850')]);
      for (const i of range(3)) { const a = hash(x + i, y, 14) * 6.28, d = 0.42 + hash(i, x + y, 15) * 0.2, q = 0.09 + hash(x, y + i, 16) * 0.13; small.push([x + 0.5 + cos(a) * d, q * 0.3, y + 0.55 + sin(a) * d, q, q * 0.8, q, a, 0, 0, c]); } }
    for (const o of kinds.sand_stones ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.42, 0.11], [0.14, -0.55, 0.14], [0.22, -0.3, 0.07]]) small.push([x + a, r * 0.22, z + b, r, r * 0.65, r * 0.9, hash(x, z) * 6]); }
    for (const [i, l] of big.entries()) { yield; yield* many(boulder(2 + i * 4, !mobile), mats.solid, l); } yield; yield* many(boulder(5, false), mats.solid, low); yield* many(boulder(3, false), mats.solid, small); }

  // oyats : touffes de dune, sèches et vertes mêlées
  const l = [], g = []; for (const o of kinds.dry_grass ?? []) { const [x, , z] = place(o); for (const k of range(5)) { const a = x + (hash(k, o.x) - 0.5) * 0.3, b = z - 0.5 + (hash(k, o.y) - 0.5) * 0.3, v = k % 3 === 2, h = 0.26 + hash(k, o.x + o.y) * 0.16; (v ? g : l).push([a, level(a, b) - 0.02, b, 1.15, h, 1.15, k, 0, 0, v ? new THREE.Color().setRGB(1.1, 1, 1.1) : new THREE.Color().setRGB(1.5, 1.35, 1.0)]); } }
  const thick = []; for (const [mat, list] of [[mats.straw, l], [mats.blades, g]]) thick.push(...yield* many(tuft(11), mat, list, { cast: false })); for (const m of thick) m.receiveShadow = false;

  const stamp = data.slice(), dark = new THREE.DataTexture(new Uint8Array(4), 1, 1); dark.needsUpdate = true; // pas de réverbères ici
  /** Rien ne change ici en cours de partie : si une case change, on refait tout. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) if (now[i] !== stamp[i]) return false; return true; };
  const lighten = () => { for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); dark.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color(hazy);
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = dark; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.88; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
