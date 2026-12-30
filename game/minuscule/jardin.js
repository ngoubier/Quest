// LE JARDIN DE LUCIOLE, VU PAR UNE FOURMI. Une unité vaut un centimètre et demi : le héros mesure 1,7, un brin d'herbe 10, la souche 40, la maison 200.
// On avance vers -z. Tout est calculé, aucune image n'est chargée.
import * as THREE from '../vue3d/three.js';
import { Kit } from '../vue3d/kit.js';
import { fbm, hash, weld } from '../vue3d/realiste/atelier.js';

const { sin, cos, PI, max, min, abs, floor, hypot, sqrt } = Math;
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const SUN = new THREE.Vector3(0.52, 0.66, -0.54).normalize();

// ------------------------------------------------------------------ le plan : des couloirs et des clairières dans l'herbe
export const LAKE = { x: -4, z: -84, r: 15 }, BRIDGE = { x: -4, z0: -66, z1: -102 }, YARD = { x: 0, z: -132, r: 25 };
export const STUMP = { x: -58, z: -140, r: 16, h: 40, hole: 28 }, BUG = { x: 21, z: -188 }, ANTS = { x: -4, z: -57 };
const WAYS = [[0, 0, 0, 0, 8], [0, 0, 8, -26, 4], [8, -26, -4, -48, 4], [ANTS.x, ANTS.z, ANTS.x, ANTS.z, 11], [-4, -103, -4, -103, 6], [-4, -103, YARD.x, YARD.z, 7], [YARD.x, YARD.z, YARD.x, YARD.z, YARD.r], [6, -154, 19, -178, 4.2], [BUG.x, BUG.z, BUG.x, BUG.z, 10]];
const segment = (x, z, [ax, az, bx, bz, r]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return hypot(x - ax - dx * t, z - az - dz * t) - r; };
/** Distance au bord du chemin : négative dedans, positive dans l'herbe. */
export const edge = (x, z) => { let d = 1e9; for (const w of WAYS) d = min(d, segment(x, z, w)); return d; };
export const lakeAt = (x, z) => hypot(x - LAKE.x, z - LAKE.z);
export const ground = (x, z) => fbm(x / 9, z / 9, 3) * 0.55 + smooth(0, 7, edge(x, z)) * 0.7 * (0.6 + fbm(x / 14, z / 14, 5)) - smooth(LAKE.r + 2, LAKE.r - 6, lakeAt(x, z)) * 3;
export const WATER = -0.75;
/** Champignons où rebondir (petits) et s'abriter (grands) : [x, z, rayon, hauteur]. */
export const SHROOMS = [[-3.4, -8, 1.5, 1.7], [9.2, -29, 1.7, 1.9], [-10, -53, 1.8, 2.1], [3.6, -62, 1.4, 1.6], [14, -172, 1.6, 1.8]];
export const SHELTERS = [[-10, -121, 5.2, 6.4], [9, -133, 5.8, 7], [-3, -147, 5, 6]];
/** Gouttes de rosée posées au sol, à faire éclater. */
export const DROPS = [[4.2, -6, 1.3], [3, -17, 1.1], [10, -21.5, 0.9], [6.6, -34, 1.4], [-1.6, -43, 1], [3.8, -50, 1.5], [-11.5, -60, 1.2], [-8, -106, 1.3], [16, -117, 1.4], [-18, -135, 1.6], [13, -148, 1.2], [11, -161, 1.1], [18, -169, 1.3], [28, -190, 1.6]];
/** Pissenlits à traverser en vol : [x, hauteur, z]. */
export const CLOCKS = [[31, 21, -160], [17, 26, -128], [2, 27, -96], [-27, 31, -100], [-42, 27, -118]];

// ------------------------------------------------------------------ petites fabriques
const TR = new THREE.Matrix4(), TQ = new THREE.Quaternion(), TE = new THREE.Euler(), TV = new THREE.Vector3(), TS = new THREE.Vector3(), TC = new THREE.Color();
const NOISE = 'float vh(vec2 p){p=fract(p*vec2(0.1031,0.1131));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}\n';
/** Beaucoup d'exemplaires : { x, y, z, s, turn, tilt, wide, color }. */
const many = (geo, mat, list, { cast = false, recv = true } = {}) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((o, i) => { TE.set(o.tilt ?? 0, o.turn ?? 0, o.roll ?? 0, 'YXZ'); const w = o.wide ?? o.s; m.setMatrixAt(i, TR.compose(TV.set(o.x, o.y, o.z), TQ.setFromEuler(TE), TS.set(w, o.s, w))); if (o.color) m.setColorAt(i, TC.set(o.color)); }); m.castShadow = cast; m.receiveShadow = recv; m.computeBoundingSphere(); return m; };
const build = (P, I, C) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

/** Un brin d'herbe haut de 1 : une gouttière qui s'affine et se courbe. `spread` : plusieurs brins dans la même touffe. */
function blade(steps, count = 1) {
  const P = [], I = [], C = [];
  for (const b of range(count)) {
    const a = b * 2.4, H = count > 1 ? 0.65 + hash(b, 1, 61) * 0.45 : 1, lean = 0.16 + hash(b, 2, 61) * 0.3, ox = count > 1 ? sin(a * 1.7) * 0.32 : 0, oz = count > 1 ? cos(a * 1.7) * 0.32 : 0, W = count > 1 ? 0.075 : 0.05;
    for (let i = 0; i <= steps; i++) { const t = i / steps, w = W * (1 - t ** 2.2) * (0.75 + 0.5 * smooth(0, 0.3, t)), out = lean * t * t;
      for (const s of [-1, 0, 1]) { const x = s * w, z = out - (s ? 0 : w * 0.45); P.push(ox + x * cos(a) + z * sin(a), t * H - out * out * 0.25, oz - x * sin(a) + z * cos(a)); const k = mix(0.42, 1.12, t) * (s ? 1 : 1.22); C.push(k, k, k * 0.9); }
      if (i < steps) { const k = P.length / 3 - 3; for (const q of [0, 1]) I.push(k + q, k + q + 1, k + q + 3, k + q + 1, k + q + 4, k + q + 3); } }
  }
  return build(P, I, C);
}
/** Une feuille ronde ou en cœur, posée à plat autour de l'origine. */
function leafDisc(n, shape, dish) { const P = [0, 0, 0], I = [], C = [0.8, 0.8, 0.8]; for (const i of range(n + 1)) { const a = (i / n) * PI * 2, r = shape(a); P.push(sin(a) * r, dish * r * r, cos(a) * r); const k = 1 - 0.12 * (i % 2); C.push(k, k, k); if (i < n) I.push(0, i + 1, i + 2); } return build(P, I, C); }

/** Construit tout, petit à petit : chaque `yield` rend la main à l'écran. */
export function* buildGarden({ mobile }) {
  const root = new THREE.Group(), U = { time: { value: 0 }, hero: { value: new THREE.Vector3() }, near: { value: 1 }, veil: { value: 1 } };
  const add = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };

  // ---------------------------------------------------------------- la matière des plantes : le vent, le passage du héros, le soleil au travers
  const plant = (sway = 1, base = {}) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...base });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: U.time, uHero: U.hero, uNear: U.near, uVeil: U.veil, uSun: { value: SUN } });
      s.vertexShader = `uniform float uTime,uNear; uniform vec3 uHero; varying vec3 vAt; varying float vUp;\n${s.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = vec4(transformed, 1.0); vUp = position.y;
        #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelMatrix * mvPosition;
        { float h = mvPosition.y, w = h * h * 0.006 * ${sway.toFixed(2)};
          mvPosition.x += w * (sin(uTime * 1.3 + mvPosition.x * 0.09 + mvPosition.z * 0.05) + 0.4 * sin(uTime * 3.1 + mvPosition.z * 0.4)); mvPosition.z += w * 0.6 * cos(uTime * 1.1 + mvPosition.x * 0.07);
          vec2 d = mvPosition.xz - uHero.xz; float l = length(d) + 0.001, k = (1.0 - smoothstep(0.5, 3.6, l)) * (1.0 - smoothstep(1.0, 5.0, abs(h - uHero.y))) * uNear; mvPosition.xz += d / l * k * min(h, 2.0) * 0.8; }
        vAt = mvPosition.xyz; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`)}`;
      s.fragmentShader = `uniform float uNear,uVeil; uniform vec3 uSun; varying vec3 vAt; varying float vUp;\n${NOISE}${s.fragmentShader
        .replace('void main() {', 'void main() {\n float eye = distance(vAt, cameraPosition); if (uNear > 0.5 && vh(floor(gl_FragCoord.xy)) > smoothstep(2.2, 6.2, eye / uVeil)) discard;')
        .replace('#include <opaque_fragment>', `{ vec3 v = normalize(vAt - cameraPosition); float through = pow(max(0.0, dot(v, uSun)), 3.0); float light = 0.5 + 0.5 * vn(vAt.xz * 0.35 + vAt.y * 0.2);
          outgoingLight += diffuseColor.rgb * vec3(1.1, 1.15, 0.5) * (0.14 + 1.15 * through) * light * smoothstep(0.05, 0.6, vUp); }\n#include <opaque_fragment>`)}`;
    };
    m.customProgramCacheKey = () => `plante:${sway}`;
    return m;
  };
  const green = plant(1);

  // ---------------------------------------------------------------- le sol : terre, grains de sable, mousse
  const soil = new THREE.MeshLambertMaterial({ vertexColors: true });
  soil.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vAt;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;')}`;
    s.fragmentShader = `varying vec3 vAt;\n${NOISE}${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vAt.xz; float d = distance(vAt, cameraPosition), fine = 1.0 - smoothstep(18.0, 60.0, d); float a = vn(p * 0.45), b = vn(p * 1.7), c = vn(p * 7.0);
        diffuseColor.rgb *= 0.72 + 0.3 * a + 0.2 * b + 0.26 * (c - 0.5) * fine;
        vec2 g = p * 3.1, i = floor(g), f = fract(g) - 0.5; float r = vh(i); vec2 o = vec2(vh(i + 7.0), vh(i + 13.0)) - 0.5; float dot1 = 1.0 - smoothstep(0.1, 0.2 + r * 0.14, length(f - o * 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.2, 0.11, 0.05), vec3(0.62, 0.47, 0.3), vh(i + 3.0)), dot1 * step(0.7, r) * fine * 0.6); }`)}`;
  };
  const K = Object.fromEntries(Object.entries({ earth: '#8a6242', sand: '#b38a5c', moss: '#4d6b2c', deep: '#3a5524', bed: '#4d4a35' }).map(([k, v]) => [k, new THREE.Color(v)])), c = new THREE.Color();
  { const N = mobile ? 130 : 170, P = [], I = [], C = [], X0 = -130, Z0 = 60, W = 260, D = 300;
    for (let j = 0; j <= N; j++) { for (let i = 0; i <= N; i++) { const x = X0 + (i / N) * W, z = Z0 - (j / N) * D, rim = smooth(0.42, 0.5, max(abs(i / N - 0.5), abs(j / N - 0.5))), e = edge(x, z), n = fbm(x / 6, z / 6, 8);
      P.push(x, mix(ground(x, z), -0.2, rim), z); c.copy(K.earth).lerp(K.sand, smooth(0, 0.4, n) * 0.6 + smooth(6, -4, hypot(x - YARD.x, z - YARD.z) - YARD.r) * 0.55).lerp(K.moss, smooth(-1.2, 1.6, e + n * 3)).lerp(K.deep, smooth(2, 9, e) * 0.7).lerp(K.bed, smooth(LAKE.r + 1, LAKE.r - 2, lakeAt(x, z))); C.push(c.r, c.g, c.b);
      if (i < N && j < N) { const k = j * (N + 1) + i; I.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); } } if (j % 24 === 23) yield; }
    add(new THREE.Mesh(build(P, I, C), soil), false);
    const far = new THREE.PlaneGeometry(2600, 2600); far.rotateX(-PI / 2); add(new THREE.Mesh(far, new THREE.MeshLambertMaterial({ color: '#4c6a2c' })), false).position.y = -1.4; yield; }

  // ---------------------------------------------------------------- l'herbe : hauts brins au bord du chemin, touffes plus loin
  const GREENS = ['#5f9a34', '#74ac3c', '#4f8a34', '#8aba48', '#5c9440', '#3f7a34'], CELL = 58, cells = new Map();
  const sow = (kind, o) => { const k = `${floor(o.x / CELL)},${floor(o.z / CELL)}`; if (!cells.has(k)) cells.set(k, { a: [], b: [], c: [] }); cells.get(k)[kind].push(o); };
  const free = (x, z) => lakeAt(x, z) > LAKE.r + 1.5 && hypot(x - STUMP.x, z - STUMP.z) > STUMP.r + 3;
  { let made = 0; const want = mobile ? 2300 : 3900; for (let i = 0; made < want && i < want * 14; i++) { const x = -48 + hash(i, 1, 71) * 96, z = 20 - hash(i, 2, 71) * 232, e = edge(x, z); if (e < 0.7 || e > 13 || !free(x, z) || hash(i, 3, 71) > 1.15 - e * 0.05) continue; const s = 6.5 + hash(i, 4, 71) * 6.5; made++; sow('a', { x, y: ground(x, z) - 0.15, z, s, wide: s * (1.05 + hash(i, 5, 71) * 0.6), turn: hash(i, 6, 71) * 6.3, tilt: hash(i, 7, 71) * 0.2, color: GREENS[floor(hash(i, 8, 71) * 6)] }); if (i % 2500 === 0) yield; } }
  { const want = mobile ? 2600 : 4600; for (let i = 0, made = 0; made < want && i < want * 3; i++) { const x = -124 + hash(i, 1, 72) * 248, z = 54 - hash(i, 2, 72) * 286; if (edge(x, z) < 9 || !free(x, z)) continue; made++; const s = 7 + hash(i, 4, 72) * 7; sow('b', { x, y: ground(x, z) - 0.2, z, s, wide: s * 0.95, turn: hash(i, 6, 72) * 6.3, color: GREENS[floor(hash(i, 8, 72) * 6)] }); if (i % 2500 === 0) yield; } }
  // au loin, pour la pelouse vue de haut
  { const want = mobile ? 2600 : 4200; for (let i = 0, made = 0; made < want && i < want * 3; i++) { const x = -260 + hash(i, 1, 73) * 520, z = 170 - hash(i, 2, 73) * 410; if (abs(x) < 122 && z < 52 && z > -230) continue; made++; const s = 9 + hash(i, 4, 73) * 7; sow('c', { x, y: -1.2, z, s, wide: s * 1.9, turn: hash(i, 6, 73) * 6.3, color: GREENS[floor(hash(i, 8, 73) * 6)] }); } }
  const one = blade(7), tuft = blade(3, 6), thin = blade(2, 7), lawns = [];
  for (const g of cells.values()) { if (g.a.length) root.add(many(one, green, g.a, { cast: true })); if (g.b.length) root.add(many(tuft, green, g.b)); if (g.c.length) { const m = many(thin, green, g.c, { recv: false }); root.add(m); lawns.push(m); } } yield;

  // ---------------------------------------------------------------- trèfles, cailloux, brindilles, feuilles mortes
  const around = (n, seed, lo, hi, f) => { const l = []; for (let i = 0; l.length < n && i < n * 60; i++) { const x = -36 + hash(i, 1, seed) * 72, z = 12 - hash(i, 2, seed) * 214, e = edge(x, z); if (e > lo && e < hi && free(x, z)) l.push(f(x, z, (q) => hash(i, q, seed))); } return l; };
  { const heart = leafDisc(14, (a) => 1 - 0.28 * max(0, 1 - abs(a) * 1.6) - 0.28 * max(0, 1 - abs(a - 2 * PI) * 1.6), 0.22), stem = new THREE.CylinderGeometry(0.035, 0.05, 1, 5); stem.translate(0, 0.5, 0); stem.deleteAttribute('uv'); stem.setAttribute('color', new THREE.BufferAttribute(new Float32Array(stem.attributes.position.count * 3).fill(0.8), 3));
    const plants = around(mobile ? 60 : 95, 81, -0.8, 3, (x, z, h) => ({ x, z, y: ground(x, z) - 0.1, s: 2.4 + h(4) * 3.2, turn: h(5) * 6 })), discs = plants.flatMap((o) => range(3).map((i) => { const a = o.turn + i * 2.1, r = 0.42 * o.s; return { x: o.x + sin(a) * r * 0.72, y: o.y + o.s, z: o.z + cos(a) * r * 0.72, s: r, wide: r * 0.78, turn: a + PI, tilt: 0.12, color: i % 2 ? '#4f9444' : '#5fa44c' }; }));
    root.add(many(stem, green, plants.map((o) => ({ ...o, wide: 2.2, color: '#6a9a4a' })), { cast: true }), many(heart, green, discs, { cast: true })); yield; }
  const pebble = (seed) => { const g = new THREE.IcosahedronGeometry(1, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)], r = 1 + fbm(x * 1.1 + seed * 7 + y, z * 1.1 + y * 0.8, seed) * 0.42; P.setXYZ(i, x * r, y * r * 0.72, z * r); } g.deleteAttribute('uv'); g.deleteAttribute('normal'); return weld(g); };
  const stone = new THREE.MeshStandardMaterial({ roughness: 0.62 }); stone.onBeforeCompile = (s) => { s.vertexShader = `varying vec3 vAt;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position * 3.0;')}`; s.fragmentShader = `varying vec3 vAt;\n${NOISE}${s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float a = vn(vAt.xz * 1.3 + vAt.y), b = vn(vAt.xy * 5.0 + vAt.z * 3.0); diffuseColor.rgb *= 0.7 + 0.4 * a + 0.3 * (b - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.52, 0.36), smoothstep(0.5, 0.85, vn(vAt.zy * 0.9 + vAt.x)) * 0.4); }')}`; };
  const TONES = ['#8d8a90', '#a08c78', '#b4a898', '#77747c', '#a87860'], rocks = around(mobile ? 70 : 110, 82, -1.4, 2.2, (x, z, h) => ({ x, z, y: ground(x, z) + 0.1, s: 0.35 + h(4) ** 3 * 2.6, turn: h(5) * 6, color: TONES[floor(h(6) * 5)] }));
  for (const i of range(2)) root.add(many(pebble(i + 1), stone, rocks.filter((_, k) => k % 2 === i), { cast: true })); yield;
  const std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), shine = new THREE.MeshBasicMaterial({ vertexColors: true });
  const make = (f, mat = std, cast = true) => { const k = new Kit(), p = k.part('a'); f(p); const [g] = k.done(), o = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = cast; m.receiveShadow = true; o.add(m); } if (g.glow) o.add(new THREE.Mesh(g.glow, shine)); return o; };
  root.add(make((p) => { for (const [i, [x, z, a, l]] of [[-5, -18, 0.6, 7], [11, -40, 2.2, 9], [-13, -50, 1.1, 8], [17, -110, 0.4, 12], [-21, -146, 1.9, 13], [23, -138, 1.2, 9], [30, -181, 0.9, 11]].entries()) { const y = ground(x, z) + 0.35, q = (t, h = 0) => [x + sin(a) * l * t, y + h, z + cos(a) * l * t]; p.tube(i % 2 ? '#7a5638' : '#6a4a34', [q(-0.5), q(-0.1, 0.25), q(0.2, 0.1), q(0.5, 0.3)], 0.45, 0.22).tube('#7a5638', [q(0.1, 0.2), [q(0.3)[0] + 1.2, y + 1.6, q(0.3)[2] + 0.6]], 0.2, 0.08); } })); yield;

  // ---------------------------------------------------------------- les champignons
  const cap = (p, x, z, r, h, color, spots) => { const y = ground(x, z); p.put(new THREE.LatheGeometry([[0.36, 0], [0.27, 0.35], [0.24, 0.8], [0.3, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * h * 0.86)), 20), '#f0e4cc', [x, y - 0.2, z]);
    p.put(new THREE.LatheGeometry([[0.2, 0.7], [0.92, 0.6], [1.02, 0.64], [0.98, 0.78], [0.78, 0.99], [0.42, 1.12], [0.001, 1.16]].map(([a, b]) => new THREE.Vector2(a * r, h - (0.95 - b) * r * 0.72)), 28), color, [x, y - 0.1, z]);
    if (spots) for (const i of range(9)) { const a = i * 2.4, q = i ? 0.3 + (i % 3) * 0.23 : 0; p.ball('#fff4e2', x + sin(a) * q * r, y - 0.1 + h + (0.2 - q * q * 0.34) * r * 0.72 + 0.02 * r, z + cos(a) * q * r, r * (0.13 - (i % 3) * 0.02), r * 0.045, r * (0.13 - (i % 3) * 0.02)); } };
  const bouncers = SHROOMS.map(([x, z, r, h]) => { const g = new THREE.Group(); g.add(make((p) => cap(p, 0, 0, r, h, '#e07838', true))); g.children[0].position.y = -ground(0, 0); g.position.set(x, ground(x, z), z); root.add(g); return g; });
  root.add(make((p) => { for (const [x, z, r, h] of SHELTERS) cap(p, x, z, r, h, '#b8683c', false); })); yield;

  // ---------------------------------------------------------------- pâquerettes et pissenlits
  { const petal = (n, r0, r1, w, color, up) => (p, x, y, z, k = 1) => { for (const i of range(n)) { const g = new THREE.PlaneGeometry(1, 1, 2, 4), P = g.attributes.position, a = (i / n) * PI * 2 + hash(i, n, 5) * 0.08; for (let j = 0; j < P.count; j++) { const v = P.getY(j) + 0.5, u = P.getX(j) * 2; P.setXYZ(j, u * w * (0.45 + 0.75 * sin(min(1, v * 1.02) * PI * 0.86)) * k, (up * v * v - 0.12 * v ** 4 + abs(u) * 0.08) * r1 * k, mix(r0, r1, v) * k); } g.computeVertexNormals(); p.put(g, new THREE.Color(color).multiplyScalar(0.9 + hash(i, 3, 9) * 0.1), [x, y, z], [1, 1, 1], [0, a, 0]); } };
    const daisy = petal(17, 0.8, 4.4, 0.62, '#ffffff', 0.16);
    root.add(make((p) => { for (const [i, [x, z, h]] of [[-7.5, -13, 15], [15, -23, 18], [-12, -36, 17], [-17, -62, 16], [11, -58, 19], [-15, -108, 18], [29, -122, 20], [-29, -132, 17], [27, -150, 16], [6, -172, 18], [33, -178, 17]].entries()) { const y = ground(x, z), lx = sin(i * 2) * 1.6, lz = cos(i * 2) * 1.6; p.tube('#5d8f3c', [[x, y - 0.3, z], [x + lx * 0.3, y + h * 0.5, z + lz * 0.3], [x + lx, y + h, z + lz]], 0.34, 0.24); daisy(p, x + lx, y + h, z + lz); p.ball('#f2b61e', x + lx, y + h + 0.2, z + lz, 1.25, 0.65, 1.25); for (const q of range(22)) { const a = q * 2.4, r = sqrt(q / 22) * 1.1; p.ball('#ffce3a', x + lx + sin(a) * r, y + h + 0.78 - r * r * 0.3, z + lz + cos(a) * r, 0.16); } } }, plant(1))); yield; }
  // un pissenlit : une boule de petits parachutes
  const fluff = (() => { const P = [], C = [], n = mobile ? 90 : 130; for (const i of range(n)) { const y = 1 - (2 * (i + 0.5)) / n, r = sqrt(1 - y * y), a = i * 2.39996, d = new THREE.Vector3(sin(a) * r, y, cos(a) * r), u = new THREE.Vector3(d.z, 0.01, -d.x).normalize(), v = d.clone().cross(u); for (const q of range(7)) { const b = (q / 7) * PI * 2; const tip = d.clone().multiplyScalar(3.6).addScaledVector(u, cos(b) * 0.75).addScaledVector(v, sin(b) * 0.75), mid = d.clone().multiplyScalar(2.9), side = u.clone().multiplyScalar(-sin(b) * 0.05).addScaledVector(v, cos(b) * 0.05); for (const w of [mid, tip.clone().add(side), tip.clone().sub(side)]) (P.push(w.x, w.y, w.z), C.push(1, 1, 1)); } const s = u.clone().multiplyScalar(0.03); for (const w of [d.clone().multiplyScalar(0.7).add(s), d.clone().multiplyScalar(2.9), d.clone().multiplyScalar(0.7).sub(s)]) (P.push(w.x, w.y, w.z), C.push(0.7, 0.62, 0.45)); } return build(P, range(P.length / 3), C); })();
  const down = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const clocks = CLOCKS.map(([x, y, z]) => { const m = new THREE.Mesh(fluff, down); m.position.set(x, y, z); root.add(m); return m; });
  root.add(make((p) => { for (const [i, [x, y, z]] of CLOCKS.entries()) p.tube('#7a9a5a', [[x + 2, ground(x, z) - 0.3, z + 1], [x + sin(i) * 1.5, y * 0.5, z], [x, y, z]], 0.42, 0.3).ball('#a89a6a', x, y, z, 0.75); }, plant(0))); yield;

  // ---------------------------------------------------------------- les gouttes de rosée : le monde y est à l'envers
  const dew = new THREE.ShaderMaterial({ uniforms: { time: U.time, sun: { value: SUN } }, transparent: true, vertexShader: 'varying vec3 vN,vAt; void main(){vec4 w=vec4(position,1.0);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;vN=normalize(mat3(instanceMatrix)*normal);\n#else\nvN=normal;\n#endif\nw=modelMatrix*w;vAt=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 sun;varying vec3 vN,vAt;\n${NOISE}void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vAt),r=refract(-v,n,0.72);float f=0.06+0.94*pow(max(0.0,1.0-max(0.0,dot(n,v))),3.5);float up=r.y*1.3+0.12*sin(atan(r.x,r.z)*9.0);vec3 inside=mix(vec3(0.12,0.26,0.05),vec3(0.42,0.62,0.18),smoothstep(-0.9,0.0,up));inside=mix(inside,vec3(0.75,0.92,1.0),smoothstep(0.02,0.35,up));vec3 m=reflect(-v,n);vec3 sky=mix(vec3(0.5,0.7,0.35),vec3(0.8,0.94,1.0),smoothstep(-0.1,0.4,m.y));vec3 col=mix(inside,sky,f);col+=vec3(1.0,0.95,0.75)*pow(max(0.0,dot(n,-sun)),4.0)*0.75;col+=vec3(4.0)*smoothstep(0.984,0.992,dot(m,sun));gl_FragColor=vec4(col,mix(0.72,1.0,f));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const drops = DROPS.map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), dew); m.position.set(x, ground(x, z) + r * 0.72, z); m.renderOrder = 3; root.add(m); return m; });
  { const l = around(mobile ? 50 : 90, 84, 0.3, 4, (x, z, h) => { const s = 0.14 + h(4) * 0.26; return { x, z, y: 0.8 + h(5) * 6, s }; }); const m = many(new THREE.SphereGeometry(1, 12, 9), dew, l, { recv: false }); m.renderOrder = 3; root.add(m); } yield;

  // ---------------------------------------------------------------- la flaque
  const water = new THREE.ShaderMaterial({ uniforms: { time: U.time, sun: { value: SUN }, hit: { value: new THREE.Vector4(0, 0, -99, 0) } }, transparent: true, vertexShader: 'varying vec3 vAt; void main(){vec4 w=modelMatrix*vec4(position,1.0);vAt=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float time;uniform vec3 sun;varying vec3 vAt;\n${NOISE}float H(vec2 p){return vn(p*0.35+vec2(time*0.25,time*0.15))+0.35*vn(p*1.1-vec2(time*0.4,-time*0.2));}void main(){vec2 p=vAt.xz;vec3 v=normalize(cameraPosition-vAt);float a=H(p);vec3 n=normalize(vec3((a-H(p+vec2(0.4,0.0)))*0.22,1.0,(a-H(p+vec2(0.0,0.4)))*0.22));float f=0.07+0.93*pow(max(0.0,1.0-max(0.0,dot(n,v))),3.0);vec3 r=reflect(-v,n);float grass=smoothstep(0.2,0.3,r.y+0.2*vn(vec2(atan(r.x,r.z)*16.0,1.0)));vec3 sky=mix(vec3(0.12,0.24,0.06),mix(vec3(0.72,0.9,1.0),vec3(0.3,0.6,0.95),smoothstep(0.4,1.0,r.y)),grass);vec3 col=mix(vec3(0.05,0.24,0.3),sky,min(1.0,f+0.3));float g=max(0.0,dot(r,sun));col+=vec3(1.0,0.93,0.7)*(pow(g,260.0)*3.0+pow(g,24.0)*0.18);gl_FragColor=vec4(col,mix(0.8,1.0,f));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  { const g = leafDisc(48, () => LAKE.r + 3, 0); const m = new THREE.Mesh(g, water); m.position.set(LAKE.x, WATER, LAKE.z); m.renderOrder = 1; root.add(m); }
  const twig = make((p) => { const l = BRIDGE.z1 - BRIDGE.z0; p.tube('#8a6444', range(7).map((i) => [sin(i * 1.9) * 0.22, sin(i * 1.3) * 0.12, (i / 6 - 0.5) * l]), 1.15, 0.95).tube('#7a5638', [[0.6, 0.3, 8], [3, 1.6, 10], [4.2, 3, 10.5]], 0.4, 0.15).tube('#7a5638', [[-0.6, 0.3, -5], [-2.8, 1.2, -7]], 0.35, 0.14); const lf = leafDisc(16, (a) => 1.1 + 0.5 * cos(a), 0.12); p.put(lf, '#7fb244', [4.4, 3.2, 11.2], [1.3, 1, 1.3], [0.4, 0.6, 0]); for (const i of range(16)) p.ring('#6a4a30', 0, sin(i) * 0.1, (i / 16 - 0.47) * l, 1.08, 0.06); }); twig.visible = false; root.add(twig); yield;

  // ---------------------------------------------------------------- la vieille souche et son trou
  const lamp = { value: 1 };
  { const N = 120, M = 54, P = [], I = [], C = [], H = STUMP.h, R = (a, y) => STUMP.r * (1 + 0.42 * smooth(9, 0, y) * (0.55 + 0.45 * sin(a * 5 + 1)) + fbm(sin(a) * 5 + 3, cos(a) * 5 + y * 0.05, 91) * 0.16 + 0.035 * sin(a * 34 + fbm(a * 3, y / 6, 92) * 7)), top = (a) => H + fbm(sin(a) * 2.2, cos(a) * 2.2, 93) * 6;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * PI * 2, y = (j / M) * top(a) - 0.8, r = R(a, y); P.push(cos(a) * r, y, sin(a) * r); const q = fbm(a * 12, y / 5, 94); c.set('#6e5440').lerp(TC.set('#3e2e24'), smooth(-0.05, 0.4, q)).lerp(TC.set('#6a7f3a'), smooth(0.1, 0.5, fbm(a * 3, y / 9, 95) + smooth(12, 0, y) * 0.35) * 0.85); C.push(c.r, c.g, c.b);
      const w = a > PI ? a - 2 * PI : a; if (i < N && j < M && hypot((w + PI / N) * STUMP.r, y + 0.4 - STUMP.hole) > 4.9) { const k = j * (N + 1) + i; I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
    const g = new THREE.Group(); g.position.set(STUMP.x, 0, STUMP.z); const bark = new THREE.Mesh(build(P, I, C), std); bark.castShadow = bark.receiveShadow = true; g.add(bark);
    const face = leafDisc(60, () => STUMP.r * 0.99, 0), FC = face.attributes.position, fc = face.attributes.color; for (let i = 0; i < FC.count; i++) { const k = i ? 0.55 : 0.8; fc.setXYZ(i, k, k * 0.76, k * 0.5); } const lid = new THREE.Mesh(face, std); lid.position.y = H - 3.4; lid.receiveShadow = true; g.add(lid);
    // la niche : du bois éclairé de l'intérieur
    const nook = new THREE.SphereGeometry(7.4, 28, 20), NP = nook.attributes.position, nc = new Float32Array(NP.count * 3); for (let i = 0; i < NP.count; i++) { const k = smooth(7, -6, NP.getX(i)) * (0.7 + 0.3 * sin(NP.getY(i) * 5 + NP.getZ(i) * 3) * 0.6); c.set('#3a2416').lerp(TC.set('#d8903c'), k * 0.75).toArray(nc, i * 3); } nook.setAttribute('color', new THREE.BufferAttribute(nc, 3)); const inner = new THREE.Mesh(nook, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })); inner.position.set(STUMP.r - 5.5, STUMP.hole, 0); g.add(inner);
    g.add(make((p) => { const r = STUMP.r + 0.3; p.tube('#7a5a40', range(17).map((i) => { const a = (i / 16) * PI * 2, q = 4.8 + sin(a * 3) * 0.35; return [r + 0.2 - abs(sin(a)) * 0.7, STUMP.hole + cos(a) * q, sin(a) * q]; }), 0.95, 0.95); for (const [a, y, s] of [[0.75, 13, 3.4], [0.95, 16, 2.6], [-0.9, 20, 3], [-0.62, 9, 3.6], [1.3, 24, 2.4]]) p.ball('#d8a868', cos(a) * STUMP.r, y, -sin(a) * STUMP.r, s, s * 0.26, s).ball('#f2dcae', cos(a) * STUMP.r, y - 0.35, -sin(a) * STUMP.r, s * 0.95, s * 0.16, s * 0.95); })); root.add(g); yield; }

  // ---------------------------------------------------------------- plus loin : la barrière, la maison, les arbres, le pot renversé
  const scenery = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  root.add(make((p) => { for (const i of range(30)) { const x = -290 + i * 20; p.box('#e8dcc4', x, 28, -244, 11, 62, 3, undefined, 0.2).put(new THREE.ConeGeometry(7.8, 9, 4), '#e8dcc4', [x, 63, -244], [1, 1, 0.28], [0, PI / 4, 0]); } for (const y of [18, 44]) p.box('#d4c4a4', 0, y, -248, 600, 7, 3, undefined, 0.2); }, scenery)); yield;
  root.add(make((p) => { const z = -520; p.box('#fbeed6', 70, 75, z, 260, 160, 120, undefined, 0.02); const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute([-155, 0, 82, 155, 0, 82, 155, 105, 0, -155, 0, 82, 155, 105, 0, -155, 105, 0, -155, 0, -82, 155, 105, 0, 155, 0, -82, -155, 0, -82, -155, 105, 0, 155, 105, 0, -130, 0, 60, -130, 0, -60, -130, 95, 0, 130, 0, 60, 130, 95, 0, 130, 0, -60], 3)); roof.computeVertexNormals(); p.put(roof, '#6a4fb4', [70, 148, z]);
    p.box('#8a7ab8', 150, 235, z - 10, 30, 70, 30); for (const x of [-10, 150]) p.box('#7a5638', x, 90, z + 61, 56, 62, 5).box('#a8d8f0', x, 90, z + 63, 44, 50, 4, undefined, 0.05).box('#7a5638', x, 90, z + 65.5, 4, 50, 2).box('#7a5638', x, 90, z + 65.5, 44, 4, 2); p.box('#6a8a4a', 70, 46, z + 61, 50, 104, 6); }, scenery, false)); yield;
  root.add(make((p) => { for (const [i, [x, z, s]] of [[-330, -430, 130], [-210, -500, 110], [-420, -240, 120], [330, -400, 125], [420, -190, 135], [-400, 40, 120], [400, 110, 130], [260, -520, 100], [-260, 330, 140], [60, 420, 150], [330, 330, 130]].entries()) { p.cyl('#6a4c34', x, s * 0.5, z, s * 0.12, s * 0.17, s * 1.2); for (const q of range(6)) p.ball([['#d98ab8', '#e79ac4', '#c274a4'], ['#5cab9c', '#74bcab', '#478f84'], ['#7f9ad8', '#94ace2', '#6a84c4']][i % 3][q % 3], x + sin(q * 1.05) * s * 0.5 * (q ? 1 : 0), s * (1.35 + (q % 2) * 0.3), z + cos(q * 1.05) * s * 0.42 * (q ? 1 : 0), s * 0.55, s * 0.48, s * 0.55); } }, scenery, false)); yield;
  { const pot = make((p) => p.lathe('#c8683c', [[13, 0], [18, 34], [21, 34], [21.5, 42], [19, 42], [17, 34], [12, 3], [0.01, 3]])); pot.position.set(56, 16, -96); pot.rotation.set(0.1, -0.5, 1.45); root.add(pot); }

  // ---------------------------------------------------------------- le ciel, les rais de soleil, le pollen qui flotte
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), new THREE.ShaderMaterial({ uniforms: { sun: { value: SUN }, time: U.time }, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: `uniform vec3 sun;uniform float time;varying vec3 vP;\n${NOISE}void main(){vec3 d=normalize(vP);vec3 c=mix(vec3(0.93,0.84,0.95),vec3(0.36,0.42,0.86),smoothstep(0.0,0.7,d.y));vec2 q=d.xz/(max(0.05,d.y)+0.25)*2.2+time*0.004;float n=vn(q)*0.55+vn(q*2.3)*0.3+vn(q*5.1)*0.15;c=mix(c,vec3(1.0,0.99,0.96),smoothstep(0.5,0.74,n)*smoothstep(0.02,0.25,d.y)*0.85);float g=max(0.0,dot(d,sun));c+=vec3(1.0,0.85,0.55)*(pow(g,8.0)*0.3+pow(g,300.0)*2.0);gl_FragColor=vec4(c,1.0);\n#include <colorspace_fragment>\n}` })); sky.frustumCulled = false; sky.renderOrder = -1; root.add(sky);
  const ray = new THREE.ShaderMaterial({ uniforms: { time: U.time, power: { value: 1 } }, transparent: true, depthWrite: false, blending: 2, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU;varying float vD; void main(){vU=vec2(position.x+0.5,position.y);vec4 p=viewMatrix*instanceMatrix*vec4(position,1.0);vD=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float time,power;varying vec2 vU;varying float vD;void main(){float a=sin(vU.x*3.1416);gl_FragColor=vec4(vec3(1.0,0.92,0.62)*a*a*(0.55+0.45*sin(vU.x*22.0+time*0.3))*smoothstep(0.0,0.25,vU.y)*(1.0-vU.y)*0.24*power*smoothstep(4.0,12.0,vD),1.0);}' });
  { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const l = [[-3, -14], [9, -30], [-1, -46], [-9, -60], [4, -66], [-14, -118], [12, -126], [-6, -150], [14, -168], [24, -186]], m = new THREE.InstancedMesh(g, ray, l.length); const Z = new THREE.Vector3(), X = new THREE.Vector3(0.7, 0, 0.72).normalize(); Z.copy(X).cross(SUN); l.forEach(([x, z], i) => { TR.makeBasis(TV.copy(X).multiplyScalar(5 + (i % 3) * 2), TS.copy(SUN).multiplyScalar(24), Z); TR.setPosition(x, 0, z); m.setMatrixAt(i, TR); }); m.frustumCulled = false; m.renderOrder = 6; root.add(m); }
  yield;
  /** `at` : le héros ; `big` : 1 quand on voit le jardin de toute la hauteur d'un enfant. */
  const update = (time, at, big, veil) => { U.veil.value = veil; U.time.value = time; U.hero.value.copy(at); U.near.value = big > 0.02 ? 0 : 1; ray.uniforms.power.value = 1 - big; for (const m of lawns) m.visible = true; };
  return { root, update, drops, clocks, twig, bouncers, lamp };
}
