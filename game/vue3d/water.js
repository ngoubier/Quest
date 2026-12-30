// L'eau de la vue 3D : étangs, rivières, canaux, mer. Une seule surface par lieu, dont la matière calcule la rive, le fond,
// les vagues et l'écume. Le miroir (décor et personnages reflétés) est la même scène, redessinée en petit.
// Appareil qui peine (`simple`) : sans miroir ni filets de lumière.
import * as THREE from './three.js';
import { lit } from './light.js';

const WATER = new Set(['water', 'ice_water', 'river', 'canal', 'sea', 'sewer_water', 'boat' /* posé sur l'eau */]);
const DECK = new Set(['bridge', 'pier', 'vine_bridge', 'lily']); // l'eau continue dessous
export const isWater = (name) => WATER.has(name);
export const isDeck = (name) => DECK.has(name);

const LEVEL = -0.2; // hauteur de l'eau
const N = 8; // points par case pour la distance à la rive
const REACH = 2.5; // au-delà (en cases), c'est le large
const CALM = 0.5; // vitesse des vagues : choix de Nicolas, une eau calme

/**
 * deep : couleur du large. soak : ce que l'eau retient du fond (rouge, vert, bleu). bed : sable ou vase. slope : pente du fond.
 * quay : bord droit en pierre. sky, cloud : ce qui se reflète, sans décor. mirror : force des reflets. foam : écume.
 * wave : relief des vagues. glint : éclats du soleil.
 */
const POND = { deep: '#18649e', soak: [2.65, 1.05, 0.46], bed: '#bbb39a', slope: 1, quay: false, sky: '#7fb9f1', cloud: '#ffffff', mirror: 0.3, foam: 0.5, wave: 0.8, glint: 0.8 };
export const WATERS = {
  overworld: POND,
  givre: { ...POND, deep: '#185695', soak: [2.49, 0.94, 0.37], bed: '#96b3cf', sky: '#b6d5f8', foam: 0.35, wave: 0.55 },
  sylve: { ...POND, deep: '#1c2460', soak: [1.9, 1.3, 0.75], bed: '#7a78a0', sky: '#a89ce0', mirror: 0.26, foam: 0.4, glint: 0.6 },
  sylve_marais: { ...POND, deep: '#123a44', soak: [2.2, 0.95, 1.15], bed: '#5a6048', sky: '#7c98a0', mirror: 0.32, foam: 0.12, wave: 0.4, glint: 0.4 },
  seve: { ...POND, deep: '#124960', soak: [2.33, 1.1, 0.91], bed: '#8d8761', sky: '#81bbca', mirror: 0.22, foam: 0.4, glint: 0.5 },
  aurore: { ...POND, deep: '#244586', soak: [2.18, 1.21, 0.67], bed: '#737899', quay: true, sky: '#9288d5', cloud: '#ffc4a8', mirror: 0.26, foam: 0, wave: 0.6, glint: 0.6 },
  aurore_egouts: { ...POND, deep: '#1d4a34', soak: [2.2, 0.9, 1.7], bed: '#5a6048', quay: true, sky: '#2c4c40', cloud: '#3c6a54', mirror: 0.4, foam: 0, wave: 0.45, glint: 0.25 },
  soleil: { ...POND, deep: '#0e6fa0', soak: [2.34, 0.8, 0.4], bed: '#d3c195', sky: '#8ac2f3', foam: 0.3, wave: 0.55 },
  marees: { ...POND, deep: '#0a56a4', soak: [1.99, 0.76, 0.29], bed: '#e0d6b1', slope: 0.75, sky: '#63b1f1', cloud: '#e4f4ff', mirror: 0.2, foam: 1, wave: 1.1, glint: 0.7 },
};
WATERS.sylve_plage = { ...WATERS.marees, deep: '#2a4ca8', sky: '#a8b0f4', cloud: '#ffe4f0' };
WATERS.sylve_mare = WATERS.sylve_marais;
export const waterOf = (mapId) => WATERS[mapId] ?? POND;

// ------------------------------------------------------------------ rive
/** Pour chaque point (n par case) : distance à la terre (en cases, `reach` au plus) et case de terre la plus proche. */
export function shoreline(W, H, isDry, { n = N, reach = REACH } = {}) {
  const [w, h] = [W * n, H * n];
  const near = new Int32Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isDry(Math.floor(x / n), Math.floor(y / n))) near[y * w + x] = y * w + x;
  const d2 = (i, x, y) => (i < 0 ? Infinity : ((i % w) - x) ** 2 + (Math.floor(i / w) - y) ** 2);
  // deux passages : chaque point reprend la terre la plus proche connue de ses voisins
  const pass = (from, to, step, around) => {
    for (let y = from[1]; y !== to[1]; y += step) for (const dir of [step, -step]) for (let x = dir > 0 ? 0 : w - 1; x >= 0 && x < w; x += dir) {
      const i = y * w + x;
      if (near[i] === i) continue;
      let best = d2(near[i], x, y);
      for (const [a, b] of around(dir)) {
        const [p, q] = [x + a, y + b];
        if (p < 0 || q < 0 || p >= w || q >= h) continue;
        const d = d2(near[q * w + p], x, y);
        if (d < best) (best = d, near[i] = near[q * w + p]);
      }
    }
  };
  pass([0, 0], [w, h], 1, (dir) => [[-dir, 0], [-1, -1], [0, -1], [1, -1]]);
  pass([w - 1, h - 1], [-1, -1], -1, (dir) => [[-dir, 0], [-1, 1], [0, 1], [1, 1]]);
  const dist = new Float32Array(w * h);
  const cell = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const k = near[i];
    dist[i] = k === i ? 0 : Math.min(reach, (Math.sqrt(d2(k, i % w, Math.floor(i / w))) - 0.5) / n);
    cell[i] = k < 0 ? -1 : Math.floor(Math.floor(k / w) / n) * W + Math.floor((k % w) / n);
  }
  return { w, h, n, dist, cell };
}

/** Distance à la terre entre les points. */
const distAt = ({ w, h, n, dist }, x, y) => {
  const X = Math.max(0, Math.min(w - 1.001, x * n - 0.5));
  const Y = Math.max(0, Math.min(h - 1.001, y * n - 0.5));
  const [a, b] = [Math.floor(X), Math.floor(Y)];
  const [u, v] = [X - a, Y - b];
  const row = (j) => dist[j * w + a] * (1 - u) + dist[j * w + a + 1] * u;
  return row(b) * (1 - v) + row(b + 1) * v;
};

// ------------------------------------------------------------------ matière
let ripples = null;
/** Une image qui se répète sans raccord : pente des vagues (rouge, vert), bruit doux (bleu), filets de lumière (alpha). Faite une fois. */
function rippleTexture(S = 256) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TAU = Math.PI * 2;
  const waves = Array.from({ length: 46 }, () => {
    const a = rnd() * TAU;
    const f = 2 + rnd() ** 1.8 * 9;
    const [kx, ky] = [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f)];
    return [kx, ky, rnd() * TAU, 1 / (1 + Math.hypot(kx, ky)) ** 0.9];
  });
  const spots = Array.from({ length: 34 }, () => [rnd() * S, rnd() * S]);
  const sin = Float32Array.from({ length: S * 8 }, (_, i) => Math.sin((i / (S * 8)) * TAU));
  const high = new Float32Array(S * S);
  for (const [kx, ky, p, a] of waves) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) high[y * S + x] += a * sin[((kx * x + ky * y) * 8 + Math.floor((p / TAU) * S * 8)) & (S * 8 - 1)];
  const peak = high.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const at = (x, y) => high[((y + S) % S) * S + ((x + S) % S)] / peak;
  const byte = (v) => 128 + Math.max(-1, Math.min(1, v)) * 127;
  const gap = (v) => { const d = Math.abs(v) % S; return Math.min(d, S - d); };
  const px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const [wx, wy] = [x + at(x, y) * 14, y + at(y, x) * 14];
    let [first, second] = [1e9, 1e9];
    for (const [a, b] of spots) {
      const d = Math.hypot(gap(wx - a), gap(wy - b));
      if (d < first) (second = first, first = d);
      else if (d < second) second = d;
    }
    px.set([byte((at(x + 1, y) - at(x - 1, y)) * 6), byte((at(x, y + 1) - at(x, y - 1)) * 6), byte(at(x, y)), Math.max(0, 1 - (second - first) / 13) ** 2 * 255], (y * S + x) * 4);
  }
  const t = new THREE.DataTexture(px, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const color = () => ({ value: new THREE.Color() });
const num = (value = 0) => ({ value });
const U = {
  eRipple: num(null), eShore: num(null), eMirror: num(null), eSize: num(new THREE.Vector2(1, 1)), eScreen: num(new THREE.Vector2(1, 1)),
  eDeep: color(), eBed: color(), eSky: color(), eCloud: color(), eSoak: num(new THREE.Vector3()),
  eTime: num(), eSlope: num(1), eQuay: num(), eReflect: num(), eHasMirror: num(), eWave: num(), eGlint: num(), eFoam: num(), eDim: num(1),
};
const HEAD = `uniform sampler2D eRipple, eShore, eMirror; uniform vec2 eSize, eScreen; uniform vec3 eDeep, eBed, eSky, eCloud, eSoak;
uniform float eTime, eSlope, eQuay, eReflect, eHasMirror, eWave, eGlint, eFoam, eDim;
`;
// `slope` : pente des vagues ; `s` : distance au bord de l'eau (en cases), négative sur la rive
const BODY = `vec2 p = vLight.xz;
vec4 r1 = texture2D(eRipple, p * 0.21 + eTime * vec2(0.010, 0.016));
vec4 r2 = texture2D(eRipple, p.yx * 0.34 + eTime * vec2(-0.017, 0.009));
vec2 slope = (r1.rg + r2.rg - 1.0) * eWave;
vec4 shore = texture2D(eShore, p / eSize);
vec3 land = shore.rgb;
float grain = texture2D(eRipple, p * 0.53).b, coarse = texture2D(eRipple, p * 0.13 + 0.37).b;
float s = shore.a * ${REACH.toFixed(1)};
s = eQuay > 0.5 ? s + 0.36 : s - 0.17 - 0.30 * smoothstep(0.35, 0.85, reliefAt(p).g) + (coarse - 0.5) * 0.34 + (grain - 0.5) * 0.10;
float wet = smoothstep(-0.015, 0.025, s);
float deepness = max(s, 0.0) * eSlope * (0.85 + 0.5 * coarse);
// le fond, vu à travers l'eau : décalé par la profondeur et par les vagues
vec2 q = p + slope * 0.34 * min(deepness, 1.0) - vec2(0.0, 0.30) * min(deepness, 1.5);
#ifdef SIMPLE
  float pebbles = grain, net = 0.12;
#else
  float pebbles = texture2D(eRipple, q * 1.3).b;
  vec2 sway = slope * 0.05;
  float net = min(texture2D(eRipple, q * 0.52 + sway + eTime * vec2(0.012, 0.007)).a, texture2D(eRipple, -q * 0.43 + sway + eTime * vec2(0.008, -0.011)).a);
#endif
vec3 bed = mix(land * 0.75, eBed, 0.75) * (0.62 + 0.72 * pebbles);
bed *= 1.0 + 1.5 * net * smoothstep(0.05, 0.5, deepness) * exp(-deepness * 0.5);
vec3 through = exp(-eSoak * deepness * 1.45);
vec3 body = bed * through + eDeep * (1.0 - through) * (0.9 + 0.3 * coarse);
// la rive : la couleur du sol voisin, puis le sable ou la vase, mouillés près de l'eau
vec3 bank = mix(land * (0.82 + 0.36 * grain), eBed * (0.7 + 0.45 * grain), smoothstep(-0.20, -0.06, s + (grain - 0.5) * 0.12));
bank *= mix(1.0, 0.62, smoothstep(-0.10, -0.015, s));
diffuseColor.rgb = mix(bank, body, wet);
`;
const NORMAL = 'normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x * 0.45 * wet, 1.0, -slope.y * 0.45 * wet)), 0.0)).xyz);';
const TOP = `{
  vec3 seen = mix(eSky, eCloud, smoothstep(0.52, 0.80, coarse + slope.y * 0.08) * 0.75) * eDim;
  float has = 0.0;
  #ifndef SIMPLE
    vec2 at = gl_FragCoord.xy / eScreen + slope * vec2(0.020, 0.034) * smoothstep(0.0, 0.5, s);
    vec4 mirrored = texture2D(eMirror, vec2(at.x, 1.0 - at.y));
    has = mirrored.a * eHasMirror;
    seen = mix(seen, mirrored.rgb / max(mirrored.a, 0.001), has);
  #endif
  // vue de haut, l'eau reflète peu ; le décor se voit mieux que le ciel
  float force = eReflect * (0.75 + 1.5 * clamp(-slope.y, -0.3, 0.6)) * smoothstep(0.0, 0.25, s);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, seen, clamp(force * (1.0 + 0.9 * has), 0.0, 0.8));
  float glint = pow(max(dot(normalize(vec3(-slope.x * 1.25, 1.0, -slope.y * 1.25)), normalize(vec3(-0.30, 1.0, 0.34))), 0.0), 420.0);
  gl_FragColor.rgb += eCloud * glint * eGlint * eDim * smoothstep(0.1, 0.5, s) * 1.1;
  // écume : un liseré au bord, puis (mer) une vaguelette qui vient mourir sur la rive
  float n = mix(grain, r2.b, 0.5);
  float edge = smoothstep(0.10, 0.02, s + (n - 0.5) * 0.10) * wet * 0.75;
  float far = 0.34 + 0.13 * sin(eTime * 0.8 + coarse * 9.0) + (n - 0.5) * 0.30;
  float lap = smoothstep(0.075, 0.0, abs(s - far)) * smoothstep(0.22, 0.60, n + r1.a * 0.3) * 0.55 + smoothstep(far, 0.0, s) * wet * r1.a * 0.35;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.86, 0.93, 0.95) * eDim, clamp((edge + lap * step(0.45, eFoam)) * eFoam, 0.0, 0.9));
}
#include <tonemapping_fragment>`;
function waterMaterial() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = HEAD + s.fragmentShader.replace('#include <map_fragment>', BODY).replace('#include <normal_fragment_maps>', NORMAL).replace('#include <tonemapping_fragment>', TOP);
  };
  return lit(m);
}

// ------------------------------------------------------------------ formes
const geometry = (P, I, n, uv) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => n[i % 3]), 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(I);
  return g;
};
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; };

/** La surface : fine près des rives, où la berge descend en pente douce ; un seul carré par case au large et le long d'un quai. */
function surface(W, H, wet, dry, shore, quay) {
  const P = [];
  const I = [];
  const drop = (a, b) => { // hauteur d'un point : 0 contre la terre, puis la berge, puis l'eau
    const [x, y] = [Math.floor(a), Math.floor(b)];
    for (const cy of b === y ? [y - 1, y] : [y]) for (const cx of a === x ? [x - 1, x] : [x]) if (dry(cx, cy)) return 0;
    const t = Math.min(1, distAt(shore, a, b) / 0.26);
    return LEVEL * t * t * (3 - 2 * t);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wet(x, y)) continue;
    const near = !quay && [-1, 0, 1].some((b) => [-1, 0, 1].some((a) => dry(x + a, y + b)));
    const n = near ? 5 : 1;
    const k = P.length / 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(x + i / n, near ? drop(x + i / n, y + j / n) : LEVEL, y + j / n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i; const c = a + n + 1; I.push(c, c + 1, a + 1, c, a + 1, a); }
  }
  return geometry(P, I, [0, 1, 0]);
}

/** Ponts et pontons, un peu plus étroits que leur case (leur dessin a un bord d'eau bleue), et les quais en pierre. */
function decks(W, H, nameAt, dry, quay) {
  const top = { p: [], i: [], uv: [] };
  const side = { p: [], i: [] };
  const face = (o, ...pts) => { const k = o.p.length / 3; for (const a of pts) o.p.push(...a); o.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const wall = ([a, b], [c, d]) => face(side, [a, LEVEL - 0.02, b], [c, LEVEL - 0.02, d], [c, 0, d], [a, 0, b]);
  const open = (x, y) => isWater(nameAt(x, y));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (isDeck(nameAt(x, y))) {
      const [x0, x1] = [x + (open(x - 1, y) ? 0.14 : 0), x + 1 - (open(x + 1, y) ? 0.14 : 0)];
      const [y0, y1] = [y + (open(x, y - 1) ? 0.14 : 0), y + 1 - (open(x, y + 1) ? 0.14 : 0)];
      face(top, [x0, 0, y1], [x1, 0, y1], [x1, 0, y0], [x0, 0, y0]);
      const e = y1 === y + 1 && dry(x, y + 1) ? y1 - 0.12 : y1; // le bord bleu du dessin, contre la plage
      top.uv.push(x0 / W, 1 - e / H, x1 / W, 1 - e / H, x1 / W, 1 - y0 / H, x0 / W, 1 - y0 / H);
      if (x0 > x) wall([x0, y0], [x0, e]);
      if (x1 < x + 1) wall([x1, e], [x1, y0]);
      if (y1 < y + 1) wall([x0, y1], [x1, y1]);
    } else if (quay && open(x, y)) {
      if (dry(x, y - 1)) wall([x, y], [x + 1, y]);
      if (dry(x - 1, y)) wall([x, y + 1], [x, y]);
      if (dry(x + 1, y)) wall([x + 1, y], [x + 1, y + 1]);
    }
  }
  return { top, side };
}

/** L'eau d'une carte, ou null. `canvas` : la carte dessinée ; `floor` : la matière du sol. Tout est à W × H cases. */
export function buildWater({ W, H, nameAt, look, canvas, floor }) {
  const edge = (v, n) => Math.max(0, Math.min(n - 1, v)); // au-delà de la carte, l'eau continue
  const at = (x, y) => nameAt(edge(x, W), edge(y, H));
  const wet = (x, y) => isWater(at(x, y)) || isDeck(at(x, y));
  const dry = (x, y) => !wet(x, y);
  const cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isWater(nameAt(x, y))) cells.push([x, y]);
  if (!cells.length) return null;

  const shore = shoreline(W, H, dry);
  const small = document.createElement('canvas'); // couleur moyenne de chaque case
  small.width = W; small.height = H;
  const c = small.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  c.drawImage(canvas, 0, 0, W, H);
  const rgb = c.getImageData(0, 0, W, H).data;
  const px = new Uint8Array(shore.w * shore.h * 4);
  for (let i = 0; i < shore.dist.length; i++) {
    const k = Math.max(0, shore.cell[i]) * 4;
    px.set([rgb[k], rgb[k + 1], rgb[k + 2], (shore.dist[i] / REACH) * 255], i * 4);
  }
  const map = new THREE.DataTexture(px, shore.w, shore.h);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;

  const surf = mesh(surface(W, H, wet, dry, shore, look.quay), waterMaterial());
  const root = new THREE.Group();
  root.add(surf);
  const { top, side } = decks(W, H, nameAt, dry, look.quay);
  if (top.p.length) { const m = mesh(geometry(top.p, top.i, [0, 1, 0], top.uv), floor); m.castShadow = true; root.add(m); }
  if (side.p.length) root.add(mesh(geometry(side.p, side.i, [0, 0, 1]), lit(new THREE.MeshLambertMaterial({ color: look.quay ? '#77717f' : '#6b4a2e', side: THREE.DoubleSide }))));
  return {
    root, surf, look, map, size: [W, H],
    /** De l'eau dans ce rectangle de cases ? */
    within: (x0, y0, x1, y1) => cells.some(([x, y]) => x + 1 > x0 && x < x1 && y + 1 > y0 && y < y1),
    dispose: () => map.dispose(),
  };
}

// ------------------------------------------------------------------ réglage de la scène
/** À l'arrivée dans un lieu, ou quand l'appareil a peiné. `dim` : lieu sombre. */
export function setWater(water, { dim = false, simple = false } = {}) {
  if (!water) return;
  const { look, surf } = water;
  U.eRipple.value = ripples ??= rippleTexture();
  U.eShore.value = water.map;
  U.eSize.value.set(...water.size);
  U.eDeep.value.set(look.deep);
  U.eBed.value.set(look.bed);
  U.eSky.value.set(look.sky);
  U.eCloud.value.set(look.cloud);
  U.eSoak.value.set(...look.soak);
  U.eSlope.value = look.slope;
  U.eQuay.value = look.quay ? 1 : 0;
  U.eReflect.value = look.mirror;
  U.eWave.value = look.wave;
  U.eGlint.value = look.glint;
  U.eFoam.value = look.foam;
  U.eDim.value = dim ? 0.5 : 1;
  U.eHasMirror.value = 0;
  if (!!surf.material.defines?.SIMPLE !== simple) {
    surf.material.defines = simple ? { SIMPLE: 1 } : {};
    surf.material.needsUpdate = true;
  }
}
export const flow = (time) => { U.eTime.value = time * CALM; };

/** Le décor et les personnages vus dans l'eau : la même scène, d'une caméra placée sous la surface, à 1 / 2,5 de la finesse. */
export class Mirror {
  constructor(gl) {
    this.gl = gl;
    const half = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float');
    this.target = new THREE.WebGLRenderTarget(4, 4, half ? { type: THREE.HalfFloatType } : {});
    this.cam = new THREE.PerspectiveCamera();
    this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false;
    this.size = new THREE.Vector2();
    this.flip = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * LEVEL, 0, 0, 1, 0, 0, 0, 0, 1);
    this.turn = new THREE.Matrix4().makeScale(1, -1, 1);
    this.plane = new THREE.Plane();
    this.clip = new THREE.Vector4();
    this.corner = new THREE.Vector4();
  }

  /** Prépare l'image. Les ombres sont calculées ici et resservent pour l'image principale : voir `View3D.draw`. */
  render(scene, cam, water) {
    const { gl, target, cam: m, clip, corner } = this;
    gl.getDrawingBufferSize(this.size);
    U.eScreen.value.copy(this.size);
    const [w, h] = [Math.ceil(this.size.x / 2.5), Math.ceil(this.size.y / 2.5)];
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    // image retournée de haut en bas (relue à l'envers dans la matière) : le sens des faces reste le bon
    m.matrixWorldInverse.multiplyMatrices(this.turn, cam.matrixWorldInverse).multiply(this.flip);
    m.matrixWorld.copy(m.matrixWorldInverse).invert();
    m.projectionMatrix.copy(cam.projectionMatrix);
    const e = m.projectionMatrix.elements;
    e[9] = -e[9];
    // tout ce qui est sous la surface est coupé (plan avant de la caméra posé sur l'eau)
    this.plane.normal.set(0, 1, 0);
    this.plane.constant = -LEVEL;
    this.plane.applyMatrix4(m.matrixWorldInverse);
    clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    corner.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(corner));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();

    const sky = scene.background;
    const alpha = gl.getClearAlpha();
    water.surf.visible = false; // elle ne peut pas lire l'image qu'on dessine
    scene.background = null; // transparent : la matière y met le ciel
    gl.setClearAlpha(0);
    gl.setRenderTarget(target);
    gl.render(scene, m);
    gl.setRenderTarget(null);
    gl.setClearAlpha(alpha);
    scene.background = sky;
    water.surf.visible = true;
    U.eMirror.value = target.texture;
  }

  show(on) { U.eHasMirror.value = on ? 1 : 0; }
}
