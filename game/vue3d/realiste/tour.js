// La tour de Malombre en semi-réaliste (sylve_malombre, sylve_cime) : murs d'ardoise violette, tapis, lumières volées en cage, et le vide plein d'étoiles.
import * as THREE from '../three.js';
import { PROPS } from '../props.js';
import { glowDots } from '../etincelles.js';
import { G, L, hall, lampMap, matter, skyEnv } from './matieres.js';
import { brokenColumn, column, craft, geometry, hash, range, shop, smooth, tone, vnoise, wallFaces, yard, zones } from './atelier.js';
import { thin } from './sobre.js';
import { MAGIC_PROPS, weaveVines } from './sylve.js';
import { brick } from './volcan.js';

const { sin, cos, PI, floor, min, max } = Math;
const SLATE = '#5a5488', IRON = '#2a2838', PALE = '#7a74a4';
const MINE = { ...MAGIC_PROPS, column: (p) => column(p, PALE, '#3f8f9c'), column_broken: (p) => brokenColumn(p, PALE) };
const VOID = /^night/, DEEP = 3.4; // hauteur des murs qui descendent dans le vide

/** Une petite lumière volée, dans sa cage de fer. Le mur est derrière, en z = 0. */
const cagedLight = (p) => {
  p.as(L.uni, () => { p.box(IRON, 0, 0.86, 0.03, 0.14, 0.3, 0.04, undefined, 0.2).tube(IRON, [[0, 0.94, 0.03], [0, 1.1, 0.12], [0, 1.08, 0.24]], 0.022).cyl(IRON, 0, 1.0, 0.24, 0.02, 0.11, 0.07).cyl(IRON, 0, 0.6, 0.24, 0.1, 0.06, 0.05); for (const i of range(6)) { const a = (i / 6) * 2 * PI + 0.3; p.tube(IRON, [[cos(a) * 0.09, 0.97, 0.24 + sin(a) * 0.09], [cos(a) * 0.135, 0.8, 0.24 + sin(a) * 0.135], [cos(a) * 0.09, 0.62, 0.24 + sin(a) * 0.09]], 0.012, 0.012); } });
  p.ball('#ffdf86', 0, 0.78, 0.24, 0.075, 0.085, 0.075, undefined, true).ball('#fff8dc', 0.01, 0.79, 0.28, 0.04, 0.05, 0.04, undefined, true);
};
/** Une étoffe bleu nuit, une lune d'argent dessus. */
const moonFlag = (p) => p.as(L.uni, () => {
  const P = [], I = []; for (const j of range(9)) for (const i of range(5)) { const u = i / 4, v = j / 8; P.push((u - 0.5) * 0.66, 1.12 - v * 0.9 - (j === 8 ? (1 - Math.abs(u * 2 - 1)) * 0.13 : 0), 0.05 + sin(u * PI * 2 + v * 4) * 0.018); if (j < 8 && i < 4) { const k = j * 5 + i; I.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); } }
  p.put(geometry(P, I), '#2a7c88', [0, 0, 0]).cyl(IRON, 0, 1.13, 0.05, 0.02, 0.02, 0.76, [0, 0, PI / 2]);
  p.tube('#d4d0ec', range(9).map((i) => { const a = 0.9 + (i / 8) * (2 * PI - 1.8); return [cos(a) * 0.13, 0.7 + sin(a) * 0.13, 0.085]; }), 0.03, 0.03);
});

/** Même contrat que `buildVillage` de prebois.js. */
export function* buildVillage(view, adv, { mobile = false } = {}) {
  const world = adv.world, tm = world.tilemap, W = tm.width, H = tm.height, set = tm.tileset; let data = tm.layers[0].data;
  const name = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : set.def(data[y * W + x]).name), find = (re) => { const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (re.test(name(x, y) ?? '')) l.push([x, y]); return l; };
  const root = new THREE.Group(), env = skyEnv(view.gl, { near: [0.24, 0.22, 0.42], under: [0.07, 0.06, 0.16], low: [0.44, 0.36, 0.72], high: [0.12, 0.13, 0.36], cloud: [0.5, 0.44, 0.8] }), top = view.decor.top; yield;
  const mats = { solid: matter({ ash: true }), soil: hall({ night: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  for (const m of Object.values(mats)) if (m.isMeshStandardMaterial) m.envMap = env; yield;
  const { add, many } = yard(root);
  // les cases du vide, telles qu'au tout début : les lianes qui poussent plus tard ne rebouchent rien
  const grown = new Set(world.entities.filter((e) => e.props?.to === 'vine_walk').flatMap((e) => e.props.tiles.map(([x, y]) => y * W + x)));
  const hole = (x, y) => grown.has(y * W + x) || VOID.test(name(x, y) ?? ''), wall = (x, y) => name(x, y) === 'tower_block', tall = (x, y) => (wall(x, y) ? top[y * W + x] : 0), rug = (n) => n === 'tower_rug' || n === 'tower_door';
  const dark = new Set((adv.mapDef.darkRooms ?? []).map(([a, b]) => `${a},${b}`)), dim = (x, y) => dark.has(`${floor(x / 16)},${floor(y / 11)}`);
  const { mask } = yield* zones(W, H, (a, b) => [rug(name(a, b)) ? 1 : 0, 0, 0, hole(a, b) ? 0 : min(1.5, tall(a, b))], [6, 1, 1, 3]); yield;

  { const P = [], I = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!wall(x, y) && !hole(x, y)) { const k = P.length / 3; P.push(x, 0, y, x + 1, 0, y, x + 1, 0, y + 1, x, 0, y + 1); I.push(k, k + 2, k + 1, k, k + 3, k + 2); } add(geometry(P, I), mats.soil, { cast: false }); yield; }

  // ------------------------------------------------------------------ murs : assises de blocs ; les mêmes descendent dans le vide, de plus en plus sombres
  const stones = [], block = brick();
  const stone = (x, y, z, w, h, d, k = 1) => stones.push([x, y, z, w, h, d, 0, 0, 0, tone(SLATE, k * (0.62 + hash(x * 3 + y, z + y * 5, 4) * 0.5)).lerp(new THREE.Color('#6a5a8a'), hash(x, z + y, 5) * 0.3)]);
  const face = (x, z, len, lo, h, side, sink = 0) => { const rows = max(1, Math.round((h - lo) / (sink ? 0.42 : 0.32))), u = (h - lo) / rows; for (const j of range(rows)) { let t = -hash(j, x + z, 5) * 0.6; while (t < len - 0.01) { const w = 0.52 + hash(t, j + x + z, 6) * 0.42, a = max(0, t), b = min(len, t + w); t += w; if (b - a < 0.05) continue; const c = (a + b) / 2, y = lo + (j + 0.5) * u - sink, o = hash(c + x, y + z, 7) * 0.03, k = sink ? 0.78 * smooth(-DEEP, -0.1, y) ** 1.5 + 0.03 : 1; if (side) stone(x + side * (o - 0.07), y, z + c, 0.16, u - 0.012, b - a - 0.014, k); else stone(x + c, y, z + o - 0.07, b - a - 0.014, u - 0.012, 0.16, k); } } };
  for (const f of wallFaces(W, H, tall)) face(...f); yield;
  for (const f of wallFaces(W, H, (x, y) => (name(x, y) == null || hole(x, y) ? 0 : DEEP))) face(...f, DEEP); yield;
  { const p = shop(); p.lite = true; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = tall(x, y); if (!h) continue; stone(x + 0.5, h + 0.02 + hash(x, y, 8) * 0.03, y + 0.5, 0.99, 0.12, 0.99, 0.5); p.as(L.roche, () => p.box('#1a1830', x + 0.5, h / 2, y + 0.5, 0.9, h - 0.04, 0.9, undefined, 0.001)); } const { solid } = yield* p.weave(); if (solid) add(solid, mats.solid); yield; }
  // margelle claire au bord du vide : on voit d'un coup d'œil où le sol s'arrête ; dehors, des créneaux bas
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (wall(x, y) || hole(x, y)) continue; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { if (name(x + dx, y + dy) == null || !hole(x + dx, y + dy)) continue; const out = name(x + dx, y + dy) === 'night_rim';
      for (const i of range(2)) { const o = (i - 0.5) * 0.5, X = x + 0.5 + dx * 0.5, Z = y + 0.5 + dy * 0.5; if (dx) stone(X + dx * 0.05, -0.04, Z + o, 0.2, 0.2, 0.485, 1.7); else stone(X + o, -0.04, Z + dy * 0.05, 0.485, 0.2, 0.2, 1.7); }
      if (out) { const X = x + 0.5 + dx * 0.6, Z = y + 0.5 + dy * 0.6; stone(X, 0.17, Z, dx ? 0.26 : 0.56, 0.26, dx ? 0.56 : 0.26, 1.5); } } }
  yield* many(block, mats.solid, stones); yield;
  // l'escalier de la cime, au bout du tapis : des marches, puis la nuit
  for (const [x, y] of find(/^tower_door$/)) { const p = shop(); p.as(L.roche, () => { for (const i of range(4)) p.box(tone(SLATE, 1.25 - i * 0.12), 0.5, 0.1 + i * 0.16, 0.86 - i * 0.25, 0.96, 0.2 + i * 0.02, 0.27, undefined, 0.08); for (const s of [0, 1]) p.box(tone(SLATE, 1.5), s, 0.75, 0.96, 0.16, 1.5, 0.2, undefined, 0.12); p.box(tone(SLATE, 1.6), 0.5, 1.5, 0.96, 1.3, 0.2, 0.24, undefined, 0.12); }).as(L.uni, () => p.box('#2e2a68', 0.5, 0.95, 0.06, 0.96, 1.1, 0.04)); p.ball('#cfe8ff', 0.3, 1.12, 0.1, 0.03, 0.03, 0.02, undefined, true).ball('#ffffff', 0.68, 1.28, 0.1, 0.022, 0.022, 0.02, undefined, true).ball('#ffe9b0', 0.55, 0.98, 0.1, 0.02, 0.02, 0.02, undefined, true); const g = p.geos(); for (const [k, m] of [['solid', mats.solid], ['glow', mats.glow]]) if (g[k]) add(g[k], m).position.set(x, 0, y); yield; }

  // le tapis : laine violette, galon d'argent
  { const seen = new Set(), on = (x, y) => name(x, y) === 'tower_rug' || world.entities.some((e) => e.type === 'gate' && floor(e.x / 16) === x && floor(e.y / 16) === y);
    for (const [x, y] of find(/^tower_rug$/)) { if (seen.has(y * W + x) || on(x, y - 1)) continue; let y1 = y; while (on(x, y1)) seen.add(y1++ * W + x); const pair = on(x + 1, y), left = on(x - 1, y), p = shop(), len = y1 - y, n = len * 5, strip = (x0, x1, up, c) => { const P = [], I = []; for (const j of range(n + 1)) for (const [i, u] of [x0, x1].entries()) { const z = (j / n) * len; P.push(u + vnoise(z * 1.1, 3, 5) * 0.02, up + 0.014 + max(0, vnoise(u * 1.5, z * 1.7, 6)) * 0.03, z); if (j < n && !i) { const k = j * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } p.put(geometry(P, I), c, [0, 0, 0]); };
      p.as(L.chaume, () => { strip(left ? -0.5 : -0.46, pair ? 0.5 : 0.46, 0, '#4a2676'); if (!left) strip(-0.4, -0.35, 0.006, '#a8a0cc'); if (!pair) strip(0.35, 0.4, 0.006, '#a8a0cc'); }, 2).as(L.uni, () => { if (!pair && !left) for (const j of range(floor(len))) p.put(geometry([0, 0, -0.12, 0.09, 0, 0, 0, 0, 0.12, -0.09, 0, 0], [0, 2, 1, 0, 3, 2]), '#a49cc8', [0, 0.05, j + 0.5]); }); add(p.geos().solid, mats.solid, { cast: false }).position.set(x + 0.5, 0, y); yield; } }

  // lumières en cage et étoffes sur les murs du fond (pas dans la salle noire)
  const lamps = [], lights = [], flags = [];
  for (let y = 0; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const back = (a) => wall(a, y) && tall(a, y) > 1 && !wall(a, y + 1) && !/^burrow/.test(name(a, y + 1)); if (!back(x) || !back(x - 1) || !back(x + 1) || dim(x, y + 1)) continue; const q = x % 16; if (q === 4 || q === 11) (lights.push([x + 0.5, 0, y + 1.03, 1, 1, 1]), lamps.push([x + 0.5, y + 1.5, 2.8, 0.42])); else if (q === 2 || q === 13) flags.push([x + 0.5, 0, y + 1.03, 1, 1, 1]); }
  for (const [make, l] of [[cagedLight, lights], [moonFlag, flags]]) { if (!l.length) continue; const p = shop(); make(p); const { solid, glow } = p.geos(); yield; yield* many(solid, mats.solid, l, { cell: 16 }); if (glow) yield* many(glow, mats.glow, l, { cast: false, cell: 16 }); }

  // objets du décor
  const kinds = {}; for (const o of thin(world.decor)) (kinds[o.kind] ??= []).push(o); const place = (o) => [o.x + o.w / 2 + o.dx, 0.01, o.y + o.h + o.dy, 1, 1, 1];
  for (const [kind, list] of Object.entries(kinds)) { const p = shop(); yield* craft(MINE[kind] ?? PROPS[kind], p); yield; const { solid, glow } = yield* p.weave(); if (solid) yield* many(solid, mats.solid, list.map(place), { cell: 16 }); if (glow) yield* many(glow, mats.glow, list.map(place), { cast: false, cell: 16 }); if (/^(lampe_elfe|cristaux_lune)$/.test(kind)) for (const o of list) { const [x, , z] = place(o); if (!dim(x, z)) lamps.push([x, z - 0.4, 2, kind === 'lampe_elfe' ? 0.36 : 0.12]); } }
  const glare = yield* lampMap(W, H, lamps); yield;

  // les lianes, qui poussent au-dessus du vide
  const vines = []; for (const { props } of world.entities.filter((e) => e.props?.to === 'vine_walk')) { const xs = props.tiles.map((c) => c[0]), ys = props.tiles.map((c) => c[1]), w = max(...xs) - min(...xs) + 1, n = max(...ys) - min(...ys) + 1, p = shop(); yield* weaveVines(p, w, n); const g = yield* p.weave(), group = new THREE.Group(), solid = new THREE.Mesh(g.solid, mats.solid); solid.castShadow = solid.receiveShadow = true; group.add(solid, new THREE.Mesh(g.glow, mats.glow)); group.position.set(min(...xs) + w / 2, 0, max(...ys) + 1); root.add(group); const [a, b] = props.tiles[0], out = () => name(a, b) === 'vine_walk'; vines.push({ group, out, grow: out() ? 1 : 0 }); yield; }

  // ------------------------------------------------------------------ le vide : la nuit tout en bas, de la brume, des étoiles
  mats.floor = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 q;
    float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main() { float a = n(q * 0.16) * 0.55 + n(q * 0.38 + 7.0) * 0.3 + n(q * 0.9 + 3.0) * 0.15, b = n(q * 0.11 + 20.0); gl_FragColor = vec4(mix(vec3(0.035, 0.030, 0.13), mix(vec3(0.26, 0.20, 0.56), vec3(0.12, 0.32, 0.56), b), smoothstep(0.38, 0.85, a)), 1.0); }` });
  { const g = new THREE.PlaneGeometry(W + 80, H + 80); g.rotateX(-PI / 2); g.translate(W / 2, -9, H / 2); add(g, mats.floor, { cast: false, recv: false }); yield; }
  const holes = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hole(x, y)) holes.push([x, y]);
  const STARS = min(mobile ? 260 : 420, holes.length * 2), dots = new THREE.BufferGeometry(), sp = new Float32Array(STARS * 3), sc = new Float32Array(STARS * 3), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const i of range(STARS)) { const [x, y] = holes[floor(hash(i, 1, 71) * holes.length)]; sp.set([x + hash(i, 2, 71), -0.9 - hash(i, 3, 71) * 5, y + hash(i, 4, 71)], i * 3); }
  dots.setAttribute('position', new THREE.BufferAttribute(sp, 3)); dots.setAttribute('color', new THREE.BufferAttribute(sc, 3)); mats.dots = glowDots(0.3); const sky = new THREE.Points(dots, mats.dots); sky.frustumCulled = false; root.add(sky);
  // la Grande Lanterne : un grand halo doré quand elle se rallume
  const lamp = world.entities.find((e) => e.has?.('beacon')); let halo = null;
  if (lamp) { const spot = glowDots(1); mats.halo = new THREE.MeshBasicMaterial({ map: spot.map, color: '#ffc860', transparent: true, opacity: 0.75, blending: 2, depthWrite: false, depthTest: false }); spot.dispose(); halo = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), mats.halo); halo.position.set(lamp.cx / 16, 1.4, lamp.cy / 16); halo.rotation.x = -0.8; halo.renderOrder = 7; halo.visible = false; root.add(halo); }
  const tints = ['#ffffff', '#bfe4ff', '#ffe9b8', '#d8c4ff'].map((c) => new THREE.Color(c));

  // le grand vent : des filets d'air
  const gales = find(/^tower_gale$/); let wind = null;
  if (gales.length) { const g = new THREE.PlaneGeometry(1.7, 0.11, 16, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / 1.7 + 0.5; P.setXYZ(i, P.getX(i), P.getY(i) * 0.4 + sin(u * 5.5) * 0.09, P.getY(i) * sin(u * PI)); } g.rotateX(-0.5); mats.wind = new THREE.MeshBasicMaterial({ color: '#b8d8ff', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }); wind = new THREE.InstancedMesh(g, mats.wind, mobile ? 44 : 64); wind.frustumCulled = false; wind.renderOrder = 6; root.add(wind); }

  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1); let last = 0;
  const tick = (time) => {
    const dt = min(0.1, max(0, time - last)); last = time;
    for (const i of range(STARS)) { const k = 0.55 + hash(i, 5, 71) * 0.45 + (still ? 0 : sin(time * (0.6 + hash(i, 6, 71)) + i) * 0.2), c = tints[i % 4]; sc[i * 3] = c.r * k; sc[i * 3 + 1] = c.g * k; sc[i * 3 + 2] = c.b * k; } dots.attributes.color.needsUpdate = true;
    if (halo) halo.visible = !!lamp.lit;
    if (wind) { for (let i = 0; i < wind.count; i++) { const life = (still ? 0.5 : time) * (0.55 + hash(i, 1, 51) * 0.4) + hash(i, 2, 52) * 9, turn = floor(life), q = life - turn, [a, b] = gales[floor(hash(i, turn, 53) * gales.length)]; V.set(a - 1.6 + q * 4.2, 0.18 + hash(i, turn, 54) * 0.9, b + hash(i, turn, 55)); S.setScalar(max(0.001, sin(q * PI)) * (0.7 + hash(i, 3, 56) * 0.6)); wind.setMatrixAt(i, M.compose(V, Q, S)); } wind.instanceMatrix.needsUpdate = true; }
    for (const v of vines) { if (v.grow < 1 && v.out()) v.grow = min(1, v.grow + dt * 0.8); const e = smooth(0, 1, v.grow); v.group.visible = v.grow > 0; v.group.scale.set(1, 0.3 + 0.7 * e, max(0.01, e)); }
  };

  const stamp = data.slice();
  /** Suit la partie : seules les lianes changent la carte. */
  const sync = (now) => { for (let i = 0; i < now.length; i++) { if (now[i] === stamp[i]) continue; if (set.def(now[i]).name !== 'vine_walk') return false; stamp[i] = now[i]; data = now; } return true; };
  const lighten = () => {}, dispose = () => { root.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); mask.dispose(); glare.dispose(); env.dispose(); };
  const haze = new THREE.Color('#2a2660');
  const frame = (time, look, far, sun) => { tick(time); G.tMask.value = mask; G.tLamp.value = glare; G.gSize.value.set(W, H); G.gHaze.value.copy(haze); G.gExpo.value = 1.05; G.gTime.value = still ? 0 : time; G.gWind.value = still ? 0 : 1; G.gFocus.value.set(look.x, look.z, far); G.gSun.value.set(...sun); };
  return { root, sync, lighten, frame, dispose };
}
