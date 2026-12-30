// Le Désert des Mirages en semi-réaliste : mêmes cases et mêmes objets que dans le jeu ; sable ridé par le vent, oasis, campement et temple de grès.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { G, L, blades, desert, fernImage, leaves, matter, pond, skyEnv } from './matieres.js';
import { OWN, PICK, boulder, brokenColumn, campfire, column, craft, fbm, geometry, hash, jar, palms, range, rowboat, shaft, shop, smooth, tone, tuft, vnoise, yard, zones } from './atelier.js';
import { mow, thin } from './sobre.js';

const { sin, cos, PI, floor, min, max, abs, hypot } = Math;
const SAND = '#b58a58', GOLD = '#c08a2c', BONE = '#cdbd9c', CACTUS = '#4b6b3a';

/** Tige côtelée (cactus) le long d'une ligne : `ribs` côtes, bout arrondi. */
const ribbed = (p, color, pts, r, ribs = 11) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n = 14, m = ribs * 4, P = [], I = [], C = [], up = new THREE.Vector3(0, 0, 1), c = new THREE.Color(color);
  for (let i = 0; i <= n; i++) { const t = i / n, o = curve.getPoint(t), d = curve.getTangent(t), a = new THREE.Vector3().crossVectors(d, up).normalize(), b = new THREE.Vector3().crossVectors(a, d).normalize(), cap = t > 0.86 ? Math.sqrt(max(0.0004, 1 - ((t - 0.86) / 0.14) ** 2)) : 1; for (let j = 0; j <= m; j++) { const s = (j / m) * 2 * PI, k = abs(cos(s * ribs / 2)), R = r * cap * (0.84 + 0.2 * k); P.push(o.x + (a.x * cos(s) + b.x * sin(s)) * R, o.y + (a.y * cos(s) + b.y * sin(s)) * R, o.z + (a.z * cos(s) + b.z * sin(s)) * R); C.push(k); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } }
  p.put(geometry(P, I), color, [0, 0, 0]); const a = p.solid.at(-1).attributes.color; C.forEach((k, i) => { const v = 0.55 + 0.6 * k ** 3; a.setXYZ(i, c.r * v * (1 + k ** 8 * 0.5), c.g * v * (1 + k ** 8 * 0.3), c.b * v * (1 + k ** 8 * 0.6)); });
};
const cactus = (p, v) => p.as(L.uni, () => { const s = v ? -1 : 1; ribbed(p, CACTUS, [[0, -0.05, 0], [0.01, 0.5, 0], [0, 1.12 + v * 0.08, 0]], 0.165); ribbed(p, CACTUS, [[s * 0.1, 0.4, 0], [s * 0.29, 0.46, 0], [s * 0.33, 0.62, 0], [s * 0.33, 0.92, 0]], 0.088, 9); ribbed(p, CACTUS, [[-s * 0.1, 0.3, 0.02], [-s * 0.27, 0.36, 0.02], [-s * 0.31, 0.5, 0.02], [-s * 0.31, 0.74, 0.02]], 0.08, 9); for (const [x, y] of [[0, 1.14 + v * 0.08], [s * 0.33, 0.94]]) for (const i of range(5)) p.ball('#c2506a', x + cos(i * 1.26) * 0.035, y, sin(i * 1.26) * 0.035, 0.028, 0.035, 0.028); });

/** Trou creusé dans le sable, avec son bourrelet. */
export const sandPit = () => { const p = shop(), P = [], I = [], C = [], R = [[0, -0.0], [0.16, 0.012], [0.27, 0.03], [0.36, 0.1], [0.42, 0.095], [0.5, 0.0]], K = [0.28, 0.34, 0.5, 0.95, 1.05, 0.95], n = 22; for (const [i, [r, y]] of R.entries()) for (let j = 0; j <= n; j++) { const a = (j / n) * 2 * PI, k = 1 + vnoise(cos(a) * 2, sin(a) * 2, 4) * 0.18; P.push(cos(a) * r * k, y + 0.015, sin(a) * r * k * 0.86); C.push(K[i]); if (i < R.length - 1 && j < n) { const q = i * (n + 1) + j; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } p.as(L.terre, () => p.put(geometry(P, I), '#c79a62', [0, 0, 0])); const g = p.solid[0], c = g.attributes.color; C.forEach((k, i) => c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k)); return g; };
export const MINE = {
  column: (p) => column(p, '#b08e64'), column_broken: (p) => brokenColumn(p, '#b08e64'), campfire,
  ruin: (p) => p.as(L.enduit, () => { p.box(tone(SAND, 0.9), -0.05, 0.09, -0.5, 0.76, 0.2, 0.7, undefined, 0.12); shaft(p, -0.05, -0.5, 0.18, 0.92, 0.27, 0.235, SAND); p.put(boulder(4, false).deleteAttribute('mat'), SAND, [-0.05, 0.92, -0.5], [0.23, 0.13, 0.22]); p.box(tone(SAND, 1.05), 0.36, 0.09, -0.2, 0.27, 0.22, 0.24, [0.1, 0.6, 0.15], 0.12).box(SAND, 0.2, 0.04, -0.04, 0.14, 0.1, 0.12, [0, 0.3, 0.2], 0.15); }),
  jars: (p) => p.as(L.tuile, () => { jar(p, -0.2, -0.55, 1.05, '#a4603a'); jar(p, 0.2, -0.5, 0.82, '#b0744a'); jar(p, 0.02, -0.2, 0.6, '#8c4a2c'); }, 1),
  // tapis berbère : fond rouge, bordures et losanges, franges
  carpets: (p) => p.as(L.chaume, () => { p.box('#8c2c22', 0, 0.018, -0.5, 1.62, 0.03, 0.8, undefined, 0.02); for (const s of [-1, 1]) p.box('#c89c50', 0, 0.036, -0.5 + s * 0.33, 1.5, 0.006, 0.035).box('#26385a', 0, 0.036, -0.5 + s * 0.27, 1.5, 0.006, 0.05).box('#c89c50', s * 0.74, 0.036, -0.5, 0.035, 0.006, 0.66); for (const i of range(5)) { const x = -0.56 + i * 0.28; p.box('#c89c50', x, 0.036, -0.5, 0.17, 0.006, 0.17, [0, PI / 4, 0]).box('#26385a', x, 0.041, -0.5, 0.115, 0.006, 0.115, [0, PI / 4, 0]).box('#d8c8a0', x, 0.045, -0.5, 0.05, 0.006, 0.05, [0, PI / 4, 0]); } for (const s of [-1, 1]) for (const i of range(13)) p.box('#cdbb90', s * 0.86, 0.012, -0.86 + i * 0.06, 0.1, 0.012, 0.016); }),
  rowboat,
  // petit cactus boule, une fleur
  desert_bloom: (p) => p.as(L.uni, () => { for (const [x, z, r] of [[0, -0.5, 0.17], [0.23, -0.4, 0.1]]) { const N = 40, g = new THREE.SphereGeometry(1, N, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.84 + 0.18 * abs(cos(Math.atan2(P.getZ(i), P.getX(i)) * 5)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); p.put(g, '#58743e', [x, r * 0.75, z], [r, r * 0.95, r]); for (const i of range(6)) p.ball('#c04c6c', x + cos(i * 1.05) * r * 0.22, r * 1.68, z + sin(i * 1.05) * r * 0.22, r * 0.17, r * 0.12, r * 0.17); } }),
};
for (const k of ['skull', 'ribs', 'bones']) MINE[k] = (p) => { const put = p.put; p.put = function (g, c, ...o) { return put.call(this, g, /3a2a2a/.test(c) ? '#1c1412' : tone(BONE, 0.85 + hash(this.solid.length, 3) * 0.25), ...o); }; p.as(L.enduit, () => PROPS[k](p)); p.put = put; };


/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y))) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.78, 0.55, 0.32], under: [0.42, 0.28, 0.14], low: [1.25, 1.0, 0.75], high: [0.22, 0.42, 0.85] }), top = view.decor.top; yield;
  const fern0 = fernImage(); yield;
  const mats = { solid: matter({ dry: true }), soil: desert(), blades: blades(), straw: blades({ straw: true }), leaves: leaves(fern0), pond: pond({ shallow: [0.055, 0.215, 0.205], deep: [0.008, 0.088, 0.135] }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root);

  const wet = (n) => n === 'water', dune = (x, y) => name(x, y) === 'dune', shoe = Float32Array.from(top, (t, i) => (/^(dune|water)$/.test(set.def(data[i]).name) ? 0 : min(1.6, t)));
  for (const o of world.decor) if (o.solid) for (let b = o.y; b < o.y + o.h; b++) for (let a = o.x; a < o.x + o.w; a++) shoe[b * W + a] = max(shoe[b * W + a], 0.35);
  const near = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (wet(name(x + a, y + b))) return 1; return 0; };
  const { mask, at } = yield* zones(W, H, (a, b) => { const n = name(a, b); return [n === 'quicksand' ? 1 : 0, wet(n) ? 1 : 0, near(a, b), shoe[b * W + a]]; }, [2, 3, 5, 3]); yield;
  // hauteur des dunes : arrondies, crête nette au vent ; basses au sud, pour voir derrière. Au-delà de la carte, le désert continue
  const body = new Float32Array((W * 4 + 1) * (H * 4 + 1)); // moyenne des cases de dune, sans déborder sur les passages
  for (let j = 0; j <= H * 4; j++) { for (let i = 0; i <= W * 4; i++) { const x = i / 4, z = j / 4; let s = 0, c = 0, open = false; for (const dx of [-0.42, 0, 0.42]) for (const dz of [-0.42, 0, 0.42]) { const u = x + dx, v = z + dz, off = u < 0 || v < 0 || u >= W || v >= H; s += off || dune(floor(u), floor(v)) ? 1 : 0; c++; } for (const [dx, dz] of [[0.02, 0.02], [-0.02, 0.02], [0.02, -0.02], [-0.02, -0.02]]) { const n = name(floor(x + dx), floor(z + dz)); if (n && n !== 'dune') open = true; } body[j * (W * 4 + 1) + i] = open ? 0 : smooth(0.3, 1, s / c) * 0.85 + 0.15; } if (j % 16 === 15) yield; }
  const exit = find(/^sand$/).filter(([, y]) => y === H - 1).map(([x]) => x);
  const level = (x, z) => {
    const flat = fbm(x * 0.7, z * 0.7, 8) * 0.035 - 0.6 * smooth(0.3, 0.9, at(1, x, z) + vnoise(x * 2.3, z * 2.3, 5) * 0.14) * (x > 0 && z > 0 && x < W && z < H ? 1 : 0);
    const low = z > H - 1.2 ? 0.85 : 1, crest = 1.0 + fbm(x * 0.45, z * 0.45, 12) * 0.5;
    if (x >= 0 && z >= 0 && x <= W && z <= H) { const v = body[Math.round(z * 4) * (W * 4 + 1) + Math.round(x * 4)]; return flat + smooth(0.02, 1, v * (1 + fbm(x * 1.1, z * 1.1, 15) * 0.5) - 0.22 * (0.5 + 0.5 * vnoise(x * 1.3, z * 1.3, 16)) * (v < 0.9 ? 1 : 0.4)) * low * crest * 1.02; }
    const d = max(-x, x - W, -z, z - H), way = z > H ? min(...exit.map((e) => abs(e + 0.5 - x))) : 9, s = smooth(0.4, 1.8, way), far = 0.55 + 0.75 * abs(sin(x * 0.42 + z * 0.2 + fbm(x * 0.2, z * 0.2, 14) * 4)); return flat + s * (z > H ? 0.8 * crest * 0.95 * (1 - smooth(0, 1.6, d)) + smooth(0, 4, d) * far * 0.35 : crest * 0.95 * (1 - smooth(0, 2, d)) + smooth(0, 3, d) * (far + 0.3));
  };
  { const e = 8, q = 4, nx = (W + e * 2) * q, nz = (H + e * 2) * q, p = [], idx = []; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = -e + i / q, z = -e + j / q; p.push(x, level(x, z), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } } if (j % 5 === 4) yield; } add(geometry(p, idx), mats.soil, { cast: !mobile }); }
  yield;
  { const p = [], idx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!near(x, y)) continue; const k = p.length / 3; p.push(x, -0.12, y, x + 1, -0.12, y, x + 1, -0.12, y + 1, x, -0.12, y + 1); idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(p, idx), mats.pond, { cast: false }); }
  yield;

  // le temple : blocs de grès en deux étages, corniche, pylônes et grand soleil d'or au-dessus de la porte
  const block = (() => { const p = shop(); p.lite = true; p.as(L.enduit, () => p.box('#ffffff', 0, 0, 0, 1, 1, 1, undefined, 0.07)); return p.geos().solid; })(), stones = [], solid = shop(); solid.lite = true;
  const stone = (x, y, z, w, h, d, k = 1) => stones.push([x, y, z, w, h, d, 0, 0, 0, tone(SAND, k * (0.8 + hash(x * 3 + y, z + y * 5, 4) * 0.36)).lerp(new THREE.Color('#8c5c3c'), hash(x, z + y, 5) * 0.25)]);
  const course = function* (x0, z0, len, y0, y1, side, skip) { const rows = Math.round((y1 - y0) / 0.29), u = (y1 - y0) / rows; for (const j of range(rows)) { let t = -(hash(j, x0, 5) * 0.5); while (t < len) { const w = 0.46 + hash(t, j + x0, 6) * 0.36, a = max(0, t), b = min(len, t + w); t += w; if (b - a < 0.07) continue; const c = (a + b) / 2, y = y0 + (j + 0.5) * u; if (skip?.(x0 + c, y)) continue; const o = 0.02 + hash(c, y, 7) * 0.02; if (side) stone(x0 + side * o, y, z0 + c, 0.12, u - 0.01, b - a - 0.012); else stone(x0 + c, y, z0 + o, b - a - 0.012, u - 0.01, 0.12); } } yield; };
  const wall = find(/^temple_/), [door] = find(/^temple_door$/);
  if (door) {
    const x0 = min(...wall.map((c) => c[0])), x1 = max(...wall.map((c) => c[0])) + 1, y0 = min(...wall.map((c) => c[1])), y1 = max(...wall.map((c) => c[1])) + 1, dx = door[0] + 0.5, f = y1 - 0.12, mid = y0 + 1.15, h = 1.3, h2 = 1.82, core = (a, b, c, d, t) => solid.as(L.roche, () => solid.box('#5c4228', (a + c) / 2, t / 2 - 0.1, (b + d) / 2, c - a, t + 0.18, d - b, undefined, 0.01));
    core(x0 + 0.1, y0 + 0.1, x1 - 0.1, mid - 0.06, h2); core(x0 + 0.1, mid - 0.2, dx - 0.5, f - 0.06, h); core(dx + 0.5, mid - 0.2, x1 - 0.1, f - 0.06, h); core(dx - 0.6, mid - 0.2, dx + 0.6, f - 0.75, h);
    yield* course(x0 + 0.05, f - 0.06, x1 - x0 - 0.1, 0, h, 0, (x, y) => abs(x - dx) < 0.62 && y < 1.2); yield* course(x0 + 0.4, mid - 0.06, x1 - x0 - 0.8, h - 0.1, h2, 0); for (const [x, s] of [[x0 + 0.08, -1], [x1 - 0.08, 1]]) { yield* course(x, y0 + 0.1, f - y0 - 0.1, 0, h, s); yield* course(x - s * 0.05, y0 + 0.1, mid - y0 - 0.1, h, h2, s); }
    // dalles des toits et corniches
    for (const [a, b, c, d, t] of [[x0, mid, x1, f, h], [x0 + 0.05, y0, x1 - 0.05, mid, h2]]) { const m = Math.round((c - a) / 0.72), r = Math.round((d - b) / 0.6); for (const i of range(m)) for (const j of range(r)) stone(a + (i + 0.5) * (c - a) / m, t + hash(i, j + t, 8) * 0.015, b + (j + 0.5) * (d - b) / r, (c - a) / m - 0.014, 0.1, (d - b) / r - 0.014, 1.08); for (const i of range(m)) stone(a + (i + 0.5) * (c - a) / m, t + 0.05, d + 0.03, (c - a) / m - 0.012, 0.19, 0.24, 1.22); }
    const p = shop(); p.as(L.enduit, () => { for (const s of [-1, 1]) { const x = dx + s * 1.08; for (const j of range(7)) p.box(tone(SAND, 0.92 + hash(j, s, 3) * 0.25), x, 0.15 + j * 0.29, f + 0.02 - j * 0.012, 0.92 - j * 0.035, 0.28, 0.42, undefined, 0.07); p.box(tone(SAND, 1.2), x, 2.14, f - 0.05, 0.86, 0.14, 0.46, undefined, 0.2); } p.box(tone(SAND, 1.12), dx, 1.27, f + 0.03, 1.28, 0.24, 0.34, undefined, 0.1).box(tone(SAND, 0.95), dx, 0.02, f + 0.12, 1.1, 0.07, 0.42, undefined, 0.15); }).as(L.uni, () => p.box('#0a0604', dx, 0.6, f - 0.5, 1.1, 1.2, 0.2)); yield;
    // reliefs peints des pylônes : œil, vagues, roseaux, très simples
    p.as(L.uni, () => { for (const s of [-1, 1]) { const x = dx + s * 1.08, z = f + 0.235; for (const [i, c] of ['#8c3a22', '#2c5470', '#a87a2c'].entries()) p.box(c, x, 1.78 - i * 0.06, z - 0.02 - i * 0.001, 0.66, 0.035, 0.02); for (const j of range(3)) for (const i of range(3)) { const u = x - 0.2 + i * 0.2, y = 1.42 - j * 0.38, k = (i + j * 2 + (s > 0 ? 1 : 0)) % 4, c = ['#6c2e1c', '#28485e', '#7c5a24'][(i + j) % 3], w = z + 0.01 - j * -0.012 - 0.02; if (k === 0) p.ring(c, u, y, w, 0.055, 0.014); else if (k === 1) for (const q of range(3)) p.box(c, u, y + 0.06 - q * 0.06, w, 0.12, 0.018, 0.014, [0, 0, 0.2]); else if (k === 2) p.box(c, u, y, w, 0.022, 0.17, 0.014).box(c, u + 0.03, y + 0.06, w, 0.06, 0.03, 0.014); else p.put(geometry([-0.07, -0.06, 0, 0.07, -0.06, 0, 0, 0.08, 0], [0, 1, 2]), c, [u, y, w + 0.008]); } } }); yield;
    // le soleil gravé : l'indice des statues
    p.as(L.enduit, () => p.cyl(tone(SAND, 1.15), dx, 1.84, mid - 0.02, 0.7, 0.72, 0.24, [PI / 2, 0, 0])).as(L.uni, () => { p.cyl(GOLD, dx, 1.84, mid + 0.12, 0.3, 0.32, 0.07, [PI / 2, 0, 0]).ring('#e0ac48', dx, 1.84, mid + 0.15, 0.27, 0.025); for (const i of range(16)) { const a = i * PI / 8, l = i % 2 ? 0.14 : 0.24; p.put(geometry([-0.05, 0, 0, 0.05, 0, 0, 0, l, 0, 0, 0.03, 0.04], [0, 1, 3, 1, 2, 3, 2, 0, 3]), i % 2 ? '#b87a24' : '#d29a36', [dx + sin(a) * 0.35, 1.84 + cos(a) * 0.35, mid + 0.11], [1, 1, 1], [0, 0, -a]); } });
    const { solid: g } = yield* p.weave(); add(g, mats.solid); yield;
  }

  // les tentes du campement : murs de terre crue, grande toile rayée qui pend entre les mâts
  for (const [x, y] of find(/^hut_wall$/)) {
    if (name(x - 1, y) === 'hut_wall') continue; let x1 = x; while (name(x1, y) === 'hut_wall') x1++; let y0 = y; while (name(x, y0 - 1) === 'hut_roof') y0--; const w = x1 - x, cx = (x + x1) / 2, f = y + 0.78, p = shop(), seed = x;
    p.as(L.enduit, () => { p.box('#a9764a', cx, 0.55, (y0 + 0.25 + f) / 2, w - 0.34, 1.14, f - y0 - 0.25, undefined, 0.05); for (const i of range(3)) p.box('#94643c', cx, 0.06 + i * 0.02, f + 0.03 - i * 0.02, w - 0.3 + i * 0.01, 0.1, 0.1, undefined, 0.3); }); yield;
    for (const i of range(w)) { const u = x + i + 0.5 + (0.5 - (i + 0.5) / w) * 0.3; p.as(L.uni, () => p.box('#120c0a', u, 0.6, f, 0.36, 0.42, 0.03)).as(L.bois, () => { for (const s of [-1, 1]) p.box('#5c4028', u + s * 0.2, 0.6, f + 0.02, 0.05, 0.5, 0.06, undefined, 0.2).box('#5c4028', u, 0.6 + s * 0.235, f + 0.02, 0.46, 0.05, 0.07, undefined, 0.2); for (const q of [-0.08, 0.08]) p.cyl('#6e4e32', u + q, 0.6, f + 0.02, 0.012, 0.012, 0.44); }); } yield;
    const lift = (u, t) => { const post = abs(sin(u * PI * 2)); return 1.72 - t * 0.44 - sin(t * PI) * 0.1 - post * (0.05 + t * 0.05) + (t < 0.12 ? -(0.12 - t) * 2.2 : 0); }, n = w * 4, m = 12, a0 = x - 0.12, wide = w + 0.24, z0 = y0 + 0.02, deep = f + 0.42 - z0, c0 = ['#a33226', '#d6c4a0'];
    for (const i of range(n)) { const c = c0[i % 2], P = [], I = []; for (const k of range(3)) for (const j of range(m + 1)) { const u = (i + k / 2) / n, t = j / m; P.push(a0 + u * wide, lift(u, t) + vnoise(u * 20, t * 6, seed) * 0.012, z0 + t * deep); if (k < 2 && j < m) { const q = k * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } const u0 = i / n, y2 = (u) => lift(u, 1); p.as(L.chaume, () => { p.put(geometry(P, I), tone(c, 0.9 + hash(i, seed) * 0.15), [0, 0, 0]); const xl = a0 + u0 * wide, xr = a0 + (i + 1) / n * wide, z = z0 + deep; p.put(geometry([xl, y2(u0), z, xr, y2((i + 1) / n), z, xl, y2(u0) - 0.12, z + 0.02, xr, y2((i + 1) / n) - 0.12, z + 0.02, (xl + xr) / 2, y2(u0 + 0.5 / n) - 0.19, z + 0.02], [0, 2, 1, 1, 2, 3, 2, 4, 3]), tone(c, 0.78), [0, 0, 0]); }, 2); if (i % 4 === 3) yield; }
    p.as(L.bois, () => { for (const u of [0, 0.5, 1]) p.cyl('#6e4e32', a0 + 0.06 + u * (wide - 0.12), 0.62, z0 + deep - 0.03, 0.03, 0.036, 1.28); }).as(L.uni, () => { for (const u of [0, 1]) p.tube('#a08a64', [[a0 + u * wide, 1.24, z0 + deep], [a0 + u * wide + (u - 0.5) * 0.24, 0.6, z0 + deep + 0.14], [a0 + u * wide + (u - 0.5) * 0.4, 0, z0 + deep + 0.24]], 0.008); }); const { solid: g } = yield* p.weave(); add(g, mats.solid); yield;
  }

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => { const x = o.x + o.w / 2 + o.dx, z = o.y + o.h + o.dy; return [x, 0, z, 1, 1, 1]; }, spots = {};
  for (const [kind, list] of Object.entries(kinds)) if (!/^(dry_grass|sand_stones)$/.test(kind)) spots[kind] = list.filter((o) => kind !== 'desert_bloom' || hash(o.x, o.y, 76) > 0.55).map(place);
  for (const [kind, l] of Object.entries(spots)) { if (!l.length) continue; const p = shop(PICK[kind] ? (c) => PICK[kind](c) : null); yield* craft(MINE[kind] ?? OWN[kind] ?? PROPS[kind], p); yield; const { solid: a, glow } = yield* p.weave(); if (a) yield* many(a, mats.solid, l, { cell: 10 }); if (glow) yield* many(glow, mats.glow, l, { cast: false }); }

  // cactus, palmiers, rochers
  { const l = find(/^cactus$/); for (const v of [0, 1]) { const p = shop(); cactus(p, v); yield; yield* many(p.geos().solid, mats.solid, l.filter(([x, y]) => (hash(x, y, 9) > 0.5 ? 1 : 0) === v).map(([x, y]) => { const k = 0.92 + hash(x, y, 10) * 0.2; return [x + 0.5, 0, y + 0.55, k, k, k, (hash(x, y, 11) - 0.5) * 0.9]; })); } }
  yield* palms(many, mats, find(/^palm$/), mobile);
  { const big = [], small = []; for (const [x, y] of find(/^desert_rock$/)) { const r = hash(x, y, 12), c = tone('#ffffff', 0.9 + r * 0.25); big.push([x + 0.5, 0.2, y + 0.52, 0.52, 0.5 + r * 0.22, 0.46, r * 6, 0, 0, c]); small.push([x + 0.2, 0.1, y + 0.8, 0.24, 0.2, 0.2, r * 9, 0, 0, c], [x + 0.84, 0.06, y + 0.74, 0.15, 0.13, 0.14, r * 5, 0, 0, c]); }
    for (const o of kinds.sand_stones ?? []) { const [x, , z] = place(o); for (const [a, b, r] of [[-0.18, -0.42, 0.11], [0.14, -0.55, 0.14], [0.22, -0.3, 0.07]]) small.push([x + a, r * 0.22, z + b, r, r * 0.65, r * 0.9, hash(x, z) * 6]); }
    const rust = (g) => { const c = g.attributes.color, k = new THREE.Color('#9a6440'); for (let i = 0; i < c.count; i++) c.setXYZ(i, k.r, k.g, k.b); return g; }; yield; yield* many(rust(boulder(3, true)), mats.solid, big); yield* many(rust(boulder(2, false)), mats.solid, small); }
  yield* many(block, mats.solid, stones, { cast: false }); const g0 = (yield* solid.weave()).solid; if (g0) add(g0, mats.solid); yield;

  // herbe verte au bord de l'oasis, roseaux, et quelques touffes sèches dans le sable
  const lawn = [], per = mobile ? 40 : 70, tint = (a, b) => new THREE.Color().setRGB(0.9 + hash(a, b, 87) * 0.26, 0.92 + hash(a, b, 88) * 0.2, 0.85);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) n ||= near(x + a, y + b); if (!n || !/^(sand|palm|water)$/.test(name(x, y))) continue; for (const k of range(per)) { const a = x + hash(x * 7 + k, y, 81), b = y + hash(x, y * 7 + k, 82), u = at(2, a, b) + vnoise(a * 2.2, b * 2.2, 83) * 0.3, g = at(1, a, b); if (u < 0.42 + hash(a, b, 85) * 0.3 || g > 0.46) continue; const reed = g > 0.22 && hash(floor(a * 1.5), floor(b * 1.5), 90) > 0.6; lawn.push([a, level(a, b) - 0.02, b, reed ? 1.2 : 1, reed ? 0.4 + hash(a, b, 84) * 0.25 : 0.12 + hash(a, b, 84) * 0.12, reed ? 1.2 : 1, hash(a, b, 86) * 6.28, 0, 0, tint(a, b)]); } } yield;
  for (let i = lawn.length - 1; i > 0; i--) { const j = floor(hash(i, 3, 89) * (i + 1)), o = lawn[i]; lawn[i] = lawn[j]; lawn[j] = o; } yield;
  const thick = yield* many(tuft(mobile ? 8 : 12, mobile ? 1.35 : 1.1), mats.blades, mow(lawn), { cast: false, cell: 6 });
  { const l = []; for (const o of kinds.dry_grass ?? []) { if (hash(o.x, o.y, 78) > 0.6) continue; const [x, , z] = place(o); for (const k of range(4)) { const a = x + (hash(k, o.x) - 0.5) * 0.24, b = z - 0.5 + (hash(k, o.y) - 0.5) * 0.24; l.push([a, level(a, b) - 0.02, b, 1.1, 0.24 + hash(k, o.x + o.y) * 0.14, 1.1, k, 0, 0, new THREE.Color().setRGB(1.7, 1.45, 1.1)]); } } for (const m of yield* many(tuft(11), mats.straw, l, { cast: false })) m.receiveShadow = false; }

  // trous creusés à la pelle : prêts, montrés quand la carte change
  const pit = sandPit();
  const holes = new THREE.InstancedMesh(pit, mats.solid, W * H); holes.count = 0; holes.receiveShadow = true; root.add(holes);
  const M = new THREE.Matrix4(), dark = new THREE.DataTexture(new Uint8Array(4), 1, 1); dark.needsUpdate = true; // pas de réverbères ici
  const dig = () => { let n = 0; for (let i = 0; i < data.length; i++) if (set.def(data[i]).name === 'sand_dug') { const x = (i % W) + 0.5, y = floor(i / W) + 0.5; holes.setMatrixAt(n++, M.makeTranslation(x, level(x, y), y)); } holes.count = n; holes.instanceMatrix.needsUpdate = true; holes.computeBoundingSphere(); }; dig();

  const stamp = data.slice(), soft = /^(sand|sand_dug)$/;
  /** Suit la carte : trou creusé ou rebouché. Renvoie false si le désert est à refaire. */
  const sync = (now) => { let moved = false; for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; if (!soft.test(set.def(now[i]).name) || !soft.test(set.def(stamp[i]).name)) return false; stamp[i] = now[i]; moved = true; } if (moved) (data = now), dig(); return true; };
  const lighten = () => { for (const m of thick) m.count >>= 1; };
  const dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); } mask.dispose(); dark.dispose(); env.dispose(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, haze = new THREE.Color('#ecd2a4');
  const frame = (time, look, far, sun) => { G.tMask.value = mask; G.tLamp.value = dark; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 0.9; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
