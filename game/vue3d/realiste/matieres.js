// Les matières semi-réalistes : une seule matière « à tout faire » qui lit les textures par projection (aucun dépliage à préparer),
// plus le sol, les feuilles, l'herbe et l'eau. Couleur finale = teinte de l'objet × texture.
import * as THREE from '../three.js';
export const L = { uni: 0, herbe: 1, terre: 2, roche: 3, ecorce: 4, bois: 5, enduit: 6, chaume: 7, galets: 8, feuillage: 9, tuile: 10, vagues: 11, neige: 12, glace: 13, verre: 14 };
const N = 512;

/** Points d'une planche : lus à part (decodeur.js), ou ici si l'appareil ne sait pas le faire. */
async function pixels(url) {
  try {
    return await new Promise((ok, ko) => {
      const w = new Worker(new URL('./decodeur.js', import.meta.url));
      const end = (f, v) => { w.terminate(); f(v); };
      w.onmessage = ({ data }) => (data.error ? end(ko, data.error) : end(ok, { data: new Uint8Array(data.data), height: data.height }));
      w.onerror = (e) => end(ko, e);
      w.postMessage(url);
    });
  } catch { /* pas de Worker ou d'OffscreenCanvas */ }
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = N; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  return { data: new Uint8Array(x.getImageData(0, 0, N, img.height).data.buffer), height: img.height };
}
async function layers(url) {
  const { data, height } = await pixels(url);
  const t = new THREE.DataArrayTexture(data, N, N, height / N);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 });
  return t;
}
const nextFrame = () => new Promise((ok) => requestAnimationFrame(ok));
/** Envoie une planche à la carte graphique quelques couches par image : 14 Mo d'un coup figeraient le jeu. */
async function send(gl, t) {
  for (let i = 0; i < t.image.depth; i += 4) {
    for (let k = i; k < Math.min(i + 4, t.image.depth); k++) t.addLayerUpdate(k);
    t.needsUpdate = true;
    gl.initTexture(t);
    await nextFrame();
  }
}
export const G = { // réglages communs, lus par toutes les matières
  tCol: { value: null }, tRel: { value: null }, tMask: { value: null }, tLamp: { value: null }, gSize: { value: new THREE.Vector2() }, gTime: { value: 0 }, gWind: { value: 1 }, gSnow: { value: 1 }, gSpark: { value: 1 },
  gFocus: { value: new THREE.Vector3() }, gHaze: { value: new THREE.Color('#c4d6e2') }, gExpo: { value: 0.92 }, gSun: { value: new THREE.Vector3(-0.6, 0.6, 0.3) },
};
const url = (f) => new URL(`../../img/matieres/${f}.webp`, import.meta.url).href;
let loading = null;
/** Charge les matières, une seule fois : dès l'accueil (View3D), pour qu'elles soient prêtes à l'arrivée dans un lieu. */
export function loadMatter(gl) {
  return (loading ??= (async () => {
    const made = await Promise.all([layers(url('couleur')), layers(url('relief'))]);
    for (const t of made) await send(gl, t);
    [G.tCol.value, G.tRel.value] = made;
  })().catch((err) => { loading = null; throw err; }));
}

const HEAD = `
precision highp sampler2DArray;
varying vec3 vW; uniform sampler2DArray tCol, tRel; uniform sampler2D tMask, tLamp; uniform vec2 gSize; uniform float gTime, gExpo, gSnow, gSpark; uniform vec3 gFocus, gHaze, gSun;
vec4 maskAt(vec2 p) { return texture2D(tMask, p / gSize); }
float soft(vec2 q) { return sin(q.x * 0.61 + sin(q.y * 0.43) * 1.7) * sin(q.y * 0.57 + sin(q.x * 0.39 + 1.3) * 1.5); }
// neige : couleur, et grains qui brillent selon l'endroit d'où on regarde
const vec3 SNOW = vec3(0.60, 0.665, 0.78);
float spark(vec3 P, vec3 V) { vec2 c = floor(P.xz * 34.0); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), k = fract(h * 91.7); vec2 q = fract(P.xz * 34.0) - 0.5; float a = sin(h * 90.0 + dot(V, vec3(41.0, 13.0, 37.0)) * (0.6 + k)); return gSpark * step(0.955, h) * smoothstep(0.86, 1.0, a) * smoothstep(0.32, 0.05, length(q)); }
// lumière chaude des réverbères et des fenêtres (voir lampMap)
vec3 lampAt(vec3 P) { return vec3(1.0, 0.55, 0.21) * texture2D(tLamp, P.xz / gSize).r * 5.0 * (1.0 - 0.45 * clamp(P.y / 2.2, 0.0, 1.0)); }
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

const LIT = { opaque_fragment: 'outgoingLight += diffuseColor.rgb * lampAt(vW);\n#include <opaque_fragment>' }; // ville éclairée

// sous l'eau : le soleil dessine un filet de lumière sur tout ce qui regarde la surface
const WEB = `float web(vec2 p) { vec2 c = p * 0.95 + vec2(soft(p * 1.3 + gTime * 0.12), soft(p.yx * 1.1 - gTime * 0.10)) * 0.5; float a = 1.0 - abs(soft(c * 2.3 + gTime * 0.16) + soft(c.yx * 3.0 - gTime * 0.13) * 0.55); return pow(max(0.0, a), 7.0); }\n`;
const SUNLIT = { opaque_fragment: 'outgoingLight += diffuseColor.rgb * vec3(0.55, 1.15, 1.10) * web(vW.xz + vW.y * 0.35) * smoothstep(0.1, 0.8, sN.y) * 1.5;\n#include <opaque_fragment>' };

// ------------------------------------------------------------------ bois, pierre, enduit, chaume, tuiles…
const SURF = `
flat varying vec2 vMat;
const float SC[15] = float[15](1.0, 0.8, 0.6, 0.42, 1.5, 1.15, 0.45, 0.85, 0.62, 0.8, 1.6, 0.3, 0.7, 0.4, 1.0);
const float RO[15] = float[15](0.62, 1.0, 1.0, 0.88, 1.0, 0.78, 0.96, 0.95, 0.82, 0.9, 0.8, 0.1, 0.8, 0.16, 0.06);
vec3 sSlope; float sAo;
vec3 surf(vec3 P, vec3 n) {
  float l = min(vMat.x, 13.0), s = SC[int(vMat.x)]; vec3 w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; w = max(w - 0.03, 0.0); w /= w.x + w.y + w.z; vec3 p = P * s, dx = dFdx(p), dy = dFdy(p), c = vec3(0.0); sSlope = vec3(0.0); sAo = 0.0;
  bool gx = vMat.y < 0.5, gz = vMat.y > 1.5;
  if (w.x > 0.0) { vec2 u = gz ? p.yz : p.zy, a = gz ? dx.yz : dx.zy, b = gz ? dy.yz : dy.zy; c += w.x * textureGrad(tCol, vec3(u, l), a, b).rgb; vec3 r = textureGrad(tRel, vec3(u, l), a, b).xyz; r.xy = r.xy * 2.0 - 1.0; sSlope += w.x * (gz ? vec3(0.0, r.x, r.y) : vec3(0.0, r.y, r.x)); sAo += w.x * r.z; }
  if (w.y > 0.0) { vec2 u = gx ? p.zx : p.xz, a = gx ? dx.zx : dx.xz, b = gx ? dy.zx : dy.xz; c += w.y * textureGrad(tCol, vec3(u, l), a, b).rgb; vec3 r = textureGrad(tRel, vec3(u, l), a, b).xyz; r.xy = r.xy * 2.0 - 1.0; sSlope += w.y * (gx ? vec3(r.y, 0.0, r.x) : vec3(r.x, 0.0, r.y)); sAo += w.y * r.z; }
  if (w.z > 0.0) { vec2 u = gx ? p.yx : p.xy, a = gx ? dx.yx : dx.xy, b = gx ? dy.yx : dy.xy; c += w.z * textureGrad(tCol, vec3(u, l), a, b).rgb; vec3 r = textureGrad(tRel, vec3(u, l), a, b).xyz; r.xy = r.xy * 2.0 - 1.0; sSlope += w.z * (gx ? vec3(r.y, r.x, 0.0) : vec3(r.x, r.y, 0.0)); sAo += w.z * r.z; }
  return c * 2.0;
}
vec3 sN; float sMoss;
#ifdef SABLE
  const vec3 MOSS = vec3(0.50, 0.33, 0.165);
#elif defined(CENDRE)
  #ifdef GROTTE
    const vec3 MOSS = vec3(0.058, 0.072, 0.056);
  #elif defined(MARIN)
    const vec3 MOSS = vec3(0.062, 0.105, 0.088);
  #else
    const vec3 MOSS = vec3(0.150, 0.128, 0.122);
  #endif
#else
  const vec3 MOSS = vec3(0.105, 0.17, 0.035);
#endif
`;
/** `snow` : la neige se pose sur tout ce qui regarde le ciel (sinon, de la mousse sur la pierre). `forest` : la mousse gagne aussi l'écorce, le bois et le chaume. `town` : éclairé par les réverbères. `dry` : du sable au lieu de mousse. `ash` : de la cendre, et la lueur de la lave. `cave` : pierre humide, éclairée par les torches. `tomb` : du sable, et la lueur des torches. `marine` : sous l'eau. */
export const matter = ({ snow = false, forest = false, town = false, dry = false, ash = false, cave = false, tomb = false, marine = false } = {}) => make(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.55 }), snow ? 'matter-snow' : forest ? 'matter-forest' : town ? 'matter-town' : dry ? 'matter-dry' : ash ? 'matter-ash' : cave ? 'matter-cave' : tomb ? 'matter-tomb' : marine ? 'matter-marine' : 'matter', {
  vert: 'attribute vec2 mat; flat varying vec2 vMat;', vmain: 'vMat = mat;\n', frag: (snow ? '#define NEIGE\n' : forest ? '#define FORET\n' : town ? '#define VILLE\n' : dry ? '#define SABLE\n' : ash ? '#define CENDRE\n' : cave ? '#define CENDRE\n#define GROTTE\n' : tomb ? '#define SABLE\n' : marine ? '#define CENDRE\n#define MARIN\n' + WEB : '') + SURF, swaps: { ...(town || ash || cave || tomb ? LIT : marine ? SUNLIT : null),
    color_fragment: `#include <color_fragment>
      sN = normalize(cross(dFdx(vW), dFdy(vW))); { vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); sN = dot(nn, cameraPosition - vW) < 0.0 ? -nn : nn; }
      vec3 sc = surf(vW, sN); sc *= sc; // clair-obscur plus franc, comme une photo
      #if defined(VILLE) || defined(SABLE) || defined(CENDRE)
        if (vMat.x == 3.0 || vMat.x == 8.0) { sc = mix(vec3(0.85), min(sc, vec3(1.5)), 0.45); sAo = mix(1.0, sAo, 0.6); }
      #endif
      diffuseColor.rgb *= sc; if (vMat.x < 13.5) diffuseColor.rgb *= sAo * 1.18;
      #ifdef NEIGE
        if (vMat.x == 13.0) { float vein = smoothstep(1.02, 1.5, sc.g); diffuseColor.rgb = mix(diffuseColor.rgb, SNOW, vein * 0.3); diffuseColor.rgb *= mix(vec3(0.55, 0.72, 0.85), vec3(1.1), smoothstep(-0.1, 1.1, vW.y)); }
        if (vMat.x == 3.0) diffuseColor.rgb *= mix(vec3(1.0), 0.95 / max(sc, vec3(0.25)), 0.4);
        if (vMat.x != 12.0 && vMat.x < 13.5) { float t = soft(vW.xz * 2.7) * 0.5 + soft(vW.zx * 9.0 + vW.y * 5.0) * 0.35 + sc.g * 0.2; sMoss = gSnow * smoothstep(0.62, 0.80, sN.y + t * 0.24 - (vMat.x == 0.0 ? 0.16 : vMat.x == 3.0 ? -0.10 : vMat.x == 5.0 ? 0.13 : 0.04)); }
        vec3 ns = texture(tCol, vec3(vW.xz * 0.7, 12.0)).rgb * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb, SNOW * ns, sMoss);
      #else
      if (vMat.x == 3.0 || vMat.x == 8.0) { float t = soft(vW.xz * 3.1) * 0.5 + soft(vW.zx * 9.0 + vW.y * 4.0) * 0.3 + sc.g * 0.25; sMoss = smoothstep(0.62, 0.95, sN.y + t * 0.42 - (vMat.x == 8.0 ? 0.25 : 0.12)); 
        #ifdef VILLE
          sMoss *= 0.3 * smoothstep(0.2, 0.9, t);
        #endif
        vec3 ms = texture(tCol, vec3(vW.xz * 1.1, 1.0)).rgb * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb, MOSS * ms, sMoss * 0.85); }
      #ifdef FORET
      if (vMat.x == 4.0 || vMat.x == 5.0 || vMat.x == 7.0) { float t = soft(vW.xz * 1.9 + vW.y) * 0.5 + soft(vW.zx * 7.0 + vW.y * 4.0) * 0.3 + sc.g * 0.2; sMoss = smoothstep(0.55, 0.95, sN.y * 0.75 + t * 0.6 + (vMat.x == 4.0 ? smoothstep(1.4, 0.0, vW.y) * 0.45 - 0.05 : -0.12)); vec3 ms = texture(tCol, vec3(vW.xz * 1.1, 1.0)).rgb * 2.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.15, 0.03) * ms, sMoss * 0.85); }
      #endif
      #endif
      diffuseColor.rgb *= 1.0 - shade(vW.xz, vW.y) * 0.45;`,
    roughnessmap_fragment: `float roughnessFactor = RO[int(vMat.x)]; if (vMat.x < 13.5) roughnessFactor = clamp(roughnessFactor + (0.5 - sc.g * 0.5) * 0.25, vMat.x == 13.0 ? 0.1 : 0.3, 1.0);
      #ifdef NEIGE
        roughnessFactor = mix(roughnessFactor, 0.85, sMoss);
      #endif`,
    normal_fragment_maps: `if (vMat.x < 13.5) { vec3 sl = sSlope * (1.0 - sMoss * 0.6); sl -= sN * dot(sl, sN); normal = normalize((viewMatrix * vec4(normalize(sN - sl * 1.05), 0.0)).xyz); }`,
  } });

// ------------------------------------------------------------------ sol : herbe, terre, berge
export const GREEN = `vec3 green(vec2 p) { float a = soft(p) * 0.5 + 0.5, b = soft(p.yx * 2.7 + 4.0) * 0.5 + 0.5; vec3 g = mix(vec3(0.066, 0.140, 0.026), vec3(0.128, 0.205, 0.042), a); g = mix(g, vec3(0.20, 0.215, 0.065), b * b * 0.45);
#ifdef FORET
  g *= vec3(0.62, 0.80, 0.72);
#endif
  return g; }\n`;
export const soil = ({ forest = false } = {}) => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.4 }), forest ? 'soil-forest' : 'soil', {
  frag: (forest ? '#define FORET\n' : '') + GREEN + 'vec3 gSl; float gWet;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p);
      vec3 a = texture(tCol, vec3(p * 0.8, 1.0)).rgb * 2.0, b = texture(tCol, vec3(p.yx * 0.31 + 0.37, 1.0)).rgb * 2.0; vec3 ra = texture(tRel, vec3(p * 0.8, 1.0)).xyz;
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0; vec3 rd = texture(tRel, vec3(p * 0.55, 2.0)).xyz;
      float n = soft(p * 7.0) * 0.10 + soft(p.yx * 17.0) * 0.08; float path = smoothstep(0.40, 0.60, k.r + n + (d.g - a.g) * 0.22);
      float wet = smoothstep(0.18, 0.42, k.g + n * 0.6); float under = shade(p, 0.0);
      vec3 grass = green(p) * mix(a, a * b * 1.05, 0.6); vec3 dirt = mix(vec3(0.25, 0.15, 0.073), vec3(0.34, 0.22, 0.115), soft(p * 1.3) * 0.5 + 0.5) * d * mix(1.0, d.g, 0.5);
      vec3 mud = vec3(0.17, 0.125, 0.075) * d; vec3 litter = vec3(0.075, 0.062, 0.03) * d;
      #ifdef FORET
        litter = mix(vec3(0.115, 0.066, 0.028), vec3(0.19, 0.105, 0.035), soft(p * 9.0 + 3.0) * 0.5 + 0.5) * d * a; dirt *= vec3(0.72, 0.70, 0.68); grass = mix(grass, litter, smoothstep(0.05, 0.75, soft(p * 0.83 + 1.7) + n * 2.0) * 0.75);
      #endif
      vec3 g0 = mix(grass, litter, smoothstep(0.35, 0.6, under) * 0.7); g0 = mix(g0, dirt, max(path, k.b)); if (k.b > 0.02) g0 = mix(g0, vec3(0.1, 0.066, 0.04) * d, smoothstep(0.3, 0.6, k.b)); g0 = mix(g0, mud, wet);
      float dirty = max(max(path, wet), k.b); gWet = wet;
      vec3 r = mix(ra, rd, dirty); gSl = vec3((r.x * 2.0 - 1.0), 0.0, (r.y * 2.0 - 1.0)); g0 *= r.z * 1.18;
      diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.42, 0.42, 0.52), under * 1.25);`,
    roughnessmap_fragment: `float roughnessFactor = mix(1.0, 0.45, gWet);`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl * 0.8), 0.0)).xyz); }`,
  } });

// ------------------------------------------------------------------ rues d'une ville : pelouse, pavés, dalles
/** Zones : r pavés, v eau, b dalles de la place, a hauteur de ce qui est à côté. */
export const street = ({ maze = false, damp = false } = {}) => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7 }), maze ? 'street-maze' : damp ? 'street-damp' : 'street', { // `maze` : pierre claire, trous ; `damp` : dalles d'égout, sombres et mouillées
  frag: (maze ? '#define DEDALE\n' : damp ? '#define EGOUT\n' : '') + GREEN + `vec3 gSl; float gRo;
// une rangée de pierres décalées : x hasard de la pierre, y distance au joint, zw pente du bord arrondi
vec4 stones(vec2 p, vec2 s) { float row = floor(p.y / s.y), x = p.x / s.x + fract(sin(row * 12.9898) * 437.585) ; vec2 f = vec2(fract(x), fract(p.y / s.y)), c = f * 2.0 - 1.0, d = min(f, 1.0 - f) * s; float h = fract(sin(dot(vec2(floor(x), row), vec2(41.3, 289.1))) * 4375.85); return vec4(h, min(d.x, d.y), c * c * c * c * c); }
`, swaps: { ...LIT,
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.07 + soft(p.yx * 17.0) * 0.06, under = shade(p, 0.0);
      vec3 a = texture(tCol, vec3(p * 0.8, 1.0)).rgb * 2.0, b = texture(tCol, vec3(p.yx * 0.31 + 0.37, 1.0)).rgb * 2.0, ra = texture(tRel, vec3(p * 0.8, 1.0)).xyz;
      vec3 st = texture(tCol, vec3(p * 0.55, 6.0)).rgb * 2.0, rs = texture(tRel, vec3(p * 0.55, 6.0)).xyz;
      float cob = smoothstep(0.44, 0.54, k.r + n), sq = smoothstep(0.46, 0.52, k.b + n * 0.3);
      #ifdef DEDALE
        sq *= step(0.0, min(min(p.x, p.y), min(gSize.x - p.x, gSize.y - p.y))); // dehors, de l'herbe
      #endif
      float hard = max(cob, sq);
      vec2 q = p + vec2(soft(p * 3.0), soft(p.yx * 3.4)) * 0.012; vec4 c1 = stones(q, vec2(0.25, 0.166)), c2 = stones(q + 0.25, vec2(0.75, 0.5)); vec4 c = mix(c1, c2, step(0.5, sq));
      vec3 grass = green(p) * mix(a, a * b * 1.05, 0.6);
      vec3 pave = mix(mix(vec3(0.150, 0.140, 0.150), vec3(0.265, 0.235, 0.225), c.x), mix(vec3(0.185, 0.155, 0.130), vec3(0.325, 0.275, 0.225), c.x) * (0.9 + 0.16 * soft(p * 0.7)), step(0.5, sq)) * mix(vec3(1.0), st, 0.75);
      #ifdef DEDALE
        pave = mix(mix(vec3(0.20, 0.155, 0.105), vec3(0.33, 0.26, 0.18), c.x), mix(vec3(0.27, 0.21, 0.145), vec3(0.42, 0.335, 0.235), c.x) * (0.92 + 0.12 * soft(p * 0.7)), step(0.5, sq)) * mix(vec3(1.0), st, 0.75);
      #endif
      float joint = 1.0 - smoothstep(0.006, 0.024, c.y); pave = mix(pave, mix(vec3(0.045, 0.04, 0.036), vec3(0.05, 0.075, 0.02), smoothstep(0.1, 0.7, soft(p * 1.7) + n * 3.0)), joint * 0.9);
      vec3 g0 = mix(grass, pave, hard); g0 = mix(g0, vec3(0.05, 0.05, 0.055) * st, smoothstep(0.5, 0.7, k.g));
      vec3 r = mix(ra, rs, hard); gSl = vec3((r.x * 2.0 - 1.0), 0.0, (r.y * 2.0 - 1.0)) * mix(1.0, 0.7, hard) - vec3(c.z, 0.0, c.w) * hard * -0.55; g0 *= mix(r.z * 1.18, 0.6 + r.z * 0.5, hard);
      gRo = mix(1.0, 0.42 + c.x * 0.22 + joint * 0.3, hard);
      #ifdef EGOUT
        { float slime = smoothstep(0.1, 0.9, soft(p * 0.9 + 2.0) + n * 3.0 + (st.g - 1.0) * 0.6 + smoothstep(0.0, 0.3, k.g)), pool = smoothstep(0.45, 0.75, soft(p * 0.7 + 6.0) + n); g0 *= mix(vec3(0.40, 0.42, 0.36), vec3(0.20, 0.27, 0.13), slime * 0.8) * mix(1.0, 0.7, pool); gRo = mix(gRo, 0.16, pool * 0.9); gSl *= 1.0 - pool * 0.6; }
      #endif
      diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.46, 0.44, 0.56), under * 1.2);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl * 0.8 * vec3(1.0, 0.0, 1.0)), 0.0)).xyz); }`,
  } });
/** Lumière des lampes sur la carte : `lamps` = [x, z, rayon, force]. */
export function* lampMap(W, H, lamps, base = () => 0) { // `base` : lueur de fond en (x, z)
  const K = 4, w = W * K, h = H * K, px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++, y % 8 || (yield)) for (let x = 0; x < w; x++) { const a = (x + 0.5) / K, b = (y + 0.5) / K; let v = base(a, b); for (const [u, z, r, f] of lamps) { const d = Math.hypot(a - u, b - z) / r; if (d < 1) v += f * (1 - d) * (1 - d) / (1 + 5 * d * d); } px[(y * w + x) * 4] = Math.min(255, v * 255); }
  const t = new THREE.DataTexture(px, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ------------------------------------------------------------------ désert : sable ridé par le vent, sables mouvants, berge
/** Zones : r sables mouvants, v eau, b herbe de l'oasis, a hauteur de ce qui est à côté. */
export const desert = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.35 }), 'desert', {
  frag: GREEN + 'vec3 gSl; float gRo;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.08 + soft(p.yx * 17.0) * 0.05, under = shade(p, 0.0);
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0, rd = texture(tRel, vec3(p * 0.55, 2.0)).xyz, fine = texture(tCol, vec3(p * 1.7, 2.0)).rgb * 2.0;
      float quick = smoothstep(0.42, 0.58, k.r + n * 0.8), wet = smoothstep(0.10, 0.42, k.g + n * 0.5), lush = smoothstep(0.30, 0.75, k.b + n * 1.6) * (1.0 - quick);
      // rides du vent : elles serpentent, s'effacent par endroits, et au loin avant de scintiller
      float bend = soft(p * 0.9) * 1.5 + soft(p.yx * 2.3 + 3.0) * 0.45, ph = dot(p, vec2(9.0, 24.0)) + bend * 2.6, amp = (0.35 + 0.65 * smoothstep(-0.4, 0.5, soft(p * 0.55 + 5.0))) * (1.0 - wet) * (1.0 - quick) * (1.0 - lush * 0.8) * (1.0 - smoothstep(1.2, 2.8, fwidth(ph)));
      float w = sin(ph + 0.45 * sin(ph)); vec2 rip = normalize(vec2(9.0, 24.0)) * cos(ph + 0.45 * sin(ph)) * amp;
      vec3 sand = mix(vec3(0.43, 0.235, 0.085), vec3(0.56, 0.33, 0.130), soft(p * 0.6) * 0.5 + 0.5) * mix(vec3(1.0), d, 0.28) * mix(vec3(1.0), fine, 0.3) * (1.0 + w * 0.13 * amp);
      sand *= mix(vec3(1.0), vec3(1.16, 0.97, 0.78), smoothstep(0.12, 0.7, vW.y)) * (1.0 - 0.34 * smoothstep(0.03, 0.10, vW.y) * smoothstep(0.42, 0.14, vW.y)); // les dunes se détachent : on n'y passe pas
      vec3 g0 = mix(sand, sand * vec3(0.44, 0.42, 0.42), wet); g0 = mix(g0, green(p) * d, lush * 0.75);
      // sables mouvants : plus sombres, humides, un entonnoir qui tourne lentement dans chaque case
      vec2 c = fract(p) - 0.5 + vec2(soft(floor(p) * 3.1), soft(floor(p) * 2.3 + 1.0)) * 0.08; float r0 = length(c), turn = r0 * 34.0 + atan(c.y, c.x) * 2.0 - gTime * 0.7, ring = sin(turn) * smoothstep(0.5, 0.36, r0) * smoothstep(0.03, 0.12, r0);
      vec3 q0 = mix(vec3(0.125, 0.070, 0.030), vec3(0.32, 0.195, 0.092), smoothstep(0.02, 0.48, r0)) * mix(vec3(1.0), fine, 0.35) * (1.0 + ring * 0.12); g0 = mix(g0, q0, quick);
      vec2 dirc = c / max(r0, 0.02); gSl = vec3((rd.x - 0.5), 0.0, (rd.y - 0.5)) * 0.5 - vec3(rip.x, 0.0, rip.y) * 0.55 + quick * vec3(dirc.x, 0.0, dirc.y) * (cos(turn) * 0.16 * smoothstep(0.5, 0.36, r0) + 0.30 * smoothstep(0.5, 0.2, r0));
      gRo = mix(mix(1.0, 0.5, wet), 0.62, quick); diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.50, 0.44, 0.50), under * 1.1);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl), 0.0)).xyz); }`,
  } });

// ------------------------------------------------------------------ bord de mer : sable, vagues qui lèchent la plage, large
/** Zones : r large (dégradé long), v eau (bord net), a hauteur de ce qui est à côté. Au sud et sur les côtés, la mer continue hors de la carte. */
const COAST = `vec2 coast(vec2 p) { vec4 k = maskAt(p); float o = max(max(-p.x, p.x - gSize.x), p.y - gSize.y) + soft(p * 1.3) * 0.18; return 1.0 - (1.0 - k.rg) * (1.0 - vec2(smoothstep(-0.9, 3.0, o), smoothstep(-0.25, 1.1, o))); }
float lap(vec2 p) { float a = p.x + p.y * 0.6; return (0.5 + 0.5 * sin(gTime * 0.75 + sin(a * 0.55) * 1.1)) * 0.13 + soft(vec2(a * 2.6, gTime * 0.3)) * 0.018 + soft(p * 9.0) * 0.008; }
`;
export const beach = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.35 }), 'beach', {
  frag: COAST + 'vec3 gSl; float gRo;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec2 k = coast(p); float n = soft(p * 7.0) * 0.05 + soft(p.yx * 17.0) * 0.03, under = shade(p, 0.0);
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0, rd = texture(tRel, vec3(p * 0.55, 2.0)).xyz, fine = texture(tCol, vec3(p * 1.9, 2.0)).rgb * 2.0;
      float reach = 0.47 - lap(p), film = smoothstep(reach - 0.012, reach + 0.02, k.y), damp = smoothstep(0.24, 0.36, k.y + n * 0.6);
      float ph = dot(p, vec2(5.0, 21.0)) + soft(p * 0.9) * 3.4 + soft(p.yx * 2.3 + 3.0) * 1.1, amp = smoothstep(-0.1, 0.7, soft(p * 0.7 + 5.0)) * (1.0 - damp) * (1.0 - smoothstep(1.2, 2.8, fwidth(ph)));
      vec3 sand = mix(vec3(0.47, 0.305, 0.130), vec3(0.61, 0.425, 0.200), soft(p * 0.6) * 0.5 + 0.5) * mix(vec3(1.0), d, 0.30) * mix(vec3(1.0), fine, 0.45) * (1.0 + sin(ph) * 0.06 * amp);
      // laisse de mer : un liseré d'algues sèches et de débris, à la limite des plus hautes vagues
      float line = 1.0 - smoothstep(0.0, 0.030, abs(k.y + soft(p * 2.1) * 0.025 - 0.215)); sand *= 1.0 - 0.45 * line * smoothstep(0.9, 1.25, fine.g + soft(p * 13.0) * 0.25);
      vec3 g0 = mix(sand, sand * vec3(0.50, 0.47, 0.47), damp); g0 = mix(g0, g0 * vec3(0.72, 0.90, 0.95) + vec3(0.0, 0.012, 0.015), film);
      float edge = (1.0 - smoothstep(0.0, 0.028, abs(k.y - reach - 0.008))) + film * (1.0 - smoothstep(reach, reach + 0.16, k.y)) * smoothstep(0.35, 0.9, soft(p * 9.0 + soft(p * 4.0) * 2.0)) * 0.55;
      g0 = mix(g0, vec3(0.80, 0.82, 0.80), clamp(edge, 0.0, 1.0) * 0.85 * smoothstep(0.2, 0.3, k.y));
      gSl = vec3(rd.x - 0.5, 0.0, rd.y - 0.5) * 0.6 * (1.0 - film * 0.8) - vec3(0.23, 0.0, 0.97) * cos(ph) * amp * 0.28;
      gRo = mix(mix(1.0, 0.42, damp), 0.12, film); diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.50, 0.47, 0.54), under * 1.1);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl), 0.0)).xyz); }`,
  } });
export const sea = () => make(new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.12, envMapIntensity: 0.9, depthWrite: false }), 'sea', {
  frag: COAST + 'vec2 wS; float wF;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec2 k = coast(p); float tt = gTime * 0.016, far = 1.0 - smoothstep(0.35, 1.6, fwidth(p.y) * 14.0);
      vec3 r0 = texture(tRel, vec3(p * 0.11 + vec2(tt * 0.5, -tt), 11.0)).xyz, r1 = texture(tRel, vec3(p.yx * 0.31 + vec2(-tt * 1.4, tt), 11.0)).xyz, r2 = texture(tRel, vec3(p * 0.9 + vec2(tt * 2.0, -tt * 2.4), 11.0)).xyz;
      float w0 = p.y * 2.3 + p.x * 0.5 - gTime * 0.9 + soft(p * 0.8) * 1.6, w1 = p.y * 3.7 - p.x * 1.3 - gTime * 1.2 + soft(p.yx * 1.1) * 1.4;
      wS = (r0.xy - 0.5) * 1.5 + (r1.xy - 0.5) * 1.3 + (r2.xy - 0.5) * 0.55 * far + vec2(0.05, 0.30) * cos(w0) + vec2(-0.10, 0.20) * cos(w1);
      // du sable clair au bleu profond ; un réseau de lumière danse sur les hauts-fonds
      float dep = smoothstep(0.42, 0.98, k.x); vec3 wc = mix(vec3(0.060, 0.315, 0.335), vec3(0.014, 0.140, 0.240), smoothstep(0.0, 0.5, dep)); wc = mix(wc, vec3(0.006, 0.052, 0.125), smoothstep(0.35, 1.0, dep)); wc *= 1.0 + sin(w0) * 0.10 + soft(p * 0.45) * 0.14;
      vec2 c = p * 1.7 + wS * 0.7; float web = pow(max(0.0, 1.0 - abs(soft(c * 2.2 + gTime * 0.3) + soft(c.yx * 3.1 - gTime * 0.25) * 0.6)), 7.0); wc += vec3(0.10, 0.19, 0.16) * web * (1.0 - smoothstep(0.05, 0.55, dep));
      // rouleaux : ils avancent vers la plage et se cassent en écume
      float roll = sin(k.x * 30.0 + gTime * 0.75 + soft(p * vec2(1.3, 0.5)) * 1.9), broke = smoothstep(0.78, 1.0, roll) * smoothstep(0.86, 0.66, k.x) * smoothstep(-0.5, 0.35, soft(p * vec2(1.1, 0.8) + 4.0) + (r1.z - 0.5));
      float lace = 0.45 + 0.55 * smoothstep(-0.2, 0.5, soft(p * 9.0 + wS * 5.0) + soft(p.yx * 15.0) * 0.6);
      wF = clamp(broke * 0.9 * lace, 0.0, 1.0); wc *= mix(vec3(1.0), vec3(0.55), shade(p, 0.0) * 0.9);
      diffuseColor = vec4(mix(wc, vec3(0.78, 0.82, 0.82), wF), max(mix(smoothstep(0.44, 0.62, k.y) * 0.55, 0.985, smoothstep(0.02, 0.45, dep)), wF * smoothstep(0.42, 0.55, k.y)));`,
    roughnessmap_fragment: `float roughnessFactor = mix(0.2, 0.9, wF);`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(-wS.x * 0.42, 1.0, -wS.y * 0.42)), 0.0)).xyz);`,
  } });

// ------------------------------------------------------------------ volcan : cendre, chaussée de basalte, lave
/** Mosaïque irrégulière : x distance au centre, y distance au joint, z hasard de la cellule. */
const CELLS = `vec2 rnd(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }
vec3 cells(vec2 p) { vec2 n = floor(p), f = p - n; float a = 9.0, b = 9.0, id = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), h = rnd(n + g), r = g + 0.1 + h * 0.8 - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = h.x; } else if (d < b) b = d; } a = sqrt(max(a, 0.0)); b = sqrt(max(b, 0.0)); return vec3(a, b - a, id); }
`;
/** Zones : r chaussée, v lave (bord net), b lave (dégradé long), a hauteur de ce qui est à côté. Les fissures rougeoient là où il y a de la lumière (tLamp). */
export const cinder = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.4 }), 'cinder', {
  frag: CELLS + 'vec3 gSl, gE; float gRo;\n', swaps: { opaque_fragment: 'outgoingLight += diffuseColor.rgb * lampAt(vW) + gE;\n#include <opaque_fragment>',
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.06 + soft(p.yx * 17.0) * 0.04, under = shade(p, 0.0), high = smoothstep(0.12, 0.5, vW.y);
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0, rd = texture(tRel, vec3(p * 0.55, 2.0)).xyz, st = texture(tCol, vec3(p * 0.42, 3.0)).rgb * 2.0, rs = texture(tRel, vec3(p * 0.42, 3.0)).xyz, fine = texture(tCol, vec3(p * 1.9, 2.0)).rgb * 2.0;
      // cendre : grise et poudreuse, plus claire là où le vent l'a poussée, croûte sombre et craquelée ailleurs
      float drift = smoothstep(-0.25, 0.75, soft(p * 0.75 + 2.0) + soft(p * 2.3) * 0.35 + d.g * 0.25 - 0.2);
      vec3 g0 = mix(vec3(0.050, 0.043, 0.043) * mix(vec3(1.0), st, 0.8), vec3(0.130, 0.117, 0.114) * mix(vec3(1.0), d, 0.4), drift) * mix(vec3(1.0), fine, 0.5); g0 = mix(g0, vec3(0.060, 0.050, 0.050) * st, high);
      vec3 ck = cells(p * 1.05 + vec2(soft(p * 2.1), soft(p.yx * 1.9)) * 0.16 + (d.rg - 1.0) * 0.05); float heat = smoothstep(0.03, 0.22, texture2D(tLamp, p / gSize).r) * (1.0 - high), wide = 0.030 + 0.045 * smoothstep(-0.4, 0.8, soft(p * 1.6 + 4.0)) + heat * 0.02, seam = smoothstep(wide, 0.006, ck.y) * smoothstep(0.62, 0.22, drift - heat * 0.6);
      // chaussée des géants : des colonnes de basalte à six pans, usées sur le dessus
      float road = smoothstep(0.42, 0.52, k.r + n); vec2 q = p * 3.1, s = vec2(1.0, 1.7320508), ha = mod(q, s) - s * 0.5, hb = mod(q - s * 0.5, s) - s * 0.5, h = dot(ha, ha) < dot(hb, hb) ? ha : hb, id = q - h; vec2 ah = abs(h); float he = 0.5 - max(dot(ah, s * 0.5), ah.x), hr = fract(sin(dot(floor(id * 2.0 + 0.5), vec2(12.99, 78.23))) * 4375.85);
      vec3 rk = mix(vec3(0.100, 0.097, 0.108), vec3(0.185, 0.172, 0.178), hr) * mix(vec3(1.0), st, 0.7) * mix(0.28, 1.0, smoothstep(0.02, 0.09, he)); rk = mix(rk, g0, 0.6 * smoothstep(0.45, 1.0, drift));
      g0 *= 1.0 - seam * 0.75; g0 = mix(g0, rk, road);
      float bank = smoothstep(0.16, 0.46, k.g + n); g0 *= mix(vec3(1.0), vec3(0.34, 0.26, 0.24), bank);
      gE = vec3(1.9, 0.36, 0.035) * seam * heat * (1.0 - road) * (0.65 + 0.35 * sin(gTime * 0.9 + ck.z * 20.0)) + vec3(1.5, 0.22, 0.02) * smoothstep(0.40, 0.52, k.g + n * 1.4) * 0.8;
      gSl = mix(vec3(rd.x - 0.5, 0.0, rd.y - 0.5) * 0.7, vec3(rs.x - 0.5, 0.0, rs.y - 0.5) * 1.3, max(high, 1.0 - drift)); gSl = mix(gSl, gSl * 0.5 + vec3(h.x, 0.0, h.y) * 0.5 * smoothstep(0.12, 0.0, he), road);
      gRo = mix(1.0, 0.72, road); diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.42, 0.38, 0.46), under * 1.1);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl), 0.0)).xyz); }`,
  } });
/** La lave : des plaques de croûte noire qui dérivent, la roche fondue entre elles. Elle éclaire, rien ne l'éclaire. */
export const lava = ({ magma = false } = {}) => make(new THREE.MeshBasicMaterial(), magma ? 'magma' : 'lava', { // `magma` : plus chaud, sans croûte ; rien ne le fige
  frag: (magma ? '#define MAGMA\n' : '') + CELLS, swaps: {
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float tt = gTime * 0.035; vec2 w = vec2(soft(p * 1.7 + tt * 3.0), soft(p.yx * 1.5 - tt * 2.0)) * 0.34, q = p + w + (texture(tRel, vec3(p * 0.35, 3.0)).xy - 0.5) * 0.42 + vec2(tt, tt * 0.45);
      vec3 st = texture(tCol, vec3(q * 0.55, 3.0)).rgb * 2.0, a = cells(q * vec2(0.72, 1.05)), b = cells(q * 2.4 + 7.0);
      float cool = smoothstep(-0.55, 0.55, soft(p * 0.62 + tt * 1.5) + soft(p.yx * 1.3 - tt) * 0.4 + (st.g - 1.0) * 0.5) * smoothstep(0.50, 0.72, k.g + soft(p * 5.0) * 0.05);
      float crust = smoothstep(0.00, 0.10 + 0.14 * a.z, a.y + (st.g - 1.0) * 0.06) * mix(0.72, 1.0, smoothstep(0.01, 0.12, b.y)) * mix(0.58, 1.0, cool);
      float hot = clamp(1.0 - crust + 0.10 * sin(gTime * 0.6 + a.z * 30.0) * (1.0 - crust), 0.0, 1.0);
      vec3 c = mix(vec3(0.050, 0.020, 0.016) * st, vec3(0.62, 0.050, 0.008), smoothstep(0.02, 0.38, hot)); c = mix(c, vec3(1.75, 0.27, 0.018), smoothstep(0.30, 0.74, hot)); c = mix(c, vec3(3.6, 1.05, 0.10), smoothstep(0.80, 1.0, hot));
      #ifdef MAGMA
        float swirl = soft(q * 2.4 + tt * 4.0) * 0.5 + soft(q.yx * 5.0 - tt * 5.0) * 0.3 + (st.g - 1.0) * 0.55, scum = smoothstep(0.34, 0.62, swirl) * smoothstep(0.02, 0.2, b.y);
        c = mix(mix(vec3(1.05, 0.20, 0.012), vec3(1.75, 0.54, 0.045), smoothstep(-0.30, 0.45, -swirl)), vec3(0.42, 0.045, 0.006), scum);
        float bub = fract(gTime * 0.35 + b.z * 7.0); c += vec3(1.6, 0.9, 0.2) * step(0.80, b.z) * (1.0 - smoothstep(0.0, 0.05, abs(b.x - bub * 0.42))) * (1.0 - bub);
      #endif
      diffuseColor.rgb = c;`,
  } });
/** Salle de pierre : grandes dalles sombres et polies, usées, poussière de cendre. Zones comme `cinder` (r : allée, plus claire). */
export const hall = ({ night = false } = {}) => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.55 }), night ? 'hall-night' : 'hall', { // `night` : ardoise violette (tour de Malombre)
  frag: CELLS + 'vec3 gSl, gE; float gRo;\n', swaps: { opaque_fragment: 'outgoingLight += diffuseColor.rgb * lampAt(vW) + gE;\n#include <opaque_fragment>',
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float under = shade(p, 0.0);
      vec3 st = texture(tCol, vec3(p * 0.42, 3.0)).rgb * 2.0, rs = texture(tRel, vec3(p * 0.42, 3.0)).xyz, fine = texture(tCol, vec3(p * 1.3, 6.0)).rgb * 2.0, d = texture(tCol, vec3(p * 0.7, 2.0)).rgb * 2.0;
      vec2 s = vec2(1.0, 0.5); float row = floor(p.y / s.y), x = p.x + mod(row, 2.0) * 0.5; vec2 f = vec2(fract(x), fract(p.y / s.y)), e = min(f, 1.0 - f) * s; float h = fract(sin(dot(vec2(floor(x), row), vec2(41.3, 289.1))) * 4375.85), joint = smoothstep(0.010, 0.034, min(e.x, e.y) + (fine.g - 1.0) * 0.012);
      vec3 ck = cells(p * 1.3 + (st.rg - 1.0) * 0.12); float crack = (1.0 - smoothstep(0.008, 0.035, ck.y)) * step(0.62, h) * joint;
      float dust = smoothstep(0.25, 0.95, soft(p * 1.1 + 3.0) * 0.6 + soft(p * 3.3) * 0.25 + d.g * 0.4 + under * 0.5) * 0.7;
      vec3 g0 = mix(vec3(0.060, 0.054, 0.066), vec3(0.118, 0.104, 0.112), h) * mix(vec3(1.0), st, 0.65) * mix(vec3(1.0), fine, 0.35) * (1.0 + 0.35 * k.r); g0 *= mix(0.22, 1.0, joint) * (1.0 - crack * 0.7); g0 = mix(g0, vec3(0.135, 0.122, 0.120) * d, dust * 0.55);
      float heat = smoothstep(0.05, 0.28, texture2D(tLamp, p / gSize).r) * smoothstep(0.05, 0.4, k.b);
      gE = vec3(1.6, 0.30, 0.03) * crack * heat * (0.6 + 0.4 * sin(gTime * 0.9 + h * 20.0));
      gSl = vec3(rs.x - 0.5, 0.0, rs.y - 0.5) * 0.8 + (1.0 - joint) * vec3(e.x < e.y ? sign(f.x - 0.5) : 0.0, 0.0, e.x < e.y ? 0.0 : sign(f.y - 0.5)) * 0.5 + vec3(h - 0.5, 0.0, fract(h * 7.3) - 0.5) * 0.06;
      gRo = mix(mix(0.42, 0.62, st.g * 0.5), 1.0, max(dust, 1.0 - joint)); diffuseColor.rgb = g0 * ${night ? 'vec3(1.18, 1.16, 1.85) *' : ''} mix(vec3(1.0), vec3(0.40, 0.36, 0.44), under * 1.1);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) - gSl), 0.0)).xyz);`,
  } });

// ------------------------------------------------------------------ neige au sol, lac gelé
/** Zones : r chemin tassé, v eau, b glace, a hauteur de ce qui est à côté. */
/** Sol de grotte : roche usée, fentes, graviers. Zones : r lumière du jour, b pied des murs, a hauteur de ce qui est à côté. */
export const den = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7 }), 'den', {
  frag: CELLS + 'vec3 gSl; float gRo;\n', swaps: { opaque_fragment: 'outgoingLight += diffuseColor.rgb * (lampAt(vW) + vec3(3.4, 4.2, 5.4) * maskAt(vW.xz).r);\n#include <opaque_fragment>',
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float under = shade(p, 0.0);
      vec3 st = texture(tCol, vec3(p * 0.36, 3.0)).rgb * 2.0, rs = texture(tRel, vec3(p * 0.36, 3.0)).xyz, fine = texture(tCol, vec3(p * 1.1, 6.0)).rgb * 2.0, gr = texture(tCol, vec3(p * 0.8, 2.0)).rgb * 2.0, rg = texture(tRel, vec3(p * 0.8, 2.0)).xyz, pb = cells(p * 8.5);
      float n = soft(p * 0.55) * 0.55 + soft(p * 1.7 + 3.0) * 0.3 + soft(p * 4.7) * 0.15;
      float loose = smoothstep(0.02, 0.45, n + (gr.g - 1.0) * 0.5 + k.b * 0.7 - 0.10);
      vec3 ck = cells(p * 0.62 + (st.rg - 1.0) * 0.18 + vec2(soft(p * 1.3), soft(p.yx * 1.3 + 5.0)) * 0.12); float crack = (1.0 - smoothstep(0.006, 0.03, ck.y)) * (1.0 - loose) * smoothstep(-0.3, 0.3, soft(p * 0.8 + 9.0));
      vec3 rock = mix(vec3(0.092, 0.084, 0.108), vec3(0.150, 0.134, 0.146), clamp(ck.z * 0.6 + n * 0.5 + 0.2, 0.0, 1.0)) * mix(vec3(1.0), st, 0.75) * mix(vec3(1.0), fine, 0.3), gravel = vec3(0.104, 0.094, 0.098) * mix(vec3(1.0), gr, 0.8) * mix(1.0, 0.65 + pb.z * 0.8, smoothstep(0.02, 0.16, pb.y) * step(0.45, pb.z));
      vec3 c = mix(rock * (1.0 - crack * 0.6), gravel, loose * 0.8);
      gSl = (mix(vec3(rs.x - 0.5, 0.0, rs.y - 0.5) * 1.1, vec3(rg.x - 0.5, 0.0, rg.y - 0.5) * 1.3, loose) + vec3(ck.z - 0.5, 0.0, fract(ck.z * 7.3) - 0.5) * 0.10);
      gRo = mix(mix(0.6, 0.85, st.g * 0.5), 1.0, loose); diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.42, 0.40, 0.50), under * 1.1);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) - gSl), 0.0)).xyz);`,
  } });
export const snowfield = () => make(new THREE.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.45 }), 'snowfield', {
  frag: 'vec3 gSl; float gPath;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.10 + soft(p.yx * 17.0) * 0.07;
      vec3 a = texture(tCol, vec3(p * 0.55, 12.0)).rgb * 2.0, ra = texture(tRel, vec3(p * 0.55, 12.0)).xyz, rb = texture(tRel, vec3(p.yx * 0.17 + 0.4, 12.0)).xyz;
      vec3 d = texture(tCol, vec3(p * 0.5, 2.0)).rgb * 2.0, rd = texture(tRel, vec3(p * 0.5, 2.0)).xyz;
      gPath = smoothstep(0.38, 0.62, k.r + n + soft(p * 2.9) * 0.12); float rim = smoothstep(0.40, 0.50, k.g + n * 0.8), under = shade(p, 0.0);
      vec3 c = SNOW * mix(vec3(1.0), a, 0.8) * mix(vec3(0.93, 0.96, 1.0), vec3(1.03, 1.02, 1.0), soft(p * 0.9) * 0.5 + 0.5);
      vec3 packed = mix(vec3(0.38, 0.45, 0.57), vec3(0.33, 0.33, 0.345), smoothstep(0.1, 0.9, soft(p * 2.1) * 0.5 + d.g * 0.35)) * mix(1.0, d.g, 0.45);
      c = mix(c, packed, gPath * 0.9); c = mix(c, mix(vec3(0.42, 0.62, 0.72), vec3(0.10, 0.27, 0.36), smoothstep(0.48, 0.66, k.g)) * a, rim);
      vec3 r = mix(ra, rd, gPath * 0.8); gSl = vec3((r.x + rb.x * 0.8 - 0.9), 0.0, (r.y + rb.y * 0.8 - 0.9)); c *= mix(1.0, r.z * 1.15, 0.7);
      diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.55, 0.62, 0.80), under * 1.1) + spark(vW, normalize(cameraPosition - vW)) * (1.0 - gPath) * 2.2;`,
    normal_fragment_maps: `{ vec3 nn = inverseTransformDirection(normalize(vNormal), viewMatrix); normal = normalize((viewMatrix * vec4(normalize(nn - gSl * 1.15), 0.0)).xyz); }`,
  } });
/** La glace du lac : fissures vues à deux profondeurs, reflets du ciel, neige soufflée par endroits. */
export const icefield = () => make(new THREE.MeshStandardMaterial({ roughness: 0.1, envMapIntensity: 0.9 }), 'icefield', {
  frag: 'vec2 iS; float iSnow;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec3 V = normalize(cameraPosition - vW); vec2 par = -V.xz / max(V.y, 0.3); float n = soft(p * 6.0) * 0.08 + soft(p.yx * 15.0) * 0.06;
      vec3 up = texture(tCol, vec3(p * 0.21, 13.0)).rgb * 2.0, mid = texture(tCol, vec3((p + par * 0.25).yx * 0.16 + 0.3, 13.0)).rgb * 2.0; iS = texture(tRel, vec3(p * 0.21, 13.0)).xy * 2.0 - 1.0;
      float edge = maskAt(p).b + soft(p * 2.3) * 0.10; if (edge < 0.33) discard; float deep = smoothstep(0.55, 1.0, edge);
      vec3 c = mix(vec3(0.20, 0.42, 0.52), vec3(0.030, 0.150, 0.235), deep * (0.75 + 0.25 * soft(p * 0.8)));
      c += vec3(0.16, 0.30, 0.36) * smoothstep(1.02, 1.7, mid.g) * 0.5; c = mix(c, vec3(0.62, 0.76, 0.84), smoothstep(1.05, 1.75, up.g) * 0.75);
      vec3 sn = texture(tCol, vec3(p * 0.55, 12.0)).rgb * 2.0; iSnow = max(smoothstep(0.66, 0.50, edge + n), smoothstep(0.62, 1.05, soft(p * vec2(0.9, 1.7) + 2.0) + n * 1.6) * 0.8 * smoothstep(0.85, 1.0, edge));
      c = mix(c, SNOW * sn, iSnow) * mix(vec3(1.0), vec3(0.55, 0.62, 0.80), shade(p, 0.0) * 0.8); diffuseColor.rgb = c + spark(vW, V) * iSnow * 2.0;`,
    roughnessmap_fragment: `float roughnessFactor = mix(0.09, 0.85, iSnow);`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(-iS.x * 0.10, 1.0, -iS.y * 0.10)), 0.0)).xyz);`,
  } });

// ------------------------------------------------------------------ brins d'herbe
const SWAY = `float wv = sin(gTime * 1.5 + iw.x * 0.9 + iw.z * 0.6) * 0.6 + sin(gTime * 2.7 + iw.x * 2.3 - iw.z * 1.4) * 0.3;`;
/** Sol d'un temple enfoui : dalles de grès, une par case, certaines gravées ; nappes de sable et sables mouvants. Zones : r sables mouvants, v sable, b pied des murs, a hauteur de ce qui est à côté. */
export const tomb = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.4 }), 'tomb', {
  frag: 'vec3 gSl; float gRo;\n', swaps: { ...LIT,
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.08 + soft(p.yx * 17.0) * 0.05, under = shade(p, 0.0);
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0, fine = texture(tCol, vec3(p * 1.7, 2.0)).rgb * 2.0, st = texture(tCol, vec3(p * 0.5, 6.0)).rgb * 2.0, rs = texture(tRel, vec3(p * 0.5, 6.0)).xyz;
      // dalles
      vec2 s = floor(p), f = fract(p), e2 = min(f, 1.0 - f); float h = fract(sin(dot(s, vec2(41.3, 289.1))) * 4375.85), h2 = fract(h * 91.7), wear = soft(p * 5.0) * 0.012, e = min(e2.x, e2.y) + wear, joint = 1.0 - smoothstep(0.014, 0.046, e);
      vec3 slab = mix(vec3(0.235, 0.140, 0.070), vec3(0.345, 0.215, 0.112), h) * mix(vec3(1.0), st, 0.8) * mix(vec3(1.0), fine, 0.25) * (1.0 - 0.72 * joint);
      vec2 g = f - 0.5; float r1 = length(g), glyph = step(0.88, h2) * max(1.0 - smoothstep(0.012, 0.030, abs(r1 - 0.27)), (1.0 - smoothstep(0.012, 0.030, abs(max(abs(g.x), abs(g.y)) - 0.38)))); glyph = max(glyph, step(0.88, h2) * (1.0 - smoothstep(0.010, 0.026, abs(fract(atan(g.y, g.x) * 1.2732 + 0.5) - 0.5) * r1)) * step(0.10, r1) * step(r1, 0.24)); glyph *= 0.55 + 0.45 * st.g;
      slab *= 1.0 - 0.5 * glyph; slab = mix(slab, slab * vec3(1.35, 0.72, 0.45), glyph * 0.5);
      // sable : au pied des murs, en nappes, dans les joints
      float quick = smoothstep(0.42, 0.58, k.r + n * 0.8), sandy = smoothstep(0.34, 0.60, k.g + n * 1.6), dust = clamp(smoothstep(0.30, 0.75, k.b + n * 1.8) * 0.8 + smoothstep(0.45, 1.1, soft(p * 0.8 + 3.0) + d.g * 0.35) * 0.5 + joint * 0.35, 0.0, 1.0);
      float bend = soft(p * 0.9) * 1.5 + soft(p.yx * 2.3 + 3.0) * 0.45, ph = dot(p, vec2(9.0, 24.0)) + bend * 2.6, amp = sandy * (1.0 - quick) * (1.0 - smoothstep(1.2, 2.8, fwidth(ph))), w = sin(ph + 0.45 * sin(ph)); vec2 rip = normalize(vec2(9.0, 24.0)) * cos(ph + 0.45 * sin(ph)) * amp;
      vec3 sand = mix(vec3(0.43, 0.250, 0.100), vec3(0.56, 0.345, 0.150), soft(p * 0.6) * 0.5 + 0.5) * mix(vec3(1.0), d, 0.28) * mix(vec3(1.0), fine, 0.3) * (1.0 + w * 0.13 * amp), g0 = mix(slab, sand, max(sandy, dust * 0.6));
      vec2 c = fract(p) - 0.5 + vec2(soft(floor(p) * 3.1), soft(floor(p) * 2.3 + 1.0)) * 0.08; float r0 = length(c), turn = r0 * 34.0 + atan(c.y, c.x) * 2.0 - gTime * 0.7, ring = sin(turn) * smoothstep(0.5, 0.36, r0) * smoothstep(0.03, 0.12, r0);
      vec3 q0 = mix(vec3(0.060, 0.034, 0.018), vec3(0.200, 0.112, 0.050), smoothstep(0.02, 0.48, r0)) * mix(vec3(1.0), fine, 0.35) * (1.0 + ring * 0.12); g0 = mix(g0, q0, quick);
      vec2 dirc = c / max(r0, 0.02); gSl = sandy * vec3(d.r - 1.0, 0.0, d.g - 1.0) * 0.25 - vec3(rip.x, 0.0, rip.y) * 0.55 + quick * vec3(dirc.x, 0.0, dirc.y) * (cos(turn) * 0.16 * smoothstep(0.5, 0.36, r0) + 0.30 * smoothstep(0.5, 0.2, r0));
      gSl += (1.0 - max(sandy, quick)) * (vec3(rs.x - 0.5, 0.0, rs.y - 0.5) * 0.7 + joint * vec3(e2.x < e2.y ? sign(f.x - 0.5) : 0.0, 0.0, e2.x < e2.y ? 0.0 : sign(f.y - 0.5)) * 0.4 + vec3(h - 0.5, 0.0, h2 - 0.5) * 0.06);
      gRo = mix(mix(0.78, 1.0, max(sandy, dust)), 0.62, quick); diffuseColor.rgb = g0 * mix(vec3(1.0), vec3(0.50, 0.42, 0.46), under * 1.1);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) - gSl), 0.0)).xyz);`,
  } });
/** Sol d'un temple de glace : grandes dalles gelées dont on voit le fond, joints de givre, neige soufflée au pied des murs. Zones : r lueur du jour, b pied des murs, a hauteur de ce qui est à côté. */
export const rink = () => make(new THREE.MeshStandardMaterial({ roughness: 0.1, envMapIntensity: 0.85 }), 'rink', {
  frag: 'vec3 iS; float iSnow, iJoint;\n', swaps: {
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); vec3 V = normalize(cameraPosition - vW); vec2 par = -V.xz / max(V.y, 0.3); float n = soft(p * 6.0) * 0.08 + soft(p.yx * 15.0) * 0.06;
      vec2 c2 = floor(p * 0.5), f = fract(p * 0.5), e2 = min(f, 1.0 - f) * 2.0; float h = fract(sin(dot(c2, vec2(41.3, 289.1))) * 4375.85), e = min(e2.x, e2.y) + soft(p * 11.0) * 0.008; iJoint = 1.0 - smoothstep(0.008, 0.028, e); { vec2 g = abs(fract(p + 0.5) - 0.5); iJoint = max(iJoint, (1.0 - smoothstep(0.004, 0.016, min(g.x, g.y))) * 0.4); } // joints des dalles, et trait fin à chaque case : il aide à viser avec le bloc
      vec2 q = p + vec2(h, h * 3.7) * 9.0;
      vec3 up = texture(tCol, vec3(q * 0.19, 13.0)).rgb * 2.0, mid = texture(tCol, vec3((q + par * 0.28).yx * 0.15 + 0.3, 13.0)).rgb * 2.0; vec2 rl = texture(tRel, vec3(q * 0.19, 13.0)).xy * 2.0 - 1.0;
      vec3 c = mix(vec3(0.030, 0.115, 0.195), vec3(0.070, 0.190, 0.280), clamp(h * 0.8 + soft(p * 0.7) * 0.35 + 0.1, 0.0, 1.0));
      c += vec3(0.12, 0.24, 0.30) * smoothstep(0.95, 1.65, mid.g) * 0.42; c = mix(c, vec3(0.50, 0.66, 0.76), smoothstep(1.05, 1.75, up.g) * 0.55); c = mix(c, vec3(0.42, 0.56, 0.68), (1.0 - smoothstep(0.02, 0.16, e)) * 0.2);
      vec3 sn = texture(tCol, vec3(p * 0.55, 12.0)).rgb * 2.0; iSnow = max(smoothstep(0.24, 0.52, k.b + n), smoothstep(0.72, 1.1, soft(p * vec2(0.7, 1.1) + 7.0) + n * 1.6) * 0.55);
      c = mix(c, vec3(0.40, 0.52, 0.64), iJoint * 0.75); c = mix(c, SNOW * sn * 0.92, iSnow) * mix(vec3(1.0), vec3(0.50, 0.58, 0.78), shade(p, 0.0) * 0.9); c *= 1.0 + vec3(3.0, 2.8, 2.5) * k.r;
      iS = vec3(rl.x, 0.0, rl.y) * 0.09 + vec3(h - 0.5, 0.0, fract(h * 7.3) - 0.5) * 0.05; if (iSnow > 0.01) { vec3 sr = texture(tRel, vec3(p * 0.55, 12.0)).xyz; iS = mix(iS, vec3(sr.x - 0.5, 0.0, sr.y - 0.5) * 1.2, iSnow); }
      diffuseColor.rgb = c + spark(vW, V) * iSnow * 1.6;`,
    roughnessmap_fragment: `float roughnessFactor = mix(mix(0.12, 0.6, iJoint), 0.85, iSnow);`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) - iS), 0.0)).xyz);`,
  } });
export const blades = ({ straw = false, forest = false, town = false } = {}) => make(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), straw ? 'blades-straw' : forest ? 'blades-forest' : town ? 'blades-town' : 'blades', {
  vert: 'uniform float gTime, gWind; varying float vUp; varying vec3 vTint;', vmain: `vUp = position.y; vTint = instanceColor.rgb; { vec3 iw = instanceMatrix[3].xyz; ${SWAY} transformed.xz += (mat2(instanceMatrix[0].x, instanceMatrix[0].z, instanceMatrix[2].x, instanceMatrix[2].z) * vec2(1.0, 0.35)) * wv * gWind * 0.05 * position.y * position.y; }\n`,
  frag: (straw ? '#define PAILLE\n' : forest ? '#define FORET\n' : '') + GREEN + 'varying float vUp; varying vec3 vTint;\n', swaps: { ...(town ? LIT : null),
    color_fragment: `float un = shade(vW.xz, 0.0); vec3 gg = green(vW.xz); 
      #ifdef PAILLE
        gg = vec3(0.21, 0.175, 0.105);
      #endif
      diffuseColor.rgb = gg * mix(vec3(0.42, 0.46, 0.4), vec3(1.75, 1.6, 1.35), vUp) * vTint * mix(vec3(1.0), vec3(0.42, 0.42, 0.52), un * 1.1);`,
    normal_fragment_begin: `vec3 normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) + 0.45 * inverseTransformDirection(normalize(vNormal), viewMatrix)), 0.0)).xyz); vec3 nonPerturbedNormal = normal;`,
  } });

// ------------------------------------------------------------------ feuilles : petits bouquets découpés
export function* leafImage() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let q = 0; q < 4; q++) { const ox = (q % 2) * 256 + 128, oy = (q >> 1) * 256 + 128;
    x.save(); x.beginPath(); x.rect(ox - 126, oy - 126, 252, 252); x.clip();
    x.strokeStyle = '#4a3c22'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = r() * 6.28; x.beginPath(); x.moveTo(ox, oy); x.quadraticCurveTo(ox + Math.cos(a) * 50, oy + Math.sin(a) * 50, ox + Math.cos(a + 0.4) * 95, oy + Math.sin(a + 0.4) * 95); x.stroke(); }
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(1 - i / 46) * 92 * (0.6 + r() * 0.4), l = 25 + r() * 13, w = l * 0.36, k = 0.55 + 0.45 * (i / 46) + r() * 0.15; x.save(); x.translate(ox + Math.cos(a) * d, oy + Math.sin(a) * d); x.rotate(a + (r() - 0.5) * 1.6);
      const warm = r() * 26, g = x.createLinearGradient(0, -w, 0, w); const col = (m) => `rgb(${(92 + warm) * k * m | 0},${(138 + warm * 0.3) * k * m | 0},${44 * k * m | 0})`; g.addColorStop(0, col(1.18)); g.addColorStop(0.48, col(1.0)); g.addColorStop(0.52, col(0.74)); g.addColorStop(1, col(0.86)); x.fillStyle = g;
      x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.2, -w * 1.7, l, 0); x.quadraticCurveTo(-l * 0.2, w * 1.7, -l, 0); x.fill(); x.strokeStyle = col(1.35); x.lineWidth = 1.3; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l * 0.8, 0); x.stroke(); x.restore(); }
    x.restore(); yield; }
  const d = x.getImageData(0, 0, S, S); yield; for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 30) { d.data[i] = 62; d.data[i + 1] = 92; d.data[i + 2] = 30; }
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), S, S); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2, needsUpdate: true }); return t;
}
export const leaves = (map, { town = false } = {}) => make(new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, vertexColors: true, side: THREE.DoubleSide }), town ? 'leaves-town' : 'leaves', {
  vert: 'uniform float gTime, gWind;', vmain: `{ vec3 iw = instanceMatrix[3].xyz + position; ${SWAY} transformed += vec3(wv, 0.0, wv * 0.4) * gWind * 0.018; }\n`,
  swaps: {
    normal_fragment_begin: `vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;`,
    // la feuille laisse passer un peu de soleil
    opaque_fragment: `{ vec3 sw = normalize(gSun); float back = pow(saturate(dot(inverseTransformDirection(normal, viewMatrix), sw) * 0.5 + 0.5), 2.0); outgoingLight += diffuseColor.rgb * vec3(0.75, 0.8, 0.4) * back * 0.3; outgoingLight *= 1.0 - shade(vW.xz, vW.y) * 0.35;${town ? ' outgoingLight += diffuseColor.rgb * lampAt(vW);' : ''} }\n#include <opaque_fragment>`,
  } });

/** (Un générateur, comme `leafImage` : une branche à la fois.) Quatre branches de sapin vues de dessus, du tronc (bas) vers la pointe (haut), plus ou moins enneigées. */
export function* firImage() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.lineCap = 'round';
  for (let q = 0; q < 4; q++) { const ox = (q % 2) * 256 + 128, oy = (q >> 1) * 256; x.save(); x.beginPath(); x.rect(ox - 127, oy + 1, 254, 254); x.clip();
    const twigs = [[ox, oy + 254, ox + (r() - 0.5) * 16, oy + 12, 34]]; for (let i = 0; i < 9; i++) { const t = 0.1 + i * 0.088, l = 104 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.75)) * (0.8 + r() * 0.3); for (const k of [-1, 1]) twigs.push([ox, oy + 252 - t * 236, ox + k * l, oy + 252 - t * 236 - l * (0.45 + r() * 0.25), 26]); }
    for (const [x0, y0, x1, y1, len] of twigs) { const a = Math.atan2(y1 - y0, x1 - x0), d = Math.hypot(x1 - x0, y1 - y0); x.strokeStyle = '#3a2c1e'; x.lineWidth = 4; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      for (let t = 4; t < d; t += 2.6) for (const k of [-1, 1]) { const m = len * (0.7 + r() * 0.4) * (1 - 0.35 * t / d), b = a + k * (0.75 + r() * 0.35), v = 0.55 + r() * 0.6; x.strokeStyle = `rgb(${34 * v | 0},${72 * v | 0},${54 * v | 0})`; x.lineWidth = 2.6; const u = x0 + Math.cos(a) * t, w = y0 + Math.sin(a) * t; x.beginPath(); x.moveTo(u, w); x.lineTo(u + Math.cos(b) * m, w + Math.sin(b) * m); x.stroke(); } }
    // neige en paquets le long des rameaux
    const heavy = [0.9, 0.55, 0.75, 0.3][q]; for (const [x0, y0, x1, y1] of twigs) for (let t = 0.12; t < 0.97; t += 0.085) { if (r() > heavy) continue; const u = x0 + (x1 - x0) * t, w = y0 + (y1 - y0) * t, R = (9 + r() * 9) * (1.1 - t * 0.5); x.fillStyle = '#c3d0e4'; x.beginPath(); x.ellipse(u + 1.5, w + 3, R, R * 0.8, r(), 0, 7); x.fill(); x.fillStyle = '#eef3fb'; x.beginPath(); x.ellipse(u, w, R * 0.86, R * 0.66, r(), 0, 7); x.fill(); }
    x.restore(); yield; }
  const d = x.getImageData(0, 0, S, S); yield; for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 30) { d.data[i] = 60; d.data[i + 1] = 84; d.data[i + 2] = 74; }
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), S, S); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2, needsUpdate: true }); return t;
}

/** Une fronde de fougère, du pied (bas) à la pointe (haut) ; deux variantes côte à côte. */
export function fernImage() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.lineCap = 'round';
  for (let q = 0; q < 2; q++) { const ox = q * 128 + 64; x.strokeStyle = '#5c6a2c'; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, 255); x.lineTo(ox, 6); x.stroke();
    for (let t = 0.1; t < 0.99; t += 0.043) for (const k of [-1, 1]) { const y = 252 - t * 246, l = 58 * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.8)) ** 0.8 * (0.92 + r() * 0.12) + 3, v = 0.8 + r() * 0.45, ex = ox + k * l, ey = y - l * 0.34;
      x.fillStyle = `rgb(${(q ? 88 : 72) * v | 0},${(q ? 132 : 126) * v | 0},${44 * v | 0})`; x.beginPath(); x.moveTo(ox, y - 5); x.quadraticCurveTo((ox + ex) / 2, y - l * 0.17 - 8, ex, ey); x.quadraticCurveTo((ox + ex) / 2, y - l * 0.17 + 7, ox, y + 5); x.fill(); } }
  const d = x.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 30) { d.data[i] = 66; d.data[i + 1] = 104; d.data[i + 2] = 38; }
  const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), S, S); Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2, needsUpdate: true }); return t;
}

// ------------------------------------------------------------------ eau
const vec = (c) => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;
export const pond = ({ shallow = [0.07, 0.142, 0.134], deep = [0.011, 0.057, 0.103], town = false } = {}) => make(new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.07, envMapIntensity: 1.25, depthWrite: false }), `pond${shallow}${deep}${town}`, {
  frag: 'vec2 wS;\n', swaps: { ...(town ? { opaque_fragment: 'outgoingLight += lampAt(vW + vec3(wS.x, 0.0, wS.y) * 1.6) * vec3(0.10, 0.10, 0.12) * (0.5 + 1.4 * smoothstep(0.05, 0.5, wS.x + wS.y));\n#include <opaque_fragment>' } : null),
    color_fragment: `float dep = smoothstep(0.42, 0.95, maskAt(vW.xz).g); vec2 q = vW.xz * 0.30; float tt = gTime * 0.012;
      wS = (texture(tRel, vec3(q + vec2(tt, tt * 0.7), 11.0)).xy + texture(tRel, vec3(q.yx * 1.9 + vec2(-tt * 1.3, tt), 11.0)).xy + texture(tRel, vec3(q * 4.3 + vec2(tt * 2.0, -tt), 11.0)).xy * 0.6) - 1.3;
      vec3 wc = mix(${vec(shallow)}, ${vec(deep)}, dep); float foam = smoothstep(0.47, 0.42, maskAt(vW.xz + wS * 0.12).g + soft(vW.xz * 11.0) * 0.02) * 0.35;
      diffuseColor = vec4(mix(wc, vec3(0.6), foam), mix(mix(0.35, 0.93, dep), 0.6, foam));`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(-wS.x * 0.42, 1.0, -wS.y * 0.42)), 0.0)).xyz);`,
  } });

/** Le ciel, pour les reflets : dégradé bleu, soleil, quelques nuages, prairie (ou neige) en dessous. */
export function skyEnv(gl, { near = [0.5, 0.55, 0.45], under = [0.14, 0.2, 0.07], low = [0.95, 1.0, 1.05], high = [0.2, 0.42, 0.9], cloud = [1.7, 1.7, 1.7] } = {}) {
  const s = new THREE.Scene(); const m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; void main() { vec3 n = normalize(d); float h = n.y; vec3 c = mix(${vec(low)}, ${vec(high)}, pow(max(h, 0.0), 0.5)); float k = sin(n.x * 7.0 + sin(n.z * 5.0) * 1.4) * sin(n.z * 8.0 + sin(n.x * 6.0)) ; c = mix(c, ${vec(cloud)}, smoothstep(0.25, 0.9, k) * smoothstep(0.05, 0.3, h) * 0.8); c += vec3(9.0, 7.6, 5.4) * pow(max(dot(n, normalize(vec3(-0.6, 0.6, 0.3))), 0.0), 180.0); if (h < 0.0) c = mix(${vec(near)}, ${vec(under)}, min(1.0, -h * 5.0)); gl_FragColor = vec4(c, 1.0); }` });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m)); const p = new THREE.PMREMGenerator(gl); const t = p.fromScene(s, 0, 0.1, 50).texture; p.dispose(); return t;
}

// ------------------------------------------------------------------ cœur du Grand Chêne : bois à cernes ; fond de la mer : sable, courants
/** Sol de bois vivant, une grande souche par salle. Zones : b pied des murs, a hauteur de ce qui est à côté. */
export const heartwood = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.45 }), 'heartwood', {
  frag: 'vec3 gSl; float gRo;\n', swaps: { ...LIT,
    color_fragment: `vec2 p = vW.xz, room = vec2(16.0, 11.0); vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.08 + soft(p.yx * 17.0) * 0.05, under = shade(p, 0.0);
      vec2 s = floor(p / room), q = p - (s + vec2(0.42 + 0.16 * fract(s.y * 0.37), 0.44)) * room; float an = atan(q.y, q.x), r = length(q * vec2(0.8, 1.0)) + soft(q * 0.55) * 0.34 + soft(q.yx * 1.9 + 4.0) * 0.07;
      float ph = r * 9.0 + sin(r * 1.7) * 2.2, fade = 1.0 - smoothstep(1.4, 3.2, fwidth(ph)), ring = (0.5 + 0.5 * sin(ph)) * fade + 0.5 * (1.0 - fade); ring *= ring; float ph2 = r * 46.0 + soft(q * 3.0) * 1.4, fib = sin(ph2) * (1.0 - smoothstep(1.2, 2.8, fwidth(ph2)));
      vec3 w1 = texture(tCol, vec3(vec2(r * 1.3, an * 2.0), 5.0)).rgb * 2.0, fine = texture(tCol, vec3(p * 1.5, 2.0)).rgb * 2.0, rs = texture(tRel, vec3(p * 0.5, 6.0)).xyz;
      vec3 c = mix(vec3(0.270, 0.138, 0.064), vec3(0.135, 0.060, 0.027), ring * 0.8) * (1.0 + fib * 0.17) * mix(vec3(1.0), w1, 0.7) * mix(vec3(1.0), fine, 0.2) * (0.88 + 0.2 * soft(p * 0.8));
      c = mix(c, vec3(0.150, 0.080, 0.036), smoothstep(0.0, 2.2, 1.6 - r) * 0.5);
      // fentes de séchage : elles partent du cœur
      float ray = an * 6.0 + soft(vec2(r * 1.6, an * 3.0)) * 0.7, id = floor(ray), crack = (1.0 - smoothstep(0.006, 0.022, abs(fract(ray) - 0.5) * r / 6.0)) * step(0.45, fract(sin(id * 12.99 + s.x * 5.0 + s.y * 9.0) * 4375.85)) * smoothstep(0.5, 1.6, r) * smoothstep(6.0, 3.0, r + fract(id * 0.37) * 3.0);
      c *= 1.0 - crack * 0.72;
      float moss = smoothstep(0.42, 0.85, k.b * 0.9 + soft(p * 1.1 + 2.0) * 0.28 + n * 1.8 + fine.g * 0.12); vec3 ms = texture(tCol, vec3(p * 0.9, 1.0)).rgb * 2.0; c = mix(c, vec3(0.085, 0.135, 0.030) * ms, moss * 0.9);
      gSl = vec3(q.x, 0.0, q.y) / max(length(q), 0.1) * cos(ph) * 0.10 * fade * (1.0 - moss) + vec3(rs.x - 0.5, 0.0, rs.y - 0.5) * 0.5; gRo = mix(0.66 + ring * 0.12, 1.0, moss);
      diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.44, 0.40, 0.42), under * 1.15);`,
    roughnessmap_fragment: `float roughnessFactor = gRo;`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) - gSl), 0.0)).xyz);`,
  } });
/** Fond de la mer : sable ridé, filets de lumière. Zones : r courant, b pied des récifs, a hauteur de ce qui est à côté. */
export const seabed = () => make(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 }), 'seabed', {
  frag: WEB + 'vec3 gSl;\n', swaps: { opaque_fragment: 'outgoingLight += diffuseColor.rgb * vec3(0.55, 1.15, 1.10) * web(vW.xz) * 1.5;\n#include <opaque_fragment>',
    color_fragment: `vec2 p = vW.xz; vec4 k = maskAt(p); float n = soft(p * 7.0) * 0.06 + soft(p.yx * 17.0) * 0.04, under = shade(p, 0.0);
      vec3 d = texture(tCol, vec3(p * 0.55, 2.0)).rgb * 2.0, rd = texture(tRel, vec3(p * 0.55, 2.0)).xyz, fine = texture(tCol, vec3(p * 1.9, 2.0)).rgb * 2.0;
      float ph = dot(p, vec2(6.0, 17.0)) + soft(p * 0.9) * 3.6 + soft(p.yx * 2.3 + 3.0) * 1.2, amp = smoothstep(-0.5, 0.4, soft(p * 0.6 + 5.0)) * (1.0 - smoothstep(1.2, 2.8, fwidth(ph))) * (1.0 - smoothstep(0.2, 0.7, k.r));
      vec3 c = mix(vec3(0.120, 0.190, 0.200), vec3(0.215, 0.285, 0.265), soft(p * 0.6) * 0.5 + 0.5) * mix(vec3(1.0), d, 0.35) * mix(vec3(1.0), fine, 0.45) * (1.0 + sin(ph) * 0.10 * amp);
      float grit = smoothstep(0.25, 0.8, k.b + n * 2.0 + (d.g - 1.0) * 0.5); c = mix(c, vec3(0.060, 0.095, 0.100) * d * mix(vec3(1.0), fine, 0.6), grit * 0.75);
      gSl = vec3(rd.x - 0.5, 0.0, rd.y - 0.5) * 0.7 - vec3(0.33, 0.0, 0.94) * cos(ph) * amp * 0.34; diffuseColor.rgb = c * mix(vec3(1.0), vec3(0.36, 0.46, 0.62), under * 1.1);`,
    normal_fragment_maps: `normal = normalize((viewMatrix * vec4(normalize(vec3(0.0, 1.0, 0.0) - gSl), 0.0)).xyz);`,
  } });
/** Courant marin : des filets d'eau claire qui filent, et des chevrons qui montrent le sens. Attribut `way` : la direction. */
export const stream = () => make(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), 'stream', {
  vert: 'attribute vec2 way; varying vec2 vWay;', vmain: 'vWay = way;\n', frag: 'varying vec2 vWay;\n', swaps: {
    color_fragment: `vec2 p = vW.xz, w = normalize(vWay), side = vec2(-w.y, w.x); float a = dot(p, w) - gTime * 1.5, b = dot(p, side);
      float f = abs(fract(b) - 0.5), v = fract((a + f * 0.9) * 0.5), chev = smoothstep(0.0, 0.05, v) * smoothstep(0.17, 0.11, v) * smoothstep(0.42, 0.30, f);
      float fil = smoothstep(0.55, 1.0, soft(vec2(a * 1.1, b * 13.0)) + soft(vec2(a * 0.7 + 3.0, b * 29.0)) * 0.4);
      diffuseColor = vec4(mix(vec3(0.20, 0.62, 0.78), vec3(0.75, 0.97, 1.0), max(chev, fil)), 0.16 + 0.62 * chev + 0.32 * fil);`,
  } });
