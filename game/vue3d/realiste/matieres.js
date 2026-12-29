// Les matières semi-réalistes : une seule matière « à tout faire » qui lit les textures par projection (aucun dépliage à préparer),
// plus le sol, les feuilles, l'herbe et l'eau. Couleur finale = teinte de l'objet × texture.
import * as THREE from '../three.js';
export const L = { uni: 0, herbe: 1, terre: 2, roche: 3, ecorce: 4, bois: 5, enduit: 6, chaume: 7, galets: 8, feuillage: 9, tuile: 10, vagues: 11, verre: 12 };
const N = 512;

async function layers(url) {
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = N; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, N, img.height).data.buffer), N, N, img.height / N);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return t;
}
export const G = { // réglages communs, lus par toutes les matières
  tCol: { value: null }, tRel: { value: null }, tMask: { value: null }, gSize: { value: new THREE.Vector2() }, gTime: { value: 0 }, gWind: { value: 1 },
  gFocus: { value: new THREE.Vector3() }, gHaze: { value: new THREE.Color('#c4d6e2') }, gExpo: { value: 0.92 }, gSun: { value: new THREE.Vector3(-0.6, 0.6, 0.3) },
};
const url = (f) => new URL(`../../img/matieres/${f}.webp`, import.meta.url).href;
export async function loadMatter() { if (!G.tCol.value) [G.tCol.value, G.tRel.value] = await Promise.all([layers(url('couleur')), layers(url('relief'))]); }

const HEAD = `
precision highp sampler2DArray;
varying vec3 vW; uniform sampler2DArray tCol, tRel; uniform sampler2D tMask; uniform vec2 gSize; uniform float gTime, gExpo; uniform vec3 gFocus, gHaze, gSun;
vec4 maskAt(vec2 p) { return texture2D(tMask, p / gSize); }
float soft(vec2 q) { return sin(q.x * 0.61 + sin(q.y * 0.43) * 1.7) * sin(q.y * 0.57 + sin(q.x * 0.39 + 1.3) * 1.5); }
float shade(vec2 p, float y) { float h = maskAt(p).a * 3.0; return clamp((h - max(y, 0.0)) * 0.6, 0.0, 0.62) * (1.0 - smoothstep(0.6, 1.4, y)); }
`;
// brume au loin, puis courbe « photo » : les ombres gardent du détail, les blancs ne brûlent pas
const END = `{ vec3 c = gl_FragColor.rgb * gExpo;
  c = mix(c, gHaze, smoothstep(gFocus.z * 0.15, gFocus.z * 1.15, gFocus.y - vW.z) * 0.2);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  gl_FragColor.rgb = clamp(c, 0.0, 1.0); }`;
const WORLD = `#include <project_vertex>
  vec4 wq = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wq = instanceMatrix * wq;
  #endif
  vW = (modelMatrix * wq).xyz;`;
function make(m, key, { vert = '', vmain = '', frag = '', swaps = {} }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G);
    s.vertexShader = `varying vec3 vW;\n${vert}\n${s.vertexShader.replace('#include <project_vertex>', vmain + WORLD)}`;
    let f = s.fragmentShader.replace('#include <tonemapping_fragment>', END);
    for (const [k, v] of Object.entries(swaps)) f = f.replace(`#include <${k}>`, v);
    s.fragmentShader = HEAD + frag + f;
  };
  m.customProgramCacheKey = () => key; return m;
}

// ------------------------------------------------------------------ bois, pierre, enduit, chaume, tuiles…
const SURF = `
flat varying vec2 vMat;
const float SC[13] = float[13](1.0, 0.8, 0.6, 0.42, 1.5, 1.15, 0.45, 0.85, 0.62, 0.8, 1.6, 0.3, 1.0);
const float RO[13] = float[13](0.62, 1.0, 1.0, 0.88, 1.0, 0.78, 0.96, 0.95, 0.82, 0.9, 0.8, 0.1, 0.06);
vec3 sSlope; float sAo;
vec3 surf(vec3 P, vec3 n) {
  float l = min(vMat.x, 11.0), s = SC[int(vMat.x)]; vec3 w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; w = max(w - 0.03, 0.0); w /= w.x + w.y + w.z; vec3 p = P * s, dx = dFdx(p), dy = dFdy(p), c = vec3(0.0); sSlope = vec3(0.0); sAo = 0.0;
  bool gx = vMat.y < 0.5, gz = vMat.y > 1.5;
  if (w.x > 0.0) { vec2 u = gz ? p.yz : p.zy, a = gz ? dx.yz : dx.zy, b = gz ? dy.yz : dy.zy; c += w.x * textureGrad(tCol, vec3(u, l), a, b).rgb; vec3 r = textureGrad(tRel, vec3(u, l), a, b).xyz; r.xy = r.xy * 2.0 - 1.0; sSlope += w.x * (gz ? vec3(0.0, r.x, r.y) : vec3(0.0, r.y, r.x)); sAo += w.x * r.z; }
  if (w.y > 0.0) { vec2 u = gx ? p.zx : p.xz, a = gx ? dx.zx : dx.xz, b = gx ? dy.zx : dy.xz; c += w.y * textureGrad(tCol, vec3(u, l), a, b).rgb; vec3 r = textureGrad(tRel, vec3(u, l), a, b).xyz; r.xy = r.xy * 2.0 - 1.0; sSlope += w.y * (gx ? vec3(r.y, 0.0, r.x) : vec3(r.x, 0.0, r.y)); sAo += w.y * r.z; }
  if (w.z > 0.0) { vec2 u = gx ? p.yx : p.xy, a = gx ? dx.yx : dx.xy, b = gx ? dy.yx : dy.xy; c += w.z * textureGrad(tCol, vec3(u, l), a, b).rgb; vec3 r = textureGrad(tRel, vec3(u, l), a, b).xyz; r.xy = r.xy * 2.0 - 1.0; sSlope += w.z * (gx ? vec3(r.y, r.x, 0.0) : vec3(r.x, r.y, 0.0)); sAo += w.z * r.z; }
  return c * 2.0;
}
vec3 sN; float sMoss;
`;
export const matter = () => make(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.55 }), 'matter', {
  vert: 'attribute vec2 mat; flat varying vec2 vMat;', vmain: 'vMat = mat;\n', frag: SURF, swaps: {
    color_fragment: `#include <color_fragment>
      sN = normalize(cross(dFdx(vW), dFdy(vW))); { vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); sN = dot(nn, cameraPosition - vW) < 0.0 ? -nn : nn; }
      vec3 sc = surf(vW, sN); sc *= sc; // clair-obscur plus franc, comme une photo
      diffuseColor.rgb *= sc; if (vMat.x < 11.5) diffuseColor.rgb *= sAo * 1.18;
      if (vMat.x == 3.0 || vMat.x == 8.0) { float t = soft(vW.xz * 3.1) * 0.5 + soft(vW.zx * 9.0 + vW.y * 4.0) * 0.3 + sc.g * 0.25; sMoss = smoothstep(0.62, 0.95, sN.y + t * 0.42 - (vMat.x == 8.0 ? 0.25 : 0.12)); vec3 ms = texture(tCol, vec3(vW.xz * 1.1, 1.0)).rgb * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.17, 0.035) * ms, sMoss * 0.85); }
      diffuseColor.rgb *= 1.0 - shade(vW.xz, vW.y) * 0.45;`,
    roughnessmap_fragment: `float roughnessFactor = RO[int(vMat.x)]; if (vMat.x < 11.5) roughnessFactor = clamp(roughnessFactor + (0.5 - sc.g * 0.5) * 0.25, 0.3, 1.0);`,
    normal_fragment_maps: `if (vMat.x < 11.5) { vec3 sl = sSlope * (1.0 - sMoss * 0.6); sl -= sN * dot(sl, sN); normal = normalize((viewMatrix * vec4(normalize(sN - sl * 1.05), 0.0)).xyz); }`,
  } });

// ------------------------------------------------------------------ sol : herbe, terre, berge
export const GREEN = `vec3 green(vec2 p) { float a = soft(p) * 0.5 + 0.5, b = soft(p.yx * 2.7 + 4.0) * 0.5 + 0.5; vec3 g = mix(vec3(0.066, 0.140, 0.026), vec3(0.128, 0.205, 0.042), a); return mix(g, vec3(0.20, 0.215, 0.065), b * b * 0.45); }\n`;
export const soil = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.4 }), 'soil', {
  frag: GREEN + 'vec3 gSl; float gWet;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p);
      vec3 a = texture(tCol, vec3(p * 0.8, 1.0)).rgb * 2.0, b = texture(tCol, vec3(p.yx * 0.31 + 0.37, 1.0)).rgb * 2.0; vec3 ra = texture(tRel, vec3(p * 0.8, 1.0)).xyz;
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0; vec3 rd = texture(tRel, vec3(p * 0.55, 2.0)).xyz;
      float n = soft(p * 7.0) * 0.10 + soft(p.yx * 17.0) * 0.08; float path = smoothstep(0.40, 0.60, k.r + n + (d.g - a.g) * 0.22);
      float wet = smoothstep(0.18, 0.42, k.g + n * 0.6); float under = shade(p, 0.0);
      vec3 grass = green(p) * mix(a, a * b * 1.05, 0.6); vec3 dirt = mix(vec3(0.25, 0.15, 0.073), vec3(0.34, 0.22, 0.115), soft(p * 1.3) * 0.5 + 0.5) * d * mix(1.0, d.g, 0.5);
      vec3 mud = vec3(0.17, 0.125, 0.075) * d; vec3 litter = vec3(0.075, 0.062, 0.03) * d;
      vec3 g0 = mix(grass, litter, smoothstep(0.35, 0.6, under) * 0.7); g0 = mix(g0, dirt, max(path, k.b)); if (k.b > 0.02) g0 = mix(g0, vec3(0.1, 0.066, 0.04) * d, smoothstep(0.3, 0.6, k.b)); g0 = mix(g0, mud, wet);
      float dirty = max(max(path, wet), k.b); gWet = wet;
      vec3 r = mix(ra, rd, dirty); gSl = vec3((r.x * 2.0 - 1.0), 0.0, (r.y * 2.0 - 1.0)); g0 *= r.z * 1.18;
      diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.42, 0.42, 0.52), under * 1.25);`,
    roughnessmap_fragment: `float roughnessFactor = mix(1.0, 0.45, gWet);`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl * 0.8), 0.0)).xyz); }`,
  } });

// ------------------------------------------------------------------ brins d'herbe
const SWAY = `float wv = sin(gTime * 1.5 + iw.x * 0.9 + iw.z * 0.6) * 0.6 + sin(gTime * 2.7 + iw.x * 2.3 - iw.z * 1.4) * 0.3;`;
export const blades = () => make(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'blades', {
  vert: 'uniform float gTime, gWind; varying float vUp; varying vec3 vTint;', vmain: `vUp = position.y; vTint = instanceColor.rgb; { vec3 iw = instanceMatrix[3].xyz; ${SWAY} transformed.xz += (mat2(instanceMatrix[0].x, instanceMatrix[0].z, instanceMatrix[2].x, instanceMatrix[2].z) * vec2(1.0, 0.35)) * wv * gWind * 0.05 * position.y * position.y; }\n`,
  frag: GREEN + 'varying float vUp; varying vec3 vTint;\n', swaps: {
    color_fragment: `float un = shade(vW.xz, 0.0); vec3 gg = green(vW.xz); diffuseColor.rgb = gg * mix(vec3(0.42, 0.46, 0.4), vec3(1.75, 1.6, 1.35), vUp) * vTint * mix(vec3(1.0), vec3(0.42, 0.42, 0.52), un * 1.1);`,
    normal_fragment_begin: `vec3 normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) + 0.45 * inverseTransformDirection(normalize(vNormal), viewMatrix)), 0.0)).xyz); vec3 nonPerturbedNormal = normal;`,
  } });

// ------------------------------------------------------------------ feuilles : petits bouquets découpés
function leafImage() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let q = 0; q < 4; q++) { const ox = (q % 2) * 256 + 128, oy = (q >> 1) * 256 + 128;
    x.save(); x.beginPath(); x.rect(ox - 126, oy - 126, 252, 252); x.clip();
    x.strokeStyle = '#4a3c22'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = r() * 6.28; x.beginPath(); x.moveTo(ox, oy); x.quadraticCurveTo(ox + Math.cos(a) * 50, oy + Math.sin(a) * 50, ox + Math.cos(a + 0.4) * 95, oy + Math.sin(a + 0.4) * 95); x.stroke(); }
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(1 - i / 46) * 92 * (0.6 + r() * 0.4), l = 25 + r() * 13, w = l * 0.36, k = 0.55 + 0.45 * (i / 46) + r() * 0.15; x.save(); x.translate(ox + Math.cos(a) * d, oy + Math.sin(a) * d); x.rotate(a + (r() - 0.5) * 1.6);
      const warm = r() * 26, g = x.createLinearGradient(0, -w, 0, w); const col = (m) => `rgb(${(92 + warm) * k * m | 0},${(138 + warm * 0.3) * k * m | 0},${44 * k * m | 0})`; g.addColorStop(0, col(1.18)); g.addColorStop(0.48, col(1.0)); g.addColorStop(0.52, col(0.74)); g.addColorStop(1, col(0.86)); x.fillStyle = g;
      x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.2, -w * 1.7, l, 0); x.quadraticCurveTo(-l * 0.2, w * 1.7, -l, 0); x.fill(); x.strokeStyle = col(1.35); x.lineWidth = 1.3; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l * 0.8, 0); x.stroke(); x.restore(); }
    x.restore(); }
  const d = x.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 30) { d.data[i] = 62; d.data[i + 1] = 92; d.data[i + 2] = 30; }
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), S, S); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2, needsUpdate: true }); return t;
}
export const leaves = () => make(new THREE.MeshLambertMaterial({ map: leafImage(), alphaTest: 0.4, vertexColors: true, side: THREE.DoubleSide }), 'leaves', {
  vert: 'uniform float gTime, gWind;', vmain: `{ vec3 iw = instanceMatrix[3].xyz + position; ${SWAY} transformed += vec3(wv, 0.0, wv * 0.4) * gWind * 0.018; }\n`,
  swaps: {
    normal_fragment_begin: `vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;`,
    // la feuille laisse passer un peu de soleil
    opaque_fragment: `{ vec3 sw = normalize(gSun); float back = pow(saturate(dot(inverseTransformDirection(normal, viewMatrix), sw) * 0.5 + 0.5), 2.0); outgoingLight += diffuseColor.rgb * vec3(0.75, 0.8, 0.4) * back * 0.3; outgoingLight *= 1.0 - shade(vW.xz, vW.y) * 0.35; }\n#include <opaque_fragment>`,
  } });

// ------------------------------------------------------------------ eau
export const pond = () => make(new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.07, envMapIntensity: 1.25, depthWrite: false }), 'pond', {
  frag: 'vec2 wS;\n', swaps: {
    color_fragment: `float dep = smoothstep(0.42, 0.95, maskAt(vW.xz).g); vec2 q = vW.xz * 0.30; float tt = gTime * 0.012;
      wS = (texture(tRel, vec3(q + vec2(tt, tt * 0.7), 11.0)).xy + texture(tRel, vec3(q.yx * 1.9 + vec2(-tt * 1.3, tt), 11.0)).xy + texture(tRel, vec3(q * 4.3 + vec2(tt * 2.0, -tt), 11.0)).xy * 0.6) - 1.3;
      vec3 wc = mix(vec3(0.075, 0.135, 0.09), vec3(0.012, 0.052, 0.066), dep); float foam = smoothstep(0.47, 0.42, maskAt(vW.xz + wS * 0.12).g + soft(vW.xz * 11.0) * 0.02) * 0.35;
      diffuseColor = vec4(mix(wc, vec3(0.6), foam), mix(mix(0.35, 0.93, dep), 0.6, foam));`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(-wS.x * 0.42, 1.0, -wS.y * 0.42)), 0.0)).xyz);`,
  } });

/** Le ciel, pour les reflets : dégradé bleu, soleil, quelques nuages, prairie en dessous. */
export function skyEnv(gl) {
  const s = new THREE.Scene(); const m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; void main() { vec3 n = normalize(d); float h = n.y; vec3 c = mix(vec3(0.95, 1.0, 1.05), vec3(0.2, 0.42, 0.9), pow(max(h, 0.0), 0.5)); float k = sin(n.x * 7.0 + sin(n.z * 5.0) * 1.4) * sin(n.z * 8.0 + sin(n.x * 6.0)) ; c = mix(c, vec3(1.7), smoothstep(0.25, 0.9, k) * smoothstep(0.05, 0.3, h) * 0.8); c += vec3(9.0, 7.6, 5.4) * pow(max(dot(n, normalize(vec3(-0.6, 0.6, 0.3))), 0.0), 180.0); if (h < 0.0) c = mix(vec3(0.5, 0.55, 0.45), vec3(0.14, 0.2, 0.07), min(1.0, -h * 5.0)); gl_FragColor = vec4(c, 1.0); }` });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m)); const p = new THREE.PMREMGenerator(gl); const t = p.fromScene(s, 0, 0.1, 50).texture; p.dispose(); return t;
}
