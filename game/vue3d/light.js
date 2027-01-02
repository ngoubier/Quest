// La lumière des mondes : un soleil, un ciel, une brume et des couleurs par lieu (LOOKS), et ce qui les applique.
// Rien n'est calculé par-dessus l'image entière : tout se fait dans la matière de chaque objet (`lit`), ce qui reste
// léger sur téléphone. Rien ne bouge non plus : les taches de soleil sont immobiles. L'eau : water.js.
import * as THREE from './three.js';

/**
 * sun, power : couleur et force du soleil ; from : d'où il vient (x < 0 : la gauche, y : la hauteur, z > 0 : devant).
 * sky, ground, fill : lumière du ciel (elle éclaire les ombres), lumière renvoyée par le sol, leur force.
 * haze, mist : couleur et force de la brume, vers le fond. cool, warm : teinte des tons sombres et des tons clairs.
 * patches : taches de soleil au sol. rim : lumière sur le bord des personnages.
 * halo : force des halos autour des lampes, faible en plein jour.
 * glow : lumière que torches, lampes et champignons répandent autour d'eux (toutes les sources, sans calcul de plus).
 * ripples : sous l'eau, filets de soleil sur le fond (leur force est `glow`). beams : force des rayons qui descendent.
 * lamp : lieu sombre, éclairé par la lanterne du héros (sa force) et les torches.
 */
const DAY = { from: [-12, 12, 6], mist: 0.27, halo: 0.16, cool: '#e6ecff', warm: '#fff8e6', patches: 1, rim: 0.34, lamp: 0, glow: 0 };
const DARK = { ...DAY, from: [-9, 17, 5], patches: 0.4, rim: 0.12, lamp: 12, halo: 0.6, warm: '#fff0d8', cool: '#dcdcff' };
export const LOOKS = {
  prebois: { ...DAY, sun: '#fff0cc', power: 4.2, sky: '#b4d0ff', ground: '#a0a888', fill: 2.15, haze: '#cfe6f2' },
  givre: { ...DAY, from: [-13, 11, 6], sun: '#fff8ee', power: 2.95, sky: '#a8c8ff', ground: '#b8c8e8', fill: 1.8, haze: '#dcebff', cool: '#dfeaff', warm: '#fffaf2' },
  seve: { ...DAY, from: [-10, 13, 5], sun: '#fff3c8', power: 3.85, sky: '#a0d0b8', ground: '#8a9a68', fill: 2.3, haze: '#b8dca0', halo: 0.35, cool: '#dff2ea', warm: '#fffbdc' },
  sylve: { ...DAY, from: [-10, 12, 6], sun: '#ffdcc0', power: 3.7, sky: '#b0a8f0', ground: '#7a8a70', fill: 2.3, haze: '#b8aedc', halo: 0.5, cool: '#e4deff', warm: '#fff4e4' },
  sylve_iles: { ...DAY, from: [-9, 13, 7], sun: '#fff0d0', power: 3.2, sky: '#a8d0f4', ground: '#b8c8dc', fill: 2.6, haze: '#bcdcf6', mist: 0.18, halo: 0.6 },
  sylve_malombre: { ...DAY, from: [-9, 13, 7], sun: '#c8c0ff', power: 2.5, sky: '#8c80e0', ground: '#5c4a8c', fill: 2.9, haze: '#3a3478', mist: 0.2, halo: 0.75, cool: '#e0dcff', warm: '#fff2dc' },
  sylve_plage: { ...DAY, from: [-10, 11, 6], sun: '#ffe2c8', power: 3.7, sky: '#b8c4f8', ground: '#d8c4c8', fill: 2.3, haze: '#e4d0ee', halo: 0.5, cool: '#ece4ff', warm: '#fff4ea' },
  sylve_marais: { ...DAY, from: [-10, 12, 6], sun: '#e8f0c8', power: 2.9, sky: '#8aa8b8', ground: '#5a6a58', fill: 2.5, haze: '#7c9a94', mist: 0.34, halo: 0.6, cool: '#dcece8', warm: '#fff6dc' },
  aurore: { ...DAY, from: [-14, 9, 5], sun: '#ffc0a0', power: 2.8, sky: '#8488e8', ground: '#74507c', fill: 2.75, haze: '#a878b4', halo: 0.6, cool: '#dedcff', warm: '#fff0de' },
  temps: { ...DAY, from: [-11, 12, 6], sun: '#ffe8ff', power: 3.85, sky: '#b8a8ff', ground: '#8878a8', fill: 2.4, haze: '#cdbcf0', cool: '#e8e2ff', warm: '#fff8f0' },
  soleil: { ...DAY, from: [-13, 10, 5], sun: '#fff0d0', power: 4.3, sky: '#b0bcf0', ground: '#d8a868', fill: 2.05, haze: '#fbe0ac', cool: '#f0e6ff', warm: '#fff6e0' },
  marees: { ...DAY, from: [-11, 13, 6], sun: '#fff8ea', power: 3.9, sky: '#a0dcff', ground: '#dcd4c0', fill: 2.15, haze: '#cdf0f8', cool: '#def4ff', warm: '#fffcf4' },
  volcan: { ...DAY, from: [-13, 10, 5], sun: '#ffa070', power: 4.3, sky: '#a08cae', ground: '#a04428', fill: 3.9, halo: 0.5, haze: '#a04c34', cool: '#e6dcff', warm: '#fff0e0' },
  // maisons et boutiques : une fin d'après-midi par la fenêtre
  interieur: { ...DAY, from: [-9, 14, 7], sun: '#fff0d8', power: 3.0, sky: '#e0dcf0', ground: '#b8a898', fill: 2.1, haze: '#e8c8a0', mist: 0.1, halo: 0.45, cool: '#efe6ff', warm: '#fff6e4', patches: 0.6 },
  // donjons
  souterrains: { ...DARK, sun: '#a8a0ff', power: 1.7, sky: '#7c7cc4', ground: '#5c4450', fill: 4.2, haze: '#2c2458', glow: 2.5, lamp: 17, halo: 0.7, rim: 0.2 },
  givre_temple: { ...DAY, from: [-10, 14, 6], sun: '#d8ecff', power: 2.3, sky: '#7ca4f0', ground: '#7c90c0', fill: 2.1, haze: '#a8ccf8', mist: 0.2, cool: '#dce8ff', warm: '#f8fcff', patches: 0.6 },
  seve_chene: { ...DAY, from: [-9, 14, 6], sun: '#ffd898', power: 2.5, sky: '#98a088', ground: '#806038', fill: 2.0, halo: 0.45, haze: '#a88850', mist: 0.2, warm: '#fff4dc', patches: 0.6 },
  aurore_egouts: { ...DARK, sun: '#90d0c0', power: 1.3, sky: '#4c9088', ground: '#34483c', fill: 3.0, haze: '#143830', cool: '#d8f0ea' },
  temps_arene: { ...DAY, from: [-11, 13, 6], sun: '#ffe0b8', power: 3.5, sky: '#b0a0e0', ground: '#a88868', fill: 2.1, haze: '#d8c0b0', mist: 0.18, cool: '#ece2ff', warm: '#fff6e4' },
  soleil_temple: { ...DARK, sun: '#ffc888', power: 1.5, sky: '#907898', ground: '#6c4c2c', fill: 2.8, haze: '#3c2414' },
  // choix de Nicolas : le « grand fond éclairé », bleu profond mais où l'on voit tout
  marees_fond: { ...DAY, from: [-7, 15, 5], sun: '#d8f0ec', power: 4.0, sky: '#7cb8ec', ground: '#407098', fill: 3.7, haze: '#3c8cc4', mist: 0.36, cool: '#dcf2ff', warm: '#fffcf0', ripples: true, glow: 1.0, beams: 0.14 },
  volcan_chateau: { ...DARK, sun: '#ff9880', power: 1.6, sky: '#806090', ground: '#702c20', fill: 3.1, haze: '#401418' },
};
/** La lumière de chaque lieu quand son décor réaliste est affiché (realiste/). */
export const REAL = {
  overworld: { ...LOOKS.prebois, from: [-12, 11, 4.5], sun: '#ffe9c8', power: 4.4, sky: '#b8cdf0', ground: '#8a8a62', fill: 1.9 },
  givre: { ...LOOKS.givre, from: [-12, 7.5, 5], sun: '#ffe9cc', power: 4.3, sky: '#a4c2f4', ground: '#aebfda', fill: 1.5 },
  seve: { ...LOOKS.seve, from: [-10, 12, 5], sun: '#ffe2ae', power: 4.6, sky: '#a4cdbc', ground: '#66703e', fill: 1.75 },
  sylve: { ...LOOKS.sylve, from: [-11, 11, 6], sun: '#ffd2a8', power: 4.1, sky: '#aaa2ee', ground: '#5e6a58', fill: 1.95 },
  sylve_iles: { ...LOOKS.sylve_iles, from: [-10, 11, 7], sun: '#ffe2b0', power: 3.6, sky: '#a4c8ee', ground: '#8fa8bc', fill: 1.9 },
  sylve_malombre: { ...LOOKS.sylve_malombre, sun: '#cfc6ff', power: 2.7, sky: '#8a80d8', ground: '#4a3c74', fill: 2.0 },
  sylve_plage: { ...LOOKS.sylve_plage, from: [-11, 9, 6], sun: '#ffd4b0', power: 4.1, sky: '#a8b4f4', ground: '#b09a94', fill: 1.6 },
  sylve_marais: { ...LOOKS.sylve_marais, from: [-10, 11, 6], sun: '#ffe6b4', power: 3.3, sky: '#8fb0bc', ground: '#48543e', fill: 1.9 },
  aurore: { ...LOOKS.aurore, from: [-13, 8, 5.5], sun: '#ffac74', power: 2.7, sky: '#868ce4', ground: '#64506c', fill: 1.6 },
  temps: { ...LOOKS.temps, from: [-12, 9.5, 5.5], sun: '#ffe0b4', power: 4.1, sky: '#b4b4f2', ground: '#8a7a70', fill: 1.65 },
  soleil: { ...LOOKS.soleil, from: [-13, 9, 5], sun: '#ffe2ae', power: 4.5, sky: '#a8bcf0', ground: '#b88a58', fill: 1.45 },
  marees: { ...LOOKS.marees, from: [-11, 11, 6], sun: '#ffeccc', power: 4.3, sky: '#9cc6f4', ground: '#b09a78', fill: 1.4 },
  volcan: { ...LOOKS.volcan, from: [-13, 10, 5], sun: '#ffc09a', power: 3.3, sky: '#8c98b8', ground: '#7a3c28', fill: 1.35 },
  cave: { ...LOOKS.souterrains, from: [-8, 13, 7], sun: '#c4c4ec', power: 1.7, sky: '#8088ae', ground: '#54463e', fill: 1.75 },
  givre_temple: { ...LOOKS.givre_temple, from: [-11, 11, 6], sun: '#fff0dc', power: 3.0, sky: '#8cb0f4', ground: '#7a92c0', fill: 1.5 },
  soleil_temple: { ...LOOKS.soleil_temple, from: [-9, 13, 6], sun: '#ffd8a8', power: 2.1, sky: '#9a8ab0', ground: '#6a4826', fill: 1.6 },
  volcan_chateau: { ...LOOKS.volcan_chateau, from: [-9, 14, 7], sun: '#ffb09a', power: 2.0, sky: '#7c84ac', ground: '#5c2c20', fill: 1.5 },
};
LOOKS.soleil_dune = { ...LOOKS.soleil, fill: 2.7, power: 4.8 };
// intérieurs et lieux d'à côté : la lumière de leur monde, un peu retenue
for (const id of ['seve_bois1', 'seve_bois2', 'seve_bois3', 'seve_clairiere']) REAL[id] = REAL.seve;
REAL.soleil_dune = REAL.soleil;
// Bourg-Lanterne en pleine nuit : la lune, et les lanternes qui comptent vraiment
LOOKS.aurore_nuit = { ...LOOKS.aurore, from: [9, 13, 6], sun: '#b4c4ff', power: 1.7, sky: '#5a62c8', ground: '#2c2650', fill: 2.2, haze: '#2a2860', mist: 0.3, halo: 0.95, cool: '#ccd0ff', warm: '#ffeccc' };
REAL.aurore_nuit = { ...LOOKS.aurore_nuit, power: 1.5, fill: 1.3 };
REAL.temps_ponts = REAL.temps;
REAL.sylve_mare = REAL.sylve_marais;
REAL.sylve_nid = { ...REAL.sylve_iles, sun: '#f0dcf0', power: 2.9, sky: '#8c98d0', haze: '#98a4d4' };
REAL.temps_arene = { ...REAL.temps, sun: '#ffd8a4', power: 3.7 };
REAL.seve_chene = { ...LOOKS.seve_chene, from: [-9, 13, 6], sun: '#ffdca4', power: 2.7, sky: '#93a28a', ground: '#6a5030', fill: 1.5 };
REAL.aurore_egouts = { ...LOOKS.aurore_egouts, from: [-8, 13, 7], sun: '#b4d8cc', power: 1.6, sky: '#5c8c88', ground: '#3a4438', fill: 1.7 };
REAL.marees_fond = REAL.marees_kraken = { ...LOOKS.marees_fond, from: [-6, 15, 5], sun: '#c8f0ec', power: 3.2, sky: '#5ca0dc', ground: '#2c5c80', fill: 2.1 };
for (const id of ['shop', 'givre_shop', 'seve_shop', 'aurore_mairie', 'aurore_biblio', 'aurore_fernand', 'aurore_bleue', 'aurore_auberge', 'aurore_boulangerie', 'aurore_pelagie', 'aurore_bazar']) REAL[id] = { ...LOOKS.interieur, from: [-8, 12, 7], sun: '#ffe4bc', power: 2.9, sky: '#b8b8dc', ground: '#8a6a4c', fill: 1.35 };
REAL.sylve_cime = { ...REAL.sylve_malombre, power: 3.1, sun: '#d8dcff', fill: 2.2 };
REAL.sylve_tour = { ...LOOKS.interieur, from: [-8, 12, 7], sun: '#ffe0cc', power: 2.8, sky: '#b4a8f0', ground: '#6a5a80', fill: 1.55 };
/** Les réglages d'un lieu : le sien, celui des intérieurs, sinon celui de son niveau. */
export const lookOf = (mapId, def, inside = false) => LOOKS[mapId] ?? (inside ? LOOKS.interieur : LOOKS[def?.level]) ?? LOOKS.prebois;

// ------------------------------------------------------------------ ce que la matière reçoit
const color = (c) => ({ value: new THREE.Color(c) });
const U = {
  lRelief: { value: null }, lSize: { value: new THREE.Vector2(1, 1) }, lFocus: { value: new THREE.Vector3() },
  lHaze: color('#fff'), lCool: color('#fff'), lWarm: color('#fff'),
  lGlow: { value: null }, lShine: { value: 0 }, lMist: { value: 0 }, lPatches: { value: 0 }, lCorners: { value: 0 },
};
const PARS = `varying vec3 vLight;
uniform sampler2D lRelief, lGlow; uniform vec2 lSize; uniform vec3 lFocus, lHaze, lCool, lWarm; uniform float lShine, lMist, lPatches, lCorners;
vec4 reliefAt(vec2 p) { return texture2D(lRelief, vec2(p.x / lSize.x, 1.0 - p.y / lSize.y)); }
`;
// taches de soleil, puis coins sombres au pied de ce qui est haut
const GROUND = `if (lShine > 0.0) gl_FragColor.rgb += diffuseColor.rgb * texture2D(lGlow, vec2(vLight.x / lSize.x, 1.0 - vLight.z / lSize.y)).rgb * lShine * (1.0 - 0.3 * clamp(vLight.y / 2.0, 0.0, 1.0));
if (lCorners > 0.0) {
  vec3 k = reliefAt(vLight.xz).rgb;
  gl_FragColor.rgb *= mix(vec3(1.0), mix(vec3(0.88, 0.92, 1.0), vec3(1.10, 1.09, 1.05), k.b), lPatches);
  float o = clamp((k.r * 3.0 - max(vLight.y, 0.0)) * 0.62, 0.0, 0.62) * (1.0 - smoothstep(0.6, 1.4, vLight.y));
  gl_FragColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.50, 0.68), o * 1.3);
}
`;
// brume vers le fond, tons sombres froids, tons clairs chauds, un peu de contraste, des blancs qui ne brûlent pas
const COLORS = `{
  vec3 c = gl_FragColor.rgb;
  c = mix(c, lHaze, smoothstep(lFocus.z * 0.15, lFocus.z, lFocus.y - vLight.z) * lMist * (1.0 - 0.45 * clamp(vLight.y / 3.0, 0.0, 1.0)));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(vec3(0.0), mix(vec3(l), c, 1.03)) * mix(lCool, lWarm, smoothstep(0.03, 0.5, l));
  c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.1);
  gl_FragColor.rgb = mix(c, 0.72 + 0.28 * (1.0 - exp(-(c - 0.72) / 0.28)), step(0.72, c));
}
`;

/** Donne cette lumière à une matière. `misty: false` : la brume ne la pâlit pas. */
export function lit(m, { misty = true } = {}) {
  const before = m.onBeforeCompile;
  const key = `${m.type}:${misty}:${before}`;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = `varying vec3 vLight;\n${s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 lightAt = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  lightAt = instanceMatrix * lightAt;
#endif
vLight = (modelMatrix * lightAt).xyz;`)}`;
    s.fragmentShader = PARS + s.fragmentShader.replace('#include <tonemapping_fragment>', (m.isMeshBasicMaterial ? '' : GROUND) + (misty ? COLORS : COLORS.replace('* lMist', '* 0.0')));
  };
  m.customProgramCacheKey = () => key; // sans elle, deux matières différentes partageraient le même programme
  return m;
}

// ------------------------------------------------------------------ relief de la carte
const K = 6; // points par case
/** Moyenne sur 2r + 1 points, deux fois dans chaque sens. */
function soften(a, w, h, r) {
  const line = new Float32Array(Math.max(w, h));
  const run = (start, step, n) => {
    for (let i = 0; i < n; i++) line[i] = a[start + i * step];
    const at = (i) => line[i < 0 ? 0 : i >= n ? n - 1 : i];
    let sum = 0;
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < n; i++) { a[start + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) run(y * w, 1, w);
    for (let x = 0; x < w; x++) run(x, w, h);
  }
  return a;
}
/** Hauteurs adoucies (en cases) et terre adoucie (1 = terre, 0 = eau) : K points par case. */
export function relief(W, H, heightAt, isLand) {
  const [w, h] = [W * K, H * K];
  const high = new Float32Array(w * h);
  const land = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [a, b] = [Math.floor(x / K), Math.floor(y / K)];
    high[y * w + x] = heightAt(a, b);
    land[y * w + x] = isLand(a, b) ? 1 : 0;
  }
  return { w, h, high: soften(high, w, h, 3), land: soften(land, w, h, 3) };
}
/** Grandes taches de soleil, toujours aux mêmes endroits : 0 (ombre légère) à 1 (soleil). */
export function sunPatch(x, y) {
  const { sin } = Math;
  const n = sin(x * 0.31 + sin(y * 0.23) * 1.7) * sin(y * 0.37 + sin(x * 0.19 + 1.3) * 1.5) + 0.45 * sin(x * 0.83 + y * 0.41) * sin(y * 0.71 - x * 0.29);
  const t = Math.max(0, Math.min(1, (n + 0.55) / 1.15));
  return t * t * (3 - 2 * t);
}
/** Tout ce qui ne change pas, préparé en une image lue par la matière : rouge = hauteur / 3, vert = terre, bleu = soleil. */
export function reliefTexture(W, H, heightAt, isLand) {
  const { w, h, high, land } = relief(W, H, heightAt, isLand);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  const img = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) img.data.set([high[i] * 85, land[i] * 255, sunPatch((i % w) / K, Math.floor(i / w) / K) * 255, 255], i * 4);
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

/** La lumière répandue par toutes les sources de la carte, peinte une fois : une tache douce autour de chacune. */
export function glowTexture(W, H, lights, ripples = false) {
  if (ripples) return rippleTexture(W, H);
  const c = document.createElement('canvas');
  c.width = W * K; c.height = H * K;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    const r = l.r * 1.35 * K;
    const g = x.createRadialGradient(l.x * K, l.z * K, 0, l.x * K, l.z * K, r);
    const rgb = [1, 3, 5].map((i) => parseInt(l.color.slice(i, i + 2), 16)).join();
    for (const [at, a] of [[0, 0.62], [0.2, 0.45], [0.45, 0.2], [0.75, 0.05], [1, 0]]) g.addColorStop(at, `rgba(${rgb},${a})`);
    x.fillStyle = g;
    x.fillRect(l.x * K - r, l.z * K - r, 2 * r, 2 * r);
  }
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

const RIPPLES = new Map(); // gardés : le décor est refait en pleine partie quand une porte s'ouvre
/** Sous l'eau : les filets de soleil que les vagues dessinent sur le fond. Immobiles, peints une fois. */
function rippleTexture(W, H) {
  const known = RIPPLES.get(`${W},${H}`);
  if (known) return known;
  const N = 10; // points par case
  const size = 1.15; // largeur d'une maille, en cases
  const c = document.createElement('canvas');
  const [w, h] = [(c.width = W * N), (c.height = H * N)];
  const x = c.getContext('2d');
  const img = x.createImageData(w, h);
  const rnd = (a, b, k) => { const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [u, v] = [i / N, j / N];
    const px = (u + 0.22 * Math.sin(v * 2.1) + 0.12 * Math.sin(v * 4.7 + u)) / size;
    const py = (v + 0.22 * Math.sin(u * 1.9 + 1)) / size;
    const [gx, gy] = [Math.floor(px), Math.floor(py)];
    let [a, b] = [9, 9]; // les deux centres de maille les plus proches
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const d = Math.hypot(gx + p + rnd(gx + p, gy + q, 0) - px, gy + q + rnd(gx + p, gy + q, 1) - py);
      if (d < a) (b = a, a = d); else if (d < b) b = d;
    }
    const line = Math.max(0, 1 - (b - a) / 0.3) ** 2;
    const edge = i < 2 || j < 2 || i > w - 3 || j > h - 3; // rien au bord : il se répéterait hors de la carte
    const k = edge ? 0 : line * (0.35 + 0.65 * sunPatch(u * 1.4, v * 1.4));
    img.data.set([k * 215, k * 250, k * 235, 255], (j * w + i) * 4);
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  RIPPLES.set(`${W},${H}`, t);
  return t;
}

/** Sous l'eau : de grands rayons de soleil qui descendent de la surface. Immobiles ; un seul envoi à la carte graphique. */
export function sunBeams(W, H, pitch) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [64, 128];
  const x = c.getContext('2d');
  const img = x.createImageData(64, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) {
    const side = Math.sin((Math.PI * (i + 0.5)) / 64) ** 2 * (0.75 + 0.25 * Math.sin(i * 0.55));
    const down = Math.min(1, j / 20) * (1 - j / 128) ** 1.2; // s'efface avant le fond
    img.data.set([255, 255, 255, 255 * side * down], (j * 64 + i) * 4);
  }
  x.putImageData(img, 0, 0);
  const spots = [];
  for (let z = 3; z < H; z += 5) for (let k = 2 + (z % 3) * 2; k < W; k += 6) spots.push([k + 1.5 * Math.sin(z * 3 + k), z, 0.8 + 0.5 * Math.abs(Math.sin(k * 1.7 + z))]);
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.7, 8).rotateZ(-0.34).translate(0, 4, 0).rotateX(-pitch),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#d4f6ff', transparent: true, depthWrite: false, blending: 2 /* AdditiveBlending */, fog: false }),
    spots.length,
  );
  const M = new THREE.Matrix4();
  spots.forEach(([a, b, s], i) => m.setMatrixAt(i, M.makeScale(s, 1, 1).setPosition(a, 0, b)));
  return m;
}

// ------------------------------------------------------------------ halos
/** Un halo doux autour de chaque lampe ou torche, tourné vers la caméra. Un seul envoi à la carte graphique. */
export function halos(lights, pitch) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.12, 0.55], [0.35, 0.18], [0.7, 0.04], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-pitch),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: 2 /* AdditiveBlending */, fog: false }),
    lights.length,
  );
  const M = new THREE.Matrix4();
  lights.forEach((l, i) => {
    const s = Math.min(3.4, l.r * 0.9);
    m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(l.x, (l.flat ? 0 : l.y) + 0.12, l.z + 0.12));
    m.setColorAt(i, new THREE.Color(l.color));
  });
  return m;
}

// ------------------------------------------------------------------ réglage de la scène
/** À l'arrivée dans un lieu. `simple` : sans les effets au sol (téléphone qui peine). */
export function setLight(look, { hemi, sun }, { texture, shine, size, glows, beams, simple = false }) {
  hemi.color.set(look.sky);
  hemi.groundColor.set(look.ground);
  hemi.intensity = look.fill;
  sun.color.set(look.sun);
  sun.intensity = look.power;
  if (glows) (glows.visible = !simple, glows.material.opacity = look.halo);
  if (beams) (beams.visible = !simple, beams.material.opacity = look.beams);
  U.lRelief.value = texture;
  U.lGlow.value = shine ?? null;
  U.lShine.value = shine ? look.glow : 0;
  U.lSize.value.set(...size);
  U.lHaze.value.set(look.haze);
  U.lCool.value.set(look.cool);
  U.lWarm.value.set(look.warm);
  U.lMist.value = look.mist;
  U.lPatches.value = simple ? 0 : look.patches;
  U.lCorners.value = simple ? 0 : 1;
}
/** À chaque image : la brume part du héros ; elle est pleine à `far` cases derrière lui. */
export const setFocus = (x, z, far) => U.lFocus.value.set(x, z, far);
